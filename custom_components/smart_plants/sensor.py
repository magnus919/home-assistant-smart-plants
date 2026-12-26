"""
Smart Plants ``sensor`` platform.

``ROLE_FACTORIES`` holds the moisture-role sensors:

* ``moisture`` — computed soil moisture percent.
* ``health_score`` — piecewise-linear moisture-only score (0..100).

Both entities become ``unavailable`` when the plant's moisture
evaluation cannot produce a valid computed percent; they never emit a
synthetic healthy value.

Each care task with a date schedule also gets a "next due" timestamp sensor,
and every care task a "last done" timestamp sensor, both managed by
``CareEntityLifecycle`` and disabled by default. Reading care tasks have no
due date and therefore no "next due" sensor.

Every plant has a "last watered" timestamp sensor, disabled by default. It
reads the newest watering in the care history. Every plant also has a
disabled-by-default "last care" timestamp sensor for its latest care event.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Final

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.const import (
    PERCENTAGE,
    EntityCategory,
    UnitOfConductivity,
    UnitOfTemperature,
)
from homeassistant.util import dt as dt_util

from .care import event_instant, latest_care_event
from .care_entities import (
    TASK_SUFFIX_LAST,
    TASK_SUFFIX_NEXT,
    CareEntityLifecycle,
    compute_task_state,
    last_done_timestamp,
    next_due_timestamp,
    task_role,
    task_translation_key,
)
from .co2_evaluator import CO2_PARTS_PER_MILLION
from .const import DOMAIN
from .entity import (
    EntityFactory,
    SmartPlantsEntity,
    async_setup_platform_lifecycle,
)
from .illuminance_evaluator import LIGHT_LUX
from .roles import EntityRole, RoleDefinition, entity_factories, require_role
from .winter import winter_config

if TYPE_CHECKING:
    import asyncio
    from collections.abc import Callable
    from datetime import datetime

    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant
    from homeassistant.helpers.entity_platform import (
        AddEntitiesCallback,
        EntityPlatform,
    )

    from .care import CareEvent
    from .events import PlantEvent
    from .health_evaluator import HealthEvaluation
    from .manager import SmartPlantsManager
    from .models import CareTask, PlantRecord


PLATFORM = "sensor"
# Entities read local state and never call a device, so updates need no limit.
PARALLEL_UPDATES = 0

ROLE_FACTORIES: dict[str, EntityFactory]

ROLE_MOISTURE = "moisture"
ROLE_HEALTH_SCORE = "health_score"
ROLE_TEMPERATURE = "temperature"
ROLE_HUMIDITY = "humidity"
ROLE_ILLUMINANCE = "illuminance"
ROLE_BATTERY = "battery"
ROLE_CONDUCTIVITY = "conductivity"
ROLE_SOIL_TEMPERATURE = "soil_temperature"
ROLE_CO2 = "co2"
ROLE_LAST_WATERED = "last_watered"
ROLE_LAST_CARE = "last_care"

# Names of care task sensors whose task has its own name. The translated
# pattern is used once the platform translations are loaded.
_NAMED_NEXT_DUE_KEY: Final = "care_task_named_next"
_NAMED_NEXT_DUE_DEFAULT: Final = "{task_name} next due"
_NAMED_LAST_DONE_KEY: Final = "care_task_named_last"
_NAMED_LAST_DONE_DEFAULT: Final = "{task_name} last done"


class SmartPlantsSensorEntity(SmartPlantsEntity, SensorEntity):
    """Base for every Smart Plants sensor role."""

    PLATFORM = PLATFORM


class _MoistureControlledSensor(SmartPlantsSensorEntity):
    """Sensor whose value comes from the plant's MoistureController."""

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

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return False
        return bool(controller.current_evaluation.computed_available)


class _MoistureSensor(_MoistureControlledSensor):
    _attr_translation_key = ROLE_MOISTURE
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_device_class = SensorDeviceClass.MOISTURE
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_MOISTURE)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_moisture_controller(self._plant_id)
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_percent is None:
            return None
        return float(result.computed_percent)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        # The effective thresholds, so dashboards and templates can show the
        # target band without enabling the threshold number entities.
        plant = self._manager.snapshot.plants.get(self._plant_id)
        if plant is None:
            return {}
        # While winter values apply these are the winter thresholds.
        config = winter_config(require_role(ROLE_MOISTURE), plant, dt_util.now().date())
        return {
            "min_threshold_percent": config.moisture_min,
            "target_threshold_percent": config.moisture_target,
            "max_threshold_percent": config.moisture_max,
        }


