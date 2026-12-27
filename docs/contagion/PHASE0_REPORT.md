# Contagion Scenario Engine: Phase 0 report

2026-12-27. Inspection only; no app code written. Sources were tested from the local PC, not from Vercel.

## 1. The repo today

**Stack:** React 19, Vite 8, Tailwind 4 and Recharts. Vercel functions in `api/` (plain JS plus one Python file), shared logic in `lib/*.mjs`, Supabase over REST. Pushes to `main` deploy automatically to two Vercel projects: public, and private behind a password and feature flags. There is no CI; the only GitHub workflows are cron jobs. Tests: 13 pass, all on Treasury metrics. ESLint already reports 88 errors.

**Sections, in page order**

| Section | Data | Where |
|---|---|---|
| Alma Centroid, Log, Rules | Supabase, Tradier | private |
| Overnight Context | Yahoo ES and foreign indices | both |
| Vol Surface and Kink Scorecard | Tradier, Yahoo, Supabase | both |
| AI Synthesis | 1min.ai (`gemini-3-flash-preview`) | both |
| Granville gauge, cards, log | hidden (`SHOW_GRANVILLE = false`) | none |
| **Macro Conditions** | Tradier, Finnhub, FRED, ECB | both |
| Treasury Auctions | Fiscal Data, fetched in the browser | both |
| VIX Futures and Fed Rate | vixcentral, Yahoo ZQ, FRED | both |
| Geo Regime, Physical Oil, Analyst card | World Monitor, EIA, FRED, news, Polymarket | private |

**Functions: 12 of 12 used** (Vercel Hobby limit): `aggregate-geo-regime, alma, finnhub, fred, ingest-alma, login, reference, snapshot, synthesis, tradier, vol, vol-history`.

**Tables this repo uses:** `dashboard_snapshots` (215 rows since 2026-07-09), `market_data` (460, since 2025-02), `vol_surface_snapshots` (1,040), `vix_futures_snapshots` and `fed_watch_snapshots` (231 each), `overnight_context_log` (60), `geo_regime_runs` (601), `geopolitical_signals`, `geo_regime_last_snapshot`, `synthesis_cache`, the Alma tables, `noah_sanity_check_log`. The same database also holds the separate VIX decomposition tool's tables; the engine will not touch them.

**Scheduled jobs (GitHub Actions):** dashboard snapshot (2 per weekday), overnight (2), reference (2), vol snapshot (5), geo aggregator (every 12h), geo full scan (1 per weekday). CLAUDE.md records some of these running 5 to 8 hours late.

**LLM path:** `api/synthesis.js` calls 1min.ai with a Supabase cache and one retry. Phase 6 can reuse it.

**Env vars in use:** `FINNHUB_KEY, FRED_KEY, ONEMIN_KEY, TRADIER_KEY, GNEWS_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SNAPSHOT_SECRET, INGEST_SECRET, DASHBOARD_PASSWORD, VITE_SHOW_ALMA, VITE_SHOW_GEO_REGIME`.

## 2. Macro Conditions: inventory and proposed migration

11 cards, built in `src/lib/macro.js` and `src/lib/fred.js`.

| Card | Source and current rule | Proposal |
|---|---|---|
| VIX Level | Tradier; <15 / <20 / <28 / 28+ | **Move**: `vix` |
| Vol Term Structure | VIX/VIX3M; >1.0 backwardation, <0.92 steep contango | **Move**: `vix_vix3m_ratio` |
| Vol Skew (VIX1D − VIX) | >0 front-loaded, < −4 back-loaded | **Retire**: the Kink Scorecard covers one-day vol better |
| Bond Vol | TLT ~30-day IV; 13 / 18 | **Replace** with Cboe VXTLT (daily since 2004). The TLT figure is a live reading with no stored history |
| Dollar (UUP) | one-day move ±0.3% | **Move, changed**: broad dollar index, plus UUP as the daily proxy |
| USD/JPY | ECB daily; one-day move ±0.5% | **Move, changed**: multi-day change |
| Small vs Large Cap (IWM/SPY) | one-day move ±0.3% | **Retire**: no starter scenario uses it |
| HY Credit Spread | FRED ICE OAS; one-day move ±5 bp | **Replace** (see 4b) |
| 10Y Real Yield | one-day move ±3 bp | **Move, changed**: Treasury par real curve |
| 5Y5Y Inflation Fwd | one-day move ±3 bp | **Move** as a supporting indicator |
| 10Y Breakeven | DGS10 − DFII10; one-day move ±3 bp | **Move** as the key inflation indicator |

