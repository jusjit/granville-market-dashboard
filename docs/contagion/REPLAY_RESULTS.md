# Replay results

2013-04-01 to 2026-12-25, every weekday (13.7 years). Rules: `REPLAY_RULES.md`. Full output: `replay-results.json`. Rebuild with `node scripts/contagion-replay.mjs`. The tables below were made from the run on 2026-12-27.

**Decision, 2026-12-27:** the watch level was raised to the 90th percentile (stress 97th, break 99.5th). Below, "current" means the settings before that change: 85th, 95th and 99th.

## What the replays show

- **Single conditions carry information.** At current settings 25 of the 35 expected conditions that could be scored came on early. Random dates would give about 10.4. Another 6 were late, 4 were missed, and 9 were already on, which proves nothing.
- **SVB was not caught early.** Four conditions came on on the worst day or the day after. The Fed's lending was missed because the engine only watches its bond holdings.
- **The oil chain as a whole gave no early warning of either 2026 oil episode.** Its alarm came 43 days after the April price high and on the day of the October high. Oil and diesel themselves were early in the spring.
- **The growth-scare chain was early in 3 of the 4 episodes it fits**: 14 days before the worst day in 2020, 47 in 2024 and 40 in 2025. It was a day late for SVB.
- **False alarms: 11 of 19 at current settings** (7 growth-scare, 4 oil).
- **Falls of 10% or more in the S&P 500: 7 since 2013.** An alarm was on near the start of 4 (2020, 2022, 2025, 2026). In 2015-16 and late 2018 the alarm came at or near the low, and February 2018 was missed.
- **History supports only part of the chain order.** See the links table: most oil-chain links did no better than a random day.

## Sensitivity against false alarms

| Watch level | Early (of scored) | Early by chance | Missed | Median days early | Time a condition is on | Scenario alarms | False |
|---|---|---|---|---|---|---|---|
| 80th percentile | 25 of 35 | 11.8 | 4 | 25 | 21% | 29 | 16 |
| 80th, held 3 days | 22 of 35 | 9.6 | 7 | 21 | 18% | 17 | 10 |
| **85th (current)** | 25 of 35 | 10.4 | 4 | 21 | 17% | 19 | 11 |
| 85th, held 3 days | 19 of 36 | 8.2 | 9 | 20 | 15% | 9 | 4 |
| 90th | 24 of 37 | 9.1 | 6 | 18 | 14% | 11 | 5 |
| 90th, held 3 days | 18 of 37 | 6.6 | 10 | 19 | 12% | 6 | 2 |
| 95th | 18 of 39 | 6.5 | 10 | 19 | 10% | 7 | 2 |
| 95th, held 3 days | 16 of 39 | 4.4 | 14 | 14 | 9% | 6 | 1 |
| Current stress level | 18 of 43 | 5.8 | 12 | 18 | 6% | 5 | 1 |
| Current stress level, held 3 days | 15 of 43 | 3.9 | 17 | 16 | 5% | 4 | 1 |

Differences of one or two between rows are too small to mean anything with seven episodes.

What changes at the 90th percentile compared with now:

- SVB, Treasury volatility: already on → early, 7 days
- SVB, Equity volatility shock: on the worst day → missed
- August 2024 carry unwind, Credit spreads widening: early, 47 days → on the worst day
- Hormuz closure, Inflation expectations rising: early, 19 days → late, 21 days
- October 2026 oil peak, Oil supply shock: already on → early, 45 days
- October 2026 oil peak, Inflation expectations rising: early, 21 days → missed
- The oil chain's October 2026 alarm disappears, and so does the late-2018 growth alarm at the low.
- Conditions on today: Diesel squeeze, Fed hikes priced, Japan yen defense and repatriation → Fed hikes priced.

## Expected conditions, episode by episode

### Dash for cash