# Roles that feed the composite health score. Battery is excluded (device
# health, not plant health).
_HEALTH_ROLE_KEYS: tuple[str, ...] = (
    "moisture",
    "temperature",
    "humidity",
    "illuminance",
    "conductivity",
    "soil_temperature",
    "co2",
)


class _HealthScoreSensor(SmartPlantsSensorEntity):
    """Composite plant-health score across every configured role."""

    _attr_translation_key = ROLE_HEALTH_SCORE
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_HEALTH_SCORE, ROLE_HEALTH_SCORE)
        # role -> (controller, unsubscribe) while attached; ``None`` detached.
        self._controllers: dict[str, tuple[Any, Callable[[], None]]] | None = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._attach_controller_listeners()

    async def async_will_remove_from_hass(self) -> None:
        self._detach_controller_listeners()
        await super().async_will_remove_from_hass()

    def _attach_controller_listeners(self) -> None:
        if self._controllers is None:
            self._controllers = {}
        self._sync_controller_listeners()

    def _sync_controller_listeners(self) -> None:
        """Listen to every role's controller; one appears with its role."""
        listened = self._controllers
        if listened is None:
            return
        for role_key in _HEALTH_ROLE_KEYS:
            controller = self._manager.get_role_controller(self._plant_id, role_key)
            current = listened.get(role_key)
            if current is not None and current[0] is controller:
                continue
            if current is not None:
                current[1]()
                del listened[role_key]
            if controller is not None:
                listened[role_key] = (
                    controller,
                    controller.add_listener(self._on_evaluation),
                )

    def _detach_controller_listeners(self) -> None:
        for _controller, unsub in (self._controllers or {}).values():
            unsub()
        self._controllers = None

    def _on_evaluation(self) -> None:
        self.async_write_ha_state()

    def _on_plant_disabled(self) -> None:
        self._detach_controller_listeners()

    def _on_plant_reenabled(self) -> None:
        self._attach_controller_listeners()

    def _current_health(self) -> HealthEvaluation | None:
        from .health_evaluator import HealthInputs, evaluate  # noqa: PLC0415
        from .manager import SmartPlantsPlantNotFoundError  # noqa: PLC0415

        try:
            plant = self._manager.get_plant(self._plant_id)
        except SmartPlantsPlantNotFoundError:
            return None
        snapshots: dict[str, Any] = {}
        for role_key in _HEALTH_ROLE_KEYS:
            controller = self._manager.get_role_controller(self._plant_id, role_key)
            snapshots[role_key] = (
                controller.current_evaluation if controller is not None else None
            )
        return evaluate(
            HealthInputs(
                plant=plant,
                moisture=snapshots["moisture"],
                temperature=snapshots["temperature"],
                humidity=snapshots["humidity"],
                illuminance=snapshots["illuminance"],
                conductivity=snapshots["conductivity"],
                soil_temperature=snapshots["soil_temperature"],
                co2=snapshots["co2"],
            )
        )

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        health = self._current_health()
        if health is None:
            return False
        return bool(health.available)

    @property
    def native_value(self) -> int | None:
        health = self._current_health()
        if health is None:
            return None
        return health.health_score

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        health = self._current_health()
        if health is None:
            return {}
        return {
            "confidence": health.confidence,
            "confidence_label": health.confidence_label,
            "contributors": list(health.contributors),
            "configured": list(health.configured),
        }


class _TemperatureSensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_TEMPERATURE, ROLE_TEMPERATURE)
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
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_role_controller(self._plant_id, "temperature")
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_celsius is None:
            return None
        return float(result.computed_celsius)


class _HumiditySensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_HUMIDITY
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_device_class = SensorDeviceClass.HUMIDITY
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_HUMIDITY, ROLE_HUMIDITY)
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
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_role_controller(self._plant_id, "humidity")
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_percent is None:
            return None
        return float(result.computed_percent)


class _IlluminanceSensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_ILLUMINANCE
    _attr_native_unit_of_measurement = LIGHT_LUX
    _attr_device_class = SensorDeviceClass.ILLUMINANCE
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_ILLUMINANCE, ROLE_ILLUMINANCE)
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
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_role_controller(self._plant_id, "illuminance")
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_lux is None:
            return None
        return float(result.computed_lux)


class _BatterySensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_BATTERY
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_device_class = SensorDeviceClass.BATTERY
    _attr_suggested_display_precision = 0
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_BATTERY, ROLE_BATTERY)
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
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> int | None:
        controller = self._manager.get_role_controller(self._plant_id, "battery")
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_percent is None:
            return None
        return int(result.computed_percent)


