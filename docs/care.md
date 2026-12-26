# Care

Each plant has a care log and an optional care plan with reminders. Both are on the plant's
**Care** tab. Care tasks never change the plant's health status.

## Log care

Select **Log care** in the plant's header or on the **Care history** card. The care form opens
over the page: on a phone as a sheet from the bottom, on a computer as a dialog. Pick the care
type, set the date and time (not in the future), add details and select **Log care**. The
form closes, and the new entry is highlighted for a moment in **Care history**.

The form closes with the close button, **Esc**, a tap beside it, Back in the browser
(on Android also the back gesture) or, on a phone, a swipe down.
If you changed something, it asks **Discard?** first. Closed without saving, the page goes back
to the tab you opened the form from. While an entry or its photos are being saved, the form
stays open. Errors show right above the save button. If the plant changed elsewhere in the
meantime, the form says so and offers **Reload**; changes to the plant's settings that you
haven't saved yet are kept.

| Care type | Details |
| --- | --- |
| Watering | Note |
| Fertilizing | Product, amount in g or mL, note |
| Pruning | Part pruned, note |
| Repotting | Container, medium, note |
| Pest control | Pest, product, note |
| Note | Text, up to 1,000 characters; required unless the note has a photo |

Notes take up to 500 characters, other details up to 120. Every limit in Smart Plants counts
characters, so an emoji counts as one. The **⋮** menu of an entry edits or
deletes it. Chips at the top of **Care history** filter by type once there is more than one,
for the types the plant has.
**Care history** shows the 10 newest entries; **Show older** shows 10 more each time. Changing
the filter starts again with 10.

A short line above the entries sums up the waterings, for example *Watered 3× · last Dec 6*.
While a plant has no care plan, the care plan card waits below **Care history**, and a small
**Plan** chip at the end of that line leads to it.

A **watering** keeps *Needs water* and *Too wet* off for 24 hours from the time of the entry,
so the soil sensor can catch up and the fresh water can drain. A fertilizing, pruning or repotting entry also marks the matching care
task as done.

### Photos

Any care entry can keep up to 4 photos, for example of a repotting or a pest check. A plant
keeps up to 100 photos and Smart Plants up to 2,000 in all. The panel reads these limits from
Home Assistant and says when one is reached.

- **Add photos while logging:** select the **Add photo** tile under **Photos** in the form. It
  takes the next free place after the photos and goes away once the entry is full. This works for every
  care type and for **Mark as done…** on a care task. On a phone, the phone's own chooser offers
  the camera and the gallery; on a computer you can also drop photos on the form. The browser
  first scales each picked photo down, which can take a few seconds for a large one; meanwhile the
  form says "Preparing 1 photo…", shows a small seedling in place of each photo, and **Log
  care** waits. Picked photos then show as previews you can remove before saving. They upload
  after the entry is saved, one after another, with the progress on each preview and in the form.
  The form closes once they are up. If a photo fails, the entry is saved and the form stays
  open with **Retry upload** and **Skip**.
- **Crop a photo:** a photo can be cropped until its entry is saved. On a phone or tablet, picked
  photos first open full screen, one after another by swiping or with the small previews below.
  The crop button at the top right opens the crop editor for the photo shown; **Add** puts the
  photos into the form, and the close button at the top left discards them. Tap a photo in the
  form that isn't uploaded yet to open it again, with **Done**. **Esc**, Back in the browser and
  Android's back gesture ask before they discard new photos. On a computer, photos go straight
  into the form; point at a photo, or move to it with Tab, to show its crop button at the bottom
  left. In the editor the frame stays in place: pinch or use the mouse wheel to zoom the photo,
  drag it to move it, and drag a corner to resize the frame. **Free**, **1:1**, **4:3** and
  **3:4** set the frame's shape, the rotate button turns the photo a quarter, and **Reset** shows
  the whole photo again. Next to **Apply** the editor shows the size the photo is stored at:
  the cut-out, at most 1,600 pixels on its longer side. With the keyboard,
  the arrow keys move the frame or a selected corner (with Shift in larger steps), plus and
  minus zoom, and **Esc** or Back in the browser cancels. The crop is cut from the original
  photo in the browser, so it is as sharp as the original allows; until it is ready
  the photo shows a seedling and **Log care** waits. Photos are cropped one after another in the background; if a crop can't be
  made, the photo stays as it was and the form says so. Saved photos can't be cropped.
