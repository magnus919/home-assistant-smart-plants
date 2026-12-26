"""
Smart Plants ``binary_sensor`` platform.

``ROLE_FACTORIES`` holds the moisture-role binary sensors:

* ``needs_water`` — on below ``moisture_min``, off at ``min+2``.
* ``too_wet`` — on above ``moisture_max``, off at ``max-2``.
* ``sensor_stale`` — on when any assigned source is stale or missing
  from the entity registry.

``needs_water`` and ``too_wet`` become ``unavailable`` when the
computed moisture aggregate has no valid input. ``sensor_stale`` stays
available so it can reflect "no assigned source" (off) versus
"assigned source missing" (on).

Every binary sensor carries ``snoozed`` and ``snoozed_until`` attributes
for the plant's alert snooze; a snooze never changes a state. The problem
sensors of a plant with winter values add ``winter_values`` and
``winter_reason``.

Care entities are managed by ``CareEntityLifecycle``: one "due" binary
sensor per care task and one plant-wide "care due" binary sensor while the
plant has at least one task. They have no device class, because a due care
task is a reminder rather than a problem. The due sensor of a reading care
task also reports the current reading and the task's condition.

The integration-wide ``All plants`` binary sensor has no device. It is on while
any plant needs attention, and automations use it as the target for all plants.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, cast

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.const import EVENT_STATE_CHANGED, EntityCategory
from homeassistant.core import Event, EventStateChangedData, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .automation_targets import (
    ALL_PLANTS_SUGGESTED_ENTITY_ID,
    ALL_PLANTS_UNIQUE_ID,
    ATTR_SNOOZED,
    plant_binary_sensor_filter,
)
from .care_entities import (
    ROLE_CARE_DUE,
    TASK_SUFFIX_DUE,
    CareEntityLifecycle,
    compute_task_state,
    is_resting_today,
    last_done_date,
    reading_task_info,
    task_role,
    task_translation_key,
    translated_task_name,
)
from .entity import (
    EntityFactory,
    SmartPlantsEntity,
    async_setup_platform_lifecycle,
)
from .plant_status import STRESS_ROLE_ORDER, input_problems, stress_problems
from .report import collect_plants, select_plants
from .roles import EntityRole, RoleDefinition, entity_factories
from .winter import winter_reason

if TYPE_CHECKING:
    from collections.abc import Callable
    from datetime import datetime

    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant
    from homeassistant.helpers.entity_platform import AddEntitiesCallback

    from .events import PlantEvent
    from .manager import SmartPlantsManager
    from .models import CareTask, PlantRecord, ReadingSchedule


PLATFORM = "binary_sensor"
# Entities read local state and never call a device, so updates need no limit.
PARALLEL_UPDATES = 0
ROLE_FACTORIES: dict[str, EntityFactory]

ROLE_NEEDS_WATER = "needs_water"
ROLE_TOO_WET = "too_wet"
ROLE_SENSOR_STALE = "sensor_stale"
ROLE_LOW_LIGHT = "low_light"
ROLE_LOW_BATTERY = "low_battery"
ROLE_TEMPERATURE_STRESS = "temperature_stress"
ROLE_HUMIDITY_STRESS = "humidity_stress"
ROLE_SOIL_TEMPERATURE_STRESS = "soil_temperature_stress"
ROLE_CO2_STRESS = "co2_stress"
ROLE_CONDUCTIVITY_STRESS = "conductivity_stress"

# Automations read the snooze and the winter state from the live state. Most
# plants are never snoozed and have no winter values, so recording these
# attributes with every state would only grow the history.
SNOOZE_ATTRIBUTES = frozenset(
    {"snoozed", "snoozed_until", "winter_values", "winter_reason"}
)


class SmartPlantsBinarySensorEntity(SmartPlantsEntity, BinarySensorEntity):
    """
    Base for every Smart Plants binary sensor role.

    Every binary sensor reports whether the plant's alerts are snoozed. The
    state itself never changes with a snooze; automations check the
    ``snoozed`` attribute to stay quiet.
    """

    PLATFORM = PLATFORM
    _unrecorded_attributes = SNOOZE_ATTRIBUTES
    # Problem sensors report whether winter values apply; care reminders
    # don't depend on thresholds.
    _reports_winter = True

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        plant = self._manager.snapshot.plants.get(self._plant_id)
        snoozed_until = (
            None if plant is None else plant.active_snoozed_until(dt_util.utcnow())
        )
        attributes = {
            **self._alert_attributes(),
            "snoozed": snoozed_until is not None,
            "snoozed_until": snoozed_until,
        }
        if (
            self._reports_winter
            and plant is not None
            and plant.winter_thresholds is not None
        ):
            # Only plants with winter values carry these, so every other
            # plant's attributes stay as they were.
            reason = winter_reason(plant, dt_util.now().date())
            attributes["winter_values"] = reason is not None
            attributes["winter_reason"] = reason
        return attributes

    def _alert_attributes(self) -> dict[str, Any]:
        """Return the attributes of this sensor's own alert."""
        return {}


