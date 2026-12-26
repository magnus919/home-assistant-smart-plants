"""
Build the per-plant overview payload for ``smart_plants/plants/overview``.

Every value comes from the role controllers' current evaluations and the
plant's stored role configuration, which are exactly what the entities and
evaluators use. Care task states come from the pure schedule engine for
today's date in the Home Assistant time zone; reading care tasks come from
the reading tracker. The payload never includes species provider data,
credentials or tokens.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Final

from homeassistant.const import PERCENTAGE, UnitOfConductivity, UnitOfTemperature
from homeassistant.util import dt as dt_util

from .care_schedule import TaskState, is_resting, task_state
from .co2_evaluator import CO2_PARTS_PER_MILLION
from .illuminance_evaluator import LIGHT_LUX
from .models import ReadingSchedule
from .moisture_evaluator import HYSTERESIS_OFFSET
from .plant_status import evaluate_plant_status, role_state
from .roles import role_definitions
from .winter import winter_config, winter_view

if TYPE_CHECKING:
    from datetime import date, datetime, tzinfo

    from .manager import SmartPlantsManager
    from .models import CareTask, PlantRecord
    from .reading_tracker import ReadingTaskInfo


@dataclass(frozen=True, slots=True)
class _RoleView:
    """How to read one role's value, unit, target range and clear values."""

    value_attribute: str
    unit: str
    # (min, target, max) threshold keys; ``None`` where the role has no bound.
    range_keys: tuple[str | None, str | None, str | None]
    # (min, max) keys of the values that turn the alert at each bound off again.
    clear_keys: tuple[str | None, str | None] = (None, None)


_ROLE_VIEWS: Final[dict[str, _RoleView]] = {
    "moisture": _RoleView("computed_percent", PERCENTAGE, ("min", "target", "max")),
    "temperature": _RoleView(
        "computed_celsius",
        UnitOfTemperature.CELSIUS,
        ("cold_threshold_celsius", None, "hot_threshold_celsius"),
        ("cold_clear_celsius", "hot_clear_celsius"),
    ),
    "humidity": _RoleView(
        "computed_percent",
        PERCENTAGE,
        ("dry_threshold_percent", None, "damp_threshold_percent"),
        ("dry_clear_percent", "damp_clear_percent"),
    ),
    "illuminance": _RoleView(
        "computed_lux", LIGHT_LUX, ("target_lux", None, None), ("clear_lux", None)
    ),
    "conductivity": _RoleView(
        "computed_micro_siemens_per_cm",
        UnitOfConductivity.MICROSIEMENS_PER_CM,
        (
            "low_threshold_micro_siemens_per_cm",
            None,
            "high_threshold_micro_siemens_per_cm",
        ),
        ("low_clear_micro_siemens_per_cm", "high_clear_micro_siemens_per_cm"),
    ),
    "soil_temperature": _RoleView(
        "computed_celsius",
        UnitOfTemperature.CELSIUS,
        ("cold_threshold_celsius", None, "hot_threshold_celsius"),
        ("cold_clear_celsius", "hot_clear_celsius"),
    ),
    "co2": _RoleView(
        "computed_ppm",
        CO2_PARTS_PER_MILLION,
        (None, None, "threshold_ppm"),
        (None, "clear_ppm"),
    ),
    "battery": _RoleView(
        "computed_percent",
        PERCENTAGE,
        ("threshold_percent", None, None),
        ("clear_percent", None),
    ),
}

_RANGE_FIELDS: Final = ("min", "target", "max")
_CLEAR_FIELDS: Final = ("min", "max")


def role_reading(role: str, evaluation: Any) -> float | str | None:
    """Return a role's aggregated, normalized value, or ``None`` without one."""
    if role == "water_presence":
        value = getattr(evaluation, "value", None)
        return value if isinstance(value, str) and value in ("wet", "dry") else None
    view = _ROLE_VIEWS.get(role)
    if (
        view is None
        or evaluation is None
        or not getattr(evaluation, "computed_available", False)
    ):
        return None
    value = getattr(evaluation, view.value_attribute, None)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return float(value)