- **Add photos later:** the entry's **⋮** menu has **Add photos**. It opens the entry in the form
  with its photos.
- **Remove a photo:** open it and select **⋮** > **Remove photo**, or remove it in the edit form and
  save. Deleting an entry deletes its photos; the question before deleting says how many.
  **Undo** after **Watered** or **Done** asks first when the entry has photos.
- **View photos:** entries with photos show thumbnails in **Care history**. In **Recent care** on
  the **Overview** tab, each entry with photos shows its first photo, with "+N" when it has more.
  A thumbnail opens the photos of that entry full screen:
  previous and next by button, arrow keys or swiping; **Esc** or Back in the browser
  closes. **⋮** > **Download** saves the photo. The chip **With photos** shows only entries with photos, as a timeline (see
  [Care timeline](#care-timeline)).
- **Notes:** a note with a photo needs no text. A new note without text is saved together with
  its first photo, so if that photo can't be uploaded, no note is saved and the form keeps
  everything for **Retry upload**. If the connection drops while that photo uploads, it isn't
  known whether the note was saved: the form stays locked and open and offers **Retry upload**,
  which finishes the same note, or **Discard**, which asks to delete the note if it was saved and
  then closes the form. A
  note without text keeps at least one photo; to remove the last one, add a text or delete the
  note.
- **Retired plants** keep their photos. Their page shows the thumbnails and the viewer, with
  **Download** only, and counts the photos. Its care history then has the chips **All** and
  **With photos**, which shows the timeline.

The browser scales each photo to fit 950 KB before it uploads, so the NGINX add-on's default
limit of 1 MB is enough. If a proxy still refuses a photo, the form says so and offers
**Retry upload**; any photo that fails is named there. A photo that reached Home Assistant
although its answer got lost is not stored twice by **Retry upload**. When Home Assistant has
less than 1 GB of free disk space, the form asks "Low disk space (… MB free). Upload anyway?" once per entry.
Below 200 MB no photo is saved. Photos are stored in Home Assistant's config folder, without
location or camera data. Only administrators can see, add and remove care photos.

### Care timeline

Once a plant has an entry with photos, the chip **With photos** in its **Care history** shows those
entries as a timeline instead of a list: along a line, newest first. A photo lends its card its
colour; several photos of an entry share its card. On a phone the entries follow each other by month
and day, each marked with the icon of its kind of care. On a wide screen the entries of a year stand
side by side, so you can see the plant grow. Each day's date shows how old the plant was then, for
example "Sat, Dec 5 · 1 y 3 m", counted from **Date acquired** in the plant's settings; without that
date the age is left out. On a phone a time shows when a day has more than one entry. **All** or
another chip goes back to the list. Plants without photos show no chip and no timeline.

- **Edit from the timeline:** each entry has the same **⋮** menu as in the list: **Add photos**,
  **Edit** and **Delete**.
- **View photos:** a photo opens the viewer, which pages through every photo of the timeline,
  newest entry first, by button, arrow keys, **Home**, **End** or swiping. Below the photo it shows
  the plant's age that day, what was used, the note, and a strip of all photos; select one to jump
  to it. **⋮** > **Remove photo** keeps the viewer open on the next photo. When the plant's last
  photo is removed, the history shows the list again. **Esc** or Back in the browser closes the
  viewer and returns to the photo shown last.
- **Retired plants:** the timeline is read-only, without **⋮** on the entries and without
  **Remove photo** in the viewer.

#### All plants

**⋮** > **Care timeline** on the overview opens one timeline for all plants, newest entry first. It
goes by month; on a wide screen each month shows its photos side by side and below them its entries
without photos. Once any care entry has a photo, a timeline button in the header opens it too.
Retired plants are included until you delete them for good; on a phone their entries are marked
**Retired**.

- **Pick a plant:** the button at the top left shows **All plants** or the plant picked. Retired
  plants follow at the end of its list. With one plant picked, each day shows the plant's age.
- **Filter:** the filter button at the top right lists the kinds of care that occur and **Only
  entries with photos**. At first everything shows except waterings without a photo; tick
  **Waterings without photos** to add them, or untick **Watering** to leave out all waterings. A
  change applies at once, and the number on the button says how many settings differ from how it
  starts; **Reset** goes back to that. On a phone the filter is a sheet, which Back closes too.
  The plant and the filters stay as picked until the page is loaded again.
- **Only waterings without photos so far:** the page says so and offers **Show waterings**.
- **Entries without a photo** stay small: the plant, the kind of care, what was used, and the note.
- **Waterings:** while other kinds show too, waterings without a note or photo share one line per
  day, such as "Aloe 2×, Fern". Days in a row with nothing else share one line with their dates.
- **Open the plant:** the plant's name on an entry opens its **Care** tab with that entry
  highlighted, or a retired plant's page. Entries can only be edited there. Back, also the
  browser's or phone's, returns to the same place on the timeline, with your changes. If the entry
  is gone, you land on the next older one. A plant opened from the overview or by a link still
  leads back to the overview.
- **Older entries** load while you scroll, 50 at a time, or with **Show older**.
- **View photos:** the viewer pages through the photos of all plants shown, names the plant of
  each, and loads older ones at the end. It offers **Download** only. Back in the browser closes
  it and returns to the timeline.

The timeline is read again when you open it or go back to it, when the connection comes back, and
when you return to the browser tab after a minute or more. Care logged elsewhere meanwhile doesn't
show at once.

### Placement and rain

**Settings** > **Placement and water** says where a plant stands. The add-plant wizard asks for
it in its first step.

| Placement | Does rain reach it? |
| --- | --- |
| Indoors, Greenhouse, Shed or garage, Winter quarters | Never |
| Outdoors | **Yes, open**, unless you choose **No, covered** |
| Balcony or patio | Unknown until you choose **Yes, open** or **No, covered** |
| Not specified | Unknown |

Choosing another placement starts the question over. Changes in this card are saved right away.

Earlier versions had a placement *covered outdoor* and a *rain exposure* of none, partial or
full. They stay stored as they are. *Covered outdoor* shows as **Outdoors** with **No,
covered**, or **Yes, open** if its rain exposure was full. Outdoors with no rain shows **No,
covered**. A balcony with full or no rain shows that answer; with partial rain the question is
still open.

### Rain

A rain sensor of your own shows when rain has watered your plants. Open **⋮** > **Rain and
irrigation** on the overview and choose **Choose a rain sensor**. Smart Plants lists the sensors that measure rain
(device class *precipitation* or *precipitation intensity*) and wet/dry sensors (*moisture*),
but not the sensors your plants already use, such as a contact in a water tray.

- **Preview:** before you save, the dialog shows the rain of the last 7 days as Smart Plants
  reads it from that sensor.
- **What the sensor shows:** Smart Plants finds out from the past values whether a sensor counts
  since midnight or in total, or sends the rain since its last reading. Only when they don't tell,
  it asks. A sensor that always shows the last 24 hours can't be used; most rain gauges have
  another one that starts at 0 every day.
- **An intensity** (mm/h) gives an estimated amount, shown as *about*. A wet/dry sensor only
  tells that it rained.
- **Plants:** rain counts for the plants it reaches by their [placement](#placement-and-rain).
  Turn a plant off when this sensor isn't true for it. Answer the question for plants on a
  balcony there too.
- **When you save**, the last 7 days are taken over, as far as Home Assistant still has them.
  They take the place of a watering Smart Plants had detected only when at least 1 mm surely
  fell. For a wet/dry sensor, or one that sends the rain since its last reading, that often isn't
  known, and the watering stays.

A plant's **Care history** then has a line for each day with rain, for example *Rain 12 mm* and
*Soil 22 → 48%*. Several rainy days in a row share one line, such as *3 rainy days, 22 mm*; tap
it to see each day. The chip **Rain** lists every day and sums up the last 30 days. Less than 1 mm
in a day is kept but gets no line, unless it wetted the soil together with rain before or after
midnight. Amounts use Home Assistant's unit for precipitation.

- **Rain is never a watering.** *Last watered*, the number of waterings and the care plan stay as
  they are.
- **Rain or watering:** when the soil gets wet from 15 minutes before the first rain until 2 hours
  after the last, and at least 1 mm fell, it was the rain, and no watering is logged. Up to 6
  hours after the rain, after less rain, or while the rain sensor sent nothing, Smart Plants asks
  you: *Soil got wet*, with **Watering**, **Rain** and **False reading**. If it was wrong, choose
  **⋮** > **This was a watering** on the rain's line. Your answer adds one entry; when you logged
  that watering yourself, up to an hour before or after, it uses that one.
  What rises again within an hour is the same question; a later rise gets its own.
- **Rain that arrives late**, after the rain sensor or its station was offline, counts for the day
  it arrives and is marked *Exact time unknown*. It takes the place of a watering that Smart
  Plants had detected in that time, unless you edited that one or it has a note or a photo.
- **Too wet waits:** after rain has reached the soil, *Too wet* stays off for 24 hours, as after a
  watering. *Needs water* doesn't wait, so a pot that stays dry in the rain still asks for water.
- **Remove rain from history** in the **⋮** menu hides a day for that plant only. For that plant it
  then explains nothing any more, and *Too wet* doesn't wait because of it. If it goes on raining,
  the new rain gets a line of its own.

Smart Plants keeps 13 months of rain. When you remove the sensor, the rain so far stays in the
history.

### Irrigation

A drip line or a sprinkler that Home Assistant controls can show in the care history when water
ran. Smart Plants only reads its state. It never opens a valve or switches anything.

Open **⋮** > **Rain and irrigation** on the overview and choose **Add irrigation**:

- **Valve or switch:** a valve (device class *water* or none), a switch, or a binary sensor that
  is on while water runs (device class *running* or none). An entity can belong to one irrigation,
  and sensors your plants use aren't offered.
- **Check:** the dialog says how often it ran in the last 7 days. If it has been on for 12 hours
  or more, it asks whether this is the switch that turns an automation on and off; choose the
  valve itself then. It also tells you when an automation of yours
  [already logs these runs](automations.md#actions) as waterings.
- **Name and plants:** choose the plants its water reaches. Recording starts when you save;
  earlier runs aren't taken over.

A plant's **Care history** then has a line for each run, for example *Irrigation, 20 min* with
*Soil 22 → 48%*, or *Soil 18% afterwards* when the soil didn't get wetter. From the next day on,
the runs of a day share one line, and days with nothing but rain and irrigation share one too.
Tap a line to open it. Today, open questions and runs that need a look keep their own line. The
chip **Irrigation** lists all runs and sums up the last 30 days.

- **Irrigation is not a watering in the care log.** It never completes a care task, and it isn't
  counted in the number of waterings. *Last watered* does show the latest run, marked
  *(irrigation)*.
- **Irrigation or watering:** when the soil gets wet from 15 minutes before a run until 2 hours
  after it, it was the irrigation, and no watering is logged. If it rained at the same time, both
  lines show the soil. Up to 6 hours after the run, while the source had no data, or when it is on
  for unusually long, Smart Plants asks you. If it was wrong, choose **⋮** > **This was a
  watering**.
- **Needs water waits** until 2 hours after the end of the first run of the day. Later runs that
  day don't make it wait again, and an alert that is already on stays on. So a clogged drip line
  doesn't hide a dry plant. A run over midnight belongs to the day it began. **Too wet** waits
  24 hours after a run that wet the soil, as after a watering.
- **On for 12 hours or more** without a break counts as neither *Last watered* nor a reason to
  wait, and its lines say *On for unusually long*. A watering that an automation logs
  meanwhile keeps its own line. The page asks whether this is the switch for the automation.
- **No data is never "off".** While the entity is unavailable, a run stays open. When it comes back
  within 12 hours and is still on, the run goes on; when it is off, the run ends at the last time
  it was known to be on and says *Exact end unknown*. A restart of Home Assistant works the same way.
- **Waterings during a run:** one that your automation logs between the start of a run and 30
  minutes after its end is the same water. It shares the line of the run, with its note; with a
  photo it keeps its own line. **Watered** and other entries you make yourself are waterings of
  their own.
- **Other plants:** when you change the plants while water runs, the run stays one. Each plant
  gets the time in which the water reached it.
- **An entity that is gone** raises a repair issue. A renamed one keeps working.

Below the irrigations, **Soil got wet** lists the open questions of all plants from the last 7
days, only while there are any. An answer can be undone.

The **Care timeline** of all plants can show rain and irrigation too. Both are off at first; turn
them on under **Filter**. The filters only show once there is rain or irrigation.

### Waterings from the soil moisture sensor

Smart Plants can log a watering by itself when nobody presses **Watered**. Where it's on, a
rise of a plant's soil moisture by 15 points or more within an hour logs a watering at the time
of the rise:

- Water reaching the sensor raises its reading this fast; soil drying or a sensor settling in
  the pot changes it by a few points a day.
- Many sensors only send a reading when the value changes, or repeat the same whole percent for
  hours. The reading before the hour still counts as the value when the hour began, as long as
  the sensor sent it, or repeated it, in the past 24 hours and hasn't passed its **Not updating
  after** time (24 hours by default) since. So 40 % in the morning, no new reading all day, and
  85 % in the evening is a watering. A rise from 40 % to 56 % over five silent hours counts too.
- A watering that is already in the care history wins when it is less than 6 hours away from the
  rise, before or after it, whoever logged it. So a watering is never logged twice, and the soil
  settling after a watering doesn't log another one.
- A watering you log less than 6 hours before or after one Smart Plants detected takes its place
  with your time and note instead of adding a second one. If two detected waterings are that
  close, only the closest one is replaced, or the later one when both are equally close. This
  holds for **Watered** in the panel and on the card, the **Watered** button entity and the
  `smart_plants.log_care` action. If you had added a note to the detected watering and your
  entry has none, your entry keeps that note; if both have one, yours wins. Photos added to the
  detected watering move to your entry. A detected watering stays as it is when its photos would
  take your entry past 4 photos. **Undo** after such a replacement removes your entry, with the
  note and photos it took over, and doesn't bring the detected one back, so the plant has no
  watering logged for that time.
- The care history marks the entry *from sensor*. It has no note until you add one, and
  its `provenance` is `sensor` in the WebSocket API. Edit or delete it like any other entry.
- With several sensors, the value can jump without any water when a sensor drops out, comes
  back, is added or is swapped. Smart Plants then starts watching afresh instead of logging a
  watering. The same happens after a change to the sensors or how they combine.
- Smart Plants keeps these readings in memory only. After Home Assistant restarts, or a plant
  is paused and resumed, it starts from the first reading it gets, so a watering in between is
  only logged when that reading still shows the soil from before.

Rain raises the soil moisture just the same, so by default the plant's
[placement](#placement-and-rain) decides:

- **On** where no rain arrives.
- **Off** where rain arrives, and while it's unknown whether it does.

The **Detect waterings** switch in the **Placement and water** card on the plant's **Settings**
tab shows what applies and why. Use it to choose differently for one plant. If you turn it on
where rain arrives, rain counts as a watering there too, unless a [rain sensor](#rain) covers the
plant. Water from an [irrigation](#irrigation) you added is never logged as a watering. Once a plant has its own choice, it
keeps it when you change the placement. While that choice differs from the default, **Use the
default for this placement** goes back to it. A retired plant keeps its choice when you restore
it.

An update never turns detection on for a plant you already have. Plants from before Smart Plants
could detect waterings, and plants where detection was off but would be on by the rules above,
have it off as their own choice.

Each plant keeps up to 256 entries. Beyond that, Smart Plants removes the oldest watering
first, then the oldest note, then the oldest entry that isn't the latest of its type. All
plants share one storage file of at most 8 MiB. When it's full, the panel shows "Smart Plants
storage is full" until you delete old entries.

To log care from an automation, for example with an NFC tag, use the
[`smart_plants.log_care`](automations.md#actions) action.

### Water trays

To get a reminder, add a custom reading task such as *Refill tray*. Choose
**Water tray**, then **Is dry** and, for example, two hours. After you mark
it done, the contact must get wet before the reminder can repeat. **Is wet** works
the other way around. A shared tray may only need one reminder.

Rain can also fill the tray, so a wet reading never logs a watering.

## Add a care task

A care task reminds you of care that comes back. A plant can have one task of each type
(**Fertilize**, **Prune**, **Repot**, **Check for pests**, **Winter protection**) plus custom
tasks, up to 20 in total.

![Care plan with a rest period and care tasks on a plant's Care tab](images/care-plan.png)

Select **Add task**, pick the type and choose when it is due:

- **Repeating.** Every so many days, weeks, months or years (1 to 999), counted from the last
  Done or skip. With a rest period, **Only in the growing season** lets the task wait during
  the rest months.
- **Once a year.** A range of months, such as March to April or November to February. If the
  range ends without a Done, the task shows *Missed this year*. A Done or skip up to 60 days
  before the range starts already counts for it, but not one from inside the previous range.
- **Reading.** Due when a reading meets a condition, see
  [Reading tasks](#reading-tasks).

A custom task needs a name of up to 60 characters. **Instructions** take up to 4,000
characters. Under **More options** you can enter when the task was last done. Without that
date, a repeating task is due right away.

When the species comes from OpenPlantBook with care notes, **Add task** first shows
**Suggestions**, for example **Add Fertilize task** or **Add winter protection**. A suggestion
opens the task with the note as instructions.

## Work with tasks

Each task shows its schedule, last Done and state, for example *Due today*, *Overdue 3 days*
or *In 2 weeks*. Select **Done** on a due task. The **⋮** menu has more:

- **Mark as done…** opens the care form with a date and note. For fertilizing, pruning and
  repotting it is the usual form for that care type, with its details, and **Log care** saves
  it; for other tasks **Done** saves it.
- **Skip this time** counts the task as handled for now. It offers **Undo**.
- **Edit** changes name, schedule, instructions or the last Done date. The type stays.
- **Automate…** shows the task's entity IDs and opens the automation editor.
- **Delete** removes the task and its entities. The care log keeps its entries.

Due tasks also show as chips in the plant's header. Each task has its own entities, see
[Care tasks](entities.md#care-tasks).

## Reading tasks

A reading task is due because of a value, not a date. **Winter protection** starts as one:
due when the temperature is below a value.

In the task editor:

- **Reading.** One of **This plant's sensors**, **Any other sensor…**, or **Weather forecast**
  when Home Assistant has a weather entity with a forecast. A plant sensor follows the plant's
  reading, so the task keeps working when you replace the sensor. Battery isn't offered.
- **Due when.** **Below** or **Above** a **Value**, or **Is wet** or **Is dry** for a water tray.
- **Only after** (under **More options**). The reading must stay on the due side for this many
  hours, 0 to 72. A restart starts the count again.
- **Due again after** (under **More options**). After Done, the task waits until the reading
  passes this value. For a water contact the opposite state resets the reminder automatically.

When the species has a minimum temperature from OpenPlantBook, the editor offers it as the
value.

A reading task shows one of these states:

| State | Meaning |
| --- | --- |
| *Not needed · 9 °C* | The reading is on the safe side. |
| *Below 5 °C since 8:10 PM · due 10:10 PM* | **Only after** is counting. |
| *Due · 3 °C* | The task is due. |
| *Done Nov 12 · still cold* | Done, waiting for the reading to pass **Due again after**. |
| *No reading* | The sensor gives no usable reading. The task keeps its state until a reading arrives. |

If the reading passes **Due again after** (or the value itself, without it) before you select
**Done**, the task stops being due. The examples here use °C; with Home Assistant set to °F, the
editor shows and takes temperatures in °F.
Reading tasks have no **Skip this time** and no next due date, and they keep running during a
rest period.

### Get a frost warning from the forecast

A reading task can watch the weather forecast instead of a sensor. It then warns you before the
cold arrives, also for plants without a temperature sensor.

![Task editor with the weather forecast as the reading](images/forecast-task.png)

1. Add **Winter protection** and pick **Lowest temperature · next 24 h** as the reading.
2. Set **Below** 2 °C.
3. Under **More options**, set **Due again after** above 5 °C.

The task is due when the forecast low for the next 24 hours drops below 2 °C, and it waits for
a low above 5 °C before it can be due again. **Highest temperature** works the same way for a
heat warning.

**Look ahead** under **More options** sets 24 hours, 2 days or 3 days. **Only after** isn't
offered for forecasts. Smart Plants picks hourly, twice daily or daily forecasts by itself: the
finest one that covers the whole look-ahead without a gap. When the hourly forecast stops early
or has a gap, it uses a coarser forecast that covers the look-ahead. When none does, it uses the
finest forecast with entries in the look-ahead. It refreshes the forecast at the
**Forecast refresh interval** from the [options](installation.md#options) and when the weather
entity changes.

The task shows states such as *Not needed · forecast 6 °C*, *Due · forecast 1 °C* or *No
forecast*. *Forecast only until …* means the forecast ends before the look-ahead does.

## Set a rest period

A rest period pauses tasks such as fertilizing during the months a plant rests. Most
houseplants don't need one.

1. Open the care plan's **⋮** menu and select **Set rest period**.
2. Select the first and the last rest month. A rest period can run past December but not cover
   the whole year.
3. Choose the repeating tasks that are **Off during rest**. Fertilizing is selected for a new
   rest period. Saving changes only the tasks you switched, so a task edited in another browser
   meanwhile keeps its schedule.

A task off during rest shows *Resting until* *date* and is due again on the first day of the
growing season. Once-a-year tasks, reading tasks and watering alerts don't change. **Edit**
changes the rest period, and **Remove** in the editor clears it.

A plant that stays cool and dry while it rests can also get
[winter values](sensors-and-health.md#winter-values): other thresholds that apply during the
rest period.