class _MoistureBinaryBase(SmartPlantsBinarySensorEntity):
    """Common wiring to the plant's MoistureController."""

    _computed_gated: bool = True
    # Only the current state matters, so the history leaves it out.
    _unrecorded_attributes = SNOOZE_ATTRIBUTES | {"resting_until", "last_watered_by"}

    def __init__(self, manager: SmartPlantsManager, plant_id: str, role: str) -> None:
        super().__init__(manager, plant_id, role, role)
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @staticmethod
    def _resting(until: datetime | None) -> dict[str, Any]:
        """Return until when this alert stays off; nothing while it doesn't rest."""
        return {} if until is None else {"resting_until": until.isoformat()}

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return False
        if not self._computed_gated:
            return True
        return bool(controller.current_evaluation.computed_available)


class _NeedsWaterBinary(_MoistureBinaryBase):
    _attr_translation_key = ROLE_NEEDS_WATER
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_NEEDS_WATER)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available:
            return None
        return bool(result.needs_water)

    def _alert_attributes(self) -> dict[str, Any]:
        # When the plant was last watered (an ISO timestamp, or None), so an
        # automation or a dashboard card can tell how long ago that was.
        plant = self._manager.snapshot.plants.get(self._plant_id)
        if plant is None:
            return {}
        controller = self._manager.get_moisture_controller(self._plant_id)
        last_watered, by_irrigation = self._manager.water.last_watered(plant)
        return {
            "last_watered": last_watered,
            **({"last_watered_by": "irrigation"} if by_irrigation else {}),
            **self._resting(controller and controller.needs_water_rest_until),
        }


class _TooWetBinary(_MoistureBinaryBase):
    _attr_translation_key = ROLE_TOO_WET
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_TOO_WET)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available:
            return None
        return bool(result.too_wet)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_moisture_controller(self._plant_id)
        return self._resting(controller and controller.too_wet_rest_until)


class _SensorStaleBinary(_MoistureBinaryBase):
    _attr_translation_key = ROLE_SENSOR_STALE
    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    # It reports on the assigned sensors, not on the plant itself.
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _computed_gated = False
    # The dashboard card reads the photo id from the current state only. Its
    # history is of no use, so the recorder leaves it out.
    _unrecorded_attributes = SNOOZE_ATTRIBUTES | {"photo_id"}

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_SENSOR_STALE)
        # role -> (controller, unsubscribe) while attached; ``None`` detached.
        self._inputs: dict[str, tuple[Any, Callable[[], None]]] | None = None
        self._written_problems: (
            tuple[dict[str, str], dict[str, str], str | None] | None
        ) = None

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return False
        return bool(controller.current_evaluation.sensor_stale)

    def _attach_controller_listener(self) -> None:
        super()._attach_controller_listener()
        if self._inputs is None:
            self._inputs = {}
        self._sync_input_listeners()

    def _sync_input_listeners(self) -> None:
        """Listen to every other role's controller; one appears with its role."""
        inputs = self._inputs
        if inputs is None:
            return
        for role in STRESS_ROLE_ORDER:
            controller = self._manager.get_role_controller(self._plant_id, role)
            current = inputs.get(role)
            if current is not None and current[0] is controller:
                continue
            if current is not None:
                current[1]()
                del inputs[role]
            if controller is not None:
                inputs[role] = (controller, controller.add_listener(self._on_input))

    def _detach_controller_listener(self) -> None:
        super()._detach_controller_listener()
        for _controller, unsubscribe in (self._inputs or {}).values():
            unsubscribe()
        self._inputs = None

    def _on_input(self) -> None:
        # Other roles update often; write only when their problems change.
        if self._problems() != self._written_problems:
            self.async_write_ha_state()

    def _problems(self) -> tuple[dict[str, str], dict[str, str], str | None]:
        """Return the input problems and the stress problems of the other roles."""
        evaluations = {}
        for role in STRESS_ROLE_ORDER:
            controller = self._manager.get_role_controller(self._plant_id, role)
            if controller is not None:
                evaluations[role] = controller.current_evaluation
        return (
            {problem.role: problem.kind for problem in input_problems(evaluations)},
            {problem.role: problem.kind for problem in stress_problems(evaluations)},
            getattr(evaluations.get("water_presence"), "value", None),
        )

    def _alert_attributes(self) -> dict[str, Any]:
        # How many moisture sensors are assigned. This sensor stays available
        # while the plant is active, so a dashboard card can tell a plant
        # without moisture sensors from one whose sensor stopped reporting.
        # The id of the plant photo, or None without one, so a dashboard card
        # only requests a photo that exists. A new photo gets a new id, which
        # the card also uses to keep the image in the browser cache.
        # The other assigned sensors that give no usable value, and the other
        # readings whose problem sensor is on, by role, as the plant status
        # counts them. The card shows the same status from these even when a
        # problem sensor is disabled. They name roles and problem kinds only,
        # never the assigned sensors.
        plant = self._manager.snapshot.plants.get(self._plant_id)
        if plant is None:
            return {}
        self._written_problems = self._problems()
        inputs, stresses, water = self._written_problems
        # The card can show the contact without a new entity or a source ID.
        return {
            **({"water_presence": water} if water is not None else {}),
            "sources": len(plant.moisture.sources),
            "photo_id": None if plant.image is None else plant.image.id,
            "input_problems": inputs,
            "stress_problems": stresses,
        }