Seven of the 11 cards judge state from a **one-day change**, so they forget a trend overnight. That is the main thing the engine improves.

**What depends on this section**
- **AI Synthesis** receives every card's label and state. It must be pointed at engine states in the same change.
- **`api/snapshot.js`** recomputes eight of these states into `dashboard_snapshots`. I suggest leaving it alone; it also writes the `market_data` rows Alma needs.
- **`api/fred.js`** is used only by this section. `api/finnhub.js` is also used by the hidden Granville code.

Nothing is removed until you approve.

## 3. Series already ingested

| Series | Now | Reusable? |
|---|---|---|
| VIX, VIX3M, VIX1D, VIX9D | live quote; VIX daily in `market_data` | Yes; backfill from Cboe |
| SPX | `market_data` since 2025-02 | Yes; backfill from Tradier |
| HY OAS, 10Y real, 5Y5Y, 10Y | states in `dashboard_snapshots` since July 2026 | Too short; re-source |
| USD/JPY | live only | Yes; the same source has history |
| WTI, Brent, Brent futures, copper, nat gas | geo panel, latest value only | Brent and WTI; needs history |
| EIA weekly stocks, SPR | live CSV, not stored | Parser yes; needs history |
| Auction metrics | computed in the browser, not stored | `treasuryMetrics.js` is pure and can run on the server |
| Fed path (ZQ implied rate) | `fed_watch_snapshots` | After the fix in section 6. It holds probabilities; the engine would use the implied rate only |
| Geo regime | `geo_regime_runs` | Link read-only |
| **Not ingested** | term premium, 2Y, SOFR, IORB, repo facility, swap spreads, CDX, JGBs, CFTC, custody, TIC, equities, claims, Sahm, SKEW, implied correlation, gold | New adapters |

## 4. Data findings that change the plan

