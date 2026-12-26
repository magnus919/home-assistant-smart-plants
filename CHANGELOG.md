# Changelog

All notable changes to Smart Plants are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Each plant has an optional **Last care** sensor showing when it last received care,
  with the kind of care and the entry ID as attributes. It is disabled by default.
- Plants can share a binary moisture sensor in a tray or pond. Choose an expected
  state or set a wet or dry reminder.
- The admin action `smart_plants.get_care_history` returns a plant’s care events and their origin.
- The admin action `smart_plants.get_care_plan` returns all care tasks, schedules and due dates.
- **Shed or garage** as a placement.
- **Rain:** choose a rain sensor under **⋮** > **Rain and irrigation** on the overview. A preview shows the rain of
  the last 7 days first. The care history of the plants it reaches then shows rainy days with
  their amount, and rain is no longer mistaken for a watering. When Smart Plants can't tell, it
  asks. *Too wet* waits 24 hours after rain. Without a rain sensor nothing changes.
- **Irrigation:** add a valve, switch or running sensor and its plants on the same page. Runs show
  in the care history with their length and the soil moisture, count as *Last watered*, and are no
  longer mistaken for a watering. *Needs water* waits until 2 hours after the first run of a day;
  an alert that is on stays on. Smart Plants never switches anything. Without an irrigation nothing
  changes.
- **Soil got wet** on that page lists what Smart Plants couldn't explain in the last 7 days.
- The care timeline has filters for rain and irrigation, both off at first.
- *Needs water* and *Too wet* have the attribute `resting_until` while they stay off because the
  soil just got wet.

### Changed

- **Placement and water** is a card of its own on a plant's **Settings** tab, instead of fields
  under **More details**. Its changes are saved right away.
- **Does rain reach it?** replaces the rain exposure, for plants on a balcony or patio and
  outdoors. *Covered outdoor* now shows as **Outdoors** with the answer **No, covered**. Stored
  values stay as they are until you change them.
- **Detect waterings** is one switch that shows what applies. By default it is on wherever no
  rain arrives, now also in winter quarters and under a roof outdoors. For the plants you already
  have, detection stays on or off as it was.
- The chips above a plant's **Care history** only show the types of entries the plant has.
- The placement *dormant storage* is called **Winter quarters** in English.
- Care that an automation logs with `smart_plants.log_care` or a button entity now has the
  `provenance` `automation`. It stays `action` when a person used them, also through a script.
  Existing entries don't change.
- The WebSocket API only accepts known values for a placement. A plant that already has another
  value keeps it.

### Fixed

- A watering you log takes the place of only one detected watering, the closest one, not of two.
- A watering you log at the same moment as Smart Plants detects it is no longer logged twice.
- On a plant's **Settings** tab, the text buttons of the **Plant** card and **Reset to defaults**
  line up with the texts and fields around them.

## [0.22.0] - 2026-12-24

### Added

- **Care timeline** in the overview's menu shows the care of all plants, retired ones included,
  filtered by plant, kind of care and photos. At first it leaves out waterings without a photo;
  the filter adds them. A button in the header opens it once a care entry has a photo.

### Changed

- A plant's care timeline shows larger photos, all photos of an entry together on one card in the
  photo's colors. On a wide screen the entries of a year stand side by side.

### Fixed

- The panel shows and takes temperatures in Home Assistant's unit, also in °F: air and soil
  readings, history, species ranges, thresholds, winter values and care tasks. Saving an
  unchanged value keeps it exactly.
- A yearly care task with a long range of months, such as January to December, no longer skips a
  year: a Done or **Skip this time** near the end of one range doesn't count for the next one too.
- Logging a watering that takes the place of one Smart Plants detected keeps the note you had
  added to the detected one, unless the new entry has its own note.
- The *Retired* and *Restored* notes in the care history show the local date. Shortly after
  midnight they could show the day before.
- In the 24 hours after a watering, when *Needs water* and *Too wet* stay off, the panel and the
  dashboard card no longer say that soil moisture outside its target is in range. They show the
  reading in a neutral color and say when it is checked again.
- Retiring or deleting a plant no longer shows for a moment that the plant wasn't found.
- Invalid soil moisture targets show the error at the field to correct, in plain words, and the
  field gets focus. The other thresholds also mark the field to correct and move focus to it.
- **Saved** appears as a short message at the bottom, as after **Watered**, instead of a bar at
  the top that was out of view or moved the page.
- Adding photos to a care entry, or editing it without changing its time, keeps the stored time
  with its seconds and time zone. The entry could move to another day before.
- Photos load and upload again after the panel was open in a background tab for a long time,
  instead of failing because the sign-in had expired.
- Back in the browser and Android's back gesture close the open care form, photo review, crop
  editor or photo viewer, and on a phone the care timeline's filter, instead of leaving the page.
  Unsaved text and photos are only dropped after a question, and a running upload goes on.
- **Photo removed**, and errors such as a photo that can't be removed or a lost connection, show
  inside the photo viewer while it is open. They were hidden behind it.

## [0.21.0] - 2026-12-22

### Added

- Photos on care entries: add up to 4 photos to any care entry with **Add photo** in the care
  form or **Add photos** in the entry's menu. Thumbnails appear in the care history, in Recent
  care and on the retired plant's page, and open a full-screen viewer with **Download** and
  **Remove photo**. Plants without photos look as before, apart from the **Add photo** tile in
  the care form.
  Photos can be cropped and turned before the entry is saved: on a phone, picked photos open
  full screen first, with a crop button; on a computer, a crop button shows on the photo.
- Care timeline: the **With photos** chip in a plant's care history shows its entries as a
  timeline by month and day, with larger photos and the plant's age on each day. The photo viewer
  then pages through all of the timeline's photos, with a strip of thumbnails. Retired plants
  with photos get the same chip and a read-only timeline. Plants without photos look as before.

### Changed

- The care form opens over the page instead of inside the Care tab: as a sheet from the bottom
  on a phone and as a dialog on a computer, with the save button always in view. It asks before
  dropping changes, can't be closed while an entry or its photos are being saved, and closes
  after saving with the new entry highlighted in the care history. **Add photo** is a tile in
  the row of photos.
- The care history shows the 10 newest entries, with **Show older** for more.
- Without a care plan, a **Plan** chip in the care history's status line leads to the care plan
  card below it. The line itself is shorter, for example *Watered 3× · last Dec 6*.
- The care form no longer explains under a watering that care entries never operate irrigation;
  the care documentation covers it.
- **Saved.** at the top of the page goes away after a few seconds.
- Shorter, plainer texts across the panel and setup.
- The Italian translation is complete again: the panel and setup no longer show English texts
  for the new and shortened ones.
- Some details are no longer shown in the panel: the value in effect in the threshold editors,
  the device class, unit and registry line under each assigned sensor, the info icon next to
  the placement, and the hint on supported photo formats.
- The care form uses shorter labels, photo messages and errors. Its save button says **Log care**
  like the button that opens it, and a form for a care task no longer repeats the task under its
  title.