2020-02-20 to 2020-04-10. Worst day: 2020-03-16 (VIX closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| US yields falling | early, 48 days | 2020-01-28 | 35% |
| Fed cuts priced | early, 14 days | 2020-03-02 | 11% |
| Yen carry unwind | early, 14 days | 2020-03-02 | 63% |
| Equity volatility shock | early, 49 days | 2020-01-27 | 49% |
| Treasury volatility | early, 18 days | 2020-02-27 | 26% |
| Basis trade stress | early, 11 days | 2020-03-05 | 10% |
| Credit spreads widening | early, 14 days | 2020-03-02 | 29% |
| Fed easing | early, 11 days | 2020-03-05 | 5% |
| Fed liquidity support | early, 46 days | 2020-01-30 | 5% |

Scenario alarms: Growth-scare carry unwind (US-led): 2020-03-02, 14 days early.

Fork readings: US-led carry unwind (12 days, from 2020-03-02); Lower US rates (1 days, from 2020-04-09); Cuts priced (10 days, from 2020-03-02).

Links that responded: Fed cuts priced → US yields falling (2020-03-02); US yields falling → Yen carry unwind (2020-03-02); Yen carry unwind → Equity volatility shock (2020-03-02); Equity volatility shock → Credit spreads widening (2020-01-31); Equity volatility shock → Fed easing (2020-01-27); Diesel squeeze → Inflation expectations rising (2020-04-07); Japan yen defense and repatriation → Treasury volatility (2020-03-19); Treasury volatility → Basis trade stress (2020-03-05); Basis trade stress → Credit spreads widening (2020-03-05); Basis trade stress → Fed liquidity support (2020-03-05); Credit spreads widening → Stagflation (2020-04-10).

### UK gilt crisis

2022-09-15 to 2022-10-31. Worst day: 2022-09-28 (Bank of England steps in).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| Fed hikes priced | already on | 2021-11-23 | 12% |
| Long-end Treasury selloff | early, 37 days | 2022-08-22 | 40% |
| Japan yen defense and repatriation | early, 29 days | 2022-08-30 | 36% |
| Treasury volatility | already on | 2021-11-01 | 22% |
| Credit spreads widening | already on | 2022-06-15 | 24% |

Scenario alarms: Oil shock, inflation-led cascade: 2021-12-23, 279 days early.

Fork readings: Hikes priced (55 days, from 2022-08-16).

Links that responded: Equity volatility shock → Credit spreads widening (2022-09-26); Diesel squeeze → Inflation expectations rising (2022-08-16); Inflation expectations rising → Fed hikes priced (2022-08-16); Fed hikes priced → Long-end Treasury selloff (2022-08-22); Long-end Treasury selloff → Japan yen defense and repatriation (2022-08-30); Japan yen defense and repatriation → Treasury volatility (2022-08-30).

### SVB

2023-03-08 to 2023-03-31. Worst day: 2023-03-13 (VIX closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| US yields falling | late, 1 days | 2023-03-14 | 24% |
| Fed cuts priced | late, 1 days | 2023-03-14 | 8% |
| Treasury volatility | already on | 2021-11-01 | 18% |
| Equity volatility shock | on the worst day | 2023-03-13 | 35% |
| Credit spreads widening | on the worst day | 2023-03-13 | 21% |
| Fed liquidity support | missed | – | 3% |

Scenario alarms: Growth-scare carry unwind (US-led): 2023-03-14, 1 days late.

Fork readings: US-led carry unwind (10 days, from 2023-03-13); Cuts priced (11 days, from 2023-03-14).

Links that responded: Fed cuts priced → US yields falling (2023-03-14); US yields falling → Yen carry unwind (2023-03-14); Yen carry unwind → Equity volatility shock (2023-03-13); Equity volatility shock → Credit spreads widening (2023-03-13); Diesel squeeze → Inflation expectations rising (2023-02-13); Inflation expectations rising → Fed hikes priced (2023-02-16); Long-end Treasury selloff → Japan yen defense and repatriation (2023-02-16); Japan yen defense and repatriation → Treasury volatility (2023-02-16).

### August 2024 carry unwind

2024-07-10 to 2024-08-30. Worst day: 2024-08-05 (VIX closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| Labor market weakening | already on | 2024-04-10 | 3% |
| Fed cuts priced | already on | 2024-06-04 | 11% |
| US yields falling | early, 47 days | 2024-06-19 | 36% |
| Yen carry unwind | early, 21 days | 2024-07-15 | 64% |
| Equity volatility shock | early, 3 days | 2024-08-02 | 49% |
| Credit spreads widening | early, 47 days | 2024-06-19 | 30% |

Scenario alarms: Growth-scare carry unwind (US-led): 2024-06-19, 47 days early; Growth-scare carry unwind (US-led): 2024-07-31, 5 days early.

Fork readings: US-led carry unwind (16 days, from 2024-07-15); Inflation-led (5 days, from 2024-06-27); Lower US rates (4 days, from 2024-07-18); Cuts priced (58 days, from 2024-06-12).

Links that responded: Labor market weakening → Fed cuts priced (2024-06-12); Fed cuts priced → US yields falling (2024-06-19); US yields falling → Yen carry unwind (2024-07-31); Yen carry unwind → Equity volatility shock (2024-07-24); Equity volatility shock → Credit spreads widening (2024-08-05); Credit spreads widening → Stagflation (2024-06-19).

### Liberation Day

2025-04-02 to 2025-05-12. Worst day: 2025-04-08 (VIX closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| Yen carry unwind | early, 4 days | 2025-04-04 | 46% |
| Equity volatility shock | early, 36 days | 2025-03-03 | 36% |
| Long-end Treasury selloff | late, 27 days | 2025-05-05 | 35% |
| Treasury volatility | early, 4 days | 2025-04-04 | 19% |
| Basis trade stress | missed | – | 8% |
| Credit spreads widening | early, 22 days | 2025-03-17 | 21% |

Scenario alarms: Growth-scare carry unwind (US-led): 2025-02-27, 40 days early.

Fork readings: US-led carry unwind (7 days, from 2025-03-04); Japan-led shock (5 days, from 2025-03-17); Inflation-led (3 days, from 2025-03-07); Lower US rates (6 days, from 2025-03-03); Selling US assets (7 days, from 2025-03-18); Cuts priced (20 days, from 2025-04-04).

Links that responded: Labor market weakening → Fed cuts priced (2025-03-04); Fed cuts priced → US yields falling (2025-04-04); US yields falling → Yen carry unwind (2025-03-04); Yen carry unwind → Equity volatility shock (2025-03-04); Equity volatility shock → Credit spreads widening (2025-04-03); Equity volatility shock → Fed easing (2025-03-03).

### Hormuz closure

2026-02-28 to 2026-06-06. Worst day: 2026-04-07 (Brent closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| Oil supply shock | early, 29 days | 2026-03-09 | 35% |
| Diesel squeeze | early, 41 days | 2026-02-25 | 28% |
| Inflation expectations rising | early, 19 days | 2026-03-19 | 37% |
| Fed hikes priced | late, 43 days | 2026-05-20 | 17% |
| Long-end Treasury selloff | early, 15 days | 2026-03-23 | 56% |
| Treasury volatility | missed | – | 31% |

Scenario alarms: Oil shock, inflation-led cascade: 2026-05-20, 43 days late.

Fork readings: Japan-led shock (7 days, from 2026-01-29); US-led carry unwind (2 days, from 2026-02-17); Inflation-led (65 days, from 2026-03-09); Hikes priced (3 days, from 2026-05-20); Supply or basis stress (5 days, from 2026-03-27); Fed path repriced (3 days, from 2026-05-13).

Links that responded: Equity volatility shock → Credit spreads widening (2026-03-06); Equity volatility shock → Fed easing (2026-03-06); Oil supply shock → Diesel squeeze (2026-03-09); Diesel squeeze → Inflation expectations rising (2026-03-19); Inflation expectations rising → Fed hikes priced (2026-03-19); Fed hikes priced → Long-end Treasury selloff (2026-05-20); Long-end Treasury selloff → Japan yen defense and repatriation (2026-03-23); Japan yen defense and repatriation → Treasury volatility (2026-03-20).

### October 2026 oil peak

2026-09-15 to 2026-11-15. Worst day: 2026-10-02 (Brent closing high).

| Condition | Result | First day on | Chance of a new run |
|---|---|---|---|
| Oil supply shock | already on | 2026-07-27 | 26% |
| Diesel squeeze | already on | 2026-02-25 | 21% |
| Inflation expectations rising | early, 21 days | 2026-09-11 | 28% |
| Fed hikes priced | already on | 2026-06-08 | 12% |
| Long-end Treasury selloff | early, 8 days | 2026-09-24 | 43% |
| Treasury volatility | missed | – | 23% |

Scenario alarms: Oil shock, inflation-led cascade: 2026-10-02, on the worst day.

Fork readings: Japan-led shock (3 days, from 2026-09-03); Inflation-led (37 days, from 2026-08-28); Hikes priced (65 days, from 2026-08-17); Fed path repriced (10 days, from 2026-09-02); Supply or basis stress (2 days, from 2026-09-24).

Links that responded: Equity volatility shock → Credit spreads widening (2026-11-05); Oil supply shock → Diesel squeeze (2026-08-17); Diesel squeeze → Inflation expectations rising (2026-08-26); Inflation expectations rising → Fed hikes priced (2026-09-11); Fed hikes priced → Long-end Treasury selloff (2026-09-24); Long-end Treasury selloff → Japan yen defense and repatriation (2026-09-25); Japan yen defense and repatriation → Treasury volatility (2026-09-25); Credit spreads widening → AI and neocloud refinancing stress (2026-11-05).

Two alarm matches are generous. The 2022 oil alarm began in December 2021, 279 days before the gilt crisis peak, and counts only because it was still running. The "Selling US assets" fork showed on March 18 and 25, 2025, then on April 18 and April 21-24, ten or more days after the worst day.

## Every scenario alarm at current settings

| Scenario | Start | End | Result | S&P 500 worst fall, next 60 days |
|---|---|---|---|---|
| Growth-scare carry unwind (US-led) | 2014-10-16 | 2014-10-17 | False | 0% |
| Growth-scare carry unwind (US-led) | 2016-02-08 | 2016-02-11 | False | -1.3% |
| Growth-scare carry unwind (US-led) | 2018-12-24 | 2019-01-03 | False | 0% |
| Growth-scare carry unwind (US-led) | 2019-06-04 | 2019-06-06 | False | 0% |
| Growth-scare carry unwind (US-led) | 2019-08-06 | 2019-08-30 | False | -1.4% |
| Growth-scare carry unwind (US-led) | 2020-03-02 | 2020-05-13 | Dash for cash | -27.6% |
| Growth-scare carry unwind (US-led) | 2023-03-14 | 2023-03-28 | SVB | -0.7% |
| Growth-scare carry unwind (US-led) | 2024-06-19 | 2024-06-28 | August 2024 carry unwind | -5.5% |
| Growth-scare carry unwind (US-led) | 2024-07-31 | 2024-09-18 | August 2024 carry unwind | -6.1% |
| Growth-scare carry unwind (US-led) | 2024-11-04 | 2024-11-04 | False | 0% |
| Growth-scare carry unwind (US-led) | 2024-12-09 | 2024-12-09 | False | -3.7% |
| Growth-scare carry unwind (US-led) | 2025-02-27 | 2025-04-24 | Liberation Day | -15% |
| Oil shock, inflation-led cascade | 2016-11-18 | 2016-11-18 | False | 0% |
| Oil shock, inflation-led cascade | 2021-10-21 | 2021-10-21 | False | -0.8% |
| Oil shock, inflation-led cascade | 2021-12-23 | 2022-12-06 | UK gilt crisis | -8.4% |
| Oil shock, inflation-led cascade | 2023-09-26 | 2023-10-31 | False | -3.7% |
| Oil shock, inflation-led cascade | 2026-05-20 | 2026-05-20 | Hormuz closure | -2.2% |
| Oil shock, inflation-led cascade | 2026-07-27 | 2026-08-03 | False | -1.3% |
| Oil shock, inflation-led cascade | 2026-10-02 | 2026-12-17 | October 2026 oil peak | -10.5% |

Some "false" alarms came after a fall rather than before one: February 2016 and December 2018 started at or near the low.

## Links

When a cause came on and its effect was still off, how often did the effect follow within the longest expected lag? "Random day" is the same question asked from any day.

| Link | Followed | Share | Random day |
|---|---|---|---|
| Labor market weakening → Fed cuts priced | 0 of 1 | 0% | 7% |
| Fed cuts priced → US yields falling | 7 of 9 | 78% | 16% |
| US yields falling → Yen carry unwind | 10 of 22 | 45% | 31% |
| Yen carry unwind → Equity volatility shock | 13 of 57 | 23% | 14% |
| Equity volatility shock → Credit spreads widening | 21 of 41 | 51% | 20% |
| Equity volatility shock → Fed easing | 2 of 42 | 5% | 5% |
| Oil supply shock → Diesel squeeze | 2 of 21 | 10% | 20% |
| Diesel squeeze → Inflation expectations rising | 6 of 23 | 26% | 36% |
| Inflation expectations rising → Fed hikes priced | 5 of 28 | 18% | 15% |
| Fed hikes priced → Long-end Treasury selloff | 2 of 11 | 18% | 34% |
| Long-end Treasury selloff → Japan yen defense and repatriation | 20 of 39 | 51% | 49% |
| Japan yen defense and repatriation → Treasury volatility | 5 of 39 | 13% | 19% |
| Treasury volatility → Basis trade stress | 1 of 20 | 5% | 4% |
| Basis trade stress → Credit spreads widening | 0 of 6 | 0% | 21% |
| Credit spreads widening → AI and neocloud refinancing stress | 0 of 1 | 0% | 56% |
| Basis trade stress → Fed liquidity support | 0 of 6 | 0% | 4% |
| Inflation expectations rising → Stagflation | 6 of 29 | 21% | 10% |
| Credit spreads widening → Stagflation | 1 of 29 | 3% | 7% |

This tests conditions turning on. The size of move that marks a link as responding (one typical 28-day move) was not varied, so it remains untested.

## Limits

- Seven episodes is a small sample, and several were known when the hand-set levels were chosen. Any setting chosen from this table is fitted to these episodes.
- Four figures replay with later revisions: unemployment, core PCE, term premium and the OFR index.
- Publication dates before December 27, 2026 are estimated from each series' usual lag.
- Swap spreads, swaption volatility and CDX start in 2024 and AI credit data in 2025, so the end of the oil chain is almost untested.
- The S&P 500 test of a false alarm ignores bond and currency stress that shares did not notice.

## Changes made after the scoring rules were committed

- Link test: the effect must have been off the day *before* the cause came on. The first version ignored same-day responses. This raised four follow rates clearly (Fed cuts → yields, yields → yen, yen → volatility, volatility → credit) and barely moved the rest.
- Added after seeing the first results: the list of S&P 500 falls and a stricter "early" (still on once the episode began). By the stricter test 23 of the 25 early results stand.
- A scenario alarm also needs data for at least half of the scenario's conditions. This was in the code before scoring but not in the rules.
- Episodes, expected conditions and alert levels were not changed.