class _ConductivitySensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_CONDUCTIVITY
    # Home Assistant requires a unit it recognizes for device_class=CONDUCTIVITY;
    # emit the canonical HA constant (Greek mu) rather than a raw local spelling.
    _attr_native_unit_of_measurement = UnitOfConductivity.MICROSIEMENS_PER_CM
    _attr_device_class = SensorDeviceClass.CONDUCTIVITY
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_CONDUCTIVITY, ROLE_CONDUCTIVITY)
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
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_role_controller(self._plant_id, "conductivity")
        if controller is None:
            return None
        result = controller.current_evaluation
        if (
            not result.computed_available
            or result.computed_micro_siemens_per_cm is None
        ):
            return None
        return float(result.computed_micro_siemens_per_cm)


class _SoilTemperatureSensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_SOIL_TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_suggested_display_precision = 1
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(
            manager, plant_id, ROLE_SOIL_TEMPERATURE, ROLE_SOIL_TEMPERATURE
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
            self._plant_id, ROLE_SOIL_TEMPERATURE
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
            self._plant_id, ROLE_SOIL_TEMPERATURE
        )
        if controller is None:
            return False
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> float | None:
        controller = self._manager.get_role_controller(
            self._plant_id, ROLE_SOIL_TEMPERATURE
        )
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_celsius is None:
            return None
        return float(result.computed_celsius)


class _Co2Sensor(SmartPlantsSensorEntity):
    _attr_translation_key = ROLE_CO2
    _attr_native_unit_of_measurement = CO2_PARTS_PER_MILLION
    _attr_device_class = SensorDeviceClass.CO2
    _attr_suggested_display_precision = 0
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_CO2, ROLE_CO2)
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
        controller = self._manager.get_role_controller(self._plant_id, ROLE_CO2)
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
        controller = self._manager.get_role_controller(self._plant_id, ROLE_CO2)
        if controller is None:
            return False
        return bool(controller.current_evaluation.computed_available)

    @property
    def native_value(self) -> int | None:
        controller = self._manager.get_role_controller(self._plant_id, ROLE_CO2)
        if controller is None:
            return None
        result = controller.current_evaluation
        if not result.computed_available or result.computed_ppm is None:
            return None
        return int(result.computed_ppm)


class _LastWateredSensor(SmartPlantsSensorEntity):
    """When the plant was last watered, by hand or by irrigation."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_entity_registry_enabled_default = False

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_LAST_WATERED, ROLE_LAST_WATERED)
        self._unsub_water: Callable[[], None] | None = None
        self._written: tuple[str | None, bool] = (None, False)

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._written = self._last()
        self._unsub_water = self._manager.water.add_listener(self._on_water)

    async def async_will_remove_from_hass(self) -> None:
        if self._unsub_water is not None:
            self._unsub_water()
            self._unsub_water = None
        await super().async_will_remove_from_hass()

    def _on_water(self) -> None:
        # Most changes of the log are other plants' or rain.
        if (last := self._last()) != self._written:
            self._written = last
            self.async_write_ha_state()

    def _last(self) -> tuple[str | None, bool]:
        plant = self._manager.snapshot.plants.get(self._plant_id)
        if plant is None:
            return None, False
        return self._manager.water.last_watered(plant)

    @property
    def native_value(self) -> datetime | None:
        last, _by_irrigation = self._last()
        return None if last is None else dt_util.parse_datetime(last)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        _last, by_irrigation = self._last()
        return {"watered_by": "irrigation"} if by_irrigation else None


class _LastCareSensor(SmartPlantsSensorEntity):
    """When the plant last received care, from its care history."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_entity_registry_enabled_default = False

    def __init__(self, manager: SmartPlantsManager, plant_id: str) -> None:
        super().__init__(manager, plant_id, ROLE_LAST_CARE, ROLE_LAST_CARE)
        self._care_events: tuple[CareEvent, ...] = ()
        self._latest_care_event: CareEvent | None = None

    def _latest_event(self) -> CareEvent | None:
        plant = self._manager.snapshot.plants.get(self._plant_id)
        events = plant.care_events if plant is not None else ()
        if events is not self._care_events:
            self._latest_care_event = latest_care_event(events)
            self._care_events = events
        return self._latest_care_event

    @property
    def native_value(self) -> datetime | None:
        event = self._latest_event()
        return event_instant(event) if event is not None else None

    @property
    def extra_state_attributes(self) -> dict[str, str] | None:
        event = self._latest_event()
        return {"care_type": event.kind, "event_id": event.id} if event else None


