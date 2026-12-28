# Granville Market Dashboard — Project Reference

## Overview
Pre-market trading dashboard based on Granville's 1960 timing system. React + Vite + Tailwind v4. Deployed on Vercel. Ongoing project.

## Tech Stack
- **Frontend**: React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Recharts, Lucide React
- **Deployment**: Vercel (auto-deploys from `main` branch of `jusjit/granville-market-dashboard`)
- **Local dev**: Two processes required (see below)

## Local Dev Setup
Two servers must run simultaneously:

```
# Terminal 1 — API functions (port 3001)
npm run dev:api        # runs: node local-api-server.mjs

# Terminal 2 — Vite frontend (port 5173)
npm run dev            # runs: vite
```

Open **http://localhost:5173**. Vite proxies `/api/*` to port 3001 via `vite.config.js`.

**Do NOT use `vercel dev`** — it fights with Vite on Windows and serves blank pages.

`local-api-server.mjs` reads `.env` and maps `VITE_*` keys to plain keys for server-side use.

## Environment Variables

### `.env` (local, never committed — see file for actual values)
`VITE_FINNHUB_KEY`, `VITE_FRED_KEY`, `VITE_1MIN_KEY` (VITE_* mapped to plain names by local-api-server), `VITE_SHOW_ALMA=true`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TRADIER_KEY`, `INGEST_SECRET`

### Vercel (TWO projects from the same repo/branch)
- **granville-market-dashboard** — PUBLIC. Shows Overnight, Vol Surface, Synthesis, Treasury Auctions and VIX futures.
- **private-market-dashboard** — PRIVATE (Vercel Authentication enabled). Same + Alma panels via `VITE_SHOW_ALMA=true`.

Env vars on BOTH (no VITE_ prefix — server-side only): `FINNHUB_KEY`, `FRED_KEY`, `ONEMIN_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TRADIER_KEY`, `INGEST_SECRET`, `GNEWS_KEY`.
Private project ONLY: `VITE_SHOW_ALMA=true` (its absence hides Alma on public).

Private project ONLY (in addition to `VITE_SHOW_ALMA`): `VITE_SHOW_GEO_REGIME=true` — enables the collapsible Geo Regime panel. Same on/off pattern as Alma. The contagion engine also needs `VITE_SHOW_CONTAGION=true`, `EIA_API_KEY` and `BEA_API_KEY` there.

## Supabase (project "LalliChaths", https://oteatsbkdamvczdceion.supabase.co)
Tables: `intraday_posts` (Alma daily levels), `weekly_posts`, `market_data` (SPX/VIX OHLC + gaps), `rules` (14 rules, **schema v2** — see below), `dashboard_snapshots` (twice-daily Granville+macro), `synthesis_cache` (id=1 main AI synthesis 2h cache, id=2 treasury auction summary hash-only cache), `overnight_context_log`, `vol_surface_snapshots` (2-hourly vol term structure for history slider), `vix_futures_snapshots` (4-hourly VX monthly futures prices), `fed_watch_snapshots` (4-hourly CME FedWatch probabilities), `noah_sanity_check_log` (weekly Noah Predict sanity check — see below).
- RLS enabled, no policies — only service role key reads/writes.
- `intraday_posts`/`weekly_posts`: unique constraint on `date`, identity ids (for webhook upserts).
- Original data migrated from SQLite (`Alma backtest rules/` folder, gitignored).
- **GOTCHA — raw SQL tables need explicit GRANTs**: tables created via Supabase SQL editor do NOT get PostgREST access automatically. Run `GRANT ALL ON TABLE <name> TO anon, authenticated, service_role;` after creation, or the API will return "permission denied". The Table Editor UI does this automatically; raw SQL does not.

## API Routes (`/api/*.js` — Vercel serverless functions)

### `api/finnhub.js`
- GET `/api/finnhub?symbols=RSP,SPY,...`
- Fetches ETF quotes from Finnhub (free tier — ETF/stocks only, no CBOE indices)
- Returns: `[{ symbol, price, prevClose, pctChange }]`
- Cache-Control: `s-maxage=60, stale-while-revalidate=30`

### `/api/fred` (code in `api/finnhub.js` since the contagion branch; `vercel.json` rewrites the path)
- GET `/api/fred?series=BAMLH0A0HYM2,DFII10,...`
- Fetches FRED economic data server-side (CORS blocked from browser)
- Returns: `[{ id, observations: [{date, value}] }]`
- Cache-Control: `s-maxage=3600, stale-while-revalidate=600`

### `api/synthesis.js`
- POST `/api/synthesis` with body `{ context }` (**rewritten without Granville 2026-11-30**): `buildSynthesisContext()` in `src/lib/synthesis.js` sends macro states, the overnight ES summary, the first 6 vol-surface expiries (IV, forward, kink, events via `annotateEvents`) and the scorecard's next-session one-day vol reading (closure-relative after weekends/holidays). App waits for the vol surface, overnight and `?type=scorecard` (all settled, any may be null) before calling it. Output is `Bottom line:` / `Why:` bullets / `Watch:` (SynthesisPanel still parses the legacy `Session lean:`). The prompt bans direction calls and lets only model-flagged expiries be called kinks (the first test run called the noisy 0DTE a kink). Cache hash prefix `v3:`. The Granville-era prompt notes below are history.
- Calls **1min.ai** to generate the AI synthesis
- **Model**: `gemini-3-flash-preview` (2026-10-14: 1min.ai removed `gemini-2.5-flash` → `UNSUPPORTED_MODEL`, which failed the geo cron daily and broke synthesis; probed alternatives: gemini-3-flash-preview, gpt-5-mini, gpt-4o-mini work; gemini-2.5-pro/2.0/3-pro, all Claude ids rejected. **If cron emails recur, check the response body in the workflow log first, then probe models with a tiny prompt**). Previously `gemini-2.5-flash` (swapped from `claude-sonnet-4-6` 2026-07-17). Measured on THIS prompt: 929 credit vs Sonnet's 17,721 (**~19x cheaper**), same 11-13s latency, Minto structure held. Mirrors the aggregator's swap — see `api/aggregate-geo-regime.js` for the full model comparison (gpt-4o-mini rejected there for shallow output; no Claude Haiku on 1min.ai).
- Retry-once + 3s backoff, 30s per-attempt `AbortSignal.timeout` (gemini's longer calls widen the window for transient 1min.ai gateway 500s). `vercel.json` sets `api/synthesis.js` maxDuration 75 so the retry can actually finish.
- **Format**: `{ type: "CHAT", model: MODEL, promptObject: { prompt, isMixed: false } }`
- **Endpoint**: `https://api.1min.ai/api/chat-with-ai` with header `API-KEY: <key>`
- Response path: `data.aiRecord.aiRecordDetail.resultObject[0]`
- **Minto pyramid output**: prompt requires `Bottom line: …` / `Why:` bullets / `Session lean: …`. SynthesisPanel.jsx parses these into bold lead + bullet list + footer; falls back to plain paragraph if unstructured. Divergence warning forced in as a driver when active.
- Persistent Supabase cache (`synthesis_cache` id=1), 2h TTL + input-hash invalidation. ~4–6 1min.ai calls/day.
- **Treasury route** (`?type=treasury`): same function, routed by query param. Body = `summaryPayload()` from `src/lib/treasuryMetrics.js` — latest clean auction per tenor with, per metric, value / same-tenor baseline avg / Δ / n / pre-graded read, plus flagged rows and the next announced auction. Hash = `v2:` + JSON of the payload (a new auction or changed baseline regenerates), cached in `synthesis_cache` id=2, no TTL. Prompt: cite only computed fields, every weak/strong claim tied to Δ and n, graded metrics only (bid/cover, dealer, direct+indirect), never equate indirect with foreign demand, never mention tails, exactly 5 sentences / ≤150 words (overall → supporting tenors → contradicting tenors → mixed/thin → next auction). Old fixed thresholds (2.5x, 70% indirect, 12% dealer) and the Japan/China/"indirect = foreign central banks" framing were removed 2026-10-04 as unsupported.
- Note: 1min.ai sometimes returns em-dashes as mojibake — cosmetic, from their API encoding.

### CRITICAL: 1min.ai API format
`messages: [{role, content}]` format → **REJECTED** (PROMPT_OBJECT_VALIDATION_FAILED)
`promptObject: { prompt, isMixed: false }` format → **WORKS**

### `api/alma.js`
- GET — latest `intraday_posts` + `weekly_posts` + `market_data` rows + all rules from Supabase
- Evaluates the 12 v2 rules with explicit per-`id` JS (no eval), returns them **ordered by rank** (strongest first); `{ intraday, weekly, market, activeRules, live, touchTimestamps }`
- **Live layer** (added 2026-07-17): fetches a real-time Tradier SPX/VIX quote each call. When the quote is genuinely from today (NY calendar date match via `trade_date`), its `open`/`high`/`low` supersede the stored `market_data` row for rule evaluation — so rules correctly reflect TODAY's open intraday, instead of waiting for the once-daily close-snapshot cron. `live: { isToday, updatedAt, spx: {...}, vix: {...}, gapFromCentroidPct, vixGapPct }`.
- **Touch timestamps**: when `live.isToday` and today's Alma post exists, fetches Tradier 15-min timesales bars for today and walks them to find the first bar overlapping each daily level's ±0.1% band → `touchTimestamps: { centroid, upside_pivot, downside_pivot, upside_target, downside_target }` (each an ISO-shaped string or null). Weekly levels never get a timestamp (checked against the whole week's range, not a single session).
- **GOTCHA — Tradier timesales `time` field is naive America/New_York wall-clock, NOT UTC** (e.g. `"2026-07-17T09:30:00"` = 9:30am ET exactly, no offset marker). Never parse it with `new Date(...)` on a UTC server — that silently mis-shifts it by 4-5h. Pass through as-is; format for display via string slicing (see `fmtEtTime` in `AlmaLog.jsx`).
- `s-maxage=120` (well under the 15-min client poll so a poll never gets stale-by-design data). Live layer is best-effort — any Tradier failure degrades to the stored EOD `market_data` row, never breaks the response.
- Feeds AlmaPanel + AlmaLog (private dashboard only).

### Rules schema v2 (migrated 2026-07-17; source of truth = `Alma backtest rules/alma_rules.json`)
- **Two independent tiers, do not conflate**: `reliability_tier` (VALIDATED/EMERGING/EXPLORATORY — does the stat replicate) and `placebo_status` (PASSED/FAILED/UNTESTED — does the level's *placement* carry information vs just proximity/geometry).
- **A rule is tradeable signal ONLY if `placebo_status='PASSED'`.** Exactly one qualifies: `dont_fade_rule`. Everything else is descriptive context (real numbers, but explained by geometry — e.g. weekly_pivot_touch 86.5% is information-free; prior-week hi/lo beats it).
- `actionable_as_signal` MUST equal `placebo_status='PASSED'` — enforced by a **Postgres CHECK constraint** (`rules_actionable_requires_placebo_passed`), so a violating write is rejected (error 23514) at the DB layer, not just in app code.
- Table columns: id, name, horizon, rank, reliability_tier, placebo_status, actionable_as_signal, condition, finding, stats (jsonb), interpretation, caveats. Recreate via `Alma backtest rules/rules_v2_schema.sql`.
- **Push rules with `Alma backtest rules/push_rules_v2.py`** (reads keys from `.env`, rules-only). NEVER use `migrate_to_supabase.py` for a rules update — it re-pushes posts from the stale SQLite snapshot and would clobber Gmail-ingested posts.
- Validate the JSON with `Alma backtest rules/validate_rules.py` (checks schema + the actionable invariant; reads utf-8-sig).
- AlmaPanel: green reserved for the one Signal rule; VALIDATED badge is grey (a green VALIDATED on an info-free rule was the v1 bug). Each rule shows Signal/Context badge + naive-null inline.
- **Panel layout (updated 2026-08-01)**: Daily centroid card (violet, centroid value + pivots/targets + sigma bands inside) → `AlmaLiveCard` (live SPX/VIX reference — SPX Last, Prev Close, Open, Gap from Centroid, VIX Gap) → Weekly levels card. Centroid is the first thing visible when opening the section. Active Rules (`AlmaActiveRules`, named export) are rendered in App.jsx AFTER AlmaLog, not inside AlmaPanel. **Minto layout (2026-10-05)**: governing line ("Signal active: …" in green, or "No signal today") → validated context rules as one-line takeaways → EXPLORATORY/EMERGING rules collapsed under "Lower confidence". Takeaways are curated in `RULE_TAKEAWAYS` (AlmaPanel.jsx, keyed by rule id; unknown ids fall back to the finding's first sentence) — update them when backtest numbers change. Full finding/interpretation/badges/naive benchmark on click. **Pivot→target gap (2026-10-05)**: ancillary `GapHint` under each daily target = (target − pivot) / (SPX_s1_upper − SPX_center), shown only when > 0. Dot + `gap Xσ` (label hidden on mobile): tight <0.75σ (target hit once pivot touched: up ~47% / dn ~44%, green dot), moderate 0.75–1.25σ (~42% / ~36%), wide >1.25σ (~5% / ~19%) — per-side rates, updated 2026-10-06 from the 376-day 0.1%-tolerance rerun. Hover/tap tooltip adds the 53%-vs-20% pivot-touched-by-10:00 condition (gap <1.25σ only), pivot/target touch times from `touchTimestamps` (median wait ~55m; "no target 2h after pivot → ~13%"), and the caveat from the `target_conditional_timing` rule (tier + target_hits). Context only — no alerts, no new state. `AlmaLiveCard` polls `/api/alma` on its own 15-min `setInterval` in `App.jsx`, independent of the manual Refresh button (cheap: Supabase + a couple Tradier calls, no LLM — unlike the rest of the dashboard which stays manual-only to control 1min.ai/Finnhub cost).
- `AlmaLog.jsx` prefers `live.spx.high/low` (updates continuously) over the once-daily `market_data` snapshot when `live.isToday`, and shows each daily HIT's exact ET timestamp from `touchTimestamps`; weekly hits show "time unknown (weekly)" rather than a fabricated time. **GAPPED status (2026-10-05)**: an untouched directional daily level (upside pivot/target, downside pivot/target) whose ±0.1% band the session OPEN already cleared shows amber "GAPPED · cleared at open X" instead of NOT HIT — it is still not a touch under the backtest rule (the pivot-touch stats only cover sessions opening inside the pivots). Centroid and weekly levels never get GAPPED (no side / no weekly open). **NEAR status (2026-10-14)**: a level whose ±0.1% band was reached but whose exact price never printed shows blue "NEAR · X pts short" instead of HIT (e.g. 10/14 centroid 7795.55 vs session high 7789.15). It still counts as a touch for the backtest statistics (and `touchTimestamps`/GapHint keep the tolerance rule); HIT now means traded through. Header: "N traded through · M within ±0.1% only".
- LLM-facing companion: `Alma backtest rules/alma_rules_prompt.md` (leads with the usage gate). No LLM currently consumes the rules; if wired, use gemini-2.5-flash like synthesis.

### Vol surface (`api/tradier.js` live + `api/snapshot-vol.js` cron + `api/vol-history.js`)
- Compute shared in **`lib/volSurfaceCore.mjs`** (imported by both routes so they never diverge).
- SPX options via Tradier (ORATS greeks): first 4 dailies + Fridays to 60d (max 12 expiries).
- **CRITICAL — SPXW only**: every strike has TWO contracts, SPX (AM-settled) + SPXW (PM-settled). Original bug averaged both → erratic near-dated IV. Now filters to SPXW (SPX fallback).
- **ATM IV interpolated** between the two strikes bracketing spot (distance-weighted) — not nearest-strike snapping (which jumped when spot crossed a strike).
- Uses ORATS `mid_iv` (not last-trade). Per-expiry flags: `wideSpread` (ask_iv−bid_iv >3 vol pts), `lowConfidence` (outside RTH, wide spread, or >20% jump vs last snapshot). Rendered as dashed grey dots + tooltip reasons.
- Forward IV `FIV=√((IV₂²T₂−IV₁²T₁)/(T₂−T₁))`, kink >15% above neighbor interpolation, confirmed = spot IV ≥ 90% forward. `s-maxage=120`.
- **Event calendar (dynamic, replaces hardcoded 2026 array)**: `api/tradier.js` fetches events from three sources in parallel alongside the vol surface computation and returns them as an `events` array in the response. `annotateEvents()` (client-side, `src/lib/volsurface.js`) assigns events to the expiry window they fall in.
  - **FRED** (7 releases): CPI (10), NFP (50), Retail Sales (9), Personal Income/Spending/Core PCE (54), Michigan Sentiment (91), JOLTS (192), Existing Home Sales (291) via `fred/release/dates`. Uses existing `FRED_KEY`. Labels abbreviated for x-axis: CPI, NFP, Retail, PCE, UMich, JOLTS, Homes.
  - **Finnhub**: `/calendar/earnings` queried **per symbol** for 30 SPX mega-caps (`EARNINGS_TICKERS`), batches of 6, cached 6h per warm instance (only when every symbol succeeded). GOTCHA (fixed 2026-11-09): the bulk query is capped at 1500 rows and drops the NEAREST dates first, which silently lost whole earnings seasons. After-close (`amc`) reports are dated to the next business day so they land in that session's expiry window. Free tier returned nothing before ~Oct 2026.
  - **Hardcoded calendars** (3 arrays in `api/tradier.js`, update annually):
    - `FOMC_DATES` — FRED has no clean release for FOMC decision days (release_id=21 is Minutes, 101 is daily). 2026+2027 included.
    - `ISM_MFG_DATES` — ISM Manufacturing PMI, 1st business day of month. ISM not in FRED. Source: ismworld.org/supply-management-news-and-reports/reports/rob-report-calendar/
    - `ISM_SVC_DATES` — ISM Services PMI, 3rd business day of month. Same source.
  - All three fetches are best-effort (`Promise.allSettled` via individual `.catch()`); if any source fails, the others still populate events. Events cached alongside the vol surface response (`s-maxage=120`).
- **Full-curve capture (2026-11-09)**: neo-vix `lib/volSurfaceCapture.mjs` (run from its 5-min cron-job.org `/api/snapshot`, saves when the latest row is 28+ min old, in session) writes to `vol_surface_snapshots` with every expiry out to 45d, correct time-to-expiry, and `events` on each point (from `GET /api/vol-history?events=1`, CDN-cached 1h; `null` = calendar unavailable, `[]` = none known). Those points carry `src: 'neo'`; `/api/vol-history` GET thins them to first 4 + Fridays and recomputes forwards for the Compare slider (limit now 100). The GitHub `vol-snapshot.yml` schedule is the old writer. **GOTCHA (fixed 2026-11-10)**: after 4pm ET Tradier still lists the session's expiry with stale near-zero IV, which made the next expiry a false kink in evening snapshots (11/09 evening rows flagged 11/10, real IV 19.5% vs 18.4%). `computeVolSurface` now drops expiries before today ET, and today's after 16:00 ET. The scorecard only reads in-session snapshots, so it wasn't affected. First CPI session captured 2026-11-10: 14 neo rows, 0DTE IV 21% at open → 27.9% peak 10:55 ET → 17.4% by 2:42, no surface kinks.
- **Kink & event scorecard (2026-11-09)**: collapsible `KinkScorecard` under the Vol Surface (display, per user 2026-11-10: **VIX1D/VIX9D + original 15% rule is the standard**; the next-session readout is the hero; the event-adjusted rule and VIX1D/VIX are only in a collapsed "Background" list; compact label/baseline/forward rows for mobile, no wide tables), data from `GET /api/vol-history?type=scorecard` (CDN 1h), all logic and the fixed rules in `lib/kinkScorecard.mjs` header. One-day premium: VIX1D vs VIX and vs VIX9D (Yahoo), original 15% rule and event-adjusted rule, move ÷ priced and next-day SPX for flagged vs other days, plus the next session's reading. Surface: each window scored once from the last snapshot before it starts; kinks (both rules), macro-event and ordinary windows, realized ÷ implied and SPX direction. Baseline = before 2026-11-09 (where the rules and the exploratory direction pattern were found — flagged days rose more, e.g. VIX1D/VIX9D new rule +39 bp); only forward rows count; descriptive until 40 forward flagged days and 30 finished forward kinked windows. Do not tune the rules. **Event splits (added 2026-11-10, grouping only)**: `eventFlagged`/`eventNotFlagged` (one-day, macro days by the original flag) and `eventKink`/`eventNoKink` (surface, macro windows by the original kink), because an event the market did NOT pay up for is information too. Baseline at add time: event days flagged 76 (+5.9 bp, z 0.735) vs not flagged 31 (−20.4 bp, z 0.782); event windows kinked 3 (realized ÷ implied 1.22) vs not 43 (1.01). **Episode dedupe (2026-11-17)**: surface windows are counted once per END expiry (shortest window = latest start kept), because daily snapshots with different neighbouring expiries produced overlapping windows into the same date (07/27, 07/28, 07/29 → 07/31 were one FOMC week). Baseline after dedupe: 3 kinked episodes (10/26→10/30 FOMC, 08/26→08/28, 07/29→07/31), realized ÷ implied 0.98 vs ordinary 0.81; event windows kinked 2 (1.16) vs not 17 (0.81). Each group dedupes its own list, so the July episode is 07/29→07/31 (decision settled in the near expiry, no FOMC tag) under "kinks" but 07/28→07/31 under "event, kinked". **Earnings rows (2026-11-17)**: `earnFlagged`/`earnNotFlagged` and `earnKink`/`earnNoKink` for mega-cap earnings (`EARN_MEGA`: AAPL MSFT NVDA AMZN GOOGL META AVGO TSLA), grouping only — `typesOf` (rules, event premium, median exclusion) stays FOMC/CPI/NFP. Dates come from the `events` neo-vix stored on snapshot points (one-business-day windows pin a label to a session; after-close reports are already on the next session), so these rows are forward-only (baseline shown as —). `next.earnings` shows on the hero (first: NVDA 11/18). **Readout fixes (2026-11-30)**: (1) one-day rows only score sessions one calendar day after the prior close (by design since registration: a Friday/pre-holiday VIX1D also prices the closure and reads high), but the hero still showed those readings as "Flagged" with nothing logged — 4 of 9 forward flags so far (11/16, 11/23, 11/27, 11/30). `next.scored` now marks them and the hero says "Not scored". (2) Yahoo's daily series includes today's live price as a bar during the session, so the readout moved intraday (11/17: +7.9% at 1pm, +22% at the close) and today was scored on a partial move; `yahooCloses` drops today's bar before 16:20 ET. (3) `nextBiz` skips NYSE holidays (`HOLIDAYS`, update yearly). **Weekend/holiday row (2026-11-30, descriptive)**: sessions after a closure get their own `closureRows` — ratio vs the median of the 20 previous non-event closure ratios, same +15% flag — summarized as `oneDay.*.closure` and never mixed into the weekday rows. On those days the hero headline uses `next.closurePct`/`closureFlag` (the weekday-relative reading is shown as secondary). Baseline: 29 flagged of 177, +25.2 bp vs +12.9, up 69% vs 60%.
- **History = OVERLAY, not replace**: `snapshot-vol.js` (Bearer SNAPSHOT_SECRET) writes `vol_surface_snapshots` every 2h RTH via `.github/workflows/vol-snapshot.yml`; `vol-history.js` lists recent snapshots. VolSurfacePanel "Compare snapshot" toggle keeps the LIVE curve and draws a chosen past snapshot's spot IV AND forward IV as ghosted dashed lines (merged by expiration; rolled-off expiries show on one series only; tooltip shows Δ for both spot and forward IV). Slider appears only with ≥2 snapshots. ⚠️ DST: bump vol-snapshot crons +1h UTC after Nov 1 2026.
  - **Forward IV in snapshots**: each point in the `points` JSONB already stores `forwardIV` (variance-additive computation between adjacent expiries). As of 2026-07-22, also stores `forwardNearExp`/`forwardFarExp` (the specific expiry pair used — lets you distinguish IV shift vs pair roll) and `ivGap` (`forwardIV - spotIV`). Old snapshots have `null` for the new fields but retain `forwardIV` — no backfill needed, no schema migration (all inside existing JSONB column).
  - GOTCHA: snapshots seeded while market is closed are byte-identical (Tradier returns the last session), so scrubbing shows no change — distinct history needs the cron running during live RTH.

### `api/vol.js` (vol complex — shared by Granville volatility signal + macro panel)
- Real CBOE indices via Tradier quotes: VIX1D, VIX9D, VIX, VIX3M
- TLT ~30d ATM IV (live MOVE proxy), USD/JPY via frankfurter.app (ECB daily, no key)
- Client cache: `src/lib/vol.js` `fetchVolComplex()` dedupes in-flight calls. `s-maxage=120`.

### `api/ingest-alma.py` (Python runtime — Alma post webhook)
- POST `{ html, subject }` with header `X-Ingest-Secret: <INGEST_SECRET>`
- Parser functions ported UNCHANGED from `Desktop/Alma Backtesting/alma_pipeline_final.py`
- classify by subject (weekly/week → weekly), date from `post-date` meta tag, Supabase upsert on date
- Gmail Apps Script fires this on new Alma emails. Returns `warnings` when key fields fail to extract → indicates a new vocabulary gap needing regex work.
- `requirements.txt` (repo root): beautifulsoup4

### `api/snapshot.js` (twice-daily snapshots)
- GET `?type=premarket|close`, auth `Authorization: Bearer <SNAPSHOT_SECRET>`
- Recomputes Granville+macro server-side, upserts `dashboard_snapshots` on (date,snapshot_time)
- On close: upserts SPX/VIX OHLC+gaps into `market_data` — GUARDED by Tradier trade_date == today (NY) so closed-market runs can't write stale data
- Trigger: `.github/workflows/dashboard-snapshot.yml` — 14:25/22:05 UTC weekdays (9:25am/5:05pm EST; market-hours crons shifted +1h on 2026-11-09, shift back -1h on Mar 14 2027 — dashboard and overnight also compare the cron string in their run step). Type comes from `github.event.schedule` (NOT the clock — fixed 2026-10-05 after a delayed close run at 01:43 UTC was misfiled as premarket and 10/05 never reached `market_data`; backfilled manually). curl retries 2× with 30s delay. ⚠️ DST: after Nov 1 2026 change crons to 14:25/22:05 UTC. GH repo secret: SNAPSHOT_SECRET.

### `api/reference.js` (VX futures + CME FedWatch snapshots — Reference Data panel)
- POST `/api/reference` — auth `Bearer SNAPSHOT_SECRET`, captures VX futures + FedWatch; called by `.github/workflows/reference-snapshot.yml` at 14:25/22:05 UTC weekdays (EST).
- GET `/api/reference?limit=N` — returns merged snapshot history from `vix_futures_snapshots` + `fed_watch_snapshots` (default 40, max 100).
- **VX futures** — scraped from `https://vixcentral.com/` (FastAPI SSR; CBOE delayed data). The page embeds prices as JS variables confirmed via browser DevTools inspection:
  - `var mx = ['Jul','Aug','Sep',...]` — contract month labels (single-quoted, confirmed format)
  - `var vcurve_data_var = [...]` — live/last traded prices (empty pre-open and weekends)
  - `var previous_close_var = [18.80, 19.30, ...]` — previous settlement (always populated)
  - Uses live prices if ≥4 non-zero, otherwise falls back to prev close. No Tradier needed.
  - **GOTCHA — CORS blocks fetch from browser JS.** vixcentral.com CORS-blocks XHR/fetch from other origins; the data is not available from the client side. It must be fetched server-side (Vercel function). CBOE CDN endpoints (`cdn.cboe.com`) also block non-browser fetches. The vixcentral SSR HTML scrape is the only confirmed working approach.
  - vixcentral.com has a public OpenAPI spec at `/openapi.json`. The `/ajax_update` route is just a keepalive ("hello"); `/ajax_historical?n1=YYYY-MM-DD` returns historical comparison data. Current prices come only from the initial SSR HTML.
- **CME FedWatch** — Yahoo Finance ZQ futures (30-day Fed Funds, CBOT). `ZQ{code}{yr}.CBT` e.g. `ZQQ26.CBT`. Price 96.335 → implied rate = 100 − 96.335 = 3.665%. Linear interpolation across ±2×25bp outcomes from current FRED target range (DFEDTARL/DFEDTARU). FOMC calendar hardcoded in `FOMC_2026` array (update each year).
- `s-maxage=120` on GET; no cache on POST.
- **middleware.js**: both `/api/reference` and `/api/vol-history` are in `OPEN_PATHS` (added after cron exit-code-22 failures — any new cron endpoint must be added here or the private project's Edge middleware will 401 it before the function runs).

### Overnight Context (`lib/overnightCore.mjs`, routed via `api/reference.js?type=overnight`)
- Descriptive only — no signals/scores. Logic in `lib/` (not a Vercel function; same pattern as `lib/volSurfaceCore.mjs`).
- GET `/api/reference?type=overnight` → live context (`s-maxage=120`). POST `?type=overnight&phase=morning|close` (Bearer SNAPSHOT_SECRET) → upserts `overnight_context_log` (PK `session_date`). SQL in the `lib/overnightCore.mjs` header.
- **Data: Yahoo chart endpoint only** — `ES=F` 5m bars, 60d, `includePrePost=true` (~10 min delayed, continuous front month; null bars = 4–5pm CT halt + closed days); `^N225 ^HSI ^GDAXI ^STOXX50E ^VIX` daily (~15 min delayed). Massive (ex-Polygon) Futures Starter $29/mo is the planned upgrade if Yahoo rate-limits.
- All times America/Chicago. Session date of a bar: ≥5:00pm CT → next weekday. Overnight = bars of session D before 8:30 CT; RTH = 8:30–15:00 CT on D. Prior RTH = latest earlier session with RTH bars (handles holidays); half-day detected when the last RTH bar starts before 14:55.
- Gap = ES@8:30 (open of the 8:30 bar; provisional = latest price before then) − prior RTH close. σ = (prior VIX close/100)/√252 × prior close. Labels: flat <0.25σ, moderate ≤0.75σ, large >0.75σ.
- Timing split has 4 segments summing exactly to the gap: post-close (prior close → 5pm reopen), Asia 5pm–1am, Europe 1am–7:30am, pre-open 7:30–8:30.
- Range position: inside / above / below / outside (both sides) vs prior RTH H/L.
- Foreign indices: return vs prior close, z vs own trailing 60 daily-return stdev, flag |z|>1.5, agrees/disagrees with ES direction (n/a when ES gap is flat). Status `closed` (no session for D) vs `not_open` vs `intraday` vs `missing`. **Read AS OF the cutoff = min(now, 8:30 CT on D)** (fixed 2026-10-06): sessions closed by then (Asia) use the official daily close; sessions still trading (Europe) use the last 5m bar before 8:30 (`interval=5m&range=1mo`). So results don't depend on when the cron actually runs — GitHub has been running the 13:45 UTC job 5–8h late, which previously logged full-day DAX/SX5E returns and marked N225/HSI `closed` on every row (the 4 rows 09/30–10/05 were recomputed and backfilled, original `logged_at` kept). Europe at 8:30 CT is a partial return vs a full-day stdev.
- Feed flags: `es_stale` (>25 min old while Globex open), `*_missing`, `*_stale`. Roll-week flag from 9 days before the quarterly 3rd-Friday expiry.
- Cron: `.github/workflows/overnight-context.yml` — 14:45 UTC (8:45am CST, morning row) and 21:15 UTC (3:15pm CST, RTH fill). Morning POST pins `sessionDate` = today CT; close POST fills the latest session (≤ today CT) whose RTH is complete in the feed, so late runs still land on the right row. ⚠️ DST: after Nov 1 2026 shift to 14:45/21:15 UTC. No statistics computed yet by design.

### `api/login.js` + `middleware.js` (private dashboard password gate)
- Edge middleware at repo root; enforces ONLY when `DASHBOARD_PASSWORD` env is set (private project). Public project unaffected.
- Cookie `dashboard_auth` = SHA-256(password), 30 days. Login page: `/login` (LoginGate.jsx in the SPA).
- Excluded paths: /login, /api/login, /api/snapshot, /api/vol-history, /api/reference, /api/aggregate-geo-regime, /api/ingest-alma (own secrets), /assets, favicon.
- **CRITICAL**: any new cron-triggered endpoint must be added to `OPEN_PATHS` in `middleware.js` or it will silently 401 on the private project. Public project has no middleware — only the private one is affected.

### Gmail Apps Script ("Alma Email Ingester")
- `checkForNewAlmaPosts` polls every 15 min (time-driven trigger — verify it exists in Triggers panel!)
- Searches `from:stochvoltrader+market-analysis@substack.com -label:alma-processed newer_than:7d`
- Labels thread only on HTTP 200; failures retry next cycle. Errors visible in Executions log.

### Tradier notes
- Production key, `api.tradier.com`. Real indices work: SPX, VIX, VIX1D, VIX9D, VIX3M. NOT available: MOVE (symbol = Corvex Inc stock!), USDJPY, DXY — no forex.

## Dashboard Sections (in order)
1. **Alma Centroid** — private dashboard only (`VITE_SHOW_ALMA=true`). Layout: Daily centroid card (violet, centroid value + sigma distance from spot + touch %, pivots/targets each with sigma distance + directional touch probability, sigma bands grid with symbol switcher) → Live SPX Reference (SPX Last, Prev Close, Open, Gap from Centroid, VIX Gap) → Weekly levels card → Alma Signal Log → Active Rules (`AlmaActiveRules`, exported from AlmaPanel, rendered in App.jsx after AlmaLog; Minto one-liners, details on click). Touch probabilities are from backtest (`sigma_touch_decay` / `intraday_pivot_touch`), split by upside (n=210) and downside (n=215) — downside has fatter tails (26.2% at 2-3σ vs 12.5% upside). Sigma distance measured from SPX open using half the 1σ band width as the vol unit.
1b. **Overnight Context (descriptive)** — ES overnight OHLC/range/volume vs 20d, gap in pts/σ, range position, timing split, foreign-index spillover z-scores, one-line summary, feed timestamps + stale/missing chips. Both dashboards.
2. **Vol Surface** — SPX term structure, Tradier/ORATS options data. Has its own Refresh button (re-fetches live data without refreshing the full dashboard) + Compare snapshot toggle for historical overlay.
3. **AI Synthesis** — indigo panel, gemini-3-flash-preview via 1min.ai, updates on refresh
**Granville sections 4–6 hidden (2026-11-30, user no longer uses them)**: `SHOW_GRANVILLE = false` in `App.jsx` hides the composite gauge, signal cards and signal log on both dashboards; set it to `true` to restore. Their signals are no longer fetched (saves the Finnhub calls); the synthesis no longer uses them. Header subtitle and footer no longer mention Granville.
4. **Granville Composite** (hidden) — Recharts half-circle gauge (0–100)
5. **7 Granville Signal Cards** — green/yellow/red
6. **Granville Signal Log** — plain-English bullet log
7. **Contagion Scenarios** — private dashboard only; replaced Macro Conditions 2026-12-27 (see Contagion Scenario Engine)
8. **Treasury Auctions** — nominal coupon auctions (2Y 3Y 5Y 7Y 10Y 20Y 30Y, **including reopenings**) from Fiscal Data `auctions_query`, fetched from the browser (no key) and cached 30 min in localStorage (`treasury_auctions_v2`, 330-day lookback, 90-day display). All computation in `src/lib/treasuryMetrics.js` (pure, tested: `npm test`).
   - **Two sources (2026-12-27)**: Fiscal Data's `auctions_query` stopped updating about 2026-10-20, so recent auctions come from TreasuryDirect through `/api/reference?type=auctions` (`lib/treasuryDirect.mjs`; TreasuryDirect blocks browser requests) and are merged in `mergeAuctions`. The panel shows a warning if one source fails.
   - **Classification**: by `original_security_term` (reopenings are published as e.g. "9-Year 11-Month" — the old `security_term` filter silently dropped every 10Y/20Y/30Y reopening). TIPS (`inflation_index_security=Yes`) and FRNs (`floating_rate=Yes`) are Note/Bond rows too — they go to a separate collapsible table and never into baselines (the old "07/23 10Y 2.438%" was the 10Y TIPS; the "07/29 2Y 3.37x 0% direct" was a new FRN).
   - **Columns**: high yield; **Dispersion** = high − median (≥ 0 by construction, bid spread, ungraded — formerly mislabeled "tail"). The real tail (high − when-issued yield at 1pm) is **deliberately omitted** (decided 2026-10-04): Treasury doesn't publish WI yields and the only automatable sources are institutional feeds (CME BrokerTec, Bloomberg/LSEG); no proxies. bid/cover; direct / indirect / dealer / direct+indirect as % of **competitive accepted** (old code divided by total accepted, which includes SOMA + non-comp and understated every bucket).
   - **Baselines**: each metric shows Δ vs the trailing average of up to 6 prior *clean* same-tenor auctions (new issues + reopenings pooled) with n. Graded better/worse: bid/cover (higher), dealer (lower), direct+indirect (higher). Direct, indirect and dispersion show deltas but are not graded. Fixed 2.8x "strong" cue removed.
   - **Validation**: yield jump > 75bp vs prior clean same tenor, buckets ≠ competitive accepted (±0.5%), high < median, missing fields → amber "check" badge, row dimmed and excluded from baselines and the LLM.
   - **Next auction**: earliest announced coupon auction with no results yet (Fiscal Data lists announced auctions ~1 week ahead).
   - `scripts/treasury-backfill-diff.mjs` prints old-vs-new diff (wrong rows, missing rows, mismatched values, flags).
   - Indirect ≠ foreign: never label it that way in UI or prompts.
9. **VIX Futures & Fed Rate %** — collapsible; VX monthly futures (vixcentral/CBOE delayed) + CME FedWatch (ZQ futures/FRED). Snapshot slider for historical comparison. Populated by 4-hourly cron.
10. **Geo Regime** — collapsible, private dashboard only (`VITE_SHOW_GEO_REGIME=true`). Two-tab layout (Main / Diagnostics, violet pill-button switcher). **Main tab**: World Briefing (Minto pyramid — bold bottom line + per-theme/region cards with source convergence badges), Trajectory Layer (7/14/30d trend sparklines per theme bucket from 30 days of `geo_regime_runs`, GDELT headline volume sparkline), Market Pricing (unchanged 4-tile grid), Breaking Headlines (broadened to all languages, no `sourcelang:english` filter). **Diagnostics tab** (pipeline debugging): Regime Summary severity tiles, Stale Risk Tiers, Monitored Signals, Recent Runs (10 Minto-style expandable cards with full considered/excluded/token detail). Data from unauthenticated GET on `/api/aggregate-geo-regime?window=30`.

## Vercel Function Count (Hobby plan limit: 12)
Current count: **11 JS + 1 Python = 12 total** (at the limit).
- JS: `finnhub` (also serves `/api/fred`), `contagion`, `synthesis`, `alma`, `tradier`, `vol`, `vol-history`, `snapshot`, `login`, `reference`, `aggregate-geo-regime`
- Python: `ingest-alma` (counts as a function; `requirements.txt` triggers Python runtime)
- **Do not add new function files without deleting/merging an existing one.** The Python file counts even though it has a `.py` extension. Merging two JS handlers into one file (GET + POST on same route) is the standard approach to stay under the limit.

## Granville Scoring System

### Signal Definitions (`src/lib/signals.js`)
| ID | Label | Numerator | Denominator | Notes |
|----|-------|-----------|-------------|-------|
| breadth | Breadth/Leadership | RSP | SPY | Double-weight (40/20/0), neutral band ±0.5% |
| defensive | Defensive Rotation | XLP | XLY | Inverted, ±0.5% |
| credit | Credit Confidence | HYG | LQD | ±0.5% |
| bellwether | Bellwether Semis | SOXX | SPY | ±0.5% |
| volatility | Volatility Proxy | VIXY | — | Absolute: ≤$17 bull, ≥$25 bear; inverted |
| riskAppetite | Risk Appetite | SPHB | SPLV | ±0.5% |
| transport | Transport/Economy | IYT | SPY | ±0.3% neutral band |

### Scoring Rules
- `MAX_RAW = 160` (6×20 + 40 for double-weight breadth)
- Each signal: Bull=20, Neutral=10, Bear=0 (breadth: Bull=40, Neutral=20, Bear=0)
- `compositeScore = round((rawTotal / 160) * 100)`
- **Divergence penalty**: SPY rising AND RSP/SPY falling → cap composite at 60
- `displayScore` always shown as /20 (normalized)

### Market Phases
- ≥67: Bull Phase 1/2/3 (based on delta)
- ≤33: Bear Phase 1/2/3
- 33–67: Transitional

## Macro Signals (removed 2026-12-27)
`src/lib/macro.js`, `src/lib/fred.js` and `MacroCard.jsx` were deleted when the contagion engine replaced the section. `api/snapshot.js` still computes its own macro states for `dashboard_snapshots`.

**Note**: Finnhub free tier blocks `^VIX`, `CBOE:VIX`. Use ETF proxies: VIXY ≈ VIX, VIXM ≈ VIX3M.

## Key Source Files
```
src/
  App.jsx                  # orchestrates fetches, renders all sections
  lib/
    finnhub.js             # prefetchQuotes() / getQuote() — client-side cache
    signals.js             # SIGNAL_DEFS, fetchAllSignals(), scoring logic
    synthesis.js           # fetchSynthesis() — POST to /api/synthesis
    referencedata.js       # fetchReferenceLatest() (latest snapshot for panel),
                           # fetchReferenceHistory(limit) (history for slider)
  components/
    ScoreGauge.jsx         # Recharts half-circle, divergence warning banner
    SignalCard.jsx         # green/yellow/red, "2× weight" badge for breadth
    SynthesisPanel.jsx     # indigo panel, loading/error/paragraph states
    SignalLog.jsx          # plain-English bullet log, direction arrows
    ReferenceDataPanel.jsx # collapsible VX futures + FedWatch charts + snapshot slider
api/
  finnhub.js               # serverless — Finnhub proxy + FRED proxy (/api/fred rewrites here)
  contagion.js             # serverless — contagion data health, ingest, manual entry
  synthesis.js             # serverless — 1min.ai proxy
  reference.js             # GET history + POST snapshot (VX futures + FedWatch)
  vol-history.js           # GET vol snapshots + POST vol snapshot (merged handler)
local-api-server.mjs       # local dev only — runs api/* as HTTP server on :3001
```

## Data Flow
```
App.jsx refresh()
  ├─ vol surface, overnight, reference, auctions, Alma, geo: each fetched on its own
  └─ after vol surface + overnight: scorecard + contagion board (private only) → /api/synthesis
ContagionSection fetches its own data from /api/contagion
```

### `api/aggregate-geo-regime.js` (Ben Kim Geo Monitor aggregator)
- GET/POST, auth `Authorization: Bearer <SNAPSHOT_SECRET>`
- Pulls geopolitical signals from worldmonitor.app public API (Hormuz tracker,
  chokepoint status, shipping stress, theater posture, CII — all 31 Tier-1 countries,
  cross-source convergence signals, UCDP reduced to top-25 country event/death counts)
  + FRED (HY OAS, USD/JPY, WTI spot, VIX as market-pricing cross-checks). Upstream
  `list-market-implications`/`get-regime-history` are Pro-gated (401) — not usable.
- **worldmonitor API auth**: needs browser User-Agent (Cloudflare 403 otherwise) and a
  `wms_` session token from `POST /api/wm-session` sent as `X-WorldMonitor-Key` for
  `/v1` gateway endpoints (401 otherwise)
- **Model**: `gemini-3-flash-preview` via 1min.ai (was `gemini-2.5-flash` until 1min.ai removed it 2026-10-14; before that swapped from `claude-sonnet-4-6`
  2026-07-16). ~8-13x cheaper in 1min.ai credit (~17-30K credit vs Sonnet's
  ~180-250K per call), comparable analytical depth. No Claude Haiku available
  on 1min.ai. gpt-4o-mini rejected for noticeably shallow output. `MODEL`
  constant at the top of the file — change there to swap models.
- **Retry + timeout**: 3 attempts with increasing backoff (0s, 3s, 6s).
  Each attempt capped at 120s via `AbortSignal.timeout` (raised from 60s
  on 2026-07-21 — gemini routinely needs 40-60s). Worst case ~369s LLM +
  ~30s signal gathering. `vercel.json` sets `maxDuration: 480` for this
  function. Both workflow yml files have `curl --max-time 460`. Third
  retry added 2026-07-27 after ~20% cron failure rate from back-to-back
  1min.ai transient 500s/timeouts.
- **Prompt design** (updated 2026-07-26): geo-only edge-detector — assesses
  risk purely from geopolitical, conflict, and supply-chain signals. Market
  pricing (VIX, HY OAS, USD/JPY, WTI) is explicitly excluded from the LLM's
  severity scoring and considered/excluded reasoning (was previously used as
  a gating filter — "flag ONLY if the market hasn't fully priced it yet" —
  which suppressed valid flags when VIX was low). Market data is still
  fetched from FRED but stored separately as `market_pricing` in the
  snapshot and displayed as an independent comparison panel in the dashboard.
  Prompt specifies INTEGER 0-100 for confidence and alma_reversion_confidence
  (gemini returns 0-1 scale without this). No API-level prompt-caching lever
  in 1min.ai — checked 2026-07-12.
- **Counter-evidence requirement** (added 2026-09-13, recency enforced
  2026-09-17): SYSTEM_PROMPT requires the LLM to search for RECENT (last
  30 days) de-escalation evidence per flagged theme. Explicitly bans citing
  stale events (old MOUs, months-old talks) as counter-evidence — "stale
  counter-evidence is worse than none because it creates a false sense of
  balance." UI renders as green "De-escalation watch" line on theme cards
  with assessment age shown, suppressed after 30 days (or grey "No
  meaningful de-escalation signals" when none found). `CounterSignals`
  component in `GeoRegimePanel.jsx`.
- **Headline grouping preservation** (fixed 2026-11-30; the 2026-09-17 attempt
  never worked because `readLastSnapshot` didn't select `headlines`): on a
  gated-skip, or when `analyzeHeadlines` fails, the prior articles+analysis are
  kept together (group indices point into their own article list).
- flagged=true → upsert `geopolitical_signals` (history trigger appends transitions);
  `current_regime` VIEW is what the dashboard will eventually read as a gate/weight
  on Granville timing rules (never an entry signal). Cross-repo wiring is a future step.
- EVERY run (skipped, gated, or full-scan) inserts a labeled row into `geo_regime_runs`
  (verdict jsonb + `categories_considered` + `categories_dismissed_reason` +
  `run_type` + `diff` + `token_usage` per category) for later analysis of what
  precedes real market moves. Insert is best-effort — failure surfaces as
  `runRecordError`, never drops the verdict.
- **Private-project gotcha**: middleware.js password gate 401s any /api path not in
  OPEN_PATHS *before* the function runs — new cron endpoints must be allowlisted
  there (aggregate-geo-regime was added 2026-07-11 after the cron failed with 401).

#### Diff-gate (added 2026-07-12 — cost reduction, no signal tracking removed)
Three run modes, tagged via `geo_regime_runs.run_type`:
- **gated-skip**: fresh pull compared against `geo_regime_last_snapshot` (raw +
  bucketed state from the last run — NOT synthesis output, cheap Supabase-only
  comparison, no LLM). If nothing crossed a material-change threshold, the LLM
  is skipped entirely — **0 tokens** — and a lightweight run row is still logged.
- **gated-triggered**: something changed → calls the LLM with a delta prompt:
  chokepoints (+ hormuz) always sent in full (core to the trading thesis — this
  was the "adjust if there's a better rule" default, kept as-is after review);
  every other category sent in full ONLY if it appears in the diff, otherwise a
  compact bucketed summary line. This is the routine `geo-regime-aggregator.yml`
  cron (every 12h since 2026-08-29; was 8h since 2026-08-12, originally 4h —
  reduced to cut 1min.ai usage).
- **full-scan**: always the complete dataset regardless of diff.
  `geo-regime-full-scan.yml` cron, 1x/day (21:05 UTC weekdays = 5:05pm EDT
  close; reduced from 2x/day on 2026-08-29 to cut 1min.ai usage — full-scan
  always calls the LLM, so it's the biggest cost lever) — `?scan=full`. Preserves full
  `categories_considered`/`categories_dismissed_reason` coverage periodically
  even though routine runs now only re-examine what moved.
- `?force=1` bypasses the gate but stays in gated-triggered (delta) mode — for
  manually testing the routine path without waiting for a real change.
- Threshold constants live in `THRESHOLDS` at the top of the file (chokepoint
  disruption score, CII points, UCDP event/death counts, shipping change %,
  theater active flights) — tunable, flagged as such in the code. FRED/market
  thresholds removed 2026-07-26 when market data was decoupled from diffing.
- **Real measured token usage** (2026-07-12, claude-sonnet-4-6 via 1min.ai,
  from `aiRecord.metadata` — not estimated): full-scan ≈ 20.8K input / 23.2K
  total tokens per call. Gated-triggered with only 1 of 11 categories changed
  ≈ 9.4-10.4K input / 11-12.4K total tokens (~50% below full-scan even when
  something DID change, because unchanged categories are summarized not
  resent). Gated-skip = 0 tokens by construction — the code returns before
  `callOneMin` is ever invoked. At 6x/day on the 4h cron, if most runs skip or
  hit small deltas, real daily usage drops sharply from the pre-diff-gate
  baseline of ~13K tokens × 6 calls region into far fewer full-payload calls.
  Exact savings depend on how often the tracked signals actually move —
  reviewable later via `run_type`/`token_usage` in `geo_regime_runs`.
- **Bug caught during verification**: `gatherSignals()`'s keys don't match
  `computeMaterialState()`'s keys 1:1 (`shippingStress` vs `shipping`,
  `theaterPosture` vs `posture`, `riskScores` vs `cii`, `crossSourceSignals`
  vs `crossSource`, `ucdpSummary` vs `ucdp`, `wtiSpot` vs `wti`). The delta
  prompt builder originally checked changed-category membership using the
  wrong key namespace, silently summarizing those categories even when they
  materially changed. Fixed via an explicit `SIGNAL_TO_MATERIAL_KEY` map
  (now 7 geo-only keys after market data was decoupled 2026-07-26);
  verified by asserting `JSON.stringify(fullPayload).length ===
  JSON.stringify(signals).length` when every category is flagged changed.
  Watch for this class of bug if either object's key set changes again.

#### Diff-gate tuning (2026-07-14 — the gate was never actually skipping)
A diagnostic pass on the first 18 real production cron runs found **0
gated-skip runs** — posture fired on 93% of cycles, crossSource 86%, cii 71%,
effectively defeating the gate for most of the day. Root causes, confirmed
live (not just theorized) before fixing:
- Pulled `get-theater-posture` twice, 4 minutes apart, no code changes, no
  real event: `south-china-sea.activeFlights` moved 3→1 — under the OLD
  5-count bucket that alone crosses a bucket boundary. Upstream counts are
  genuinely noisy at single-digit scale on a multi-minute cadence; a 4h cron
  will accumulate enough drift to trip a tight bucket almost every cycle.
- `crossSourceSignals[].id` is compound (`"risk:ua"`, `"gpsjam:western-europe"`).
  The old keyOf (text before the first colon) collapsed different countries
  under the same category into one "entity," so a top-ranked-country rotation
  (`risk:ua` → `risk:ru` — a different real signal) looked like one entity
  changing value every cycle.

Fixes (in `THRESHOLDS`, `HYSTERESIS_CATEGORIES`, `resolveGatedDiff()`,
`CROSS_SOURCE_KEY_OF`):
- `theaterActiveFlights` 5→15, `ciiCombinedScore` 10→20 (widened).
- posture + cii additionally get **two-poll hysteresis**: a deviation is only
  promoted to "material" once the SAME value is observed on two consecutive
  4h cycles. `geo_regime_last_snapshot.pending` holds the not-yet-confirmed
  candidate between runs (new column, migration
  `supabase_geo_regime_hysteresis.sql`). Nothing else got hysteresis —
  chokepoints/shipping/ucdp/hormuz/FRED proved stable in the same data and
  don't need the extra 4h detection delay.
- crossSource keyOf fixed to keep the full compound id intact (`CROSS_SOURCE_KEY_OF`).
- full-scan mode bypasses hysteresis entirely — always promotes/resets the
  confirmed baseline across every category, consistent with its "always
  complete dataset" contract.
- Unit-verified (4 synthetic scenarios: single-poll noise suppressed,
  revert-before-confirm clears the pending candidate, sustained 2-poll
  change promotes with a clean delta, non-hysteresis categories unaffected)
  before any live call. First live run post-deploy: posture matched the
  confirmed baseline exactly (no deviation at all); cii deviated but was
  correctly held as `pending` rather than promoted — visible directly in
  `geo_regime_last_snapshot.pending`. Tokens on that run: 11.2K input / 13.1K
  total, already below the typical pre-fix 14-17K.
- Review `run_type` counts in `geo_regime_runs` after a few more days to
  confirm gated-skip actually starts appearing at a reasonable rate; if
  posture/cii still fire most cycles, the next lever is widening further or
  extending hysteresis to more categories — not reflexively, only where
  production data shows real noise (same discipline as this pass).

### Geo Regime Panel (shipped 2026-07-22, redesigned 2026-08-02)

Collapsible panel on private dashboard (`VITE_SHOW_GEO_REGIME=true`), renders
between Reference Data and Alma. Two-tab layout (Main / Diagnostics) with
violet pill-button switcher (same pattern as AlmaPanel sigma band selector).

**Main tab** (default — situational awareness):
1. **World Briefing** (added 2026-08-02, geo map 2026-08-28) — Interactive SVG
   world map as the face of the briefing. Continents rendered from **real geo
   data**: `src/lib/worldMapPath.js` (auto-generated from world.geo.json /
   Natural Earth via equirectangular projection, viewBox 960×480, lat range
   [85,-60], Antarctica excluded, ~87KB path — regenerate with the genmap
   script if needed: x=(lon+180)/360*960, y=(85-lat)/145*480). Marker coords
   use the same projection. 8 region markers with
   severity-colored pulsing dots (red=critical, amber=elevated, indigo=watch),
   7 chokepoint diamonds with labels, curved connection arcs between related
   active regions. **Critical (red) regions auto-expand** their detail cards
   below the map; elevated/watch regions are click-to-expand. ViewBox 960×480
   for mobile readability. Below the map: Minto pyramid from LLM `briefing`
   field: bold bottom_line sentence at top, then per-theme/region cards with
   situation detail and source convergence badges (using `Tip` tooltips).
   Graceful fallback ("Briefing unavailable") for pre-prompt-change runs.
2. **Assessment History** (added 2026-08-02, redesigned 2026-08-09, updated
   2026-08-17) — 7/14/30-day confidence bar chart + reasoning timeline. Bar
   chart: one bar per assessed run, color-coded by severity (red ≥80, amber
   ≥60, blue ≥40, grey below), red dots mark flagged runs, clickable. Each
   assessment shows **confidence delta** vs previous run (green = decreasing
   risk, red = increasing). **"What changed" diff (added 2026-08-29)**: beyond
   the raw delta number, each entry computes a concrete comparison vs the prior
   assessment — a one-line collapsed summary (`changed: <cat> → <cat> · +N
   signals · −N signals`) and an expanded "What changed since prior assessment"
   block showing flag change, risk-category transition, **inputs that moved**
   (from the run's `diff` — which material categories crossed threshold), **new
   signals** (green, appeared this run) and **cleared signals** (struck-through,
   dropped since last run). `reasoningTimeline` now includes `diff` (category
   keys). Signal sets compared via `displaySource`-normalized names.
   Expanded view also shows: bottom line, reasoning text,
   **categories assessed**, **dismissed categories with reasons** (explains
   why categories were NOT flagged — key for understanding score changes),
   and key signal badges (capped at 8 with "+N more"). API `reasoningTimeline`
   now includes `categories_considered` and `dismissed` (from
   `categories_dismissed_reason`). `displaySource()` maps raw signal IDs to
   human-readable names.
3. **Market Pricing** (revised 2026-08-12) — geo-relevant commodities from
   FRED: WTI Crude (DCOILWTICO), Brent Crude (DCOILBRENTEU), Natural Gas
   Henry Hub (DHHNGSP), Copper monthly (PCOPPUSDM). Gold removed 2026-11-30 (FRED
   GOLDAMGBD228NLBM returns 400); source-error URLs are now key-redacted
   (`redactKeys`) because they are stored and served publicly. Each tile labeled with its geo-theme relevance. Removed
   VIX/HY OAS/USD/JPY (redundant with main dashboard). Baltic Dry Index
   not available on FRED — would need external source.
4. **Polymarket Layer** (added 2026-08-12, tightened 2026-08-17) — dynamic
   search across Polymarket events. Scans up to 600 events via Gamma API
   (`gamma-api.polymarket.com/events`, no auth), matches questions against
   10 regex patterns in `POLYMARKET_SEARCH_TERMS` focused on **commodity
   prices and war-escalation** only: Hormuz/Iran blockade, oil/crude prices,
   natural gas/LNG, Taiwan invasion/SCS conflict, copper/semiconductor
   shortage, China tariffs/embargo, Iran nuclear, gold prices, Suez/Red
   Sea shipping, BOJ rates. Broad political matches (Israel/ceasefire/Gaza,
   recession, generic trade war) removed — were pulling irrelevant markets.
   `POLYMARKET_EXCLUDE` filters Russia/Putin/Ukraine.
   **Energy augmentation (added 2026-09-08)**: real oil/energy markets (WTI &
   Natural Gas price ladders, OPEC, crude reserves) do NOT appear in the general
   `/events` listing (ordered by volume, dominated by sports/crypto), so
   `fetchPolymarketEnergy()` hits the `public-search?q=` endpoint explicitly for
   `POLYMARKET_ENERGY_TERMS` (oil, crude oil, opec, natural gas, wti crude).
   Price-ladder events carry ~20 strikes, so per event we keep BOTH ends of the
   distribution (updated 2026-09-08): the 2 most-probable **near-money** strikes
   AND the 2 lowest-probability **tail/shock** strikes (prob floor 0.008 so
   spike/crash extremes like "WTI hits $105" / "WTI drops to $80" survive — a
   flat highest-prob cap would drop them). Event title must independently look
   energy-related (guards against e.g. "brent" matching a baseball player).
   Final result reserves 3 near + 3 tail energy slots + top 12 general (deduped
   by slug); energy grouped near→tail, general sorted by probability — so both
   the base case and the oil-shock tail are always represented. Fetched live in
   parallel with Supabase.
5. **Headlines** (redesigned 2026-08-02, updated 2026-08-28) — dual-source
   headline fetching: **GNews.io as primary** (7 geo-focused search queries,
   10 articles each, 1.5s delays between queries to avoid rate limiting from
   Vercel IPs, free tier with 12h delay, 100 req/day), **GDELT as fallback**
   (5 batched queries with 5.5s delays, fires only if GNews returns <5
   articles). Response tracks `source` field (`gnews`/`gdelt`/`gnews+gdelt`).
   Per-query logging for diagnosing which queries succeed on cron runs.
   **Title-similarity dedup** (2026-08-28): syndicated/wire articles appearing
   on multiple outlets are deduplicated by normalized title match, substring
   containment (>20 chars), and 70%+ word overlap — applied to both GNews
   and GDELT fetchers. Env var: `GNEWS_KEY` (server-side, both Vercel
   projects). GNews search
   terms: Hormuz/Red Sea/Houthis, Taiwan/SCS, sanctions/tariffs, OPEC/oil/
   LNG, NATO/missiles/nuclear, cyber/infrastructure, semiconductors.
   LLM analysis groups headlines into 5-8 themes with importance rating
   (high/medium/low), context sentence, and convergence detection. Expandable
   per-group source lists, capped at 5 visible badges with "+N more" overflow.
   Stored in `geo_regime_last_snapshot.headlines` jsonb. Runs every 12h with
   the cron. Skipped on gated-skip to reduce token burn (2026-08-12).

**Diagnostics tab** (pipeline debugging — all former default-view content):
1. **Regime Summary** — severity tiles (Oil Shock, Carry Unwind, Equity
   Drawdown, Safe Haven, Freight Shock) with escalating count.
2. **Stale Risk Tiers** — amber warning for warRiskTier unchanged >14 days.
3. **Monitored Signals** — 5 seed signals with category/state/implication.
4. **Recent Runs** — 10 Minto-pyramid expandable cards with full
   considered/excluded reasoning, diff badges, token usage, tooltips.

**LLM prompt change** (2026-08-02): SYSTEM_PROMPT output spec now includes
`briefing: {bottom_line, themes: [{region, situation, sources_confirmed}]}`.
Minto pyramid style — bottom line first, then per-theme situational detail.
Pure geopolitical language, no market-implication framing. Adds ~100 tokens
to LLM output per call.

**API `handleReadOnly` change** (2026-08-02, updated 2026-08-09): accepts
`?window=N` (max 30). Fetches trajectory rows (trimmed columns) + 20 most
recent assessed runs with full verdict (for reasoning timeline) in parallel.
Returns `trajectory`, `reasoningTimeline` arrays alongside existing response.

**Headline fetch** (2026-08-09, rewritten 2026-08-17): GNews.io primary
with GDELT fallback. GNews runs 7 keyword searches (no rate-limit
issues, ~2-3s total). GDELT fallback uses 5 batched queries with 5.5s
inter-batch delays (~25s total). `gdeltFetchWithRetry()` retries 2x
with 6s backoff, sends User-Agent/Referer headers, handles 200-status
rate-limit responses. Previous approach of one large 28-term GDELT OR
query was consistently rate-limited — GDELT treats multi-term queries
as "larger queries" requiring special access.

**API `handleReadOnly` change** (updated 2026-08-12): now also fetches
Polymarket prices in parallel with Supabase reads. Returns `polymarket`
array in response.

**Files**:
- `api/aggregate-geo-regime.js` — unauthenticated GET returns read-only regime
  data (10 full runs + up to 180 trajectory rows with `?window=30`). Same
  file as the cron POST handler (no extra Vercel function).
- `src/lib/georegime.js` — client fetch wrapper (passes `?window=30` by default).
- `src/components/GeoRegimePanel.jsx` — two-tab panel component.
- `src/App.jsx` — wired with `SHOW_GEO` flag, `geoData`/`geoLoading`/`geoError`
  state, fetched on `refresh()`.

**Related infrastructure** (unchanged):
- Cron: `.github/workflows/geo-regime-aggregator.yml` — every 12h + workflow_dispatch; `geo-regime-full-scan.yml` — 1x/day weekday close
- Supabase schema: `../geo-monitor-scaffold/*.sql` (all applied)
- worldmonitor clone: `../worldmonitor` (branch `geo-variant`)

### Physical Oil + Analyst Views (added 2026-11-30)
Both are descriptive and **never reach the geo verdict prompt or confidence score**.
- `lib/physicalOil.mjs` — computed live in the unauthenticated GET (`physical` in response). Brent spot (FRED DCOILBRENTEU, ~1wk lag) minus Yahoo `BZ=F` close on the same date (+20-session avg; small gaps are timing noise); EIA weekly stocks + refinery utilization from keyless `ir.eia.gov/wpsr/table1.csv` / `table9.csv`; Hormuz/Bab el-Mandeb/Suez flows reused from World Monitor `raw.chokepoints` (PortWatch-derived; excludes AIS-dark ships).
- `lib/ruinsReport.mjs` — Ruins Report daily Debrief from `ruinsreport.substack.com/feed`. On LLM runs only, and only when a new Debrief appears (~15.5K 1min.ai credit each), extracts `analystCalls` + `missedStories` (vs our headlines). Stored in `geo_regime_last_snapshot.headlines.ruins`; each fresh result is also saved to that run's `geo_regime_runs.verdict.ruins_report` for future grading (no grading yet).
- UI: `src/components/PhysicalOil.jsx` (`PhysicalOil`, `AnalystCard`).
- Local preview servers could not reach outside APIs (2026-11-30); verified UI with a captured response.

### Headline pipeline (rebuilt 2026-12-06)
Audit against 12 Ruins-reported events: the old GNews-only set (7 broad queries, 10 results each, 12h delay) held 4/12. Broad topic searches crowd out smaller developments; every missed event was findable with a specific search.
- `lib/headlineSources.mjs`: `CORE_QUERIES` (specific actors/places, replacing generic "trade war"/"cyber attack"), dynamic queries (red chokepoints + top-3 non-core CII countries from World Monitor), and **Ruins follow-ups** (each missed story carries an LLM-written `query`; searched next run for 72h, always kept, hit counts saved as `missedStories[].followUpHits`).
- Sources: GNews (first 10 core queries, ~100 req/day free tier shared with cron runs) + Google News RSS (unofficial, no key, `when:2d`, 10/query). GDELT only if <5 total.
- **No per-story cap**: near-duplicate titles merge into one cluster with `copies`/`outlets`; the LLM sees `[xN]` and treats wide coverage as importance (a viral story is a signal, not noise). Selection keeps priority clusters, then copies>=3, then round-robin by rank, max 150.
- `headlines.queryStats` records per-query counts only (no extra calls). Watch it for a source going dark (`error`/`n: 0`).
- Verified from Vercel 2026-12-06: Google News RSS reachable (155 articles/17 searches), but a 17-wide parallel burst drew one HTTP 429, so searches now run 4 at a time with one retry (`fetchGoogleMany`). Ruins follow-ups were not yet exercised live (needs the first Debrief analyzed with the new `query` field).

### Geo monitor predictive review (2026-11-30)
535 runs Jul 11–Nov 30: 531 flagged; confidence showed no usable oil-price edge (Nov avg 86 while WTI fell ~18%). User's view: tensions are genuinely extreme, no pre-conflict baseline exists, and paper oil often diverges from physical reality — hence the Physical Oil card.

### Noah Predict Sanity Check (added 2026-09-13, DISABLED 2026-11-30)
Disabled at user request (not working properly / not helpful). Scheduled task `noah-sanity-check` is paused; do not re-enable unless asked. Details below are historical.

Weekly automated comparison of Geo Monitor trajectory vs Noah Predict's
independent `risk_current_read` assessment. Runs as a **Claude desktop
scheduled task** (not GitHub Actions) because Noah is an MCP tool, not a
REST API.

- **Supabase table**: `noah_sanity_check_log` — columns: `date` (unique),
  `theme`, `geo_monitor_read` (JSONB — trajectory state at run time),
  `noah_read` (JSONB — Noah signal state + evidence summary),
  `market_state_at_log_time` (JSONB — relevant prices for that theme),
  `market_outcome_7d`/`market_outcome_30d` (JSONB — backfilled later),
  `noah_job_id`, `status` (completed/quota_exceeded/error), `error_message`.
  Migration: `scripts/noah-sanity-check-migration.sql`.
- **Scheduled task**: `noah-sanity-check` — runs every Saturday ~9:17am local.
  Uses `scripts/noah-sanity-check.mjs` helper (subcommands: `get-theme`,
  `log`, `backfill`).
- **Theme selection**: highest-confidence flagged run from Trajectory Layer
  (past 7 days), falls back to regime view severities.
- **Theme-to-market mapping**: oil → WTI/Brent (FRED), carry → USD/JPY +
  VIX, equity → SPY + VIX, haven → Gold + VIX, freight → WTI + NatGas.
- **Noah shape**: `risk_current_read` ONLY — never `forecast_this` (known
  quality issue: defaults to thin historical prior with no current evidence).
- **Quota**: Noah free beta tier, ~13 connected investigations/month,
  refreshing monthly. Weekly cron = ~4-5/month. On quota error, logs row
  with `status='quota_exceeded'` and skips (no retry).
- **Market outcome backfill**: `backfill` subcommand checks for rows where
  7d or 30d have passed, fills `market_outcome_7d`/`30d` from FRED (daily
  series, ~1 day lag) + frankfurter.app (USD/JPY). Finnhub only gives
  current quotes, not historical — SPY/VIXY backfill not available via
  Finnhub.

## Contagion Scenario Engine (Phases 0-6)
Replaced Macro Conditions, which is gone from both sites; private dashboard only (approved 2026-12-27). Plan and data findings: `docs/contagion/PHASE0_REPORT.md`. User checkpoints: after Phase 1, after Phase 5.
- **Config, not code**: `contagion/{series,indicators,nodes,forks,scenarios}/*.yaml`, schemas in `contagion/schema/`. A new scenario = one YAML file. Edit YAML, then `npm run contagion` (validates, writes `lib/contagion/registry.mjs`; commit both). `npm run build` and CI fail on invalid or out-of-date config.
- **series** = raw data, stored once (source, lag, licence). **indicators** = series + transform + thresholds, each with a rationale and basis. **nodes** use `key` (sets state) or `supporting` (context) indicators; no weights. **forks** are shared discriminator tests.
- Percentile thresholds are resolved per date from data available then, so replays have no lookahead. Percentile levels were set by the user after Phase 5.
- **Never** add probabilities, composite or bull/bear scores, or trade signals. Low-confidence series cannot be key indicators.
- **Store primary-source data only, never FRED** (its terms prohibit storing content in a database). `status: unverified` in series files = endpoint not proven yet.
- **Data layer (Phase 2)**: `lib/contagion/adapters.mjs` (one adapter per provider), `lib/contagion/ingest.mjs`, `api/contagion.js`, tables in `contagion/schema.sql` (run by hand in Supabase), shown behind `VITE_SHOW_CONTAGION=true` (private only). Observations are keyed by series id and append-only: a revision is a new row and the highest id wins. `released_at` is estimated from `expected_lag_days` on first load, and is the day seen after that.
- Commands: `node scripts/contagion-ingest.mjs --dry-run` tests every live source without storing; without the flag it loads history from 2010; `--full` re-checks all of it.
- `/api/contagion` is deliberately NOT in `OPEN_PATHS` (licensed data). Middleware lets Bearer requests through and the function checks the secret; without `DASHBOARD_PASSWORD` it always answers 401.
- Schedule: `.github/workflows/contagion-ingest.yml`, weekdays 14:00 and 23:15 UTC.
- **Engine (Phase 3)**: `lib/contagion/engine.mjs` (pure, no clock or network) and `lib/contagion/states.mjs` (loads, stores, logs changes; runs after each ingest). Print readings with `node scripts/contagion-states.mjs`, `--as-of=YYYY-MM-DD` for a past date, `--save` to store.
  - Past dates only see values whose usual publication lag had passed; a test proves later data never changes an earlier reading. Values revised since then are still today's figures.
  - Stale or missing data gives `no_data`, never `normal`. Combined series use only dates every input has.
  - Links: `inactive` (upstream normal), `waiting`, `overdue` (past the longest expected lag), `active` (downstream at watch or worse, or its key readings moved toward stress by at least 1 typical 28-day move), `confirmed` (`confirms_if` met).
  - `contagion_events` logs node, link, fork, scenario and falsifier changes, not indicator changes.
  - Test fixtures hold public data only. Never commit Cboe, Tradier or irates values.
  - Seen, not tuned: `basis_trade_stress` flickered to normal on 2020-03-16, because SOFR equalled the Fed's rate that day and the rule needs two readings.
- **UI (Phase 4)**: `src/components/contagion/` (loaded only when `VITE_SHOW_CONTAGION=true`), tabs Scenarios, Map, Forks, Charts, Replay, Data. Pure helpers, all wording and the map layout are in `src/lib/contagion.js` (tested). Everything renders from config, so a new scenario, condition or fork needs no UI code.
  - `GET /api/contagion?view=board` returns config, the latest stored states, changes and notes. `?view=lines&ids=a,series:b&from=` returns chart lines. Both live in `lib/contagion/views.mjs`.
  - After changing config, run `node scripts/contagion-states.mjs --save`, or the new items show "No data" until the next scheduled run.
  - Shaded episodes on charts come from `contagion/episodes/core.yaml`. Level lines are today's levels, not the ones in force at the time.
  - Notes are hidden, never deleted (`?action=hide-note`).
  - Dollar tests use `dollar_daily` (adapter `ecb_basket`: ECB rates with Fed weights, our estimate, about a week faster than the Fed's index, which stays as a check). **Each year add a new weights block; never edit an old one or `start`.** They do not use UUP: UUP drops each December when it pays its dividend, which would look like dollar weakness.
- **Replays (Phase 5)**: `lib/contagion/replay.mjs` (pure scoring), `contagion/episodes/core.yaml` (seven episodes and what should have lit), `node scripts/contagion-replay.mjs` (rescores every weekday since 2013 into `docs/contagion/replay-results.json`, stores nothing in the database). Rules: `docs/contagion/REPLAY_RULES.md`; findings: `docs/contagion/REPLAY_RESULTS.md`. The user chose watch/stress/break at the 90th/97th/99.5th percentile on 2026-12-27 (was 85/95/99; roughly halves false alarms). Hand-set levels are unchanged.
  - UI: `?view=board&as_of=YYYY-MM-DD` (from 2013-04-01) redraws the whole section for a past date; `?view=episode&id=` gives daily states through an episode.
  - `REPLAY_RESULTS.md` and `replay-results.json` cover the first two scenarios at the old levels. Rerunning the script overwrites the JSON and scores all scenarios.
- **Eight scenarios (2026-12-27)**: loss of trust in the dollar (`dollar_trust_loss`, the user's Suez thesis: slow, 12-month, started by hand from Hormuz), oil shock, growth-scare carry unwind, AI capex/neocloud default, private credit/insurers, household credit, term premium "sell America", geopolitical shock template (copy it for a real event). Past behavior and weaknesses of the last five: `docs/contagion/FIVE_SCENARIOS.md`.
  - Company-share indicators are divided by the S&P 500 (`*_vs_spx_60d`) to take out market-wide moves.
  - `nyfed_hhdc` adapter reads the New York Fed household debt spreadsheet (`readSheet`, no dependency). Its terms allow storing and reuse with attribution.
  - **Nothing needs typing in by hand (2026-12-27).** The Data tab form still works as a fallback.
    - From official sources, in the normal ingest: `boj` (Bank of Japan overnight rate; its notice requires the credit line in the licence note), `fed_projections` (median rate for the end of next year; March 2022 is missing because the Fed links only a PDF), `sec_share` (interest paid in kind as a share of income, fixed panel of ten lenders, stored only when all ten have filed). Changing the panel changes the measure, so clear reasons only. No condition uses the Bank of Japan or Fed projection series yet.
    - Through local Claude scheduled tasks that search the web and store with `scripts/contagion-manual.mjs`: `jobless-claims-weekly` (Fridays; the Labor Department refuses automated requests, never work around it), `hyperscaler-capex-quarterly` (10th of Feb, May, Aug, Nov; calendar-year midpoints), `insurer-downgrades-quarterly` (8th of Jan, Apr, Jul, Oct). They run only while the desktop app is open.
  - **Stages and overlap**: each scenario stores a `<id>/stage` row (`none`, `building` at half its conditions, `sustained` after `SUSTAINED_DAYS` = 5 weekdays in a row). `overlap()` in `src/lib/contagion.js` splits lit conditions into a scenario's own and those another raised scenario also counts. Any summary (such as the daily briefing) must report a shared condition once and treat only sustained scenarios as standing out.
  - `insurer_rating_downgrades` is counted by insurer group and entered by the local scheduled task `insurer-downgrades-quarterly`, using `scripts/contagion-manual.mjs` (same checks as the Data tab form; prints only without `--save`).
  - `imf_cofer` adapter: dollar share of reserves, one series. IMF terms allow storing with attribution but ban bulk automated downloads, so do not add many IMF series.
  - Background sources: `gpr` adapter (Caldara-Iacoviello news index, Stata file read by `readStata`, updated Mondays) and `ecb_yield` (euro-area 10-year). Supporting indicators, and used by triggers.
  - **Triggers**: optional `trigger` block in a scenario file (`text`, `when`, `within_weekdays`, `rationale`, optional `needs` and `same_dates`). Until it has been met recently the stage stays `none`. Used by AI capex, geopolitical template and "sell America". Stored as `<id>/trigger`. A trigger can instead name a real `event` with a start date. `sustained_after_weekdays` sets a longer wait for slow scenarios. Use `same_dates` when a test mixes a late series (such as the Fed's weekly dollar index) with current ones. Conditions can also test an indicator's level: `{ indicator, side, at_least }`.
  - **Daily briefing (Phase 6, 2026-12-27)**: `lib/contagion/briefing.mjs`, run at the end of each ingest and shown above the scenario cards. Code picks the facts and writes the bottom line and caution; `gemini-3-flash-preview` through 1min.ai words only "Changed" and "Unchanged".
    - `draftFault` rejects a draft with over 150 words, a number that is not in the facts, a wrong or misplaced condition state, a reading date given as a change date, or forecast and trade words. Three tries, then `plainBriefing` (stored with model `plain`). These checks exist because early drafts got states wrong; do not loosen them.
    - Written only when a condition, fork, stage, trigger or falsifier changed since the last one (`inputs.last_event`), after cancelling moves that reversed. Links alone, and quiet sources dropping out, do not count. Stored in `contagion_briefings` (append-only) with its facts and rejected drafts.
    - `node scripts/contagion-states.mjs --save` marks its changes `rerun`, so config edits are not reported as market moves. Run it before the next scheduled update after any config change.
    - Try it without storing: `node scripts/contagion-briefing.mjs --from=2025-04-02 --to=2025-04-07` (`--facts` skips the model).
  - `params.start` drops unusable early history (BNO has an unadjusted split on 2013-08-29).
  - Map: `readableLayout` widens a crowded map and it scrolls sideways; single scenarios must fit 320 px (tested).
  - Do not trim `expected` lists or edit episodes to improve the score.
- **AI Synthesis** gets elevated conditions and clear fork readings from the board (`boardConditions` in `src/lib/synthesis.js`; skipped when states are over 3 days old). The private site caches in `synthesis_cache` id=3 and the public site in id=1, so engine data never reaches the public site.
- **Source quirks**: Fed Data Download answers with an empty file for several seconds while it builds one (retried). Fiscal Data `auctions_query` stopped updating about 2026-10-20, so recent auctions come from TreasuryDirect (`/TA_WS/securities/auctioned`); the Treasury Auctions panel merges both through `/api/reference?type=auctions` (`lib/treasuryDirect.mjs`, needed because TreasuryDirect blocks browser requests). TIC needs the history file plus `slt_table5.txt`. Term premium is Kim-Wright, not ACM.
- **EIA API** (`EIA_API_KEY`, in local `.env`; not on Vercel yet): rejects Node's default client name with an HTML 403, so send a `User-Agent`. Returns at most 5,000 rows per request, and `/v2/seriesid/` ignores `start`, so page with `offset` (newest first).

## Known Limitations & Gotchas
- **Finnhub free tier**: No CBOE indices (`^VIX`), no MOVE index. Use ETF proxies.
- **FRED CORS**: Cannot call from browser. Must go through `/api/fred` serverless.
- **Yahoo Finance 30-min data**: Only 60 days of intraday available on free tier.
- **`vercel dev` on Windows**: Broken — Vite and Vercel fight over the same port. Use `local-api-server.mjs` instead.
- **1min.ai rate limits**: Synthesis is cached 20 min to reduce API calls.

## Planned Features
- **Alma Centroid**: Gmail → Apps Script → Google Sheet pipeline for intraday pivot levels

## Git / Deployment
- Repo: `https://github.com/jusjit/granville-market-dashboard`
- Branch: `main` (auto-deploys to Vercel)
- `.env` is gitignored — never commit API keys