def _effective_threshold(role: str, config: Any, key: str | None) -> float | None:
    if key is None:
        return None
    if role == "moisture":
        return config.effective_threshold(key)  # type: ignore[no-any-return]
    return config.effective_stress_threshold(key)  # type: ignore[no-any-return]


def _role_range(role: str, config: Any) -> dict[str, float | None]:
    view = _ROLE_VIEWS.get(role)
    keys = view.range_keys if view is not None else (None, None, None)
    return {
        field: _effective_threshold(role, config, key)
        for field, key in zip(_RANGE_FIELDS, keys, strict=True)
    }


def _role_clear(role: str, config: Any) -> dict[str, float | None]:
    # An alert stays on until its reading gets back to the clear value, a
    # little inside the bound that turned it on. Moisture uses a fixed offset.
    if role == "moisture":
        return {
            "min": config.moisture_min + HYSTERESIS_OFFSET,
            "max": config.moisture_max - HYSTERESIS_OFFSET,
        }
    view = _ROLE_VIEWS.get(role)
    keys = view.clear_keys if view is not None else (None, None)
    return {
        field: _effective_threshold(role, config, key)
        for field, key in zip(_CLEAR_FIELDS, keys, strict=True)
    }


def _role_view(
    role: str,
    config: Any,
    controller: Any | None,
    *,
    disabled: bool,
) -> dict[str, Any]:
    view = _ROLE_VIEWS.get(role)
    evaluation = controller.current_evaluation if controller is not None else None
    value: Any = None
    state = "unavailable"
    if not disabled and evaluation is not None:
        state = role_state(role, evaluation)
        if view is not None and getattr(evaluation, "computed_available", False):
            value = getattr(evaluation, view.value_attribute, None)
    last_valid_at = getattr(controller, "last_valid_at", None)
    return {
        "value": value,
        **(
            {"water_state": evaluation.value if not disabled and evaluation else None}
            if role == "water_presence"
            else {}
        ),
        "unit": view.unit if view is not None else None,
        "state": state,
        "range": _role_range(role, config),
        "clear": _role_clear(role, config),
        "last_reported": (
            last_valid_at.isoformat() if last_valid_at is not None else None
        ),
        "sources": [source.entity_id for source in config.sources],
    }


# Overdue tasks first, then due tasks, then reading tasks that wait for the
# reading to recover, then reading tasks that watch, then date tasks by their
# next due date.
_CARE_STATUS_RANK: Final = {
    "overdue": 0,
    "due": 1,
    "waiting": 2,
    "watching": 3,
    "no_reading": 3,
}
_CARE_OTHER_RANK: Final = 4


def _iso(value: date | None) -> str | None:
    return value.isoformat() if value is not None else None


def _iso_timestamp(value: datetime | None) -> str | None:
    return value.isoformat() if value is not None else None


def _care_sort_key(item: tuple[int, TaskState]) -> tuple[int, bool, str, int]:
    index, state = item
    # A reading task without a reading can still be due.
    rank = 1 if state.is_due and state.status != "overdue" else None
    if rank is None:
        rank = _CARE_STATUS_RANK.get(state.status, _CARE_OTHER_RANK)
    # Tasks without a next due date sort after every dated task.
    next_due = state.next_due
    return (
        rank,
        next_due is None,
        next_due.isoformat() if next_due is not None else "",
        index,
    )


def _reading_info(manager: SmartPlantsManager, task: CareTask) -> ReadingTaskInfo:
    tracker = manager.reading_tracker
    if tracker is None:
        msg = "reading care tasks need a loaded manager"
        raise RuntimeError(msg)
    return tracker.task_info(task)