class _LowLightBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_LOW_LIGHT
    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    # The sample count moves with every new light sample during the day. It is
    # a diagnostic value, so the recorder leaves it out of the stored
    # attributes. A new count still writes the state, and the recorder still
    # adds a states row for that write.
    _unrecorded_attributes = SNOOZE_ATTRIBUTES | {"sample_count"}

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_LOW_LIGHT, ROLE_LOW_LIGHT)
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "illuminance")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "illuminance")
        if controller is None:
            return False
        return bool(controller.current_evaluation.low_light.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "illuminance")
        if controller is None:
            return None
        result = controller.current_evaluation.low_light
        if not result.available:
            return None
        return bool(result.low_light)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "illuminance")
        if controller is None:
            return {}
        result = controller.current_evaluation.low_light
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "sample_count": result.sample_count,
            "target_lux": result.target_lux,
            "clear_lux": result.clear_lux,
        }


class _LowBatteryBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_LOW_BATTERY
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_LOW_BATTERY, ROLE_LOW_BATTERY)
        self._unsub_controller: Any = None

    _attr_entity_category = EntityCategory.DIAGNOSTIC

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "battery")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "battery")
        if controller is None:
            return False
        return bool(controller.current_evaluation.low_battery.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "battery")
        if controller is None:
            return None
        result = controller.current_evaluation.low_battery
        if not result.available:
            return None
        return bool(result.low_battery)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "battery")
        if controller is None:
            return {}
        result = controller.current_evaluation.low_battery
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "threshold_percent": result.threshold_percent,
            "clear_percent": result.clear_percent,
        }


class _TemperatureStressBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_TEMPERATURE_STRESS
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(
            manager,
            plant_id,
            ROLE_TEMPERATURE_STRESS,
            ROLE_TEMPERATURE_STRESS,
        )
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "temperature")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "temperature")
        if controller is None:
            return False
        return bool(controller.current_evaluation.temperature_stress.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "temperature")
        if controller is None:
            return None
        result = controller.current_evaluation.temperature_stress
        if not result.available:
            return None
        return bool(result.temperature_stress)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "temperature")
        if controller is None:
            return {}
        result = controller.current_evaluation.temperature_stress
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "cold_threshold_celsius": result.cold_threshold_celsius,
            "cold_clear_celsius": result.cold_clear_celsius,
            "hot_threshold_celsius": result.hot_threshold_celsius,
            "hot_clear_celsius": result.hot_clear_celsius,
        }


class _HumidityStressBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_HUMIDITY_STRESS
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(
            manager,
            plant_id,
            ROLE_HUMIDITY_STRESS,
            ROLE_HUMIDITY_STRESS,
        )
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "humidity")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "humidity")
        if controller is None:
            return False
        return bool(controller.current_evaluation.humidity_stress.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "humidity")
        if controller is None:
            return None
        result = controller.current_evaluation.humidity_stress
        if not result.available:
            return None
        return bool(result.humidity_stress)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "humidity")
        if controller is None:
            return {}
        result = controller.current_evaluation.humidity_stress
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "dry_threshold_percent": result.dry_threshold_percent,
            "dry_clear_percent": result.dry_clear_percent,
            "damp_threshold_percent": result.damp_threshold_percent,
            "damp_clear_percent": result.damp_clear_percent,
        }