### 4a. FRED's terms conflict with storing FRED data
The [FRED terms](https://fred.stlouisfed.org/legal/terms/) say you may not "store, cache, or archive any portion" of its content or put it in a database without prior written consent. They also bar use in connection with developing or training software and AI. This is my reading, not legal advice, but Phase 2 stores every row and Phase 6 passes values to an LLM. The current dashboard already does some of both.

Most of these series come from public agencies directly, so I recommend **primary sources for everything stored**:

| Need | Primary source | Tested |
|---|---|---|
| 2Y, 10Y, 30Y, real yields, breakevens | Treasury daily CSVs | OK (nominal: 2020 and 2026; real: 2026) |
| SOFR, fed funds and target range, repo operations | NY Fed API | OK, including March 2020 |
| Term premium (ACM) | NY Fed file (10 MB, .xls) | OK, downloads |
| JGB 10Y and 30Y | Japan MoF CSV | OK, file starts 1974 |
| USD/JPY | ECB via frankfurter | OK |
| Yen and Treasury futures positioning | CFTC API | OK, weekly since 2006 |
| VIX, VIX3M, SKEW, implied correlation, VXTLT | Cboe CSVs | OK |
| Equities, ETFs, SPX, GLD (gold proxy) | Tradier (existing key) | OK, GLD and LNC from 2007 |
| Unemployment, Sahm (computed) | BLS API | OK |
| TIC holdings | Treasury | OK |
| Broad dollar, foreign custody holdings | Fed H.10, H.4.1 | Pages load; parsing not tested |
| Oil, diesel, stocks, SPR | EIA API | Needs a free key |
| Core PCE | BEA API | Not tested; needs a free key |
| IORB, loan officer survey, household delinquency | Fed, NY Fed | Not tested |
| **Initial claims** | Labor Dept. | **Refused my request (403)**; manual entry unless another source turns up |

### 4b. High-yield and IG spreads
FRED now serves ICE OAS only from 2023-12-26, so it covers **none** of the 2020, 2022 or 2023 replays. Substitutes:
- CDX IG and HY from irates.today, since 2024-09-03.
- Credit component of the [OFR Financial Stress Index](https://www.financialresearch.gov/financial-stress-index/), daily since 2000. This is the only tested spread-type series covering every replay.
- HYG price, since 2007.

### 4c. irates.today
Its published JSON may be used with attribution, and it is reachable. Limits:
- **History is short:** swap spreads and swaption vol from 2024-07-01, GPU prices from 2025-10-27.
- **1y10y vol is patchy:** 366 readings against 621 for swap spreads. 3m10y has 602, so I suggest it as the key vol measure.
- **CoreWeave CDS is thin and gets rewritten:** 129 readings since 2025-09-30. On 21 December the site corrected 16 past days, one from 1.2 to 533 bp. It should never decide a node's state alone.
- **"Insurer" series are counts of trades that look like insurer hedges.** The site says it never attributes a print to a firm. Show as context only, outside state rules.
- **GPU prices are advertised, not transacted,** and medians move when providers join or leave.

### 4d. What each replay can cover

| Replay | Works | Missing |
|---|---|---|
| Mar 2020 | rates, SOFR, repo, CFTC, vol, JGB, yen, OFR credit, BIZD | swap spreads, CDX, swaption vol |
| Sep–Oct 2022 | same | same, **and nothing in your spec tracks UK gilts** |
| Mar 2023 | same | same, **and nothing in your spec tracks banks** |
| Aug 2024 | adds swap spreads, swaption vol | CDX (starts a month later) |
| Apr 2025 | adds CDX | CoreWeave CDS, GPU prices |
| 2026 | nearly everything | none known |

- The **AI capex scenario cannot be validated** on any episode before late 2025.
- For revised data (unemployment, Sahm, PCE), true point-in-time values come from ALFRED, which has the same terms problem. Otherwise those replays use revised data and must say so.

## 5. Proposed design

**Placement:** replaces Macro Conditions in the same page position. **Private dashboard only** (`VITE_SHOW_CONTAGION=true`), because the public site would republish licensed data. Your call on what the public site shows instead.

**Files:** `contagion/{indicators,nodes,scenarios,schema}/`, `lib/contagion/` (adapters, engine, replay), `src/components/contagion/`. YAML is validated and compiled to a committed JSON file. The Vercel build and a new CI workflow both fail on an invalid or out-of-date file; a failed build leaves the live site as it was.

**Function limit:** fold `api/fred.js` into `api/finnhub.js` with a rewrite so `/api/fred` still works, then use the freed slot for `api/contagion.js`. It should stay out of `OPEN_PATHS`, since that list makes reads public. Cron calls use the existing secret; manual entries use your login cookie.

**Tables** (you would run one SQL file in Supabase):

| Table | Purpose |
|---|---|
| `contagion_observations` | Append-only values, including manual entries with source URL. Adds `released_at` to your fields; replay needs it. A revision is a new row |
| `contagion_states` | Computed state per indicator, node and scenario per day |
| `contagion_events` | Append-only state changes |
| `contagion_annotations` | Your dated notes with source URL |
| `contagion_briefings` | Briefing text plus its inputs |
| `contagion_job_log` | Fetch results for the Data health tab |

**Schedule:** one repeat-safe job, twice each weekday, at about 14:00 and 23:15 UTC. It fetches only what is due, computes states, logs changes, and writes a briefing only if something changed. Late runs do no harm. The history backfill runs once from your PC.

**New keys:** `EIA_API_KEY` and `BEA_API_KEY`, both free.

**Changes I suggest to the spec**
1. **Replace indicator weights with "key" or "supporting".** Weights do nothing under a "2 of 3" rule, and using them would create the composite score you ruled out.
2. **Daily data only in the first version.** Most chain links move over days or weeks.
3. **Add two indicators:** a regional bank ETF (KRE) and UK gilt yields, so the 2023 and 2022 replays test something relevant.

**Manual or paid**

| Item | Free route | Paid option |
|---|---|---|
| BOJ rate, Fed projections, capex guidance, rating actions, BDC PIK share | manual form | mostly news and filings services |
| HY and IG OAS history | substitutes in 4b | ICE |
| Single-name CDS | irates.today, low confidence | S&P Global, Bloomberg, LSEG |
| GPU prices | irates.today | Silicon Data |

## 6. Existing problems found on the way (not fixed)

1. **The Fed rate panel is stuck on the December 9 meeting.** The meeting list in `api/reference.js` ends there, so it still prices off the January contract.
2. **The public site's Tradier key is rejected** (`401 Invalid Access Token` from `/api/vol` and `/api/tradier`), so its vol surface, four vol cards and USD/JPY card have no data. The key needs updating in that Vercel project.
3. **The HY card can contradict itself:** when the spread is unchanged it reads "Stable", but its text says tightening.

## 7. Decisions needed

1. **FRED:** store primary-source data only? (Recommended.)
2. **Macro Conditions:** approve the table in section 2, including retiring Vol Skew and Small vs Large Cap?
3. **Private only?** (Recommended.) If yes, should the public site keep the old section or drop it?
4. **Spec changes:** key/supporting instead of weights, daily data only, plus KRE and UK gilts?
5. **Structure:** approve the function merge, six tables and twice-daily job?