def care_view(
    manager: SmartPlantsManager, plant: PlantRecord, *, tz: tzinfo, today: date
) -> list[dict[str, Any]]:
    """Return the panel's ordered task states, including reading-based tasks."""
    tasks = plant.care_tasks
    states: list[tuple[int, TaskState]] = []
    readings: dict[int, dict[str, Any]] = {}
    for index, task in enumerate(tasks):
        if isinstance(task.schedule, ReadingSchedule):
            info = _reading_info(manager, task)
            states.append(
                (
                    index,
                    TaskState(
                        status=info.state.status,
                        is_due=info.state.is_due,
                        next_due=None,
                        days=None,
                    ),
                )
            )
            readings[index] = {
                "reading": info.shown_reading,
                "unit": task.schedule.unit,
                "due_since": _iso_timestamp(info.due_since),
                "due_at": _iso_timestamp(info.state.due_at),
                "forecast": (
                    None
                    if (forecast := task.schedule.source.forecast) is None
                    else forecast.reading
                ),
                "forecast_until": _iso_timestamp(info.forecast_until),
            }
        else:
            states.append(
                (index, task_state(task, plant.rest_period, tz=tz, today=today))
            )
    states.sort(key=_care_sort_key)
    return [
        {
            "task_id": tasks[index].id,
            "type": tasks[index].type,
            "name": tasks[index].name,
            "status": state.status,
            "is_due": state.is_due,
            "next_due": _iso(state.next_due),
            "days": state.days,
            "window_end": _iso(state.window_end),
            "resume_on": _iso(state.resume_on),
            **readings.get(index, {}),
        }
        for index, state in states
    ]


def plant_overview(manager: SmartPlantsManager, plant: PlantRecord) -> dict[str, Any]:
    """Return the overview payload for one plant."""
    disabled = plant.lifecycle_state == "disabled"
    evaluations: dict[str, Any] = {}
    roles: dict[str, Any] = {}
    tz = dt_util.get_default_time_zone()
    today = dt_util.now(tz).date()
    for definition in role_definitions():
        controller = manager.get_role_controller(plant.id, definition.key)
        evaluations[definition.key] = (
            controller.current_evaluation if controller is not None else None
        )
        config = definition.config_for(plant)
        if config is None or not getattr(config, "sources", ()):
            continue
        # A paused plant evaluates nothing, so it shows its normal ranges.
        applied = config if disabled else winter_config(definition, plant, today)
        role = _role_view(definition.key, applied, controller, disabled=disabled)
        # While winter values apply, ``range`` is the winter range and
        # ``normal_range`` the range the role uses the rest of the year.
        role["normal_range"] = (
            _role_range(definition.key, config) if applied != config else None
        )
        roles[definition.key] = role
    result = evaluate_plant_status(disabled=disabled, evaluations=evaluations)
    return {
        "plant_id": plant.id,
        "revision": plant.revision,
        "lifecycle_state": plant.lifecycle_state,
        "status": result.status,
        "problems": [problem.as_dict() for problem in result.problems],
        "roles": roles,
        "last_watered_at": plant.care_summary()["last_watered_at"],
        "last_irrigation": _last_irrigation(manager, plant.id),
        "image": {"id": plant.image.id} if plant.image is not None else None,
        "care": care_view(manager, plant, tz=tz, today=today),
        "rest_period": (
            plant.rest_period.as_storage() if plant.rest_period is not None else None
        ),
        "resting": is_resting(plant.rest_period, today),
        "snoozed_until": plant.snoozed_until,
        "winter": winter_view(plant, today),
        "moisture_rest": _moisture_rest(manager, plant.id, disabled=disabled),
    }


def _last_irrigation(
    manager: SmartPlantsManager, plant_id: str
) -> dict[str, Any] | None:
    """Return when irrigation last watered the plant, and which one it was."""
    run = manager.water.last_irrigation(plant_id)
    if run is None:
        return None
    return {"at": _iso_timestamp(run.at), "name": run.name}


def _moisture_rest(
    manager: SmartPlantsManager, plant_id: str, *, disabled: bool
) -> dict[str, Any]:
    """Return until when the soil moisture alerts stay off, and why."""
    controller = None if disabled else manager.get_moisture_controller(plant_id)
    needs_water = getattr(controller, "needs_water_rest_until", None)
    too_wet = getattr(controller, "too_wet_rest_until", None)
    return {
        "needs_water_until": _iso_timestamp(needs_water),
        "too_wet_until": _iso_timestamp(too_wet),
    }