class _SoilTemperatureStressBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_SOIL_TEMPERATURE_STRESS
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(
            manager,
            plant_id,
            ROLE_SOIL_TEMPERATURE_STRESS,
            ROLE_SOIL_TEMPERATURE_STRESS,
        )
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(
            self._plant_id, "soil_temperature"
        )
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(
            self._plant_id, "soil_temperature"
        )
        if controller is None:
            return False
        return bool(controller.current_evaluation.soil_temperature_stress.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(
            self._plant_id, "soil_temperature"
        )
        if controller is None:
            return None
        result = controller.current_evaluation.soil_temperature_stress
        if not result.available:
            return None
        return bool(result.soil_temperature_stress)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(
            self._plant_id, "soil_temperature"
        )
        if controller is None:
            return {}
        result = controller.current_evaluation.soil_temperature_stress
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "cold_threshold_celsius": result.cold_threshold_celsius,
            "cold_clear_celsius": result.cold_clear_celsius,
            "hot_threshold_celsius": result.hot_threshold_celsius,
            "hot_clear_celsius": result.hot_clear_celsius,
        }


class _Co2StressBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_CO2_STRESS
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_CO2_STRESS, ROLE_CO2_STRESS)
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "co2")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "co2")
        if controller is None:
            return False
        return bool(controller.current_evaluation.co2_stress.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "co2")
        if controller is None:
            return None
        result = controller.current_evaluation.co2_stress
        if not result.available:
            return None
        return bool(result.co2_stress)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "co2")
        if controller is None:
            return {}
        result = controller.current_evaluation.co2_stress
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "threshold_ppm": result.threshold_ppm,
            "clear_ppm": result.clear_ppm,
        }


class _ConductivityStressBinary(SmartPlantsBinarySensorEntity):
    _attr_translation_key = ROLE_CONDUCTIVITY_STRESS
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(
            manager,
            plant_id,
            ROLE_CONDUCTIVITY_STRESS,
            ROLE_CONDUCTIVITY_STRESS,
        )
        self._unsub_controller: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listener()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listener()
        await super().async_will_remove_from_hass()

    def _attach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            return
        controller = self._manager.get_role_controller(self._plant_id, "conductivity")
        if controller is None:
            return
        self._unsub_controller = controller.add_listener(self._on_evaluation)

    def _detach_controller_listener(self) -> None:
        if self._unsub_controller is not None:
            self._unsub_controller()
            self._unsub_controller = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listener()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listener()

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_role_controller(self._plant_id, "conductivity")
        if controller is None:
            return False
        return bool(controller.current_evaluation.conductivity_stress.available)

    @property
    def is_on(self) -> bool | None:
        controller = self._manager.get_role_controller(self._plant_id, "conductivity")
        if controller is None:
            return None
        result = controller.current_evaluation.conductivity_stress
        if not result.available:
            return None
        return bool(result.conductivity_stress)

    def _alert_attributes(self) -> dict[str, Any]:
        controller = self._manager.get_role_controller(self._plant_id, "conductivity")
        if controller is None:
            return {}
        result = controller.current_evaluation.conductivity_stress
        return {
            "confidence": result.confidence,
            "reason": result.reason,
            "low_threshold_micro_siemens_per_cm": (
                result.low_threshold_micro_siemens_per_cm
            ),
            "low_clear_micro_siemens_per_cm": (result.low_clear_micro_siemens_per_cm),
            "high_threshold_micro_siemens_per_cm": (
                result.high_threshold_micro_siemens_per_cm
            ),
            "high_clear_micro_siemens_per_cm": (result.high_clear_micro_siemens_per_cm),
        }


def _iso_timestamp(value: datetime | None) -> str | None:
    return None if value is None else value.isoformat()