- Storage moves to a new format with photos on care entries. Existing data is migrated
  automatically on the first start, and earlier versions cannot read the migrated data. To roll
  back, restore `.storage/smart_plants.inventory.backup`; see
  [Roll back to an earlier version](docs/installation.md#roll-back-to-an-earlier-version).
  Don't delete the integration to roll back; that also deletes this backup copy.

### Fixed

- A damaged `.storage/smart_plants.photo_meta` file no longer raises a critical storage repair
  in Home Assistant. Smart Plants logs a warning and computes the photo placeholders again.
- Icons sit in the middle of their buttons, chips and circles again; they were a few pixels too low.
- In Chrome and Edge, pressing Escape several times no longer hides the care task, rest period or
  winter values editor while it saves.

## [0.20.0] - 2026-11-29

### Added

- Winter values: a plant kept cool, dry and dark over winter can get its own thresholds for
  temperature, soil temperature, soil moisture, light, fertilizer level and air humidity. They
  replace the normal ones during the plant's rest period or while its placement is dormant
  storage, so an oleander in a 5 °C garage no longer reports *Too cold* or *Soil temperature
  stress* all winter. Add them with **Add winter values** under **Settings > Other targets**.
  The editor starts from the current values and suggests winter values, such as the lowest
  temperature the species survives. While they apply, the plant page says so, why and until
  when, and lists what changes. Plants without winter values don't change.
- A species from OpenPlantBook now also sets when *Temperature stress* and *Humidity stress* turn
  on. Its preferred temperature range and air humidity range become the triggers, and the clear
  values keep the built-in gap. Values you entered still win. When the species values don't fit
  them, the reading keeps the built-in values and the species is still applied. **Edit
  thresholds** marks a species value as *Species default*, and the species preview lists the
  imported ranges and says when one won't be used. Saving manual species details keeps these
  values as your own. Readings a plant already had keep the built-in values until you refresh
  its species.
- **Log waterings from the soil moisture sensor.** When a plant's soil moisture rises by 15
  points or more within an hour, Smart Plants logs a watering at that time, unless one was
  logged in the 6 hours before. A sensor that only reports changes, or repeats the same value,
  counts with its last reading from the past 24 hours. The entry's `provenance` is `sensor`.
  Waterings nobody logged by hand now count for *Last watered* and the 24-hour grace. By default
  the plant's **Placement** decides: on indoors and in a greenhouse, off elsewhere, where rain
  raises the soil moisture too. **Settings** > **More details** sets it per plant. Existing
  plants start with it off. The care history marks these entries, a watering logged within 6
  hours replaces the detected one, also from the card, the **Watered** button and the
  `smart_plants.log_care` action, and a change of the sensors behind the value doesn't count as
  a watering.
- An info icon below **Placement**, in the add-plant wizard and under **Settings** > **More
  details**, explains what the placement changes.

### Changed

- Error logs and the bug report form give more detail. For most panel commands, an unexpected
  error now logs its type and where in Smart Plants it was raised, still without what you
  entered; before, the log only named the command. When the stored data can't be loaded, the
  log names the storage version on disk and the supported one. The bug report form and
  [Troubleshooting](docs/troubleshooting.md#report-a-bug) explain where to find the
  diagnostics, the debug log and browser console errors.
- The plant list and plant pages load smaller copies of the photos, only when they come into
  view, and show a blurred preview in the photo's colours while a photo loads. Large plant
  lists open faster and use less data on phones. The dashboard card also loads the smaller
  copy. The copies live in `.cache/smart_plants/`, which Home Assistant backups leave out;
  Smart Plants makes them again when they're missing.
- The add-plant wizard asks for the **Placement** in its first step instead of in the collapsed
  details of its review step.
- A logged watering now also keeps *Too wet* off for 24 hours, as it already did for *Needs
  water*. Right after a watering the sensor reads the fresh water, often far above the
  maximum, so every watering turned *Too wet* on for hours and the plant showed as a problem.
  Soil that is still above the maximum after the 24 hours turns *Too wet* on as before.
- Storage moves to a new format with winter values, watering detection and the species'
  temperature and air humidity ranges. Existing data is migrated automatically on the first
  start, and earlier versions cannot read the migrated data. To roll back, restore
  `.storage/smart_plants.inventory.backup`; see
  [Roll back to an earlier version](docs/installation.md#roll-back-to-an-earlier-version).
  Don't delete the integration to roll back; that also deletes this backup copy.

### Fixed

- Phone photos now upload behind the NGINX add-on and other reverse proxies with a 1 MB limit:
  the browser reduces every plant photo to under 1 MB first, also on an iPhone or iPad. A photo
  the browser's image decoder refuses is opened another way, and one over 64 megapixels is
  refused before the phone runs out of memory opening it. A proxy that still refuses a photo, a
  photo that can't be made small enough and a full or read-only Home Assistant disk each get
  their own message instead of *Something went wrong*.
- Plant photos with a transparent background keep it instead of being stored on black. Only a
  photo that Safari, or any browser on an iPhone or iPad, has to make smaller gets a white
  background, since these browsers can only make JPEG. A 16-bit grayscale PNG is no longer
  stored white, and a photo whose file type the device doesn't report, or reports as
  `image/jpg`, is accepted when it is a JPEG, PNG or WebP. The same goes for a `.heic` photo
  reported as `application/octet-stream`.
- A photo chosen while its plant changed in the background, for example by a detected watering,
  is no longer dropped or refused as changed elsewhere; it is uploaded to the latest plant. A
  change to other details in the meantime, such as a new name, is still shown for review, and
  the new photo isn't listed as a change made elsewhere.
- The panel now lets the browser cache plant photos, so the plant list, the plant page and
  **Retired plants** no longer download every photo again each time they open.
- The `photo_id` attribute of *Sensor stale* is no longer stored in history.
- On a phone, opening **Several sensors for one reading** or **Troubleshooting** on the Sensors
  tab no longer lays the section's content over the next card. The section now grows to fit its
  content.
- The overview tiles and the plant count use the singular for one plant: *1 Problem* and
  *1 of 1 plant* instead of *1 Problems* and *1 of 1 plants*, in English, German and Italian.
  The tile for all plants reads **Plants**.
- Smart Plants no longer logs deprecation warnings for its device lookups, which Home Assistant
  2026.9 and 2026.10 started to report. The report for all plants, `smart_plants.log_care` on a
  plant device and archiving a plant used device registry calls that stop working in Home
  Assistant 2027.8 to 2027.10.
- Smart Plants starts after an update even when converting the stored data takes it a little
  over the 8 MiB storage limit. Before, setup failed for a store that was just under the limit.
  Until the file is back under the limit, changes that would make it larger say the storage is
  full, while deleting care entries, notes or plants works.
- `smart_plants.snooze` with *All plants* skips a plant that is paused while the action runs,
  instead of failing for all plants.
- Restoring a retired plant no longer accepts a name that another plant has, also when that
  plant took it while the dialog was open. The dialog then offers a free name.
- `smart_plants.get_report` recognizes the *All plants* entity when the target gives its
  registry ID instead of its entity ID.

## [0.19.0] - 2026-11-21

### Added

- Italian translation of the panel, the dashboard card, setup, entity names, repairs, actions,
  triggers and conditions. The plant report (`smart_plants.get_report`) is also available in
  Italian. The Italian panel writes days as *g*, for example *7 g* for the battery's
  **Not updating after**.
- HEIC photos from an iPhone can be added in Safari on macOS. The browser converts them before
  the upload, so Smart Plants still stores WebP. Other desktop browsers can't read HEIC and now
  say so instead of rejecting the file as the wrong type. On an iPhone or iPad the file picker
  still doesn't offer HEIC, so iOS keeps converting photos to JPEG.

### Changed

- **Not updating after** now defaults to 24 hours for every reading and to 7 days for the
  battery, instead of 6 hours. Home Assistant's MQTT integration, which Zigbee2MQTT sensors also
  use, doesn't write a sensor's state again while its value stays the same, unless
  `force_update` is set on the entity, so Smart Plants saw no new report. A plant whose working
  soil moisture sensor sat in a pot that barely dries showed *Sensor stale* and
  *No recent data*, and a steady battery level made the *Battery* sensor unavailable. On update,
  a reading still set to the old default of exactly 6 hours moves to its new default; any other
  value you set stays. In return, a sensor that stops reporting now counts as not updating after
  a day instead of 6 hours, and a light sensor can take until the second morning. Set a shorter
  **Not updating after** for a plant's reading if you want to know sooner. Sensors and health
  and Troubleshooting now explain this and name MQTT and Zigbee2MQTT.
- A plant's sensor summary shows a **Not updating after** of several whole days in days, for
  example *7 d* instead of *168 h*.
- `smart_plants.log_care` accepts a plant's own entities as target, as `smart_plants.snooze`
  does. An entity such as *Needs water* logs care for its plant and needs a care type, like the
  plant's device. A care task's entities mark the task as done: besides the task itself, that
  now includes its *Next due*, *Last done* and *Done* entities, which the action editor now
  offers as targets too. When a target is wrong, the error now says what to choose instead.
- Large plant collections cost much less. Snoozing or changing many plants at once checks each
  changed plant's reading care tasks once, instead of every task of every plant for each changed
  plant (with 200 plants, 200 checks instead of 40,000). The panel's plant list, read every 30
  seconds, no longer carries each plant's care history, which the plant page reads on its own
  (1.75 MB down to 0.56 MB with 200 plants that each have 20 waterings). Smart Plants now
  watches the entity registry once instead of once per plant sensor role, and starts the
  monitoring of an optional reading only once you assign it a sensor. States, attributes and
  automations behave as before.
- *Sensor stale* is now a diagnostic entity, like *Low battery*. The device page lists it under
  *Diagnostic*, and dashboards that Home Assistant builds on its own leave it out. Smart Plants'
  own triggers and conditions still include it when they target the plant's device or area;
  Home Assistant's own device and area targets skip diagnostic entities, so choose the entity
  itself there. If you hid, renamed or disabled it, that stays. See
  [Binary sensors](docs/entities.md#binary-sensors).
- The setup and options forms call the switch **Use OpenPlantBook** instead of **Enable direct
  OpenPlantBook provider**, and explain each field below it. The errors that tell you to turn
  OpenPlantBook off name that switch, in Italian and German too.
- German texts address you with "du" throughout and say "Automatisierung", as Home Assistant
  does. Some error messages of actions and repairs used "Sie" and "Automation". The German
  description of `smart_plants.log_care` now says that a logged watering turns *Braucht Wasser*
  off for 24 hours.
- The panel's address for a plant, `/smart-plants/plant/<plant ID>`, is now in
  [Getting started](docs/getting-started.md#use-the-plant-page).
- Storage moves to a new format with the new **Not updating after** defaults. Existing data is
  migrated automatically on the first start, and earlier versions cannot read the migrated
  data. To roll back, restore `.storage/smart_plants.inventory.backup`, which also brings back
  the old 6-hour **Not updating after** values.

### Fixed

- The panel overview no longer downloads a plant photo that failed again on every refresh
  every 30 seconds. It now tries again a few times, waiting longer each time, and after five
  attempts only once the connection to Home Assistant comes back or the plant gets a new photo.
- Logging care or snoozing a paused plant now says the plant is paused and to resume
  monitoring, as the panel calls it, instead of "disabled" and "Enable it".
- When Smart Plants fails to start, Home Assistant shows the reason in your language, for
  example when the stored plants can't be loaded.
- The dashboard card shows the plant's photo again after a failed download, for example during
  a restart. It used to keep the plant icon until the page was reloaded. It now tries again on a
  later update, waiting longer after each failure, and again when the connection comes back.
- Smart Plants no longer changes Pillow's image size limit for the whole Home Assistant
  process, which other integrations that open images share. Photo uploads above 64 megapixels
  are still refused, with the same error.
- A JPEG with a Multi-Picture extension, which some phones, 3D cameras and photo editors
  write, is no longer refused as the wrong type when it is within 2048 × 2048 pixels and 5 MiB.
  Smart Plants stores its first picture.
- A portrait phone photo that is already within 2048 × 2048 pixels and 5 MiB is no longer
  stored on its side. Smart Plants now turns the pixels upright from the photo's orientation
  before it drops the metadata.
- A hidden problem or care task sensor no longer turns on *All plants*, *Plants need attention*
  or the plant report while the triggers and the other conditions leave it out. Hidden entities
  now count everywhere only when you pick the entity itself, and hiding or showing one updates
  *All plants* right away. Disabled entities never count.
- A forecast care task no longer misses a frost or heat reminder when the hourly forecast stops
  before the end of the look-ahead and has one more entry after it, or has a gap. Smart Plants
  then uses a coarser forecast that covers the look-ahead, as it already did when the hourly
  forecast simply ended early. Daily and twice daily forecasts at local times still count as
  covering the days when the clocks change.
- Saving a care task a second time after the editor reported a change made somewhere else no
  longer undoes that other change in a field you didn't touch, for example new instructions.
  The editor now shows the other change in those fields and saves only your own edits.
- Saving the rest period no longer resets the schedule of a task that was changed in another
  browser or by an action while the editor was open, and leaves alone a task added meanwhile.
  Only the tasks whose **Off during rest** setting you switched are changed.
- Leaving the Smart Plants panel stops it from reading every automation's configuration to find
  notifications, and a newer search replaces an older one instead of running alongside it.
- The History card on a phone no longer jumps when the chart finishes loading. Its placeholder
  now wraps the legend and the drying rate the same way the chart does, in any font.
- The panel reads much less while it is open: every 30 seconds it reads only the plants and
  their status, not the whole entity, device and area registries and every state, which it now
  takes from Home Assistant's change events. A tab in the background reads nothing until it is
  shown again.
- The forecast hint in the task editor now says that the forecast is fetched at the forecast
  refresh interval from the integration options and when the weather entity changes, instead of
  always every 30 minutes.
- An emoji or other character outside the Basic Multilingual Plane in a note, plant name, tag,
  task name or instructions no longer makes the plant disappear from the panel. The panel now
  counts characters the same way as Home Assistant, so a 500-character note with an emoji is
  valid everywhere, and its text fields no longer stop early when you type emoji. If the panel
  ever can't read a plant's data, it says so instead of hiding the plant or reporting it as
  deleted.
- **Undo** after **Snooze all plants…** or **Resume all** no longer overwrites a snooze that was
  changed in the meantime, for example extended in another browser. That plant keeps its newer
  snooze, and the notice says so.
- *Low light* turns on, or becomes unavailable, as soon as a bright reading is more than two
  hours old, even when the light sensor doesn't report again. Before, it could stay off for
  hours on an old bright reading.
- A light sensor with a **Not updating after** window of 10 hours or more that stops reporting
  is no longer hidden from 08:00 on the morning after a silent day, so it shows as not reporting
  as soon as its window has passed. Before, the morning exemption covered the whole day, every
  day, so the plant could stay *Healthy* for days.
  Shorter windows behave as before.
- The dashboard card no longer shows a plant as *Healthy* while one of its readings is out of
  range and that reading's problem sensor, such as *Temperature stress*, is disabled. The card
  now shows the same problem as the panel. *Sensor stale* has a new `stress_problems`
  attribute for this. If *Sensor stale* is disabled too, the card shows *No recent data* for
  that reading instead of *Healthy*.
- A plant with sensors but none for soil moisture no longer stays under **Sensor issues** with
  *No moisture sensor*. Soil moisture is optional: such a plant now gets its status from its
  other readings, for example *Healthy* or *Too cold*. *No sensors* now means that no sensor
  is assigned, or only a battery sensor, since a battery level alone says nothing about the
  plant.
- A plant's device no longer moves back to an earlier area after a restart. This happened when
  Home Assistant could not finish saving one area change and you then picked another area.
- When Smart Plants can't save a change made in the panel, the panel now says why: storage is
  full (delete old care log entries or notes), too many unfinished changes wait (restart Home
  Assistant), or the save failed (check the log). Before, it showed "Something went wrong".
  Actions, buttons and number entities now also ask for a restart when too many unfinished
  changes wait, instead of only saying the save failed.
- The option **Preserve inventory when the integration is removed** now warns that, while it is
  off, deleting the integration deletes all plants, their care history and photos for good. See
  [Remove Smart Plants](docs/installation.md#remove-smart-plants).

## [0.18.0] - 2026-11-12

### Added

- Retire a plant that died or that you gave away: **⋮ > Retire plant…** in the plant's top card,
  **Retire** under **Manage**, or **Retire instead** in the delete dialog. Its device and
  entities are removed and its sensors are free at once; its photo, species, dates, sensors and
  care history are kept. Afterwards you can start a new plant with the same sensors. Retired
  plants are listed under **Retired plants** in the overview, a header button and a **⋮** entry
  that appear only once a plant is retired, at `/smart-plants/retired`. From there you can restore a plant or delete
  it for good. A dashboard card of a retired plant says so. See
  [Retired plants](docs/getting-started.md#retired-plants).

### Changed

- The plant page's own actions (**Snooze alerts…**, **Open device**, **Download diagnostics**,
  **Pause monitoring**, **Retire plant…** and **Delete plant**) moved from the top bar's **⋮**
  menu to a **⋮** button in the plant's top card, next to **Watered** and **Log care**. The top
  bar's **⋮** menu on a plant page now has **Add plant**, **Notifications**, **Integration
  options** and **Documentation**, like on the overview.
- Storage moves to a new format that can hold retired plants. Existing data is migrated
  automatically on the first start, and earlier versions cannot read the migrated data. To roll
  back, restore `.storage/smart_plants.inventory.backup`.

### Fixed

- A change that was cancelled while Smart Plants was still updating the entities of several
  plants no longer stalls every later change. The update finishes for all plants, and later
  changes reach entities and automations as before. The same holds when an automation that
  changed a plant is restarted or turned off while its change is being passed on.
- A snooze ends on time even when Home Assistant cannot save that moment. The alerts'
  `snoozed` attribute and the plant report treat the plant as no longer snoozed at the end time,
  and Smart Plants keeps trying to save the ended snooze, first after 30 seconds and then less
  often, up to once an hour. A snooze you set in the meantime is kept.

## [0.17.0] - 2026-11-06

### Added

- Notifications have their own page in the panel, at `/smart-plants/notifications`. It lists
  your notifications with a switch, their plants, when they last sent a message and **Edit**,
  and **Add notification** opens the setup. Open it with **⋮ > Notifications**. Without
  notifications, the page explains what they do. See
  [Notifications](docs/notifications.md#your-notifications).
- Once you have a notification, a bell with a check mark in the panel header opens the
  **Notifications** page. The bell shows no number, so it doesn't look like unread messages;
  the **⋮** menus show how many you have next to **Notifications**, and a plant's
  **Automations** card marks those automations with a bell. Without notifications nothing new
  appears.
- Each notification on the **Notifications** page says which plants it is for.
- The screen that confirms a new plant has a **Set up notifications** button.
- A [translation guide](docs/development/translations.md) explains how to add a language to the
  integration and the panel. The panel picks plural forms with the language's CLDR rules, so
  catalogs can add forms such as `_few` and `_many`.
- Optional entities for logging and showing care: a *Watered* button and a *Last watered*
  sensor for every plant, and a *Done* button and a *Last done* sensor for every care task. All
  of them are disabled by default, so nothing changes until you enable one on the device page.
  See [Entities](docs/entities.md#buttons).

### Changed

- Smart Plants has a new icon: a sprout with a star on a green tile. It replaces the old
  image on the integrations page, the device pages and in HACS, and reads on light and dark
  themes. The sidebar shows a matching sprout with a star instead of the standard sprout.
- The **⋮** menus group their items: notifications and snooze, then the device and
  diagnostics items, then pause and delete. Snooze has an alarm clock icon.
- **Set up notifications** stays in a plant's **Automations** card after the plant has
  automations.
- The documentation is shorter and checked against the current code. Install steps cover the
  Marketplace in Home Assistant 2026.11, care has its own [Care](docs/care.md) page, and the
  local testing guide moved into [CONTRIBUTING.md](CONTRIBUTING.md).
- The panel no longer jumps while it loads. The overview shows placeholder cards until the
  status of your plants is there, instead of cards that say "0 Needs water" and then grow.
  The **History** chart and the care history keep their space while they load, and switching
  the chart's range keeps the previous chart, dimmed, until the new one is there. A dashboard
  card holds its place until it has loaded. New content fades in briefly, never on the
  regular refresh, and not at all when your device asks for reduced motion.

## [0.16.0] - 2026-11-04

### Added

- A **Smart Plants plant card** for dashboards shows one plant with its status, soil moisture
  bar, readings, last watering and a **Watered** button. Users who aren't administrators can
  use it too, and every user sees the plant photo. Pick it in the card picker; it loads only when a card is on screen. See
  [Dashboard card](docs/dashboard-card.md).
- The *Soil moisture* sensor has the attributes `min_threshold_percent`,
  `target_threshold_percent` and `max_threshold_percent` with the moisture thresholds in
  effect, *Needs water* has `last_watered` with the time of the last watering,
  and *Sensor stale* has `sources` with the number of soil moisture sensors assigned and
  `photo_id` with the ID of the plant's photo. See
  [Entities](docs/entities.md#sensors).
- The panel opens a plant from a link such as `/smart-plants/plant/<plant_id>`. The dashboard
  card's plant name links there for administrators.
- A **Pest control** care type records a pest treatment, with the pest and the product used,
  for example aphids treated with soapy water. It is also a `kind` of the
  `smart_plants.log_care` action. See [Log care](docs/getting-started.md#log-care).
- A pinned value on any **History** chart offers **Log care at this time**, which opens the
  care form at that time for any care type. On the soil moisture chart it is **Log other
  care**, next to **Log watering at this time**. See [History](docs/getting-started.md#history).
- `smart_plants.log_care` can return the care log entries it added, with their IDs, when you
  give it a response variable. See
  [Log care with actions](docs/automations.md#log-care-with-actions).
- On a phone, the panel has a menu button at the top left that opens the Home Assistant
  sidebar. Before, the only way out of the panel was the back gesture.
- A plant's **⋮** menu has **Notifications…**, which starts with that plant chosen. A plant
  with no automations also offers **Set up notifications** in its **Automations** card, and
  the wizard's last screen says where notifications are. See
  [Notifications](docs/notifications.md).
- The installation guide says which Home Assistant versions are supported, what a version
  number promises, how deprecations and fixes are handled, and how to roll back to an earlier
  version. See [Supported versions](docs/installation.md#supported-versions).
- Before Smart Plants converts its storage for a new version, it saves a copy of the old
  inventory as `.storage/smart_plants.inventory.backup`. To roll back an update, restore this
  file. See [Roll back to an earlier version](docs/installation.md#roll-back-to-an-earlier-version).

### Changed

- Storage moves to a new format that can hold pest control care. Existing data is migrated
  automatically on the first start, and earlier versions cannot read the migrated data. To roll
  back, restore `.storage/smart_plants.inventory.backup`.
- The **History** chart marks every kind of logged care, each in its own color, and the
  legend lists the kinds shown. Before, it marked only waterings on the soil moisture chart
  and fertilizing on the fertilizer level chart. Waterings still appear only on those two
  charts.
- A plant shows *No recent data* instead of *Healthy* when a temperature, humidity, light,
  conductivity, soil temperature or CO2 sensor is stale or gives no usable value. Before,
  only the soil moisture sensor counted. Battery sensors don't count. A light sensor doesn't
  count at night, nor in the morning until its staleness window has passed since 08:00, so a
  sensor that sat at 0 lx overnight has time to report. Such plants now also appear under the
  **Sensor issues** filter. The new `input_problems` attribute of *Sensor stale* names these
  sensors, and the dashboard card uses it. See
  [Staleness](docs/sensors-and-health.md#staleness).
- Low light keeps one light sample per minute, the brightest of that minute, and its
  `sample_count` attribute is no longer recorded in history.
- Every logged-in Home Assistant user can now view plant photos, so dashboard cards can show
  them to people who aren't administrators. Adding, replacing and removing photos stays
  admin-only.

### Removed

- The WebSocket commands `smart_plants/moisture/set_sources`, `set_primary`,
  `set_aggregation`, `set_stale_after` and `set_thresholds`. The panel configures soil
  moisture through the `smart_plants/roles/*` commands, which cover every role.

### Fixed

- **Undo** on the dashboard card removes exactly the watering it logged. Before, if that
  watering was already deleted and someone logged another, Undo removed the other one.
- Changing a moisture threshold number now reports a value out of order, a fractional value,
  a plant that changed or disappeared meanwhile, or a failed save with a translated message.
  Before, some of these showed a raw error or looked like a success.
- Actions report a failed save with a translated message instead of a raw error.
- A timeout or dropped connection while OpenPlantBook sends its answer is reported as a
  connection problem. Before, setup showed an unknown error.
- Setup no longer removes a sensor entity of a plant whose stored ID starts with
  the ID of another plant followed by `:care_task:`. Such IDs only come from older versions.
- A stress alert such as *Temperature stress* no longer turns off when the reading jumps
  straight from one extreme to the other, for example from too cold to too hot. It now
  reports the new direction. This applies to temperature, humidity, conductivity and soil
  temperature.
- *Low light* now counts a light sensor that keeps reporting the same value. Before, a
  steady dim reading could leave *Low light* unavailable all day.
- *Low light* updates reliably at 08:00 and 18:00. Before, the update could fail and the
  next one was then never scheduled.
- Editing a care task no longer overwrites changes made to its other fields in another browser
  while the editor was open. If both changed the same field, the editor says so before saving.
- A note longer than 120 characters can be saved again. Only short details such as the
  product or the plant part stop at 120; notes keep their 500 and 1,000 character limits.
- When the plant status or the care history can't be loaded, the plant page says so and offers
  **Try again**. Before, the readings looked like a plant without sensors and the care history
  kept saying it was loading.
- Turning a notification on or off in **Notifications…** now says when it failed and shows
  the automation's actual state again.
- Buttons that open another tab of the plant page, such as **Manage** or **Show all**, move the
  keyboard focus to that tab.
- The **Watered** button on the overview is announced as "Watered: plant name", so voice
  control finds it by the text it shows.
- The **Watered** button on the dashboard card is announced the same way. The month buttons in
  the yearly care task and rest period editors are announced by the short name they show, such
  as "Jan", with the full month name as their description. Screen readers and voice control
  now match the visible button text.
- The fertilizing care form shows one **Unit** field instead of two.
- Smart Plants keeps working on future Home Assistant releases that no longer include
  voluptuous. On Home Assistant 2026.9 and later it now validates its settings, actions,
  automation options and panel requests with probatio, which Home Assistant itself has used
  since 2026.9.
- The integration diagnostics no longer include the entity ID of the weather entity that a
  forecast care task watches. The troubleshooting guide promised that the file contains no
  entity IDs.
- Smart Plants refuses to add a plant beyond 1,000 plants with *Smart Plants manages at most
  1000 plants*. Before, the 1,001st plant was saved and Smart Plants then failed to start.
  Every save now runs the same checks as loading, so a save can no longer leave storage that
  stops Smart Plants from starting. When 1,000 unfinished changes are already waiting, a new
  change is refused with a message that asks you to restart Home Assistant.
- A photo upload or removal whose final save failed no longer comes back after a restart
  when a later photo change for the same plant succeeded. The newest photo change wins, and
  the file of the replaced upload is removed.
- Smart Plants no longer hangs at startup when two unfinished photo uploads for the same
  plant are waiting to be finished.
- A photo uploaded or another plant change saved while Smart Plants is still finishing
  unfinished changes at startup is no longer undone by that startup work.
- The *All plants* sensor no longer re-checks every plant when a plant sensor changes only
  an attribute it doesn't use, such as a reading or the light sample count.

## [0.15.0] - 2026-10-30

### Added

- The **Automations** card on a plant's **Overview** tab lists the automations that use the
  plant, with when each one last ran and whether it is off or unavailable. Select one to open
  it in Home Assistant's automation editor. Automations for all plants, such as the
  notifications you set up for all plants, have their own group. The list replaces the
  automation IDs in **Troubleshooting**. See
  [See which automations use a plant](docs/automations.md#see-which-automations-use-a-plant).

### Changed

- The German panel texts call Home Assistant's automation editor *Automatisierungseditor*
  everywhere, also in the care plan and the Notifications dialog.

### Fixed

- Plant reports for all plants, the *Plants need attention* condition and the *All plants*
  entity no longer fail when another integration, such as HomeKit Bridge, registers devices
  with longer identifiers. Reports failed with "too many values to unpack", and the *All
  plants* entity stayed unavailable. Area, floor and label targets that contain such a device
  work again too, and logging care for such a device reports that it is not a plant.
- The sensor pickers under **Sensors → Add sensor** and **Change** no longer offer Smart
  Plants' own sensors, even with **Show all sensors** turned on. Picking one, for example a
  plant's own *Light* sensor or another plant's *Soil moisture*, made a plant read its own or
  another plant's calculated value. Smart Plants now refuses them as new sources, also when
  you type the entity ID or choose a replacement in Repairs. A plant that already uses one
  keeps it until you replace it, and the **Sensors** tab marks it *Smart Plants sensor,
  replace it*. See [Supported roles](docs/sensors-and-health.md#supported-roles).

## [0.14.0] - 2026-10-29

### Added

- A **Forecast refresh interval** option (Settings → Devices & services → Smart Plants →
  Configure) sets how often forecast reading tasks fetch their weather forecast, from 15 to
  180 minutes. The default stays 30 minutes. See [Options](docs/installation.md#options).
- Clicking the **History** chart pins the value at that point. On the soil moisture chart a
  pinned value offers **Log watering at this time**, which opens the care form with a
  watering at that time, for a watering you forgot to log. See
  [History](docs/getting-started.md#history).
- The `smart_plants.snooze` and `smart_plants.unsnooze` actions accept the **All plants**
  entity as a target, so one action snoozes or resumes every active plant, for example from
  a vacation automation. Snoozing all plants keeps a later end a plant already has. See
  [Snooze every plant](docs/automations.md#snooze-every-plant).
- **Snooze all plants…** in the overview menu mutes every active plant's alerts in one step,
  for example before a vacation. The entry shows once you have at least two active plants.
  Plants already snoozed longer keep their end, the notice offers **Undo**, and **Resume all**
  ends every snooze. See [Going on vacation](docs/getting-started.md#going-on-vacation).

### Changed

- The **Winter protection** tile in **Add care task** says when the plant has no temperature
  sensor and Home Assistant has no weather forecast, so you know you will pick a sensor
  yourself.
- The optional photo in the add-plant wizard is a compact row with a small thumbnail and
  **Change** and **Remove** buttons instead of a large drop area.
- The sensor editors no longer save **Main sensor only** for a reading with several sensors
  and no main sensor, since that reading never has a value. **Add sensor** and **Change**
  show the **Main sensor** field for such a reading, and removing the main sensor of several
  asks you to use another sensor as the main sensor first. A plant whose soil moisture still
  has no main sensor shows *No main sensor* instead of *No recent data*. See
  [Multiple sensors per role](docs/sensors-and-health.md#multiple-sensors-per-role).

### Fixed

- A reading with a single sensor now always uses it as its main sensor. Before, adding the
  first sensor of a reading under **Sensors → Add sensor**, or replacing a plant's only
  sensor, left the reading without a main sensor. With **Main sensor only**, the default for
  soil moisture, light, fertilizer level and soil temperature, it then had no value although
  its sensor reported, and soil moisture showed *No recent data*. Smart Plants repairs plants
  saved like that when Home Assistant starts.
- The value read out below the **History** chart no longer disappears after a few seconds
  while you point at the chart; any Home Assistant state update used to clear it.
- A forecast reading task whose weather entity fails to return one forecast type (for
  example hourly) now tries the next type (twice daily, then daily) instead of showing no
  reading.
- A save that would make the plant storage larger than its 8 MiB limit is now refused
  instead of written. Before, many long care notes could push storage past the limit, and
  Smart Plants then failed to set up after the next restart. Actions such as
  `smart_plants.log_care` now fail with "Smart Plants storage is full". An action with
  several targets saves all of them or, if it fails, none.
- The actions that change plants (`smart_plants.log_care`, `skip_care_task`, `snooze` and
  `unsnooze`) now check that the calling user may control Smart Plants. Users in Home
  Assistant's read-only group get an *Unauthorized* error instead of changing the plant.
  Automations and ordinary users are not affected. See
  [Log care with actions](docs/automations.md#log-care-with-actions).
- A plant's status text no longer says a reading is below the minimum (or above the maximum)
  once the reading is back inside that limit. An alert turns off only at its clear value, a
  little inside the limit, so until then the text names that value, for example *Soil
  moisture 16%, alert turns off at 17%*. A reading exactly at a limit gets the same text. See
  [Problem indicators](docs/sensors-and-health.md#problem-indicators).

## [0.13.0] - 2026-10-28

### Added

- `smart_plants.get_report` has an optional `language` field for the title and message
  (`en` or `de`). Without it, the report still uses Home Assistant's language. See
  [Plant report](docs/automations.md#plant-report).

### Changed

- The overview leaves snoozed plants out of the tile counts and doesn't sort them first.
- The on/off control of each notification in **⋮ → Notifications…** now looks like a Home
  Assistant switch instead of a checkbox.

### Fixed

- A daily plant report set up in **Notifications…** now writes its title and message in the
  panel's language. Before, it used Home Assistant's system language, so the report could
  arrive in English inside a German automation. Automations made before this change keep the
  old behavior until you add `language` to the report action or set them up again.

## [0.12.0] - 2026-10-27

### Added

- Automation triggers and conditions for plants: *Plant needs water*, *Plant problem started*
  and *cleared*, *Care task became due*, and conditions such as *Plant is not snoozed* and
  *Plants need attention*. Pick plants, areas or labels, or *All plants*. Snoozed
  plants are skipped and remind you once the snooze ends. See
  [Automations](docs/automations.md#smart-plants-triggers-and-conditions).
- The `smart_plants.get_report` action returns which plants need attention, with a
  ready-to-send title and message in English or German. See
  [Plant report](docs/automations.md#plant-report).
- An *All plants* binary sensor. It's on while any plant needs water, has a problem or has a
  care task due, leaving out snoozed and paused plants. As the target of a Smart Plants
  trigger, condition or plant report it means every plant, so the automation editor no
  longer shows *No target set*. See [Entities](docs/entities.md#all-plants).
- **⋮ → Notifications…** on the plants overview sets up a daily plant report or a message when
  a plant needs water. You check and save it in Home Assistant's automation editor, and from
  then on it is a normal automation. See [Notifications](docs/notifications.md).

### Changed

- The plant page's Automations card points to the new triggers and to notifications.

## [0.11.0] - 2026-10-26

### Added

- Reading care tasks can watch a weather entity's forecast low or high temperature for the
  next 24 hours, 2 days or 3 days, for example to be reminded before a frost night. The
  **Reading** picker shows a **Weather forecast** group when Home Assistant has a weather entity
  with a forecast, and **Winter protection** starts on the forecast low for plants without a
  temperature sensor. The forecast is refreshed every 30 minutes. See
  [Getting started](docs/getting-started.md#frost-warning-from-the-forecast) and
  [Entities](docs/entities.md#forecast-readings).

### Changed

- Storage moves to a new format that can hold forecast reading tasks. Existing data is migrated
  automatically on the first start; earlier versions cannot read the migrated data.

## [0.10.0] - 2026-10-24

### Added

- Snooze a plant from the panel with **⋮ → Snooze alerts…**: 1 day, 3 days, 1 week, 2 weeks or
  until a picked day, each ending at the end of that day in Home Assistant's time zone. A snoozed
  plant shows a grey "Snoozed until …" chip in its header, with **Resume**, and on its overview
  card. See [Getting started](docs/getting-started.md#going-on-vacation).

### Changed

- A calmer panel for plants that use only the basics. On the **Care** tab, an unused care
  plan is one short line below the care history instead of a large card above it; the care
  history shows its filter chips only once it holds more than one kind of entry, and no
  summary while it is empty. The note that care records never operate irrigation moved into
  the **Log care** form for waterings. **About this plant** lists only the details you set, with
  **Add details** for the rest. The **Care due** tile shows only while a care task is due.
- On phones, the overview's summary tiles are one row of compact chips with icons, so the
  first plant stays near the top.
- The `snoozed` and `snoozed_until` attributes are no longer recorded in history.

### Fixed

- `smart_plants.snooze` called with neither a duration nor an end time now asks for one instead
  of saying "not both", and an action targeting an entity that is not from Smart Plants, such
  as `sun.sun`, now says so instead of reporting it as not found.

## [0.9.0] - 2026-10-24

### Added

- Reading care tasks in the panel: **When is it due?** has a third option, **Reading**, that
  makes a task due when one of the plant's sensors or another sensor is below or above a value,
  with an optional delay and a separate value for when it is due again. The new **Winter
  protection** task starts as one, and OpenPlantBook's minimum temperature is suggested as its
  value. See [Getting started](docs/getting-started.md#reading-tasks).
- Reading tasks have new `watching`, `waiting` and `no_reading` statuses and reading attributes
  on the task's binary sensor, and they are completed with `smart_plants.log_care` like other
  tasks. See [Entities](docs/entities.md#reading-tasks).
- Snooze a plant's alerts, for example during a vacation, with the new `smart_plants.snooze`
  action (for a duration or until a time, at most 366 days) and end it early with
  `smart_plants.unsnooze`. Entities keep their real states; every binary sensor of the plant
  gets `snoozed` and `snoozed_until` attributes for automation conditions, and the snooze ends
  by itself. See [Automations](docs/automations.md#snooze-alerts).

### Changed

- The care history filters, the watering summary and **Log care** now sit inside the **Care
  history** card, so they no longer look like part of the care plan.
- Storage moves to a new format that can hold reading care tasks; their current state is kept
  in a separate file. Existing data is migrated automatically on the first start; earlier
  versions cannot read the migrated data.

### Fixed

- On narrow phones, card headings such as "Pflegeplan" no longer break inside a word: the card's
  actions move below the heading instead. The overview tiles put their icon above the number on
  very small screens, so labels such as "Sensorprobleme" stay whole.

## [0.8.0] - 2026-10-22

### Added

- The panel shows a species' German common name from OpenPlantBook when it is shown in German,
  and the overview search also finds plants by their English and German common names. See
  [OpenPlantBook](docs/openplantbook.md).
- Care suggestions from OpenPlantBook: when adding a care task, the species' fertilizing and
  pruning notes appear as suggestions that create the task with the note as its instructions,
  and fertilizing, pruning and repotting tasks offer **Use as instructions** for the matching
  note. See [Getting started](docs/getting-started.md#care-plan).

### Changed

- Smart Plants is now in the HACS default store. The installation guide and README describe
  searching for it in HACS; adding it as a custom repository remains a fallback.
- Care task instructions can now hold up to 4,000 characters, enough for a full OpenPlantBook
  care note.

### Fixed

- An open plant page now picks up care changes made elsewhere, such as a task marked done by
  the `smart_plants.log_care` or `smart_plants.skip_care_task` action or from another browser,
  within a second instead of showing the task as due until the page is reloaded.

## [0.7.1] - 2026-10-21

### Fixed

- **Watered** no longer fails when the phone's or browser's clock runs slightly ahead of
  Home Assistant's. A care time up to five minutes ahead is saved as the current time, also
  for the `smart_plants.log_care` action; later times are still refused.
- Error messages for rejected input no longer mention photo limits unless a photo was
  uploaded. The photo rules now appear only for photo errors.

## [0.7.0] - 2026-10-20

### Added

- Care plan on the plant's **Care** tab: reminders for fertilizing, pruning, repotting, pest
  checks and your own tasks, repeating or once a year, with **Done**, **Skip this time** and
  **Undo**, and an **Automate…** sheet with the task's entities. See
  [Getting started](docs/getting-started.md#care-plan).
- Optional rest period per plant, set from the Care plan card: a row with the rest months and
  the current season, and repeating tasks that wait during rest. Due care tasks appear as
  chips in the plant header, as a line on overview cards, and in a new **Care due** tile that
  filters the overview. See [Getting started](docs/getting-started.md#rest-period).
- Two actions for automations and scripts: `smart_plants.log_care` logs care for one or more
  plants or marks care tasks as done, and `smart_plants.skip_care_task` skips a care task's
  current occurrence. Use them, for example, to log a watering when you scan an NFC tag or
  after your irrigation valve ran. See [Automations](docs/automations.md#log-care-with-actions).
- Care task entities: a *due* binary sensor for every care task, a *next due* timestamp
  sensor for every care task (disabled by default), and a *Care due* binary sensor per plant
  that is on while any of its tasks is due. They update just after midnight, when a task, the
  care history, or the rest period changes, and when the time zone changes. See
  [Entities](docs/entities.md#care-tasks).

### Changed

- Care entries that mark a care task as done keep their care type when edited, and entries of
  pest checks and custom tasks show the task's name. Their note and time can now be edited.
- A change made elsewhere that only affects care, such as a task marked as done by an
  automation, no longer pauses saving on the plant page.
- Every logged watering now keeps *Needs water* off for 24 hours, including waterings logged
  with the `smart_plants.log_care` action, exactly like the panel's **Watered** button.
- Plainer wording in the panel, in English and German: error messages, the notice shown when
  a plant was changed somewhere else, the threshold editor introductions and errors, the
  "no update for a while" reasons, and the **Show all sensors** option.
- A plant with sensors but no soil moisture sensor now shows *No moisture sensor*. *No
  sensors* is shown only when nothing is assigned.
- The **Main sensor** menu shows each sensor's name, followed by its entity ID.
- **Assigned sensors** shows when each sensor last reported, the same time used to decide
  whether it is not updating.
- The delete confirmation now says that the plant's care history is deleted too.
- Care history no longer stops at 256 entries. When it is full, the oldest watering entries
  are removed to make room (never the latest watering), then the oldest notes.
- Integration diagnostics also count care tasks per type and plants with a rest period. Task
  names and instructions are never included.
- Storage moves to a new format that can hold care tasks and a rest period for each plant.
  Existing data, including every care entry, is migrated automatically on the first start;
  earlier versions cannot read the migrated data.

### Fixed

- A plant whose acquired date was stored as a plain date (for example `2024-03-01`, possible
  through the websocket API or older data) no longer leaves the panel blank. The integration
  now stores such dates as midnight UTC, and the panel skips a single malformed plant record
  with a console warning instead of rejecting the whole plant list.

## [0.6.1] - 2026-10-06

### Changed

- The integration manifest no longer lists Pillow as a requirement. Home Assistant ships it
  already, and current Home Assistant validation rejects custom integrations that repeat core
  dependencies.

## [0.6.0] - 2026-09-30

### Added

- The plant page has a **History** card on the Overview tab: a chart of one reading over the
  last 24 hours, 7 days, 30 days or year, with the target range, logged waterings and, for
  soil moisture, how fast the value is dropping and roughly when it reaches the minimum.
  The data comes from Home Assistant's long-term statistics of the plant's own sensors, and
  **Open in Home Assistant** opens the sensor's native history dialog.

## [0.5.1] - 2026-09-29

### Added

- After an update, an open panel that is still running the previous version shows
  *Smart Plants was updated* with a **Reload** button, instead of silently staying on the old
  version until the page is reloaded.

### Changed

- Large photos, such as photos taken with a phone, are scaled down in the browser to
  2048 × 2048 pixels before upload instead of being rejected. Files up to 40 MiB are accepted.
- The OpenPlantBook species preview is shorter: it shows the species, the imported moisture
  targets and collapsible care notes. Provider details and the change list are under
  **Source details**.

### Fixed

- In the add-plant wizard, an area chosen in the area picker is no longer reported as
  missing (and shown by its ID) while the panel's area list could not be loaded.
- The species search field and the other fields in the wizard's collapsible sections no
  longer touch the section header.
- The panel no longer refuses every sensor and area when a single Home Assistant registry
  entry has an unexpected shape (for example a numeric unique ID left by an older
  integration). Such entries are skipped, and the remaining sensors and areas load normally.
- Clearer wording for the banner shown when sensors and areas cannot be loaded.

## [0.5.0] - 2026-09-29

### Changed

- New plant overview in the panel. Summary tiles (All plants, Needs water, Problems, Sensor
  issues) now filter the list, and a search field and a sort menu (needs attention first,
  name, group by area) replace the *Filter plants* form. Each card shows the plant's photo,
  one status with a colour, icon and short explanation, soil moisture against its target
  range, the values of all other assigned sensors, and when it was last watered.
- The overview loads the status of all plants with a single request instead of several
  requests per plant, and uses the same status as the plant's entities.
- New plant page. A header shows the photo, area, species, the status with every current
  reason and up to four key readings, with **Watered** and **Log care** buttons. The page has
  four tabs: Overview, Sensors, Care and Settings. Sensors are listed by their Home Assistant
  name instead of their entity ID, and the labels use plain words (for example *Needs water
  below*, *Ideal* and *Too wet above* for the soil moisture targets, *Several sensors for one
  reading*, and *Pause monitoring*).
- The former Diagnostics tab is now the collapsed **Troubleshooting** section of the Sensors
  tab. Thresholds of the other checks are edited in Settings under **Other targets**, and plant
  details, photo, species and deleting the plant moved to Settings.
- Shorter add-plant wizard with three steps: *Plant* (name, area and an optional photo that
  you can drop in), *Sensors* and *Review*. Species, watering targets, date acquired,
  placement, category and tags moved into optional sections of the review step. The moisture
  targets are labelled *Needs water below*, *Ideal* and *Too wet above*. After creating, a
  confirmation offers *Open plant*, *Back to plants* and *Add another plant*.
- The wizard uses Home Assistant's own area and sensor pickers, lists sensors by name with
  their current value, and suggests sensors from the chosen area. Every picked sensor, not
  only soil moisture, is saved together with the plant and becomes the main sensor for its
  reading, so values show up right away.

### Added

- **Watered** button on each plant card to log a watering in one tap, with **Undo**.
- On the plant page: a warning when the soil moisture sensor stops reporting, care filters by
  type, a menu per sensor to change, remove or make it the main sensor, links to the device
  and to a new automation for it, and **Download diagnostics** for bug reports (no plant name,
  notes, photo or credentials).

### Fixed

- The note in the care form said care records never change moisture alerts. It now says
  that logging a watering keeps *Needs water* off for 24 hours, which is what happens.

## [0.4.0] - 2026-09-28

### Changed

- The plant device's model is now the plant's species name (common name, or Latin name as a
  fallback), or *Plant* when no species is set, instead of *Manual Plant*. Existing devices
  pick up the new model the next time Home Assistant starts.
- The moisture minimum, target, and maximum number entities are now created disabled by
  default. Thresholds stay editable in the panel; enable the entities if you use them in
  automations or dashboards. Existing number entities keep their current enabled state.

## [0.3.1] - 2026-09-28

### Fixed

- A sensor that kept reporting the same value (for example a steady moisture reading, or 0 lx
  at night) was marked as stale after the stale-after window, because only value changes were
  counted. Staleness now follows the last time a sensor reported, even if the value was
  unchanged. A sensor that goes silent still becomes stale.

## [0.3.0] - 2026-09-27

### Added

- The sidebar panel is now available in German. It follows the language in your Home Assistant
  user profile and falls back to English for other languages. Numbers and dates in the panel
  use your profile's number and time format.

### Changed

- Advanced diagnostics shows each problem indicator's reason as readable text (for example
  "too hot") instead of its internal code (`hot_stress`).

### Fixed

- Creating a plant in an area whose ID differs from its name (for example "Living Room" or
  "Küche") created a duplicate area named after the ID and put the plant there. The plant is now
  assigned to the selected area. Duplicate areas created by earlier versions are not removed
  automatically; delete them under Settings > Areas.
- In the Advanced diagnostics section, each problem indicator's status no longer carries an
  `aria-label`, which ARIA does not allow on definition-list values and which screen readers
  announced inconsistently. Screen readers now read the indicator name followed by its visible
  status text.

## [0.2.0] - 2026-09-27

### Changed

- Smart Plants now requires Home Assistant 2026.8.0 or newer.

### Fixed

- Home Assistant 2026.9 and newer logged a deprecation warning about Smart Plants' device
  lookups, which would stop working in Home Assistant 2027.8. Plant devices are now looked up
  with the per-config-entry API.
- The diagnostics download counted only soil moisture sources as assigned sources. It now counts
  sources for every sensor role and adds a per-role breakdown.

## [0.1.1] - 2026-09-27

### Fixed

- Smart Plants failed to load on Home Assistant 2026.8 and newer because it required an exact
  Pillow version that conflicts with the one Home Assistant ships.

## [0.1.0] - 2026-09-27

First public release.

### Added

- Plants as long-lived Home Assistant devices with their own area, photo, and entities; sensors
  are replaceable inputs, so a plant keeps its history when hardware is swapped.
- Sidebar panel for creating, filtering, editing, disabling, and deleting plants.
- Sensor roles for soil moisture, temperature, humidity, illuminance, conductivity, soil
  temperature, CO2, and battery. The Sensors tab explains when a role's data cannot be edited.
- Composite health score and problem binary sensors (for example *Needs water*, *Too wet*,
  *Low light*, *Sensor stale*, and per-role stress) with editable thresholds.
- Care history for watering, fertilizing, pruning, repotting, and notes.
- Optional OpenPlantBook species search with a review step before suggested values are applied.
- Repairs issues when an assigned sensor disappears, and a diagnostics download for bug reports.
- English and German translations for the integration's entities, setup, and repairs. The
  sidebar panel is English-only.

[Unreleased]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.22.0...HEAD
[0.22.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.21.0...0.22.0
[0.21.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.20.0...0.21.0
[0.20.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.19.0...0.20.0
[0.19.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.18.0...0.19.0
[0.18.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.17.0...0.18.0
[0.17.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.16.0...0.17.0
[0.16.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.15.0...0.16.0
[0.15.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.14.0...0.15.0
[0.14.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.13.0...0.14.0
[0.13.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.12.0...0.13.0
[0.12.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.11.0...0.12.0
[0.11.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.10.0...0.11.0
[0.10.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.9.0...0.10.0
[0.9.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.8.0...0.9.0
[0.8.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.7.1...0.8.0
[0.7.1]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.7.0...0.7.1
[0.7.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.6.1...0.7.0
[0.6.1]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.6.0...0.6.1
[0.6.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.5.1...0.6.0
[0.5.1]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.5.0...0.5.1
[0.5.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.4.0...0.5.0
[0.4.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.3.1...0.4.0
[0.3.1]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.3.0...0.3.1
[0.3.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.2.0...0.3.0
[0.2.0]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.1.1...0.2.0
[0.1.1]: https://github.com/mikekuss/home-assistant-smart-plants/compare/0.1.0...0.1.1
[0.1.0]: https://github.com/mikekuss/home-assistant-smart-plants/releases/tag/0.1.0
