# Getting started

This page shows the Smart Plants panel and how to set up a plant. Set up the integration
first, see [Installation](installation.md).

## Open the panel

Select **Smart Plants** (sprout icon) in the sidebar. Only administrators see the panel. Other
users can use the [dashboard card](dashboard-card.md).

![Smart Plants panel overview](images/overview.png)

The overview has:

- **Tiles** that count and filter the plants: **Plants** (all of them), **Needs water**,
  **Problems** and **Sensor issues**, plus **Care due** while a care task is due. A tile with
  one plant uses the singular, such as *1 Problem*. Select a tile again to show all plants.
- **Search** by name, area, species, category or tag, and a **sort** menu: **Needs attention
  first**, **Name** or **Group by area**.
- **One card per plant** with its photo, status and reason, soil moisture bar, other readings,
  last watering and a **Watered** button. **Watered** logs a watering now and offers **Undo**.

Each plant shows one status, the most urgent first: *Needs water*, *Too wet*, a named problem
such as *Too little light*, *No recent data*, *No main sensor*, *No sensors*, then *Healthy*.
A paused plant shows *Paused*. A soil moisture sensor is optional: a plant with only other
sensors gets its status from those. *No sensors* means no sensor is assigned, or only a
battery sensor, because the battery level says nothing about the plant.

The **⋮** menu has **Add plant**, **Notifications**, **Snooze all plants…** and links to the
integration options and this documentation.

## Add a plant

Select **Add plant**. The wizard has three steps and saves nothing until you select
**Create plant**. Only the name is required.

![Add-plant wizard, first step](images/create-wizard.png)

