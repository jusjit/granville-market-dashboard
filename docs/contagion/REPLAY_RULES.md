# How the replays are scored

Written before any score was computed. I had already seen the engine's readings for single days in four episodes (March 16, 2020; September 28, 2022; August 5, 2024; April 2025), so this is not a fully blind test.

**What the engine sees.** Each past weekday is judged only on values whose usual publication lag had passed, and on alert levels worked out from data up to that day. Exceptions: revised figures (unemployment, core PCE, the OFR index, term premium) use today's version, and the alert levels set by hand were chosen with these episodes known.

**On.** A condition is on when it is at watch or worse. Dips of up to 7 days do not end a run.

**Window.** From an episode's start to its end, or to 60 days after the worst day if that comes first.

**Result for each expected condition**
- *Early*: a new run began between 30 days before the start and the day before the worst day.
- *Late*: a new run began on the worst day or after it, inside the window.
- *Already on*: it had been on for longer than that, so the episode proves nothing about it.
- *Missed*: usable data, but never on.
- *No data*: no usable reading before the worst day, and never on.

**Chance.** For each expected condition: how often a new run begins inside a stretch of the same length picked at random from all weekdays since April 2013. Adding these up gives the early results to expect from luck alone.

**Scenario alarms and false alarms.** An alarm starts when at least half of a scenario's conditions that have data are on. A scenario with a trigger must also have met it recently, and can set its own number of conditions (added 2026-12-27, after the first results). Alarms less than 30 days apart count as one. An alarm is
- *in a test episode* if it overlaps an episode window (from 30 days before the start);
- *other market stress* if not, but the S&P 500 closed at least 5% below its alarm-day close within the next 60 calendar days;
- *false* otherwise.

**Settings compared.** Watch at the 80th, 85th (current), 90th and 95th percentile, with and without a rule that a condition must hold for 3 weekdays before it counts. The hand-set alert levels stay the same in the first three. In the last, every condition must reach its current stress level instead.

No alert level is changed as part of this work.