class _CareTaskDueBinary(SmartPlantsBinarySensorEntity):
    """On while one care task is due or overdue."""

    _reports_winter = False

    # The live reading changes with every sensor update, and a forecast
    # task's coverage with every forecast fetch; keep them out of the
    # recorder so history does not grow with each value.
    # Home Assistant takes each class's own set, so it repeats the snooze ones.
    _unrecorded_attributes = SNOOZE_ATTRIBUTES | {
        "reading",
        "forecast",
        "forecast_until",
    }

    def __init__(
        self, manager: SmartPlantsManager, plant_id: str, task: CareTask
    ) -> None:
        super().__init__(
            manager,
            plant_id,
            task_role(task.id, TASK_SUFFIX_DUE),
            task_translation_key(task.type),
        )
        self._task_id = task.id
        self._sync_name(task)

    def _task(self) -> tuple[PlantRecord, CareTask] | None:
        plant = self._manager.snapshot.plants.get(self._plant_id)
        if plant is None:
            return None
        task = plant.care_task(self._task_id)
        return None if task is None else (plant, task)

    def _sync_name(self, task: CareTask) -> None:
        # A task's own name replaces the translated name of its type.
        if task.name is not None:
            self._attr_name = task.name
        elif hasattr(self, "_attr_name"):
            del self._attr_name

    def _handle_manager_event(self, event: PlantEvent) -> None:
        current = self._task()
        if current is None:
            # The task is gone; the care lifecycle removes this entity.
            return
        self._sync_name(current[1])
        super()._handle_manager_event(event)

    @property
    def available(self) -> bool:
        return super().available and self._task() is not None

    @property
    def is_on(self) -> bool | None:
        current = self._task()
        if current is None:
            return None
        return compute_task_state(self._manager, *current).is_due

    def _alert_attributes(self) -> dict[str, Any]:
        current = self._task()
        if current is None:
            return {}
        task = current[1]
        state = compute_task_state(self._manager, *current)
        last_done = last_done_date(task)
        attributes: dict[str, Any] = {
            "status": state.status,
            "next_due": None if state.next_due is None else state.next_due.isoformat(),
            "last_done": None if last_done is None else last_done.isoformat(),
            "task_type": task.type,
        }
        info = reading_task_info(self._manager, task)
        if info is not None:
            schedule = cast("ReadingSchedule", task.schedule)
            attributes.update(
                reading=info.shown_reading,
                unit=schedule.unit,
                condition=schedule.condition,
                value=schedule.value,
                reset_value=schedule.effective_reset_value,
                source=schedule.source.label,
                due_since=_iso_timestamp(info.due_since),
                due_at=_iso_timestamp(info.state.due_at),
            )
            if (forecast := schedule.source.forecast) is not None:
                attributes.update(
                    forecast=forecast.reading,
                    forecast_until=_iso_timestamp(info.forecast_until),
                )
        return attributes


class _CareDueBinary(SmartPlantsBinarySensorEntity):
    """On while any of the plant's care tasks is due or overdue."""

    _reports_winter = False

    _attr_translation_key = ROLE_CARE_DUE

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_CARE_DUE, ROLE_CARE_DUE)

    def _plant(self) -> PlantRecord | None:
        return self._manager.snapshot.plants.get(self._plant_id)

    def _handle_manager_event(self, event: PlantEvent) -> None:
        plant = self._plant()
        if plant is not None and not plant.care_tasks:
            # The last task is gone; the care lifecycle removes this entity.
            return
        super()._handle_manager_event(event)

    def _due_tasks(self, plant: PlantRecord) -> list[CareTask]:
        return [
            task
            for task in plant.care_tasks
            if compute_task_state(self._manager, plant, task).is_due
        ]

    @property
    def available(self) -> bool:
        plant = self._plant()
        return super().available and plant is not None and bool(plant.care_tasks)

    @property
    def is_on(self) -> bool | None:
        plant = self._plant()
        if plant is None or not plant.care_tasks:
            return None
        return bool(self._due_tasks(plant))

    def _alert_attributes(self) -> dict[str, Any]:
        plant = self._plant()
        if plant is None:
            return {}
        platform_data = getattr(self, "platform_data", None)
        translations = (
            None if platform_data is None else platform_data.platform_translations
        )
        return {
            "due_tasks": [
                translated_task_name(task, translations)
                for task in self._due_tasks(plant)
            ],
            "resting": is_resting_today(plant),
        }


