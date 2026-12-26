"""
Thresholds for recording rain and irrigation, all in one place.

They are starting values chosen from how the sensors behave, so they can be
adjusted here without touching the code that uses them.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Final

# How long the log keeps rain and irrigation: 13 months, so a month can still
# be compared with the same month of the year before.
WATER_LOG_RETENTION: Final = timedelta(days=397)
# A backstop against a source that never stops reporting. A shower or run is
# one record, so real gardens stay far below this.
WATER_LOG_MAX_RECORDS: Final = 20_000
WATER_LOG_MAX_GAPS: Final = 2_000

# Rain or a run that starts again within this time continues the same record.
RECORD_MERGE_PAUSE: Final = timedelta(minutes=60)
# A source without data for at least this long leaves a gap in the log.
GAP_MIN: Final = timedelta(minutes=5)

# How often running rain is written forward, and the time each sensor was last
# known to work is noted. After a crash at most this much is uncertain, plus
# the time between two saves.
TICK_INTERVAL: Final = timedelta(minutes=15)
TICKS_PER_SAVE: Final = 4

# --- What a rise of the soil moisture came from -----------------------------

# A rise from this long before the first water until this long after the last is
# the water's; the same times count for rain and for irrigation. Sensors report
# late, and water takes a while to reach the roots.
WATER_EFFECT_BEFORE: Final = timedelta(minutes=15)
WATER_EFFECT_AFTER: Final = timedelta(hours=2)
# Until this long after the water nobody can tell, so the user is asked.
WATER_UNCLEAR_AFTER: Final = timedelta(hours=6)
# Less rain than this, in millimetres, doesn't wet the soil: it explains no
# rise by itself and gets no line of its own in a plant's history.
RAIN_MIN_MM: Final = 1.0
# With enough rain or a run a rise of this many points is the water's; drip
# lines work slowly. Without a known cause it takes ``DETECTION_RISE_POINTS``.
WATER_RISE_POINTS: Final = 5.0
# A rise waits this long before it is written down as something else than rain.
RISE_WAIT: Final = timedelta(minutes=15)
# "Too wet" stays quiet for this long after a rise from rain, and then again
# only after the soil wasn't too wet for as long.
TOO_WET_REST: Final = timedelta(hours=24)
# Rain a sensor reports may have fallen since its report before, if that isn't
# longer ago than this.
REPORT_SPAN_MAX: Final = timedelta(minutes=60)

# --- Irrigation --------------------------------------------------------------

# A valve that was open for less than this was only tested or clicked by
# mistake.
RUN_MIN: Final = timedelta(seconds=10)
# On for this long without a break, water hardly flowed all the time: the valve
# is stuck, or the switch is the one for the schedule.
RUN_LONG: Final = timedelta(hours=12)
# After a time without data this long, a source that is on began a new run.
RUN_RESUME_MAX: Final = RUN_LONG
# "Needs water" doesn't turn on from the first run of a day until this long
# after its end. A clogged dripper that runs daily must not hide a dry pot.
RUN_REST: Final = timedelta(hours=2)
# A watering an automation logged between the start of a run and this long after
# its end is about that run.
RUN_LOGGED_AFTER: Final = timedelta(minutes=30)
# The list of rises nobody could explain goes back this far.
UNCLEAR_LIST_DAYS: Final = 7

# --- Rain counters ----------------------------------------------------------

# A counter that falls to about zero started a new period: at most this many
# millimetres or this share of the value before, and never more than half.
COUNTER_RESET_MM: Final = 0.5
COUNTER_RESET_SHARE: Final = 0.1
# After an outage over midnight a daily counter can already have counted new
# rain. On a new day a fall to at most this share is a new period too.
COUNTER_NEW_DAY_SHARE: Final = 0.5
# A counter that drops to zero and is back at its old value within this time
# only had a hiccup, for example while its integration restarted.
COUNTER_RETURN_WINDOW: Final = timedelta(hours=1)
# More rain than this can't have fallen; the counter was replaced or restored.
RAIN_MAX_MM_PER_HOUR: Final = 300.0
RAIN_MAX_STEP_MM: Final = 200.0
RAIN_MIN_STEP_TIME: Final = timedelta(minutes=10)

# --- Rain intensity ---------------------------------------------------------

# An intensity holds until the next report, but no longer than this.
INTENSITY_HOLD: Final = timedelta(hours=2)

# --- Checking a source before it is set up ----------------------------------

WATER_PREVIEW_DAYS: Final = 7
# This many falls to a value above zero show a sum over the last hour or day,
# which can't be turned into amounts. One can be a correction.
ROLLING_MIN_FALLS: Final = 2
# When checking, a fall on a new day only counts as a new period this soon
# after midnight, or after an outage. Later in the day it's a sum running out.
COUNTER_NEW_DAY_WINDOW: Final = timedelta(hours=1)
# This many rises within one period, without going back to zero in between,
# show a counter.
COUNTER_MIN_RISES: Final = 3