1. **Plant.** Enter a name and pick an **Area**. The plant's device goes into that area, and
   sensors from the same area are suggested in the next step. **Placement** says whether the
   plant is indoors, outdoors, on a balcony and so on. For a balcony, a patio or outdoors, say
   whether rain reaches it. Both decide whether waterings are
   [logged from the soil moisture sensor](care.md#waterings-from-the-soil-moisture-sensor).
   You can add a photo. Large photos are scaled down.
2. **Sensors.** Pick a **Soil moisture sensor**. It drives the watering alerts. Sensors from
   the area appear under **Suggested from** *area*. **Add another sensor** adds temperature,
   humidity, light, fertilizer level, soil temperature, CO₂ or battery. Without a sensor, the
   button reads **Skip for now**.
3. **Review.** Check the summary. Two optional sections hold the rest:
   - **Species and watering targets.** Search [OpenPlantBook](openplantbook.md), or type a
     common and scientific name. The soil moisture targets **Needs water below**, **Ideal**
     and **Too wet above** start at the defaults or the species values. Change one to set it
     for this plant.
   - **More details.** Date acquired, category and tags.

Select **Create plant**. Smart Plants creates the device with its entities. The last screen
offers **Open plant**, **Set up notifications**, **Back to plants** and **Add another plant**.

If the connection drops during creation, select **Retry same creation request**. A retry
never creates a second plant.

## Use the plant page

Select a plant to open its page. The header shows the photo, status with every reason and up
to four readings, with **Watered** and **Log care** next to it. The page's address is
`/smart-plants/plant/<plant ID>`, so you can link to a plant from a dashboard.

On the overview, a plant whose photo can't be downloaded shows the plant icon, or a blurred
preview in the photo's colours once Smart Plants has made one. The panel tries again on later
refreshes, waiting longer each time. After five attempts it waits until the
connection to Home Assistant comes back.

![Plant page in the Smart Plants panel](images/plant-detail.png)

The page has four tabs:

- **Overview.** Readings with their targets, a history chart, recent care, details about the
  plant, and the **Automations** card (see
  [See which automations use a plant](automations.md#see-which-automations-use-a-plant)).
- **Sensors.** The assigned sensors, settings for readings with several sensors, and
  **Troubleshooting** with the health score and every problem check.
- **Care.** The care log and the care plan, see [Care](care.md).
- **Settings.** Name, area, photo, species, targets, more details, pause, retire and delete.

The plant's top card has **Watered**, **Log care** and a **⋮** button with the plant's
actions: **Snooze alerts…**, **Open device**, **Download diagnostics**, **Pause monitoring**,
**Retire plant…** and **Delete plant**. The **⋮** menu in the top bar has the page-level items:
**Add plant**, **Notifications**, **Integration options** and **Documentation**.

### Read the history chart

The history chart on the **Overview** tab shows one reading over **24 h**, **7 days**,
**30 days** or **1 year**. The line is the average, the light band the lowest to highest value,
and the green band the target range. Dotted lines mark care entries, one color per care type.

Select a point on the chart to pin its value. A pinned value offers **Log care at this time**
for care you forgot to log, or **Log watering at this time** and **Log other care** on the soil
moisture chart. For soil moisture, a line below the chart says how fast the soil dries and
when it reaches the minimum.

The chart uses Home Assistant's long-term statistics of the plant's own sensor, so it continues
when you replace a sensor.

## Assign sensors

Open the plant's **Sensors** tab.

- **Assigned sensors** lists each sensor with its value and last update. Its **⋮** menu changes
  the sensors of that reading, selects **Use as main sensor**, or removes the sensor.
- **Add sensor** offers the readings without a sensor. The first sensor of a reading is its
  main sensor.
- **Several sensors for one reading** sets, per reading, **Combine readings** (**Main sensor
  only**, **Average**, **Lowest** or **Highest**), the **Main sensor**, and **Not updating
  after** in seconds.

The picker shows sensors whose device class and unit fit the reading. Tick **Show all sensors** for
others, or type an entity ID under **Entity ID** and press Enter for a sensor that is
unavailable right now. A reading takes up to 32 sensors.

[Sensors and health](sensors-and-health.md) explains units, combining and staleness.

## Change thresholds

Open the plant's **Settings** tab.

- **Soil moisture targets** has **Needs water below**, **Ideal** and **Too wet above**. Leave a
  field empty for the default, or select **Reset to defaults**. Then select **Save targets**.
  The values are whole numbers from 1 to 99, at least 4 apart.
- **Other targets** lists the other checks, such as *Temperature stress*. Select **Edit
  thresholds**, change the values and select **Save thresholds**. **Reset to defaults**
  clears every field of a check.

- **Add winter values**, at the end of **Other targets**, sets other thresholds for the rest
  period or winter quarters. See [Winter values](sensors-and-health.md#winter-values).

The defaults are in [Sensors and health](sensors-and-health.md#built-in-thresholds).

## Add a photo

Add a photo under **Photo** on the **Settings** tab. JPEG, PNG and WebP work, up to 40 MiB and
64 megapixels. On an iPhone or iPad, iOS hands over a HEIC photo as JPEG. HEIC files on a
computer, such as iPhone photos copied to a Mac, work in Safari on macOS. Other desktop browsers
can't read HEIC and show a message instead; convert the photo to JPEG first. Before the upload,
the browser scales a photo to at most 2048 × 2048 pixels and reduces it to under 1 MB, lowering
the quality and then the size until it fits, so a reverse proxy in front of Home Assistant
accepts it. Smart Plants stores it upright as WebP without metadata such as the location. A
transparent background stays transparent. Only when Safari, or any browser on an iPhone or iPad,
has to make a photo smaller does it get a white background, because these browsers can only
make JPEG, which has no transparency. Every signed-in user can view photos. Only administrators
can change them. If a proxy still refuses photos, see [Troubleshooting](troubleshooting.md#the-photo-was-larger-than-a-proxy-in-front-of-home-assistant-allows).

## Edit plant details

On the **Settings** tab, **Rename** changes the name of the plant and its device. Entity IDs
stay the same. **Change area** moves the device. The **Placement and water** card holds the
[placement](care.md#placement-and-rain), whether rain reaches the plant there and whether
waterings are [logged from the soil moisture
sensor](care.md#waterings-from-the-soil-moisture-sensor); its changes are saved right away. **More
details** holds sun exposure and container, once the plant has a placement, and date acquired,
category and tags.

If someone else saves the same plant while you edit, the panel shows what changed before you
save.

## Snooze alerts while you're away

A snooze mutes a plant's alerts. Open the plant and select **⋮ > Snooze alerts…** in its top card, then pick
**1 day**, **3 days**, **1 week**, **2 weeks** or **Until date…** (up to a year). The snooze
lasts until the end of that day in Home Assistant's time zone.

![Snooze dialog for a plant](images/snooze.png)

A snoozed plant shows **Snoozed until** *date* with **Resume**. Its status and readings stay
real. The tiles other than **Plants** leave it out of their counts.

To snooze every plant, select **⋮ > Snooze all plants…** on the overview (shown from two active
plants). A plant snoozed until later keeps its own end. **Resume all** ends every snooze. Both
offer **Undo**. Undo leaves a plant whose snooze was changed since, for example in another
browser, and the notice says how many kept their newer snooze.

The Smart Plants triggers and the plant report skip snoozed plants. When the snooze ends and
the plant still needs water, the trigger fires once. See [Snooze alerts](automations.md#snooze-alerts)
for the actions.

## Pause, retire or delete a plant

Use the **Settings** tab under **Manage**, or the **⋮** button in the plant's top card.

- **Pause monitoring** stops the checks. The plant's entities become unavailable and keep
  their history. Pausing ends a snooze.
- **Resume monitoring** starts the checks again.
- **Retire plant…** is for a plant that died or that you gave away. See
  [Retired plants](#retired-plants).
- **Delete plant** removes the plant, its device and entities, photo and care history. You
  can't undo this. Update the automations that used it. The delete dialog also offers
  **Retire instead**.

### Retired plants

Retiring removes the plant's device and entities, so its sensors are free for another plant
right away and a new plant with the same name gets the same entity IDs. Smart Plants keeps a
plain record: name, species, area, photo, acquired and added dates, the sensors it had, and the
care history. The care history gets a *Retired* note. Thresholds, care tasks, the rest period
and a snooze are not kept. Before you confirm, the dialog says how many automations use the
plant's entities; they stop working, as after a delete.

If the plant had sensors, the message after retiring offers **Add plant with its sensors**. It opens
**Add plant** with the same sensors and area already chosen.

Once a plant is retired, the overview has a **Retired plants** button (an archive box) next to
the notification bell, and its **⋮** menu has **Retired plants** with the count. Without
retired plants, neither is there. The list's address is `/smart-plants/retired`, and each
retired plant has its own page at `/smart-plants/retired/<plant ID>` with its photo, dates, how
long it was monitored (in days when under a month), how often each kind of care was logged and
its care history, which you can't edit. From there:

- **Restore** brings the plant back with the same ID, its photo, care history, species, area
  and sensors. Its thresholds follow the species again, as for a new plant. If a sensor is now
  used by another plant, the dialog lists it and restores without it, unless you choose to use
  it for both. A sensor that no longer exists is left out. If a plant with the same name
  exists, the dialog suggests a new name such as *Basil 2*. If another plant takes the name
  or one of the sensors while the dialog is open, Smart Plants doesn't restore yet: the dialog
  shows the new situation and you choose again. The care history gets a *Restored* note.
- **Delete for good** removes the record and its photo. You can't undo this.

Smart Plants keeps up to 1,000 retired plants. Removing the integration removes them too.

## Next steps

- [Care](care.md): log care and set up reminders.
- [Notifications](notifications.md): a daily report or a message when a plant needs water.
- [Automations](automations.md): triggers, conditions and actions.