def _factory_needs_water(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _NeedsWaterBinary(manager, plant.id)


def _factory_too_wet(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _TooWetBinary(manager, plant.id)


def _factory_sensor_stale(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _SensorStaleBinary(manager, plant.id)


def _factory_low_light(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _LowLightBinary(manager, plant.id)


def _factory_low_battery(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _LowBatteryBinary(manager, plant.id)


def _factory_temperature_stress(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _TemperatureStressBinary(manager, plant.id)


def _factory_humidity_stress(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _HumidityStressBinary(manager, plant.id)


def _factory_soil_temperature_stress(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _SoilTemperatureStressBinary(manager, plant.id)


def _factory_co2_stress(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _Co2StressBinary(manager, plant.id)


def _factory_conductivity_stress(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _ConductivityStressBinary(manager, plant.id)


def _factory_role(
    manager: SmartPlantsManager,
    plant: PlantRecord,
    _definition: RoleDefinition,
    entity: EntityRole,
) -> SmartPlantsEntity:
    factories: dict[str, EntityFactory] = {
        "needs_water": _factory_needs_water,
        "too_wet": _factory_too_wet,
        "sensor_stale": _factory_sensor_stale,
        "low_light": _factory_low_light,
        "low_battery": _factory_low_battery,
        "temperature_stress": _factory_temperature_stress,
        "humidity_stress": _factory_humidity_stress,
        "soil_temperature_stress": _factory_soil_temperature_stress,
        "co2_stress": _factory_co2_stress,
        "conductivity_stress": _factory_conductivity_stress,
    }
    return factories[entity.result_attribute or ""](manager, plant)


def _factory_care_task_due(
    manager: SmartPlantsManager, plant: PlantRecord, task: CareTask
) -> SmartPlantsEntity:
    return _CareTaskDueBinary(manager, plant.id, task)


def _factory_care_due(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _CareDueBinary(manager, plant.id)


ROLE_FACTORIES = entity_factories(PLATFORM)


class AllPlantsBinarySensor(BinarySensorEntity):
    """
    On while any plant needs attention, the default of ``needs_attention``.

    A plant needs attention when it needs water, has a problem or has a care
    task due. Snoozed and paused plants are left out. The state follows the
    plant binary sensors' states, so it agrees with the plant report.
    """

    _attr_has_entity_name = True
    _attr_translation_key = "all_plants"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    _attr_unique_id = ALL_PLANTS_UNIQUE_ID
    _attr_should_poll = False

    def __init__(self) -> None:
        self.entity_id = ALL_PLANTS_SUGGESTED_ENTITY_ID

    async def async_added_to_hass(self) -> None:
        self._attr_is_on = self._needs_attention()
        self.async_on_remove(
            self.hass.bus.async_listen(
                EVENT_STATE_CHANGED,
                self._handle_change,
                event_filter=self._is_plant_state_change,
            )
        )
        # A removed entity can leave the registry before its state goes, and
        # hiding or showing an entity changes whether it counts without a new
        # state.
        self.async_on_remove(
            self.hass.bus.async_listen(
                er.EVENT_ENTITY_REGISTRY_UPDATED,
                self._handle_change,
                event_filter=_is_removal_or_visibility_change,
            )
        )

    @callback
    def _is_plant_state_change(self, event_data: EventStateChangedData) -> bool:
        # Only a plant binary sensor's state and its snooze decide whether a
        # plant needs attention. Other attribute updates, such as a reading
        # or a sample count, leave this sensor's result as it was.
        old_state = event_data["old_state"]
        new_state = event_data["new_state"]
        if (
            old_state is not None
            and new_state is not None
            and old_state.state == new_state.state
            and old_state.attributes.get(ATTR_SNOOZED)
            == new_state.attributes.get(ATTR_SNOOZED)
        ):
            return False
        entry = er.async_get(self.hass).async_get(event_data["entity_id"])
        return entry is not None and plant_binary_sensor_filter(entry)

    @callback
    def _handle_change(self, _event: Event[Any]) -> None:
        is_on = self._needs_attention()
        if is_on != self._attr_is_on:
            self._attr_is_on = is_on
            self.async_write_ha_state()

    def _needs_attention(self) -> bool:
        return bool(select_plants(collect_plants(self.hass, None)).plants)


@callback
def _is_removal_or_visibility_change(
    event_data: er.EventEntityRegistryUpdatedData,
) -> bool:
    if event_data["action"] == "remove":
        return True
    return event_data["action"] == "update" and "hidden_by" in event_data["changes"]


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    lifecycle = await async_setup_platform_lifecycle(
        hass,
        entry,
        async_add_entities,
        PLATFORM,
        ROLE_FACTORIES,
    )
    care = CareEntityLifecycle(
        hass,
        entry.runtime_data.manager,
        PLATFORM,
        {TASK_SUFFIX_DUE: _factory_care_task_due},
        {ROLE_CARE_DUE: _factory_care_due},
        async_add_entities,
    )
    lifecycle.async_on_unload(care.async_unload)
    await care.async_setup()
    async_add_entities([AllPlantsBinarySensor()])
