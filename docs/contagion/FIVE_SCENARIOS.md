# The five added scenarios: how they behaved in the past

Replayed 2026-12-27 over every weekday since April 2013, with the 90th percentile levels and the rules in `REPLAY_RULES.md`. The table shows the scenarios as first built, before triggers. An alarm means at least half of a scenario's conditions with data were on. "False" means no test episode was under way and the S&P 500 did not close 5% lower within 60 days.

| Scenario | Alarms | In a test episode | Other market stress | False |
|---|---|---|---|---|
| AI capex cut and neocloud default | 9 | 5 | 2 | 2 |
| Private credit and insurer stress | 9 | 4 | 2 | 3 |
| Household credit cascade | 5 | 2 | 0 | 3 |
| Term premium and "sell America" | 8 | 0 | 2 | 6 |
| Geopolitical shock (template) | 19 | 6 | 3 | 10 |

The AI and private credit scenarios share conditions, so most of their alarms fall on the same dates. The test episodes were not chosen with these scenarios in mind, so an overlap is weak evidence.

## Stages and overlap (all seven scenarios)

A scenario is "building" while at least half of its conditions with data are on, and "sustained" after five weekdays in a row. Counting only sustained ones cuts alarms from 61 to 27 and false ones from 29 to 11. The cost is speed: test episodes flagged before their worst day drop from 5 of 7 to 4 of 7, and April 2025 is the one lost.

Scenarios share conditions (14 of 32 are in more than one), so alarms are not independent. The 61 alarms came from 28 separate market stretches, and the 27 sustained ones from 12. The AI and private credit scenarios were on together on 101 days, and on none of them did both have a condition of their own on. The dashboard lists shared and unique conditions for this reason.

Two background sources were added on 2026-12-27: a geopolitical news index and the euro-area 10-year yield. They do not switch any condition on, but the triggers below use them.

## Triggers (added 2026-12-27)

Three scenarios now need a specific event before they can be building or sustained. **The rules were chosen after looking at this same history, so expect them to do worse on new events.**

| Scenario | Trigger | Alarms before | Alarms after | False after |
|---|---|---|---|---|
| AI capex cut and neocloud default | AI chip suppliers well behind the market, or AI borrowers under pressure, in the last 20 weekdays | 9 | 1 | 0 |
| Geopolitical shock (template) | Unusually heavy geopolitical news plus a jump in oil or gold, in the last 10 weekdays | 19 | 4 | 2 |
| Term premium and "sell America" | Dollar down sharply, stocks down, US yields up more than euro-area yields over the same 20 sessions, in the last 20 weekdays. Then 2 of 7 conditions | 8 | 4 | 1 |

- Remaining alarms: AI in April 2025; geopolitical in September 2020 (false), February 2022 (Ukraine, "false" only because stocks did not fall another 5%), August 2022 and March 2026; "sell America" in February 2018 (false), January 2022, April 2025 and February 2026.
- Across all seven scenarios, alarms fall from 61 to 34 (false 29 to 14). Counting only sustained ones, 27 to 20 (false 11 to 6). The same test episodes are flagged before their worst day as without triggers.
- The AI and private credit scenarios no longer overlap on any past day.
- The AI scenario now has a single past case, so its record says almost nothing.
- Triggers confirm more than they warn. "Sell America" came on 23 April 2025, after the stock market low, partly because the dollar index was then published about a week late (see the next section).
- The replay assumes the news index is always six days old. Live it can be faster, because it is read as soon as it is updated.
- A first version compared last week's dollar with today's stocks and yields and gave 8 alarms with 5 false. `same_dates` fixes that mismatch.

## Daily dollar index (switched 2026-12-27)

Dollar conditions now use our own daily estimate: ECB exchange rates with the Fed's weights, 19 of 26 currencies, 92% by weight. Its 20-day changes have a 0.96 correlation with the Fed's index and usually differ by about 0.2 points. The Fed's index is kept as a check.

"Sell America" alarms move from 23 to 16 April 2025 and from 16 to 10 February 2026. January 2022 no longer raises one, because the dollar's fall was borderline. The trigger table above was scored with the Fed's index.

## Eighth scenario: loss of trust in the dollar (Suez-type)

Added 2026-12-27 from the user's thesis: a geopolitical setback slowly costs the US the trust that supports the dollar. It is separate from "sell America", which covers sudden moves. It counts from the Hormuz closure (28 February 2026, set by hand), uses 12-month measures, and needs 60 weekdays in a row to be sustained.

- **Since Hormuz:** building on and off from March, mostly from 2 June to 4 November 2026, and sustained from 9 to 25 September. Foreign holdings, gold and (from mid-September) term premium were on. **The dollar condition was never on in 2026.**
- **Before Hormuz**, ignoring the start date, the same readings would have been sustained once since 2017: June to August 2021, from a weaker dollar and higher term premium. Building alone was common, so it means little.
- **The pattern started before Hormuz.** The "losing trust" fork reading was on for most of October 2025 to May 2026. That fits Suez exposing a weakness more than causing one, and it is also evidence that Hormuz was not the cause.
- **On 27 December 2026:** 1 of 4 on (foreign holdings, down 7.5% in a year). The dollar is up, which meets one falsifier, and the fork reads "Defending their currencies".
- Levels for gold, the dollar, real yields and the yield gap are round numbers set before this replay. There is no modern US case to test against.

## Known weaknesses

- **"Sell America" did not reach half its conditions in April 2025**, its closest match. Gold, the dollar, long yields and Treasury volatility each came on, but not together, and term premium and foreign holdings never did. The fork test did show "Selling US assets" for a few days.
- **The S&P 500 test suits this scenario badly.** It is about bonds and the dollar, so some "false" alarms may have been real bond stress.
- **The AI chain cannot be tested before 2025**, because CoreWeave listed that year.
- **Private marks, special-purpose vehicles, policyholder withdrawals and guaranty fund limits have no public daily data.** Share prices stand in, and the rest is described in the link text.
- **Household data is quarterly.** Delinquencies rose from late 2022 to 2024 while unemployment stayed low, which the fork reads as debt-led.

## Links that did better than a random day

Volatility after a sudden risk-off move (40 of 78 against 15%), weak spending after consumer lender stress (9 of 11 against 36%), a long-end selloff after a rise in term premium (8 of 14 against 25%), and gold after a falling dollar (16 of 40 against 26%). Most other links did no better than chance, or have too few cases to judge.

## One change made after the first replay

Auction conditions first used ten-year percentiles of the raw figures. Dealers' share has shrunk for years, so the condition had not come on since 2020. It now compares each auction with the last 12. No other level was changed after seeing results.
