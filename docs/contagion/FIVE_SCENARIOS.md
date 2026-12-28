# The five added scenarios: how they behaved in the past

Replayed 2026-12-27 over every weekday since April 2013, with the 90th percentile levels and the rules in `REPLAY_RULES.md`. These scenarios have not been tuned. An alarm means at least half of a scenario's conditions with data were on. "False" means no test episode was under way and the S&P 500 did not close 5% lower within 60 days.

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

Two background sources were added on 2026-12-27: a geopolitical news index and the euro-area 10-year yield. They do not switch any condition on.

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