class _CareTaskSensor(SmartPlantsSensorEntity):
    """A timestamp sensor of one care task, named after the task."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_entity_registry_enabled_default = False
    _suffix: str
    _named_key: str
    _named_default: str

    def __init__(
        self, manager: SmartPlantsManager, plant_id: str, task: CareTask
    ) -> None:
        super().__init__(
            manager,
            plant_id,
            task_role(task.id, self._suffix),
            f"{task_translation_key(task.type)}_{self._suffix}",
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
        if task.name is None:
            if hasattr(self, "_attr_name"):
                del self._attr_name
            return
        platform_data = getattr(self, "platform_data", None)
        pattern = None
        if platform_data is not None:
            pattern = platform_data.platform_translations.get(
                f"component.{DOMAIN}.entity.{PLATFORM}.{self._named_key}.name"
            )
        self._attr_name = (pattern or self._named_default).replace(
            "{task_name}", task.name
        )

    def add_to_platform_start(
        self,
        hass: HomeAssistant,
        platform: EntityPlatform,
        parallel_updates: asyncio.Semaphore | None,
    ) -> None:
        super().add_to_platform_start(hass, platform, parallel_updates)
        # Translations become available here, before the entity id and the
        # registry name are derived from the entity name.
        current = self._task()
        if current is not None:
            self._sync_name(current[1])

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


class _CareTaskNextDueSensor(_CareTaskSensor):
    """Local midnight of the day a care task is next due."""

    _suffix = TASK_SUFFIX_NEXT
    _named_key = _NAMED_NEXT_DUE_KEY
    _named_default = _NAMED_NEXT_DUE_DEFAULT

    @property
    def native_value(self) -> datetime | None:
        current = self._task()
        if current is None:
            return None
        return next_due_timestamp(compute_task_state(self._manager, *current).next_due)


class _CareTaskLastDoneSensor(_CareTaskSensor):
    """When a care task was last done."""

    _suffix = TASK_SUFFIX_LAST
    _named_key = _NAMED_LAST_DONE_KEY
    _named_default = _NAMED_LAST_DONE_DEFAULT

    @property
    def native_value(self) -> datetime | None:
        current = self._task()
        if current is None:
            return None
        return last_done_timestamp(current[1])


def _factory_moisture(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _MoistureSensor(manager, plant.id)


def _factory_health_score(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _HealthScoreSensor(manager, plant.id)


def _factory_temperature(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _TemperatureSensor(manager, plant.id)


def _factory_humidity(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _HumiditySensor(manager, plant.id)


def _factory_illuminance(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _IlluminanceSensor(manager, plant.id)


def _factory_battery(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _BatterySensor(manager, plant.id)


def _factory_conductivity(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _ConductivitySensor(manager, plant.id)


def _factory_soil_temperature(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _SoilTemperatureSensor(manager, plant.id)


def _factory_co2(manager: SmartPlantsManager, plant: PlantRecord) -> SmartPlantsEntity:
    return _Co2Sensor(manager, plant.id)


def _factory_last_watered(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _LastWateredSensor(manager, plant.id)


def _factory_last_care(
    manager: SmartPlantsManager, plant: PlantRecord
) -> SmartPlantsEntity:
    return _LastCareSensor(manager, plant.id)


def _factory_role(
    manager: SmartPlantsManager,
    plant: PlantRecord,
    _definition: RoleDefinition,
    entity: EntityRole,
) -> SmartPlantsEntity:
    factories: dict[str, EntityFactory] = {
        "computed_percent": _factory_moisture,
        "health_score": _factory_health_score,
        "computed_celsius": _factory_temperature,
        "computed_humidity_percent": _factory_humidity,
        "computed_lux": _factory_illuminance,
        "computed_battery_percent": _factory_battery,
        "computed_conductivity": _factory_conductivity,
        "computed_soil_temperature_celsius": _factory_soil_temperature,
        "computed_co2_ppm": _factory_co2,
        "last_watered": _factory_last_watered,
        "last_care": _factory_last_care,
    }
    return factories[entity.result_attribute or ""](manager, plant)


# Materialized from the registry after this module's implementation factories
# exist. Tests may extend the table to exercise the shared entity lifecycle.
ROLE_FACTORIES = entity_factories(PLATFORM)


def _factory_care_task_next(
    manager: SmartPlantsManager, plant: PlantRecord, task: CareTask
) -> SmartPlantsEntity:
    return _CareTaskNextDueSensor(manager, plant.id, task)


def _factory_care_task_last(
    manager: SmartPlantsManager, plant: PlantRecord, task: CareTask
) -> SmartPlantsEntity:
    return _CareTaskLastDoneSensor(manager, plant.id, task)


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
        {
            TASK_SUFFIX_NEXT: _factory_care_task_next,
            TASK_SUFFIX_LAST: _factory_care_task_last,
        },
        {},
        async_add_entities,
    )
    lifecycle.async_on_unload(care.async_unload)
    await care.async_setup()
