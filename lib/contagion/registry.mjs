// GENERATED from contagion/*.yaml by scripts/contagion-build.mjs. Do not edit.
export default {
 "series": {
  "ofr_credit": {
   "id": "ofr_credit",
   "name": "OFR Financial Stress Index, credit component",
   "units": "index",
   "source": "Office of Financial Research",
   "adapter": "ofr",
   "params": {
    "column": "Credit"
   },
   "frequency": "daily",
   "expected_lag_days": 2,
   "stale_after_days": 8,
   "revised": true,
   "status": "verified",
   "quality_notes": "Stands in for high-yield spreads, whose free history now starts in December 2023. It blends several credit measures and is not a spread in basis points."
  },
  "cdx_hy_5y": {
   "id": "cdx_hy_5y",
   "name": "CDX high-yield 5-year spread",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "cdx_hy5"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts September 2024. Converted from price, so it is an equivalent spread. Index rolls can cause jumps.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "cdx_ig_5y": {
   "id": "cdx_ig_5y",
   "name": "CDX investment-grade 5-year spread",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "cdx_ig5"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts September 2024. Index rolls can cause jumps.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "coreweave_cds_5y": {
   "id": "coreweave_cds_5y",
   "name": "CoreWeave 5-year credit default swap",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "sn_coreweave"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 10,
   "revised": true,
   "confidence": "low",
   "status": "verified",
   "quality_notes": "Thinly traded, with gaps. The source corrected 16 past days on 2026-12-21, one of them from 1.2 to 533 bp.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "gpu_h100_rental": {
   "id": "gpu_h100_rental",
   "name": "H100 rental price, on-demand median",
   "units": "$/GPU-hour",
   "source": "GetDeploying via irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "gpu_h100",
    "resample": "weekly"
   },
   "frequency": "weekly",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": true,
   "confidence": "low",
   "status": "verified",
   "quality_notes": "Advertised prices, not transactions. The median moves when providers join or leave. Starts October 2025.",
   "license_note": "GetDeploying, CC BY 4.0, via Open-Sourced Rates Observatory, irates.today."
  },
  "unemployment_rate": {
   "id": "unemployment_rate",
   "name": "US unemployment rate",
   "units": "%",
   "source": "US Bureau of Labor Statistics",
   "adapter": "bls",
   "params": {
    "series": "LNS14000000"
   },
   "frequency": "monthly",
   "expected_lag_days": 40,
   "stale_after_days": 80,
   "revised": true,
   "status": "verified",
   "quality_notes": "Dated to the first of the month it covers. Seasonal factors are revised yearly, so replays use revised data."
  },
  "initial_claims": {
   "id": "initial_claims",
   "name": "Initial jobless claims",
   "units": "thousands",
   "source": "US Department of Labor weekly release, as reported in the news",
   "adapter": "manual",
   "frequency": "weekly",
   "expected_lag_days": 5,
   "stale_after_days": 16,
   "revised": true,
   "status": "manual",
   "quality_notes": "The Labor Department file refuses automated requests, so a scheduled web search collects it. Dated to the Saturday the week ends."
  },
  "core_pce_index": {
   "id": "core_pce_index",
   "name": "Core PCE price index",
   "units": "index",
   "source": "US Bureau of Economic Analysis",
   "adapter": "bea",
   "params": {
    "table": "T20804",
    "line": 25
   },
   "frequency": "monthly",
   "expected_lag_days": 62,
   "stale_after_days": 100,
   "revised": true,
   "status": "verified",
   "quality_notes": "Dated to the first of the month it covers. Revised, so replays use revised data."
  },
  "swap_spread_5y": {
   "id": "swap_spread_5y",
   "name": "5-year swap spread (SOFR minus Treasury)",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "ss_5"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts July 2024.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "swap_spread_10y": {
   "id": "swap_spread_10y",
   "name": "10-year swap spread (SOFR minus Treasury)",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "ss_10"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts July 2024.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "swaption_vol_1y10y": {
   "id": "swaption_vol_1y10y",
   "name": "1y10y at-the-money swaption normal vol",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "vol_1y10y"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts July 2024, with many missing days. Prefer 3m10y.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "gilt_10y": {
   "id": "gilt_10y",
   "name": "UK 10-year government bond yield (zero-coupon)",
   "units": "%",
   "source": "Bank of England",
   "adapter": "boe",
   "params": {
    "series": "IUDMNZC"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": false,
   "status": "verified"
  },
  "gilt_20y": {
   "id": "gilt_20y",
   "name": "UK 20-year government bond yield (zero-coupon)",
   "units": "%",
   "source": "Bank of England",
   "adapter": "boe",
   "params": {
    "series": "IUDLNZC"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": false,
   "status": "verified"
  },
  "auction_bid_cover_10y": {
   "id": "auction_bid_cover_10y",
   "name": "10-year Treasury auction bid-to-cover",
   "units": "ratio",
   "source": "US Treasury (Fiscal Data and TreasuryDirect)",
   "adapter": "auctions",
   "params": {
    "term": "10-Year",
    "measure": "bid_to_cover"
   },
   "frequency": "monthly",
   "expected_lag_days": 0,
   "stale_after_days": 45,
   "revised": false,
   "status": "verified",
   "quality_notes": "New issues and reopenings together. TIPS excluded."
  },
  "auction_dealer_share_10y": {
   "id": "auction_dealer_share_10y",
   "name": "10-year Treasury auction primary dealer share",
   "units": "% of competitive",
   "source": "US Treasury (Fiscal Data and TreasuryDirect)",
   "adapter": "auctions",
   "params": {
    "term": "10-Year",
    "measure": "dealer_share"
   },
   "frequency": "monthly",
   "expected_lag_days": 0,
   "stale_after_days": 45,
   "revised": false,
   "status": "verified",
   "quality_notes": "A high share means dealers were left holding more. Compare only with the same tenor."
  },
  "auction_bid_cover_30y": {
   "id": "auction_bid_cover_30y",
   "name": "30-year Treasury auction bid-to-cover",
   "units": "ratio",
   "source": "US Treasury (Fiscal Data and TreasuryDirect)",
   "adapter": "auctions",
   "params": {
    "term": "30-Year",
    "measure": "bid_to_cover"
   },
   "frequency": "monthly",
   "expected_lag_days": 0,
   "stale_after_days": 45,
   "revised": false,
   "status": "verified",
   "quality_notes": "New issues and reopenings together. TIPS excluded."
  },
  "auction_dealer_share_30y": {
   "id": "auction_dealer_share_30y",
   "name": "30-year Treasury auction primary dealer share",
   "units": "% of competitive",
   "source": "US Treasury (Fiscal Data and TreasuryDirect)",
   "adapter": "auctions",
   "params": {
    "term": "30-Year",
    "measure": "dealer_share"
   },
   "frequency": "monthly",
   "expected_lag_days": 0,
   "stale_after_days": 45,
   "revised": false,
   "status": "verified",
   "quality_notes": "A high share means dealers were left holding more. Compare only with the same tenor."
  },
  "japan_treasury_holdings": {
   "id": "japan_treasury_holdings",
   "name": "Treasuries held by Japan",
   "units": "$bn",
   "source": "US Treasury TIC",
   "adapter": "tic",
   "params": {
    "holder": "Japan"
   },
   "frequency": "monthly",
   "expected_lag_days": 48,
   "stale_after_days": 110,
   "revised": true,
   "status": "verified",
   "quality_notes": "Recorded by where securities are held, and very late."
  },
  "foreign_official_treasury_holdings": {
   "id": "foreign_official_treasury_holdings",
   "name": "Treasuries held by foreign official accounts",
   "units": "$bn",
   "source": "US Treasury TIC",
   "adapter": "tic",
   "params": {
    "holder": "For. Official",
    "recent_name": "Of Which: Foreign Official"
   },
   "frequency": "monthly",
   "expected_lag_days": 48,
   "stale_after_days": 110,
   "revised": true,
   "status": "verified",
   "quality_notes": "Very late. The weekly custody series is timelier but narrower."
  },
  "wti_spot": {
   "id": "wti_spot",
   "name": "WTI crude spot",
   "units": "$/bbl",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "RWTC",
    "frequency": "D"
   },
   "frequency": "daily",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "spr_stocks": {
   "id": "spr_stocks",
   "name": "US Strategic Petroleum Reserve",
   "units": "million bbl",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "WCSSTUS1",
    "frequency": "W",
    "divide_by": 1000
   },
   "frequency": "weekly",
   "expected_lag_days": 5,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "broad_dollar": {
   "id": "broad_dollar",
   "name": "Broad dollar index",
   "units": "index",
   "source": "Federal Reserve Board H.10",
   "adapter": "fed_ddp",
   "params": {
    "release": "H10",
    "package": "122e3bcb627e8e53f1bf72a1a09cfb81",
    "columns": [
     "JRXWTFB_N.B"
    ]
   },
   "frequency": "daily",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified",
   "quality_notes": "Daily values, but published once a week."
  },
  "uup": {
   "id": "uup",
   "name": "Dollar ETF (UUP)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "UUP"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Daily stand-in for the dollar between weekly Fed releases."
  },
  "gld": {
   "id": "gld",
   "name": "Gold ETF (GLD)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "GLD"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Stands in for the gold price, less a small annual fee."
  },
  "spx": {
   "id": "spx",
   "name": "S&P 500",
   "units": "index",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "SPX"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "hyg": {
   "id": "hyg",
   "name": "High-yield bond ETF (HYG)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "HYG"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Price only, without distributions."
  },
  "skew": {
   "id": "skew",
   "name": "Cboe SKEW index",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "SKEW"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "cor1m": {
   "id": "cor1m",
   "name": "1-month implied correlation (COR1M)",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "COR1M"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "bizd": {
   "id": "bizd",
   "name": "Business development company ETF (BIZD)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "BIZD"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Price only, without distributions."
  },
  "kre": {
   "id": "kre",
   "name": "Regional bank ETF (KRE)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "KRE"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Price only, without distributions."
  },
  "apo": {
   "id": "apo",
   "name": "Apollo share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "APO"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "ares": {
   "id": "ares",
   "name": "Ares share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "ARES"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "bx": {
   "id": "bx",
   "name": "Blackstone share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "BX"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "kkr": {
   "id": "kkr",
   "name": "KKR share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "KKR"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "owl": {
   "id": "owl",
   "name": "Blue Owl share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "OWL"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "crbg": {
   "id": "crbg",
   "name": "Corebridge share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "CRBG"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "jxn": {
   "id": "jxn",
   "name": "Jackson Financial share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "JXN"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "bhf": {
   "id": "bhf",
   "name": "Brighthouse Financial share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "BHF"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "lnc": {
   "id": "lnc",
   "name": "Lincoln National share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "LNC"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "oracle_cds_5y": {
   "id": "oracle_cds_5y",
   "name": "Oracle 5-year credit default swap",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "sn_oracle"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 30,
   "revised": true,
   "confidence": "low",
   "status": "verified",
   "quality_notes": "Thinly traded, with long gaps.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "gpu_b200_rental": {
   "id": "gpu_b200_rental",
   "name": "B200 rental price, on-demand median",
   "units": "$/GPU-hour",
   "source": "GetDeploying via irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "gpu_b200",
    "resample": "weekly"
   },
   "frequency": "weekly",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": true,
   "confidence": "low",
   "status": "verified",
   "quality_notes": "Advertised prices, not transactions. The median moves when providers join or leave.",
   "license_note": "GetDeploying, CC BY 4.0, via Open-Sourced Rates Observatory, irates.today."
  },
  "boj_overnight_rate": {
   "id": "boj_overnight_rate",
   "name": "Bank of Japan overnight rate",
   "units": "%",
   "source": "Bank of Japan Time-Series Data Search",
   "adapter": "boj",
   "params": {
    "db": "FM01",
    "code": "STRDCLUCON"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 12,
   "revised": false,
   "status": "verified",
   "quality_notes": "Average overnight loan rate between banks, which the Bank of Japan steers. It sits just below the policy rate.",
   "license_note": "Reuse allowed with the source named. This service uses the API provided by the Bank of Japan Time-Series Data Search. The Bank of Japan does not guarantee the content of the service."
  },
  "fed_projected_rate": {
   "id": "fed_projected_rate",
   "name": "Fed median projected rate, end of next year",
   "units": "%",
   "source": "Federal Reserve Summary of Economic Projections",
   "adapter": "fed_projections",
   "params": {},
   "frequency": "quarterly",
   "expected_lag_days": 0,
   "stale_after_days": 110,
   "revised": false,
   "status": "verified",
   "quality_notes": "Dated to the meeting. The target year moves forward each March. The Fed's calendar page links back to 2021."
  },
  "hyperscaler_capex_guidance": {
   "id": "hyperscaler_capex_guidance",
   "name": "Hyperscaler capex guidance, calendar year",
   "units": "$bn",
   "source": "Company earnings releases and calls",
   "adapter": "manual",
   "frequency": "quarterly",
   "expected_lag_days": 0,
   "stale_after_days": 130,
   "revised": true,
   "status": "manual",
   "quality_notes": "Midpoints added up for Microsoft, Alphabet, Amazon and Meta, each on its own definition. Dated to the last of the four reports. Each winter it moves to the new year, so that change is not like the others."
  },
  "insurer_rating_downgrades": {
   "id": "insurer_rating_downgrades",
   "name": "Life insurer groups downgraded in the quarter",
   "units": "count",
   "source": "Rating agency releases",
   "adapter": "manual",
   "frequency": "quarterly",
   "expected_lag_days": 0,
   "stale_after_days": 110,
   "revised": true,
   "status": "manual",
   "quality_notes": "US life and annuity insurers. Counted by group: several companies under one owner count once, and so do cuts by several agencies. Collected by a scheduled web search, so some may be missed."
  },
  "bdc_pik_share": {
   "id": "bdc_pik_share",
   "name": "Private lenders' interest paid in kind (PIK)",
   "units": "% of income",
   "source": "US Securities and Exchange Commission company filings, our calculation",
   "adapter": "sec_share",
   "params": {
    "part": "InterestIncomeOperatingPaidInKind",
    "whole": "GrossInvestmentIncomeOperating",
    "companies": [
     "1655888",
     "1287032",
     "1280784",
     "1278752",
     "1496099",
     "1379785",
     "1544206",
     "1837532",
     "1476765",
     "1414932"
    ],
    "start": "2023-12-31"
   },
   "frequency": "quarterly",
   "expected_lag_days": 60,
   "stale_after_days": 165,
   "revised": true,
   "status": "verified",
   "quality_notes": "Ten lenders that tag this figure every quarter, added together. Leaves out Ares, FS KKR and Blackstone, which do not, and dividends paid in kind. A quarter is stored only when all ten have reported. Fourth quarters are the full year minus nine months."
  },
  "loan_officer_tightening": {
   "id": "loan_officer_tightening",
   "name": "Banks tightening business loan standards",
   "units": "net %",
   "source": "Federal Reserve Senior Loan Officer Opinion Survey",
   "adapter": "fed_ddp",
   "params": {
    "release": "SLOOS",
    "package": "e64f07187815f0e7ed89237d8cb91eeb",
    "columns": [
     "SUBLPDCILS_N.Q"
    ]
   },
   "frequency": "quarterly",
   "expected_lag_days": 40,
   "stale_after_days": 140,
   "revised": false,
   "status": "verified",
   "quality_notes": "Large and middle-market firms. Dated to the first day of the survey quarter. The Fed's download file can trail the published survey: the fourth quarter of 2026 was still missing on 2026-12-27."
  },
  "card_delinquency_transition": {
   "id": "card_delinquency_transition",
   "name": "Credit card balances becoming seriously delinquent",
   "units": "% a year",
   "source": "New York Fed Consumer Credit Panel / Equifax",
   "adapter": "nyfed_hhdc",
   "params": {
    "sheet": "Page 14 Data",
    "column": "CC"
   },
   "frequency": "quarterly",
   "expected_lag_days": 45,
   "stale_after_days": 150,
   "revised": true,
   "status": "verified",
   "quality_notes": "90 or more days late. Dated to the last day of the quarter and published about six weeks later.",
   "license_note": "New York Fed Consumer Credit Panel / Equifax. © Federal Reserve Bank of New York. Content from the New York Fed subject to the Terms of Use at newyorkfed.org."
  },
  "auto_delinquency_transition": {
   "id": "auto_delinquency_transition",
   "name": "Auto loan balances becoming seriously delinquent",
   "units": "% a year",
   "source": "New York Fed Consumer Credit Panel / Equifax",
   "adapter": "nyfed_hhdc",
   "params": {
    "sheet": "Page 14 Data",
    "column": "AUTO"
   },
   "frequency": "quarterly",
   "expected_lag_days": 45,
   "stale_after_days": 150,
   "revised": true,
   "status": "verified",
   "quality_notes": "90 or more days late. Dated to the last day of the quarter and published about six weeks later.",
   "license_note": "New York Fed Consumer Credit Panel / Equifax. © Federal Reserve Bank of New York. Content from the New York Fed subject to the Terms of Use at newyorkfed.org."
  },
  "nvda": {
   "id": "nvda",
   "name": "Nvidia share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "NVDA"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "avgo": {
   "id": "avgo",
   "name": "Broadcom share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "AVGO"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "cof": {
   "id": "cof",
   "name": "Capital One share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "COF"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "syf": {
   "id": "syf",
   "name": "Synchrony share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "SYF"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "ally": {
   "id": "ally",
   "name": "Ally Financial share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "ALLY"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "bno": {
   "id": "bno",
   "name": "Brent oil ETF (BNO)",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "BNO",
    "start": "2013-08-29"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Holds Brent futures, so it is current while the official spot price is up to a week late. Not a price level: rolling futures makes it drift. Starts after an unadjusted 2-for-1 split on 2013-08-29."
  },
  "real_consumer_spending": {
   "id": "real_consumer_spending",
   "name": "Real consumer spending",
   "units": "index",
   "source": "US Bureau of Economic Analysis",
   "adapter": "bea",
   "params": {
    "table": "T20803",
    "line": 1
   },
   "frequency": "monthly",
   "expected_lag_days": 62,
   "stale_after_days": 100,
   "revised": true,
   "status": "verified",
   "quality_notes": "Dated to the first of the month it covers. Revised, so replays use revised data."
  },
  "geo_news_index": {
   "id": "geo_news_index",
   "name": "Geopolitical risk news index, 7-day average",
   "units": "index",
   "source": "Caldara and Iacoviello, Geopolitical Risk Index, matteoiacoviello.com/gpr.htm",
   "adapter": "gpr",
   "params": {
    "column": "GPRD_MA7"
   },
   "frequency": "daily",
   "expected_lag_days": 6,
   "stale_after_days": 10,
   "revised": true,
   "status": "verified",
   "quality_notes": "Counts articles about geopolitical tension in ten newspapers. Updated on Mondays, so it can miss the first week of an event. The latest days are preliminary.",
   "license_note": "Creative Commons BY. Cite Caldara and Iacoviello (2022), Measuring Geopolitical Risk, American Economic Review."
  },
  "dollar_reserve_share": {
   "id": "dollar_reserve_share",
   "name": "Dollar share of world foreign exchange reserves",
   "units": "%",
   "source": "International Monetary Fund, Currency Composition of Official Foreign Exchange Reserves (COFER)",
   "adapter": "imf_cofer",
   "params": {
    "key": "G001.AFXRA.CI_USD.SHRO_PT.Q"
   },
   "frequency": "quarterly",
   "expected_lag_days": 92,
   "stale_after_days": 200,
   "revised": true,
   "status": "verified",
   "quality_notes": "Published about three months after the quarter ends. A weaker dollar lowers the share even if no one sells.",
   "license_note": "IMF terms allow storing and reuse with attribution (Source: International Monetary Fund, COFER, data.imf.org), but not bulk automated downloads. Fetch this one series only."
  },
  "brent_spot": {
   "id": "brent_spot",
   "name": "Brent crude spot",
   "units": "$/bbl",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "RBRTE",
    "frequency": "D"
   },
   "frequency": "daily",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified",
   "quality_notes": "Published with a lag of up to about a week."
  },
  "diesel_nyh_spot": {
   "id": "diesel_nyh_spot",
   "name": "New York Harbor ultra-low-sulfur diesel spot",
   "units": "$/gal",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "EER_EPD2DXL0_PF4_Y35NY_DPG",
    "frequency": "D"
   },
   "frequency": "daily",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "distillate_stocks": {
   "id": "distillate_stocks",
   "name": "US distillate stocks",
   "units": "million bbl",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "WDISTUS1",
    "frequency": "W",
    "divide_by": 1000
   },
   "frequency": "weekly",
   "expected_lag_days": 5,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "crude_stocks": {
   "id": "crude_stocks",
   "name": "US commercial crude stocks, excluding the strategic reserve",
   "units": "million bbl",
   "source": "US Energy Information Administration",
   "adapter": "eia",
   "params": {
    "series": "WCESTUS1",
    "frequency": "W",
    "divide_by": 1000
   },
   "frequency": "weekly",
   "expected_lag_days": 5,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "usdjpy": {
   "id": "usdjpy",
   "name": "US dollar in Japanese yen",
   "units": "yen",
   "source": "European Central Bank reference rates via frankfurter.app",
   "adapter": "ecb_fx",
   "params": {
    "base": "USD",
    "quote": "JPY"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "One fixing a day (about 9am New York), so it misses later moves."
  },
  "vix": {
   "id": "vix",
   "name": "VIX close",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "VIX"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "vix3m": {
   "id": "vix3m",
   "name": "VIX3M close",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "VIX3M"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "vxtlt": {
   "id": "vxtlt",
   "name": "20+ year Treasury ETF volatility index (VXTLT)",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "VXTLT"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "cor3m": {
   "id": "cor3m",
   "name": "3-month implied correlation (COR3M)",
   "units": "points",
   "source": "Cboe Global Markets",
   "adapter": "cboe",
   "params": {
    "symbol": "COR3M"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "license_note": "Cboe data. Private use on this dashboard only; do not republish."
  },
  "orcl": {
   "id": "orcl",
   "name": "Oracle share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "ORCL"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "crwv": {
   "id": "crwv",
   "name": "CoreWeave share price",
   "units": "$",
   "source": "Tradier",
   "adapter": "tradier",
   "params": {
    "symbol": "CRWV"
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Listed March 2025."
  },
  "dollar_daily": {
   "id": "dollar_daily",
   "name": "Dollar index, daily estimate",
   "units": "index",
   "source": "Calculated from European Central Bank reference rates (via frankfurter.app) with Federal Reserve H.10 weights",
   "adapter": "ecb_basket",
   "params": {
    "base": "USD",
    "start": "2010-01-01",
    "weights": [
     {
      "from": "2010-01-01",
      "values": {
       "AUD": 1.436,
       "BRL": 1.889,
       "CAD": 12.769,
       "CNY": 10.891,
       "HKD": 1.07,
       "IDR": 0.688,
       "INR": 3.351,
       "ILS": 0.874,
       "JPY": 5.182,
       "KRW": 3.621,
       "MYR": 1.439,
       "MXN": 14.801,
       "PHP": 0.621,
       "SEK": 0.624,
       "SGD": 2.212,
       "CHF": 2.975,
       "THB": 1.426,
       "GBP": 5.246,
       "EUR": 21.007
      }
     }
    ]
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Our estimate, not the Fed's figure. Covers 19 of its 26 currencies (92% by weight). 20-day changes have a 0.96 correlation with the official index. Rates are set about 8:15am New York, so moves in the US day show up the next day. The 2026 weights are used for all past years."
  },
  "fed_repo_accepted": {
   "id": "fed_repo_accepted",
   "name": "Fed repo operations, amount accepted",
   "units": "$bn",
   "source": "Federal Reserve Bank of New York",
   "adapter": "nyfed",
   "params": {
    "operation": "repo",
    "field": "totalAmtAccepted",
    "divide_by": 1000000000
   },
   "frequency": "daily",
   "expected_lag_days": 0,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "The standing repo facility started in July 2021. Earlier values are ad hoc Fed repo operations. Overnight and term operations on the same day are added together."
  },
  "soma_total": {
   "id": "soma_total",
   "name": "Fed securities portfolio (SOMA), total",
   "units": "$bn",
   "source": "Federal Reserve Bank of New York",
   "adapter": "nyfed",
   "params": {
    "operation": "soma",
    "field": "total",
    "divide_by": 1000000000
   },
   "frequency": "weekly",
   "expected_lag_days": 1,
   "stale_after_days": 10,
   "revised": false,
   "status": "verified"
  },
  "foreign_custody_treasuries": {
   "id": "foreign_custody_treasuries",
   "name": "Treasuries held in custody for foreign official accounts",
   "units": "$bn",
   "source": "Federal Reserve Board H.4.1",
   "adapter": "fed_ddp",
   "params": {
    "release": "H41",
    "package": "7c037361d7d4efc82b17dcd09ff94755",
    "columns": [
     "RESH4FG_N.WW"
    ],
    "divide_by": 1000
   },
   "frequency": "weekly",
   "expected_lag_days": 1,
   "stale_after_days": 14,
   "revised": false,
   "status": "verified"
  },
  "ust_leveraged_short": {
   "id": "ust_leveraged_short",
   "name": "Leveraged-fund net short in Treasury futures",
   "units": "$bn face",
   "source": "CFTC Traders in Financial Futures",
   "adapter": "cftc_tff",
   "params": {
    "codes": [
     "042601",
     "044601",
     "043602",
     "043607",
     "020601",
     "020604"
    ],
    "group": "lev_money",
    "measure": "net_short_face"
   },
   "frequency": "weekly",
   "expected_lag_days": 3,
   "stale_after_days": 12,
   "revised": false,
   "status": "verified",
   "quality_notes": "Measures the size of the position, not stress in it. Not every short is a basis trade."
  },
  "yen_leveraged_net": {
   "id": "yen_leveraged_net",
   "name": "Leveraged-fund net position in yen futures",
   "units": "contracts",
   "source": "CFTC Traders in Financial Futures",
   "adapter": "cftc_tff",
   "params": {
    "codes": [
     "097741"
    ],
    "group": "lev_money",
    "measure": "net_contracts"
   },
   "frequency": "weekly",
   "expected_lag_days": 3,
   "stale_after_days": 12,
   "revised": false,
   "status": "verified",
   "quality_notes": "Futures only. Most carry positions sit in FX forwards and swaps, which this does not see."
  },
  "us_2y": {
   "id": "us_2y",
   "name": "US Treasury 2-year par yield",
   "units": "%",
   "source": "US Treasury daily par yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "nominal",
    "tenor": "2 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "us_5y": {
   "id": "us_5y",
   "name": "US Treasury 5-year par yield",
   "units": "%",
   "source": "US Treasury daily par yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "nominal",
    "tenor": "5 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "us_10y": {
   "id": "us_10y",
   "name": "US Treasury 10-year par yield",
   "units": "%",
   "source": "US Treasury daily par yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "nominal",
    "tenor": "10 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "us_30y": {
   "id": "us_30y",
   "name": "US Treasury 30-year par yield",
   "units": "%",
   "source": "US Treasury daily par yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "nominal",
    "tenor": "30 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "us_real_5y": {
   "id": "us_real_5y",
   "name": "US Treasury 5-year par real yield",
   "units": "%",
   "source": "US Treasury daily par real yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "real",
    "tenor": "5 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "us_real_10y": {
   "id": "us_real_10y",
   "name": "US Treasury 10-year par real yield",
   "units": "%",
   "source": "US Treasury daily par real yield curve",
   "adapter": "treasury",
   "params": {
    "curve": "real",
    "tenor": "10 Yr"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "term_premium_10y": {
   "id": "term_premium_10y",
   "name": "10-year term premium (Kim-Wright)",
   "units": "%",
   "source": "Federal Reserve Board staff model (Kim and Wright)",
   "adapter": "fed_kim_wright",
   "params": {
    "column": "THREEFYTP1000.B"
   },
   "frequency": "daily",
   "expected_lag_days": 7,
   "stale_after_days": 14,
   "revised": true,
   "status": "verified",
   "quality_notes": "A model estimate, not a market price. Used instead of the New York Fed's ACM series, which is published only as an old-format Excel file. The two can differ in level."
  },
  "effr": {
   "id": "effr",
   "name": "Effective federal funds rate",
   "units": "%",
   "source": "Federal Reserve Bank of New York",
   "adapter": "nyfed",
   "params": {
    "rate": "unsecured/effr",
    "field": "percentRate"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "fed_target_upper": {
   "id": "fed_target_upper",
   "name": "Fed funds target range, upper bound",
   "units": "%",
   "source": "Federal Reserve Bank of New York",
   "adapter": "nyfed",
   "params": {
    "rate": "unsecured/effr",
    "field": "targetRateTo"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified"
  },
  "sofr": {
   "id": "sofr",
   "name": "Secured Overnight Financing Rate",
   "units": "%",
   "source": "Federal Reserve Bank of New York",
   "adapter": "nyfed",
   "params": {
    "rate": "secured/sofr",
    "field": "percentRate"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Starts April 2018."
  },
  "iorb": {
   "id": "iorb",
   "name": "Interest on reserve balances",
   "units": "%",
   "source": "Federal Reserve Board",
   "adapter": "fed_ddp",
   "params": {
    "release": "PRATES",
    "package": "c27939ee810cb2e929a920a6bd77d9f6",
    "columns": [
     "RESBM_N.D",
     "RESBME_N.D"
    ]
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": false,
   "status": "verified",
   "quality_notes": "Before 29 July 2021 this is the predecessor rate on excess reserves (IOER)."
  },
  "jgb_10y": {
   "id": "jgb_10y",
   "name": "Japan 10-year government bond yield",
   "units": "%",
   "source": "Japan Ministry of Finance",
   "adapter": "mof_japan",
   "params": {
    "tenor": "10Y"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": false,
   "status": "verified"
  },
  "jgb_30y": {
   "id": "jgb_30y",
   "name": "Japan 30-year government bond yield",
   "units": "%",
   "source": "Japan Ministry of Finance",
   "adapter": "mof_japan",
   "params": {
    "tenor": "30Y"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": false,
   "status": "verified"
  },
  "swap_spread_30y": {
   "id": "swap_spread_30y",
   "name": "30-year swap spread (SOFR minus Treasury)",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "ss_30"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts July 2024, so it is missing from earlier replays.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "swaption_vol_3m10y": {
   "id": "swaption_vol_3m10y",
   "name": "3m10y at-the-money swaption normal vol",
   "units": "bp",
   "source": "Open-Sourced Rates Observatory, irates.today",
   "adapter": "irates",
   "params": {
    "file": "chart_data.json",
    "key": "vol_3m10y"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 5,
   "revised": true,
   "status": "verified",
   "quality_notes": "Starts July 2024. Used instead of 1y10y, which had readings on only 366 days against 602.",
   "license_note": "Derived series, use with attribution to Open-Sourced Rates Observatory, irates.today."
  },
  "euro_10y": {
   "id": "euro_10y",
   "name": "Euro-area 10-year AAA government yield",
   "units": "%",
   "source": "European Central Bank, euro area yield curves",
   "adapter": "ecb_yield",
   "params": {
    "curve": "G_N_A",
    "tenor": "10Y"
   },
   "frequency": "daily",
   "expected_lag_days": 1,
   "stale_after_days": 7,
   "revised": false,
   "status": "verified",
   "quality_notes": "Spot yield fitted to AAA-rated euro-area government bonds, close to but not the same as the German 10-year.",
   "license_note": "Free reuse with the ECB named as the source."
  }
 },
 "indicators": {
  "brent_change_60d": {
   "id": "brent_change_60d",
   "name": "Brent, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "brent_spot"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "brent_level": {
   "id": "brent_level",
   "name": "Brent price level",
   "units": "$/bbl",
   "inputs": [
    {
     "series": "brent_spot"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Catches a price that stays high after the 60-session change has faded."
  },
  "diesel_crack": {
   "id": "diesel_crack",
   "name": "Diesel margin over Brent",
   "units": "$/bbl",
   "inputs": [
    {
     "series": "diesel_nyh_spot",
     "scale": 42
    },
    {
     "series": "brent_spot",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "42 converts dollars per gallon to dollars per barrel."
  },
  "distillate_stocks_52w": {
   "id": "distillate_stocks_52w",
   "name": "Distillate stocks, change on the year",
   "units": "%",
   "inputs": [
    {
     "series": "distillate_stocks"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 52,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "crude_stocks_52w": {
   "id": "crude_stocks_52w",
   "name": "US crude stocks, change on the year",
   "units": "%",
   "inputs": [
    {
     "series": "crude_stocks"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 52,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "breakeven_10y": {
   "id": "breakeven_10y",
   "name": "10-year breakeven inflation",
   "units": "%",
   "inputs": [
    {
     "series": "us_10y"
    },
    {
     "series": "us_real_10y",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "breakeven_10y_change_60d": {
   "id": "breakeven_10y_change_60d",
   "name": "10-year breakeven, 60-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_10y"
    },
    {
     "series": "us_real_10y",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "inflation_5y5y": {
   "id": "inflation_5y5y",
   "name": "5-year, 5-year forward inflation (approximate)",
   "units": "%",
   "inputs": [
    {
     "series": "us_10y",
     "scale": 2
    },
    {
     "series": "us_5y",
     "scale": -1
    },
    {
     "series": "us_real_10y",
     "scale": -2
    },
    {
     "series": "us_real_5y",
     "scale": 1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Computed as twice the 10-year breakeven minus the 5-year breakeven."
  },
  "core_pce_yoy": {
   "id": "core_pce_yoy",
   "name": "Core PCE inflation, 12-month",
   "units": "%",
   "inputs": [
    {
     "series": "core_pce_index"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 12,
    "as": "percent"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 3,
      "basis": "heuristic",
      "rationale": "One point above the Fed's 2% goal."
     },
     "stress": {
      "value": 4,
      "basis": "heuristic",
      "rationale": "Twice the Fed's 2% goal."
     },
     "break": {
      "value": 5,
      "basis": "heuristic",
      "rationale": "Two and a half times the Fed's 2% goal."
     }
    }
   }
  },
  "sahm_gap": {
   "id": "sahm_gap",
   "name": "Sahm rule gap",
   "units": "pp",
   "inputs": [
    {
     "series": "unemployment_rate"
    }
   ],
   "transform": {
    "type": "sahm_gap"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 0.3,
      "basis": "heuristic",
      "rationale": "Set below the 0.5 rule to give an early warning."
     },
     "stress": {
      "value": 0.5,
      "basis": "heuristic",
      "rationale": "The published Sahm rule level for a recession having started."
     },
     "break": {
      "value": 1,
      "basis": "heuristic",
      "rationale": "Twice the Sahm rule level."
     }
    }
   },
   "quality_notes": "Three-month average unemployment rate minus its low over the previous 12 months."
  },
  "claims_change_13w": {
   "id": "claims_change_13w",
   "name": "Initial claims, 13-week change",
   "units": "%",
   "inputs": [
    {
     "series": "initial_claims"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 13,
    "as": "percent"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 10,
      "basis": "heuristic",
      "rationale": "Starting guess; no history has been tested."
     },
     "stress": {
      "value": 20,
      "basis": "heuristic",
      "rationale": "Starting guess; no history has been tested."
     },
     "break": {
      "value": 40,
      "basis": "heuristic",
      "rationale": "Starting guess; no history has been tested."
     }
    }
   },
   "quality_notes": "Single weeks are noisy, especially around holidays."
  },
  "us_2y_minus_fed_funds": {
   "id": "us_2y_minus_fed_funds",
   "name": "2-year yield minus fed funds",
   "units": "pp",
   "inputs": [
    {
     "series": "us_2y"
    },
    {
     "series": "effr",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 0.5,
      "basis": "heuristic",
      "rationale": "About two quarter-point hikes in the price."
     },
     "stress": {
      "value": 1,
      "basis": "heuristic",
      "rationale": "About four quarter-point hikes in the price."
     },
     "break": {
      "value": 1.5,
      "basis": "episode_anchor",
      "episode": "September-October 2022",
      "rationale": "The gap peaked at 1.69 during the 2022 hiking cycle and UK gilt crisis."
     }
    },
    "low": {
     "watch": {
      "value": -0.5,
      "basis": "heuristic",
      "rationale": "About two quarter-point cuts in the price."
     },
     "stress": {
      "value": -1,
      "basis": "heuristic",
      "rationale": "About four quarter-point cuts in the price."
     },
     "break": {
      "value": -1.4,
      "basis": "episode_anchor",
      "episode": "August 2024",
      "rationale": "The gap reached -1.45 in the August 2024 yen carry unwind."
     }
    }
   },
   "quality_notes": "The 2-year yield also contains a term premium, so this is only an approximate count of hikes or cuts."
  },
  "fed_target_change_63d": {
   "id": "fed_target_change_63d",
   "name": "Fed target rate, 63-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "fed_target_upper"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 63,
    "as": "difference"
   },
   "thresholds": {
    "low": {
     "watch": {
      "value": -0.25,
      "basis": "heuristic",
      "rationale": "One quarter-point cut in about three months."
     },
     "stress": {
      "value": -0.5,
      "basis": "heuristic",
      "rationale": "Two quarter-point cuts in about three months."
     },
     "break": {
      "value": -1,
      "basis": "heuristic",
      "rationale": "Emergency pace; March 2020 saw 1.5 points of cuts."
     }
    }
   }
  },
  "us_2y_change_20d": {
   "id": "us_2y_change_20d",
   "name": "US 2-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_2y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    },
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "us_10y_change_20d": {
   "id": "us_10y_change_20d",
   "name": "US 10-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    },
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "us_30y_change_20d": {
   "id": "us_30y_change_20d",
   "name": "US 30-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_30y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "term_premium_change_60d": {
   "id": "term_premium_change_60d",
   "name": "10-year term premium, 60-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "term_premium_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "usdjpy_level": {
   "id": "usdjpy_level",
   "name": "USD/JPY level",
   "units": "yen",
   "inputs": [
    {
     "series": "usdjpy"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "High means a weak yen, which is when Tokyo tends to intervene."
  },
  "usdjpy_change_10d": {
   "id": "usdjpy_change_10d",
   "name": "USD/JPY, 10-session change",
   "units": "%",
   "inputs": [
    {
     "series": "usdjpy"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Negative means a stronger yen. The largest fall in July-August 2024 was 9.3%."
  },
  "jgb_10y_change_20d": {
   "id": "jgb_10y_change_20d",
   "name": "Japan 10-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "jgb_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "The Bank of Japan capped this yield until 2024, so the lookback window understates normal moves today."
  },
  "jgb_30y_change_20d": {
   "id": "jgb_30y_change_20d",
   "name": "Japan 30-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "jgb_30y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "foreign_custody_change_13w": {
   "id": "foreign_custody_change_13w",
   "name": "Foreign official Treasury custody holdings, 13-week change",
   "units": "%",
   "inputs": [
    {
     "series": "foreign_custody_treasuries"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 13,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "All foreign official holders together, not Japan alone."
  },
  "yen_leveraged_position": {
   "id": "yen_leveraged_position",
   "name": "Leveraged-fund yen position",
   "units": "contracts",
   "inputs": [
    {
     "series": "yen_leveraged_net"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Low means a large short yen position, so there is more to unwind. It measures vulnerability, not an unwind."
  },
  "sofr_minus_iorb": {
   "id": "sofr_minus_iorb",
   "name": "SOFR minus interest on reserves",
   "units": "bp",
   "inputs": [
    {
     "series": "sofr",
     "scale": 100
    },
    {
     "series": "iorb",
     "scale": -100
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 5,
      "basis": "heuristic",
      "rationale": "Repo borrowing costs clearly above what banks earn on reserves."
     },
     "stress": {
      "value": 15,
      "basis": "heuristic",
      "rationale": "Set at about half the March 2020 peak, when SOFR was up to 29 bp above fed funds."
     },
     "break": {
      "value": 25,
      "basis": "heuristic",
      "rationale": "Set near the March 2020 peak of 29 bp measured against fed funds, which is a proxy for this spread."
     }
    }
   },
   "quality_notes": "Jumps for a day or two at month-end and quarter-end."
  },
  "fed_repo_usage": {
   "id": "fed_repo_usage",
   "name": "Fed repo facility usage",
   "units": "$bn",
   "inputs": [
    {
     "series": "fed_repo_accepted"
    }
   ],
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 10,
      "basis": "heuristic",
      "rationale": "Starting guess; any sizeable amount suggests private funding is dear."
     },
     "stress": {
      "value": 50,
      "basis": "heuristic",
      "rationale": "Starting guess; dealers would be leaning on the Fed for routine funding."
     },
     "break": {
      "value": 100,
      "basis": "heuristic",
      "rationale": "Starting guess; heavy reliance on Fed funding."
     }
    }
   }
  },
  "swap_spread_30y_change_20d": {
   "id": "swap_spread_30y_change_20d",
   "name": "30-year swap spread, 20-session change",
   "units": "bp",
   "inputs": [
    {
     "series": "swap_spread_30y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 2
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "More negative means Treasuries are cheapening against swaps. In April 2025 it fell as much as 24.7 bp."
  },
  "ust_leveraged_position": {
   "id": "ust_leveraged_position",
   "name": "Leveraged-fund Treasury futures short",
   "units": "$bn face",
   "inputs": [
    {
     "series": "ust_leveraged_short"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Size of the position, not stress in it."
  },
  "soma_change_4w": {
   "id": "soma_change_4w",
   "name": "Fed securities portfolio, 4-week change",
   "units": "$bn",
   "inputs": [
    {
     "series": "soma_total"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 4,
    "as": "difference"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 50,
      "basis": "heuristic",
      "rationale": "Starting guess for more than routine reserve-management buying."
     },
     "stress": {
      "value": 150,
      "basis": "heuristic",
      "rationale": "Above the 95th percentile of readings since 2010, which is 120."
     },
     "break": {
      "value": 500,
      "basis": "episode_anchor",
      "episode": "March 2020",
      "rationale": "The four-week increase reached about $1,190bn in March-April 2020."
     }
    }
   },
   "quality_notes": "Shows the Fed buying, not why. New lending appears elsewhere on its balance sheet, so log a new facility as an event."
  },
  "vix_level": {
   "id": "vix_level",
   "name": "VIX",
   "units": "points",
   "inputs": [
    {
     "series": "vix"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "vix_vix3m_ratio": {
   "id": "vix_vix3m_ratio",
   "name": "VIX divided by VIX3M",
   "units": "ratio",
   "inputs": [
    {
     "series": "vix"
    },
    {
     "series": "vix3m"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 1,
      "basis": "heuristic",
      "rationale": "One-month volatility above three-month; the existing dashboard card also uses 1.0."
     },
     "stress": {
      "value": 1.1,
      "basis": "episode_anchor",
      "episode": "August 2024",
      "rationale": "The ratio peaked at 1.14 in the yen carry unwind."
     },
     "break": {
      "value": 1.25,
      "basis": "episode_anchor",
      "episode": "March 2020 and April 2025",
      "rationale": "The ratio peaked at 1.34 and 1.27."
     }
    }
   }
  },
  "vxtlt_level": {
   "id": "vxtlt_level",
   "name": "Treasury bond volatility (VXTLT)",
   "units": "points",
   "inputs": [
    {
     "series": "vxtlt"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "swaption_vol_level": {
   "id": "swaption_vol_level",
   "name": "3m10y swaption volatility",
   "units": "bp",
   "inputs": [
    {
     "series": "swaption_vol_3m10y"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 2
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "implied_correlation_change_10d": {
   "id": "implied_correlation_change_10d",
   "name": "3-month implied correlation, 10-session change",
   "units": "points",
   "inputs": [
    {
     "series": "cor3m"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "A jump means stocks are expected to move together, which hurts dispersion trades."
  },
  "ofr_credit_change_20d": {
   "id": "ofr_credit_change_20d",
   "name": "OFR credit stress, 20-session change",
   "units": "index",
   "inputs": [
    {
     "series": "ofr_credit"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "ofr_credit_level": {
   "id": "ofr_credit_level",
   "name": "OFR credit stress, level",
   "units": "index",
   "inputs": [
    {
     "series": "ofr_credit"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "cdx_hy_change_20d": {
   "id": "cdx_hy_change_20d",
   "name": "CDX high yield, 20-session change",
   "units": "bp",
   "inputs": [
    {
     "series": "cdx_hy_5y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 2
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "cdx_ig_change_20d": {
   "id": "cdx_ig_change_20d",
   "name": "CDX investment grade, 20-session change",
   "units": "bp",
   "inputs": [
    {
     "series": "cdx_ig_5y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 2
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "orcl_change_60d": {
   "id": "orcl_change_60d",
   "name": "Oracle shares, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "orcl"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "crwv_change_60d": {
   "id": "crwv_change_60d",
   "name": "CoreWeave shares, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "crwv"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "thresholds": {
    "low": {
     "watch": {
      "value": -35,
      "basis": "heuristic",
      "rationale": "Near the weakest 15% of readings since the 2025 listing (-38%)."
     },
     "stress": {
      "value": -45,
      "basis": "heuristic",
      "rationale": "Near the weakest 5% of readings since the 2025 listing (-46.5%)."
     },
     "break": {
      "value": -55,
      "basis": "heuristic",
      "rationale": "Near the weakest 1% of readings since the 2025 listing (-54%)."
     }
    }
   },
   "quality_notes": "Only about 18 months of history, and very volatile, so these levels are weakly supported."
  },
  "coreweave_cds_level": {
   "id": "coreweave_cds_level",
   "name": "CoreWeave default swap level",
   "units": "bp",
   "inputs": [
    {
     "series": "coreweave_cds_5y"
    }
   ],
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 700,
      "basis": "heuristic",
      "rationale": "Starting guess; too little reliable history to calibrate."
     },
     "stress": {
      "value": 1000,
      "basis": "heuristic",
      "rationale": "Ten percentage points a year, a common marker of distressed debt."
     },
     "break": {
      "value": 1500,
      "basis": "heuristic",
      "rationale": "Starting guess; well into distressed territory."
     }
    }
   }
  },
  "gpu_h100_change_13w": {
   "id": "gpu_h100_change_13w",
   "name": "H100 rental price, 13-week change",
   "units": "%",
   "inputs": [
    {
     "series": "gpu_h100_rental"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 13,
    "as": "percent"
   },
   "thresholds": {
    "low": {
     "watch": {
      "value": -10,
      "basis": "heuristic",
      "rationale": "Starting guess; about 14 months of history exist."
     },
     "stress": {
      "value": -20,
      "basis": "heuristic",
      "rationale": "Starting guess; about 14 months of history exist."
     },
     "break": {
      "value": -30,
      "basis": "heuristic",
      "rationale": "Starting guess; about 14 months of history exist."
     }
    }
   }
  },
  "us_10y_change_10d": {
   "id": "us_10y_change_10d",
   "name": "US 10-year yield, 10-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "difference"
   }
  },
  "jgb_10y_change_10d": {
   "id": "jgb_10y_change_10d",
   "name": "Japan 10-year yield, 10-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "jgb_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "difference"
   }
  },
  "oil_10y_correlation_30d": {
   "id": "oil_10y_correlation_30d",
   "name": "Oil and US 10-year yield, 30-session correlation of daily changes",
   "units": "correlation",
   "inputs": [
    {
     "series": "brent_spot"
    },
    {
     "series": "us_10y"
    }
   ],
   "combine": "change_correlation",
   "transform": {
    "type": "rolling",
    "periods": 30
   }
  },
  "dollar_change_10d": {
   "id": "dollar_change_10d",
   "name": "Broad dollar, 10-session change",
   "units": "%",
   "inputs": [
    {
     "series": "dollar_daily"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "percent"
   },
   "quality_notes": "The Fed publishes this index once a week, so it can be a week behind. The UUP fund is fresher but drops each December when it pays its dividend."
  },
  "gold_change_10d": {
   "id": "gold_change_10d",
   "name": "Gold (GLD), 10-session change",
   "units": "%",
   "inputs": [
    {
     "series": "gld"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "term_premium_change_20d": {
   "id": "term_premium_change_20d",
   "name": "10-year term premium, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "term_premium_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "quality_notes": "A model estimate from the Fed, published about a week late."
  },
  "nvda_vs_spx_60d": {
   "id": "nvda_vs_spx_60d",
   "name": "Nvidia against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "nvda"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "avgo_vs_spx_60d": {
   "id": "avgo_vs_spx_60d",
   "name": "Broadcom against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "avgo"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "bizd_vs_spx_60d": {
   "id": "bizd_vs_spx_60d",
   "name": "Private-credit lenders (BIZD) against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bizd"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Price only. The fund pays out about 2% to 3% a quarter, which pulls this down slightly at all times."
  },
  "apo_vs_spx_60d": {
   "id": "apo_vs_spx_60d",
   "name": "Apollo against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "apo"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "ares_vs_spx_60d": {
   "id": "ares_vs_spx_60d",
   "name": "Ares against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "ares"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "bx_vs_spx_60d": {
   "id": "bx_vs_spx_60d",
   "name": "Blackstone against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bx"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "kkr_vs_spx_60d": {
   "id": "kkr_vs_spx_60d",
   "name": "KKR against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "kkr"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "owl_vs_spx_60d": {
   "id": "owl_vs_spx_60d",
   "name": "Blue Owl against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "owl"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Before May 2021 this is the blank-check company Blue Owl merged with, so early readings mean little."
  },
  "crbg_vs_spx_60d": {
   "id": "crbg_vs_spx_60d",
   "name": "Corebridge against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "crbg"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "jxn_vs_spx_60d": {
   "id": "jxn_vs_spx_60d",
   "name": "Jackson Financial against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "jxn"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "bhf_vs_spx_60d": {
   "id": "bhf_vs_spx_60d",
   "name": "Brighthouse Financial against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bhf"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "lnc_vs_spx_60d": {
   "id": "lnc_vs_spx_60d",
   "name": "Lincoln National against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "lnc"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "cof_vs_spx_60d": {
   "id": "cof_vs_spx_60d",
   "name": "Capital One against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "cof"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "syf_vs_spx_60d": {
   "id": "syf_vs_spx_60d",
   "name": "Synchrony against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "syf"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "ally_vs_spx_60d": {
   "id": "ally_vs_spx_60d",
   "name": "Ally Financial against the S&P 500, 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "ally"
    },
    {
     "series": "spx"
    }
   ],
   "combine": "ratio",
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "capex_guidance_change": {
   "id": "capex_guidance_change",
   "name": "Hyperscaler capex guidance, change on the quarter",
   "units": "%",
   "inputs": [
    {
     "series": "hyperscaler_capex_guidance"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 1,
    "as": "percent"
   },
   "thresholds": {
    "low": {
     "watch": {
      "value": 0,
      "basis": "heuristic",
      "rationale": "Guidance has stopped growing."
     },
     "stress": {
      "value": -5,
      "basis": "heuristic",
      "rationale": "Starting guess; only two quarters are stored."
     },
     "break": {
      "value": -10,
      "basis": "heuristic",
      "rationale": "Starting guess; only two quarters are stored."
     }
    }
   }
  },
  "insurer_downgrades": {
   "id": "insurer_downgrades",
   "name": "Life insurer groups downgraded in the quarter",
   "units": "count",
   "inputs": [
    {
     "series": "insurer_rating_downgrades"
    }
   ],
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 2,
      "basis": "heuristic",
      "rationale": "Starting guess; nothing has been entered yet to calibrate it."
     },
     "stress": {
      "value": 5,
      "basis": "heuristic",
      "rationale": "Starting guess; nothing has been entered yet to calibrate it."
     },
     "break": {
      "value": 10,
      "basis": "heuristic",
      "rationale": "Starting guess; nothing has been entered yet to calibrate it."
     }
    }
   }
  },
  "bdc_pik_level": {
   "id": "bdc_pik_level",
   "name": "Private lenders' interest paid in kind",
   "units": "% of income",
   "inputs": [
    {
     "series": "bdc_pik_share"
    }
   ],
   "transform": {
    "type": "level"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 8,
      "basis": "heuristic",
      "rationale": "Round number. The ten lenders ranged from 6.0% to 8.9% between 2023 and 2026."
     },
     "stress": {
      "value": 12,
      "basis": "heuristic",
      "rationale": "Round number. The ten lenders ranged from 6.0% to 8.9% between 2023 and 2026."
     },
     "break": {
      "value": 16,
      "basis": "heuristic",
      "rationale": "Round number. The ten lenders ranged from 6.0% to 8.9% between 2023 and 2026."
     }
    }
   }
  },
  "card_delinquency_change_1y": {
   "id": "card_delinquency_change_1y",
   "name": "Credit card serious delinquency, change on the year",
   "units": "pp",
   "inputs": [
    {
     "series": "card_delinquency_transition"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 4,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Quarterly, and about six weeks late."
  },
  "card_delinquency_level": {
   "id": "card_delinquency_level",
   "name": "Credit card balances becoming seriously delinquent",
   "units": "% a year",
   "inputs": [
    {
     "series": "card_delinquency_transition"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Quarterly, and about six weeks late."
  },
  "auto_delinquency_change_1y": {
   "id": "auto_delinquency_change_1y",
   "name": "Auto loan serious delinquency, change on the year",
   "units": "pp",
   "inputs": [
    {
     "series": "auto_delinquency_transition"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 4,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Quarterly, and about six weeks late."
  },
  "auto_delinquency_level": {
   "id": "auto_delinquency_level",
   "name": "Auto loan balances becoming seriously delinquent",
   "units": "% a year",
   "inputs": [
    {
     "series": "auto_delinquency_transition"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Quarterly, and about six weeks late."
  },
  "real_spending_change_3m": {
   "id": "real_spending_change_3m",
   "name": "Real consumer spending, 3-month change",
   "units": "%",
   "inputs": [
    {
     "series": "real_consumer_spending"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 3,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "loan_standards_level": {
   "id": "loan_standards_level",
   "name": "Banks tightening business loan standards",
   "units": "net %",
   "inputs": [
    {
     "series": "loan_officer_tightening"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Quarterly."
  },
  "auction_cover_10y": {
   "id": "auction_cover_10y",
   "name": "10-year auction bid-to-cover, against the last 12 auctions",
   "units": "std devs",
   "inputs": [
    {
     "series": "auction_bid_cover_10y"
    }
   ],
   "transform": {
    "type": "zscore",
    "periods": 12
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "auction_dealers_10y": {
   "id": "auction_dealers_10y",
   "name": "10-year auction dealer share, against the last 12 auctions",
   "units": "std devs",
   "inputs": [
    {
     "series": "auction_dealer_share_10y"
    }
   ],
   "transform": {
    "type": "zscore",
    "periods": 12
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "auction_cover_30y": {
   "id": "auction_cover_30y",
   "name": "30-year auction bid-to-cover, against the last 12 auctions",
   "units": "std devs",
   "inputs": [
    {
     "series": "auction_bid_cover_30y"
    }
   ],
   "transform": {
    "type": "zscore",
    "periods": 12
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "auction_dealers_30y": {
   "id": "auction_dealers_30y",
   "name": "30-year auction dealer share, against the last 12 auctions",
   "units": "std devs",
   "inputs": [
    {
     "series": "auction_dealer_share_30y"
    }
   ],
   "transform": {
    "type": "zscore",
    "periods": 12
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "dollar_change_20d": {
   "id": "dollar_change_20d",
   "name": "Broad dollar, 20-session change",
   "units": "%",
   "inputs": [
    {
     "series": "dollar_daily"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Our daily estimate of the Fed's broad dollar index, which itself comes out about a week late."
  },
  "gold_change_60d": {
   "id": "gold_change_60d",
   "name": "Gold (GLD), 60-session change",
   "units": "%",
   "inputs": [
    {
     "series": "gld"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 60,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "vix_change_5d": {
   "id": "vix_change_5d",
   "name": "VIX, 5-session change",
   "units": "points",
   "inputs": [
    {
     "series": "vix"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 5,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "spx_change_5d": {
   "id": "spx_change_5d",
   "name": "S&P 500, 5-session change",
   "units": "%",
   "inputs": [
    {
     "series": "spx"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 5,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "oil_etf_change_5d": {
   "id": "oil_etf_change_5d",
   "name": "Brent ETF, 5-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bno"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 5,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  },
  "oil_etf_change_10d": {
   "id": "oil_etf_change_10d",
   "name": "Brent ETF, 10-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bno"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 10,
    "as": "percent"
   }
  },
  "oil_etf_change_20d": {
   "id": "oil_etf_change_20d",
   "name": "Brent ETF, 20-session change",
   "units": "%",
   "inputs": [
    {
     "series": "bno"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "percent"
   }
  },
  "geo_news_level": {
   "id": "geo_news_level",
   "name": "Geopolitical news, 7-day average",
   "units": "index",
   "inputs": [
    {
     "series": "geo_news_index"
    }
   ],
   "transform": {
    "type": "level"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Updated on Mondays, so it can miss the first week of an event. Stayed high for long stretches, such as 2022."
  },
  "us_euro_10y_gap_change_20d": {
   "id": "us_euro_10y_gap_change_20d",
   "name": "US minus euro-area 10-year yield, 20-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_10y"
    },
    {
     "series": "euro_10y",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "A wider gap usually lifts the dollar. A wider gap with a falling dollar is the unusual mix behind the sell America idea."
  },
  "geo_news_vs_60d": {
   "id": "geo_news_vs_60d",
   "name": "Geopolitical news, compared with the 60 days before",
   "units": "times",
   "inputs": [
    {
     "series": "geo_news_index"
    }
   ],
   "transform": {
    "type": "vs_average",
    "periods": 60
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Finds a jump in coverage even when the level was already high."
  },
  "spx_change_20d": {
   "id": "spx_change_20d",
   "name": "S&P 500, 20-session change",
   "units": "%",
   "inputs": [
    {
     "series": "spx"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "percent"
   }
  },
  "broad_dollar_change_20d": {
   "id": "broad_dollar_change_20d",
   "name": "Broad dollar, official Fed index, 20-session change",
   "units": "%",
   "inputs": [
    {
     "series": "broad_dollar"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 20,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Checks our daily estimate. Published weekly, so it can be a week behind."
  },
  "foreign_custody_change_52w": {
   "id": "foreign_custody_change_52w",
   "name": "Foreign official Treasury custody holdings, 52-week change",
   "units": "%",
   "inputs": [
    {
     "series": "foreign_custody_treasuries"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 52,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Holdings moved to private custodians look the same as sales."
  },
  "foreign_official_holdings_change_12m": {
   "id": "foreign_official_holdings_change_12m",
   "name": "Treasuries held by foreign official accounts, 12-month change",
   "units": "%",
   "inputs": [
    {
     "series": "foreign_official_treasury_holdings"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 12,
    "as": "percent"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Broader than the custody figure, but about seven weeks late."
  },
  "dollar_reserve_share_change_1y": {
   "id": "dollar_reserve_share_change_1y",
   "name": "Dollar share of world reserves, 1-year change",
   "units": "pp",
   "inputs": [
    {
     "series": "dollar_reserve_share"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 4,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "low": {
     "watch": {
      "percentile": 10,
      "basis": "historical_percentile",
      "rationale": "Lower than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 3,
      "basis": "historical_percentile",
      "rationale": "Lower than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 0.5,
      "basis": "historical_percentile",
      "rationale": "Lower than about 99.5% of readings in the lookback window."
     }
    }
   },
   "quality_notes": "Three months late, and it falls when the dollar weakens even if no one sells."
  },
  "gold_change_250d": {
   "id": "gold_change_250d",
   "name": "Gold (GLD), 250-session change",
   "units": "%",
   "inputs": [
    {
     "series": "gld"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 250,
    "as": "percent"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 10,
      "basis": "heuristic",
      "rationale": "Round number. Gold has gained about this much in a year many times, so it only counts together with real yields."
     },
     "stress": {
      "value": 20,
      "basis": "heuristic",
      "rationale": "Round number. Gold has gained about this much in a year many times, so it only counts together with real yields."
     },
     "break": {
      "value": 30,
      "basis": "heuristic",
      "rationale": "Round number. Gold has gained about this much in a year many times, so it only counts together with real yields."
     }
    }
   }
  },
  "us_real_10y_change_250d": {
   "id": "us_real_10y_change_250d",
   "name": "US 10-year real yield, 250-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_real_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 250,
    "as": "difference"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 0,
      "basis": "heuristic",
      "rationale": "Zero means real yields are no lower than a year ago, so they do not explain a rise in gold."
     },
     "stress": {
      "value": 0.5,
      "basis": "heuristic",
      "rationale": "Zero means real yields are no lower than a year ago, so they do not explain a rise in gold."
     },
     "break": {
      "value": 1,
      "basis": "heuristic",
      "rationale": "Zero means real yields are no lower than a year ago, so they do not explain a rise in gold."
     }
    }
   }
  },
  "dollar_change_250d": {
   "id": "dollar_change_250d",
   "name": "Broad dollar, 250-session change",
   "units": "%",
   "inputs": [
    {
     "series": "dollar_daily"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 250,
    "as": "percent"
   },
   "thresholds": {
    "low": {
     "watch": {
      "value": -2,
      "basis": "heuristic",
      "rationale": "Round number. A fall this large in a year is more than noise."
     },
     "stress": {
      "value": -5,
      "basis": "heuristic",
      "rationale": "Round number. A fall this large in a year is more than noise."
     },
     "break": {
      "value": -10,
      "basis": "heuristic",
      "rationale": "Round number. A fall this large in a year is more than noise."
     }
    }
   }
  },
  "us_euro_10y_gap_change_250d": {
   "id": "us_euro_10y_gap_change_250d",
   "name": "US minus euro-area 10-year yield, 250-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "us_10y"
    },
    {
     "series": "euro_10y",
     "scale": -1
    }
   ],
   "combine": "spread",
   "transform": {
    "type": "change",
    "periods": 250,
    "as": "difference"
   },
   "thresholds": {
    "high": {
     "watch": {
      "value": 0,
      "basis": "heuristic",
      "rationale": "Zero means the US yield advantage is no smaller than a year ago, so it does not explain a weaker dollar."
     },
     "stress": {
      "value": 0.5,
      "basis": "heuristic",
      "rationale": "Zero means the US yield advantage is no smaller than a year ago, so it does not explain a weaker dollar."
     },
     "break": {
      "value": 1,
      "basis": "heuristic",
      "rationale": "Zero means the US yield advantage is no smaller than a year ago, so it does not explain a weaker dollar."
     }
    }
   }
  },
  "term_premium_change_250d": {
   "id": "term_premium_change_250d",
   "name": "10-year term premium, 250-session change",
   "units": "pp",
   "inputs": [
    {
     "series": "term_premium_10y"
    }
   ],
   "transform": {
    "type": "change",
    "periods": 250,
    "as": "difference"
   },
   "history": {
    "lookback_years": 10,
    "min_years": 3
   },
   "thresholds": {
    "high": {
     "watch": {
      "percentile": 90,
      "basis": "historical_percentile",
      "rationale": "Higher than about 90% of readings in the lookback window."
     },
     "stress": {
      "percentile": 97,
      "basis": "historical_percentile",
      "rationale": "Higher than about 97% of readings in the lookback window."
     },
     "break": {
      "percentile": 99.5,
      "basis": "historical_percentile",
      "rationale": "Higher than about 99.5% of readings in the lookback window."
     }
    }
   }
  }
 },
 "nodes": {
  "oil_supply_shock": {
   "id": "oil_supply_shock",
   "name": "Oil supply shock",
   "description": "Crude prices jump, or stay very high, because supply is lost or at risk.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "brent_change_60d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "brent_level",
     "role": "key",
     "side": "high"
    },
    {
     "id": "crude_stocks_52w",
     "role": "supporting",
     "side": "low"
    }
   ],
   "quality_notes": "Price alone cannot separate lost supply from strong demand. Check the Geo Regime panel for the cause."
  },
  "refined_products_squeeze": {
   "id": "refined_products_squeeze",
   "name": "Diesel squeeze",
   "description": "Diesel rises faster than crude, which spreads the shock to freight, farming and industry.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "diesel_crack",
     "role": "key",
     "side": "high"
    },
    {
     "id": "distillate_stocks_52w",
     "role": "supporting",
     "side": "low"
    }
   ]
  },
  "inflation_expectations_rising": {
   "id": "inflation_expectations_rising",
   "name": "Inflation expectations rising",
   "description": "Bond investors demand more compensation for future inflation.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "breakeven_10y_change_60d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "breakeven_10y",
     "role": "key",
     "side": "high"
    },
    {
     "id": "inflation_5y5y",
     "role": "supporting",
     "side": "high"
    }
   ]
  },
  "fed_hikes_priced": {
   "id": "fed_hikes_priced",
   "name": "Fed hikes priced",
   "description": "The 2-year Treasury yield sits well above the fed funds rate, so investors expect higher rates.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "us_2y_minus_fed_funds",
     "role": "key",
     "side": "high"
    },
    {
     "id": "us_2y_change_20d",
     "role": "supporting",
     "side": "high"
    }
   ]
  },
  "fed_cuts_priced": {
   "id": "fed_cuts_priced",
   "name": "Fed cuts priced",
   "description": "The 2-year Treasury yield sits well below the fed funds rate, so investors expect lower rates.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "us_2y_minus_fed_funds",
     "role": "key",
     "side": "low"
    },
    {
     "id": "us_2y_change_20d",
     "role": "supporting",
     "side": "low"
    }
   ]
  },
  "long_end_selloff": {
   "id": "long_end_selloff",
   "name": "Long-end Treasury selloff",
   "description": "10-year and 30-year Treasury yields rise quickly together.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "us_10y_change_20d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "us_30y_change_20d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "term_premium_change_60d",
     "role": "supporting",
     "side": "high"
    }
   ]
  },
  "us_yields_falling": {
   "id": "us_yields_falling",
   "name": "US yields falling",
   "description": "2-year and 10-year Treasury yields drop quickly together.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "us_2y_change_20d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "us_10y_change_20d",
     "role": "key",
     "side": "low"
    }
   ]
  },
  "japan_pressure": {
   "id": "japan_pressure",
   "name": "Japan yen defense and repatriation",
   "description": "A weak yen and rising Japanese yields push Tokyo to defend the currency and Japanese investors to bring money home, often by selling Treasuries.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "usdjpy_level",
     "role": "key",
     "side": "high"
    },
    {
     "id": "jgb_10y_change_20d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "foreign_custody_change_13w",
     "role": "key",
     "side": "low"
    },
    {
     "id": "jgb_30y_change_20d",
     "role": "supporting",
     "side": "high"
    }
   ],
   "quality_notes": "Shows the conditions for intervention, not intervention itself. Log confirmed intervention as an event."
  },
  "yen_carry_unwind": {
   "id": "yen_carry_unwind",
   "name": "Yen carry unwind",
   "description": "The yen surges as investors close trades funded by borrowing yen.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "usdjpy_change_10d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "yen_leveraged_position",
     "role": "supporting",
     "side": "low",
     "note": "Shows how much is left to unwind."
    }
   ]
  },
  "treasury_volatility": {
   "id": "treasury_volatility",
   "name": "Treasury volatility",
   "description": "Expected swings in Treasury prices rise, which raises margin requirements for leveraged holders.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "vxtlt_level",
     "role": "key",
     "side": "high"
    },
    {
     "id": "swaption_vol_level",
     "role": "supporting",
     "side": "high",
     "note": "Starts July 2024."
    }
   ]
  },
  "basis_trade_stress": {
   "id": "basis_trade_stress",
   "name": "Basis trade stress",
   "description": "Hedge funds holding Treasuries against futures with borrowed money face higher funding costs or margin calls and may have to sell.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "sofr_minus_iorb",
     "role": "key",
     "side": "high"
    },
    {
     "id": "fed_repo_usage",
     "role": "key",
     "side": "high"
    },
    {
     "id": "swap_spread_30y_change_20d",
     "role": "key",
     "side": "low",
     "note": "Starts July 2024."
    },
    {
     "id": "ust_leveraged_position",
     "role": "supporting",
     "side": "high",
     "note": "Size of the trade, not stress in it."
    }
   ]
  },
  "credit_spreads_widening": {
   "id": "credit_spreads_widening",
   "name": "Credit spreads widening",
   "description": "Companies pay noticeably more than the government to borrow.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "ofr_credit_change_20d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "ofr_credit_level",
     "role": "key",
     "side": "high"
    },
    {
     "id": "cdx_hy_change_20d",
     "role": "supporting",
     "side": "high",
     "note": "Starts September 2024."
    },
    {
     "id": "cdx_ig_change_20d",
     "role": "supporting",
     "side": "high",
     "note": "Starts September 2024."
    }
   ]
  },
  "ai_refinancing_stress": {
   "id": "ai_refinancing_stress",
   "name": "AI and neocloud refinancing stress",
   "description": "Heavily indebted AI infrastructure companies find it harder or dearer to refinance.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "crwv_change_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "orcl_change_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "coreweave_cds_level",
     "role": "supporting",
     "side": "high"
    },
    {
     "id": "gpu_h100_change_13w",
     "role": "supporting",
     "side": "low"
    }
   ],
   "quality_notes": "Share prices stand in for borrowing conditions because the default-swap data is too thin. No state is possible before mid-2025."
  },
  "equity_vol_shock": {
   "id": "equity_vol_shock",
   "name": "Equity volatility shock",
   "description": "Stock volatility and expected correlation snap higher together, forcing leveraged and dispersion trades to cut risk.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "vix_level",
     "role": "key",
     "side": "high"
    },
    {
     "id": "vix_vix3m_ratio",
     "role": "key",
     "side": "high"
    },
    {
     "id": "implied_correlation_change_10d",
     "role": "key",
     "side": "high"
    }
   ]
  },
  "labor_weakening": {
   "id": "labor_weakening",
   "name": "Labor market weakening",
   "description": "Unemployment and layoffs rise enough to suggest a slowdown.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "sahm_gap",
     "role": "key",
     "side": "high"
    },
    {
     "id": "claims_change_13w",
     "role": "supporting",
     "side": "high",
     "note": "Collected by a scheduled web search."
    }
   ],
   "quality_notes": "The key indicator is monthly, so this node can lag the economy by weeks."
  },
  "fed_liquidity_support": {
   "id": "fed_liquidity_support",
   "name": "Fed liquidity support",
   "description": "The Fed adds liquidity to calm funding or Treasury markets, as distinct from bond buying to stimulate the economy.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "soma_change_4w",
     "role": "key",
     "side": "high"
    },
    {
     "id": "fed_repo_usage",
     "role": "supporting",
     "side": "high"
    }
   ],
   "quality_notes": "The data cannot show the Fed's purpose. Log any announced facility as an event."
  },
  "fed_easing": {
   "id": "fed_easing",
   "name": "Fed easing",
   "description": "The Fed has actually cut its target rate, not merely been expected to.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "fed_target_change_63d",
     "role": "key",
     "side": "low"
    }
   ]
  },
  "stagflation": {
   "id": "stagflation",
   "name": "Stagflation",
   "description": "Inflation is well above target while unemployment is rising.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "core_pce_yoy",
     "role": "key",
     "side": "high"
    },
    {
     "id": "sahm_gap",
     "role": "key",
     "side": "high"
    }
   ],
   "quality_notes": "Both inputs are monthly and arrive late."
  },
  "ai_demand_doubts": {
   "id": "ai_demand_doubts",
   "name": "AI spending doubts",
   "description": "Shares of the main AI chip suppliers fall behind the market, a sign that investors expect less AI spending.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "nvda_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "avgo_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "capex_guidance_change",
     "role": "supporting",
     "side": "low",
     "note": "Collected by a scheduled web search."
    },
    {
     "id": "gpu_h100_change_13w",
     "role": "supporting",
     "side": "low",
     "note": "Falling rents cut the value of the chips backing the debt."
    }
   ],
   "quality_notes": "Shares stand in for spending plans, which companies update only once a quarter."
  },
  "private_credit_discounts": {
   "id": "private_credit_discounts",
   "name": "Private credit marked down",
   "description": "Listed funds that lend to private companies fall behind the market, which suggests investors doubt the stated value of their loans.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "bizd_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "bdc_pik_level",
     "role": "supporting",
     "side": "high"
    },
    {
     "id": "loan_standards_level",
     "role": "supporting",
     "side": "high"
    }
   ],
   "quality_notes": "Shows the market price of listed lenders. Marks on private funds are not public."
  },
  "alt_manager_stress": {
   "id": "alt_manager_stress",
   "name": "Private-asset managers under pressure",
   "description": "Shares of the big private-credit and private-equity managers fall well behind the market.",
   "rule": {
    "type": "at_least",
    "count": 3
   },
   "indicators": [
    {
     "id": "apo_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "ares_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "bx_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "kkr_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "owl_vs_spx_60d",
     "role": "key",
     "side": "low"
    }
   ]
  },
  "life_insurer_stress": {
   "id": "life_insurer_stress",
   "name": "Life insurers under pressure",
   "description": "Shares of life and annuity insurers fall well behind the market, often on worries about the assets they hold.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "crbg_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "jxn_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "bhf_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "lnc_vs_spx_60d",
     "role": "key",
     "side": "low"
    }
   ],
   "quality_notes": "Shares also react to interest rates and stock prices. No state is possible before 2020."
  },
  "insurer_downgrades": {
   "id": "insurer_downgrades",
   "name": "Life insurer downgrades",
   "description": "Rating agencies cut the ratings of life insurers, which can trigger withdrawals and collateral calls.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "insurer_downgrades",
     "role": "key",
     "side": "high",
     "note": "Collected by a scheduled web search."
    }
   ],
   "quality_notes": "Shows No data if the quarterly search has not stored a count."
  },
  "household_delinquencies": {
   "id": "household_delinquencies",
   "name": "Household delinquencies rising",
   "description": "More credit card and auto loan balances are becoming seriously late than a year ago.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "card_delinquency_change_1y",
     "role": "key",
     "side": "high"
    },
    {
     "id": "auto_delinquency_change_1y",
     "role": "key",
     "side": "high"
    },
    {
     "id": "card_delinquency_level",
     "role": "supporting",
     "side": "high"
    },
    {
     "id": "auto_delinquency_level",
     "role": "supporting",
     "side": "high"
    }
   ],
   "quality_notes": "Quarterly and about six weeks late, so this can trail events by up to five months."
  },
  "consumer_lender_stress": {
   "id": "consumer_lender_stress",
   "name": "Consumer lenders under pressure",
   "description": "Shares of card and auto lenders fall well behind the market.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "cof_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "syf_vs_spx_60d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "ally_vs_spx_60d",
     "role": "key",
     "side": "low"
    }
   ]
  },
  "consumer_spending_slowdown": {
   "id": "consumer_spending_slowdown",
   "name": "Consumer spending slowdown",
   "description": "Household spending after inflation grows unusually slowly or shrinks over three months.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "real_spending_change_3m",
     "role": "key",
     "side": "low"
    }
   ],
   "quality_notes": "Monthly and about a month late."
  },
  "weak_long_auctions": {
   "id": "weak_long_auctions",
   "name": "Weak long-term Treasury auctions",
   "description": "Bids are thin, or dealers are left holding more than usual, at 10-year and 30-year auctions.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "auction_cover_10y",
     "role": "key",
     "side": "low"
    },
    {
     "id": "auction_dealers_10y",
     "role": "key",
     "side": "high"
    },
    {
     "id": "auction_cover_30y",
     "role": "key",
     "side": "low"
    },
    {
     "id": "auction_dealers_30y",
     "role": "key",
     "side": "high"
    }
   ],
   "quality_notes": "Updates only on auction days, about once a month for each maturity. Compared with the last 12 auctions, because the dealers' share has shrunk for years."
  },
  "term_premium_rising": {
   "id": "term_premium_rising",
   "name": "Term premium rising",
   "description": "Investors want noticeably more pay for holding long Treasuries instead of short ones.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "term_premium_change_60d",
     "role": "key",
     "side": "high"
    }
   ],
   "quality_notes": "A Fed model estimate, published about a week late."
  },
  "dollar_falling": {
   "id": "dollar_falling",
   "name": "Dollar falling",
   "description": "The dollar drops quickly against a broad group of currencies.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "dollar_change_20d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "broad_dollar_change_20d",
     "role": "supporting",
     "side": "low"
    },
    {
     "id": "us_euro_10y_gap_change_20d",
     "role": "supporting",
     "side": "high"
    }
   ]
  },
  "gold_rising": {
   "id": "gold_rising",
   "name": "Gold rising fast",
   "description": "Gold climbs unusually quickly, often a sign that investors want an asset no government issues.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "gold_change_60d",
     "role": "key",
     "side": "high"
    }
   ]
  },
  "foreign_custody_falling": {
   "id": "foreign_custody_falling",
   "name": "Foreign official holdings falling",
   "description": "Foreign central banks and governments hold fewer Treasuries at the New York Fed.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "foreign_custody_change_13w",
     "role": "key",
     "side": "low"
    }
   ],
   "quality_notes": "Holdings can also move to private custodians, which looks the same here."
  },
  "risk_off_shock": {
   "id": "risk_off_shock",
   "name": "Sudden risk-off move",
   "description": "Within one week, at least two of these happen: the VIX jumps, stocks drop, or oil jumps.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "vix_change_5d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "spx_change_5d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "oil_etf_change_5d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "geo_news_level",
     "role": "supporting",
     "side": "high"
    }
   ],
   "quality_notes": "Shows a sudden shock, not its cause. Check the Geo Regime panel and log the event."
  },
  "foreign_governments_retreat": {
   "id": "foreign_governments_retreat",
   "name": "Foreign governments holding fewer Treasuries",
   "description": "Over a year, foreign central banks and governments cut the Treasuries they keep at the New York Fed.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "foreign_custody_change_52w",
     "role": "key",
     "side": "low"
    },
    {
     "id": "foreign_official_holdings_change_12m",
     "role": "supporting",
     "side": "low"
    },
    {
     "id": "dollar_reserve_share_change_1y",
     "role": "supporting",
     "side": "low"
    }
   ],
   "quality_notes": "Holdings can also move to private custodians, which looks the same here."
  },
  "gold_despite_real_yields": {
   "id": "gold_despite_real_yields",
   "name": "Gold up without lower real yields",
   "description": "Over a year gold rises while US real yields do not fall, so something other than interest rates is behind it.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "gold_change_250d",
     "role": "key",
     "side": "high"
    },
    {
     "id": "us_real_10y_change_250d",
     "role": "key",
     "side": "high"
    }
   ]
  },
  "dollar_despite_yields": {
   "id": "dollar_despite_yields",
   "name": "Dollar down despite higher US yields",
   "description": "Over a year the dollar falls although US yields keep or widen their lead over euro-area yields.",
   "rule": {
    "type": "at_least",
    "count": 2
   },
   "indicators": [
    {
     "id": "dollar_change_250d",
     "role": "key",
     "side": "low"
    },
    {
     "id": "us_euro_10y_gap_change_250d",
     "role": "key",
     "side": "high"
    }
   ]
  },
  "us_borrowing_premium": {
   "id": "us_borrowing_premium",
   "name": "US paying more to borrow long term",
   "description": "Over a year investors want more extra yield for holding long-term US debt.",
   "rule": {
    "type": "worst_of_key"
   },
   "indicators": [
    {
     "id": "term_premium_change_250d",
     "role": "key",
     "side": "high"
    }
   ]
  }
 },
 "forks": {
  "carry_unwind_origin": {
   "id": "carry_unwind_origin",
   "title": "Yen vs US 10Y vs Japan 10Y",
   "question": "Is a yen surge being led by the US or by Japan?",
   "shows": [
    "usdjpy_change_10d",
    "us_10y_change_10d",
    "jgb_10y_change_10d"
   ],
   "branches": [
    {
     "id": "us_led",
     "label": "US-led carry unwind",
     "when": {
      "all": [
       {
        "indicator": "usdjpy_change_10d",
        "op": "lte",
        "value": -1.5
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "lte",
        "value": -0.1
       }
      ]
     },
     "meaning": "The yen is rising while US yields fall, which points to a US growth scare."
    },
    {
     "id": "japan_led",
     "label": "Japan-led shock",
     "when": {
      "all": [
       {
        "indicator": "usdjpy_change_10d",
        "op": "lte",
        "value": -1.5
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "gte",
        "value": 0.05
       },
       {
        "indicator": "jgb_10y_change_10d",
        "op": "gte",
        "value": 0.05
       }
      ]
     },
     "meaning": "The yen is rising while US and Japanese yields also rise, which points to Japanese money going home."
    }
   ],
   "otherwise": "No yen surge, or the bond markets do not point one way.",
   "rationale": "Heuristic cut-offs. A 1.5% yen gain in 10 sessions is about the strongest 15% of readings since 2010. The yield cut-offs only filter out small moves."
  },
  "oil_rates_driver": {
   "id": "oil_rates_driver",
   "title": "Oil vs US 10Y",
   "question": "Is higher oil being treated as an inflation problem or a growth problem?",
   "shows": [
    "oil_10y_correlation_30d",
    "brent_change_60d"
   ],
   "branches": [
    {
     "id": "inflation_led",
     "label": "Inflation-led",
     "when": {
      "all": [
       {
        "indicator": "brent_change_60d",
        "op": "gt",
        "value": 0
       },
       {
        "indicator": "oil_10y_correlation_30d",
        "op": "gte",
        "value": 0.3
       }
      ]
     },
     "meaning": "Oil is up and yields move with it, so investors see an inflation shock."
    },
    {
     "id": "growth_led",
     "label": "Growth-led",
     "when": {
      "all": [
       {
        "indicator": "brent_change_60d",
        "op": "gt",
        "value": 0
       },
       {
        "indicator": "oil_10y_correlation_30d",
        "op": "lte",
        "value": -0.3
       }
      ]
     },
     "meaning": "Oil is up and yields move against it, so investors see a hit to growth."
    }
   ],
   "otherwise": "Oil is not up, or the link with yields is too weak to read.",
   "rationale": "Heuristic cut-offs. With 30 observations, correlations inside about 0.36 of zero are hard to tell from chance, so readings near 0.3 are weak."
  },
  "sell_america": {
   "id": "sell_america",
   "title": "Dollar vs US 10Y vs gold",
   "question": "Is money leaving US assets, or is the dollar only following US rates down?",
   "shows": [
    "dollar_change_10d",
    "us_10y_change_10d",
    "gold_change_10d"
   ],
   "branches": [
    {
     "id": "leaving_us",
     "label": "Selling US assets",
     "when": {
      "all": [
       {
        "indicator": "dollar_change_10d",
        "op": "lte",
        "value": -0.9
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "gte",
        "value": 0.1
       },
       {
        "indicator": "gold_change_10d",
        "op": "gte",
        "value": 1
       }
      ]
     },
     "meaning": "The dollar is falling while US yields and gold rise, so investors want more pay to hold US debt."
    },
    {
     "id": "lower_us_rates",
     "label": "Lower US rates",
     "when": {
      "all": [
       {
        "indicator": "dollar_change_10d",
        "op": "lte",
        "value": -0.9
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "lte",
        "value": -0.1
       }
      ]
     },
     "meaning": "The dollar is falling along with US yields, which is the usual response to expected Fed cuts."
    }
   ],
   "otherwise": "The dollar is not falling much, or yields and gold do not point one way.",
   "rationale": "Heuristic cut-offs. A 0.9% dollar fall in 10 sessions is about the weakest 15% of readings since 2010. All three tests together were met on 1.6% of days, seven of them in April 2025."
  },
  "fed_path": {
   "id": "fed_path",
   "title": "US 2Y vs fed funds",
   "question": "Do investors expect the Fed to raise rates or cut them?",
   "shows": [
    "us_2y_minus_fed_funds",
    "us_2y_change_20d"
   ],
   "branches": [
    {
     "id": "hikes",
     "label": "Hikes priced",
     "when": {
      "indicator": "us_2y_minus_fed_funds",
      "op": "gte",
      "value": 0.5
     },
     "meaning": "The 2-year yield is well above the Fed's rate, so investors expect hikes."
    },
    {
     "id": "cuts",
     "label": "Cuts priced",
     "when": {
      "indicator": "us_2y_minus_fed_funds",
      "op": "lte",
      "value": -0.5
     },
     "meaning": "The 2-year yield is well below the Fed's rate, which is how recession risk usually shows up first."
    }
   ],
   "otherwise": "The 2-year yield is close to the Fed's rate, so no large move is priced.",
   "rationale": "Heuristic. Half a point is about two quarter-point moves, the same level used for the hikes and cuts conditions."
  },
  "treasury_selloff_driver": {
   "id": "treasury_selloff_driver",
   "title": "Swap spreads vs term premium",
   "question": "Are long yields rising because of supply and funding stress, or because the Fed path changed?",
   "shows": [
    "us_10y_change_20d",
    "term_premium_change_20d",
    "swap_spread_30y_change_20d"
   ],
   "branches": [
    {
     "id": "supply_or_basis",
     "label": "Supply or basis stress",
     "when": {
      "all": [
       {
        "indicator": "term_premium_change_20d",
        "op": "gte",
        "value": 0.1
       },
       {
        "indicator": "swap_spread_30y_change_20d",
        "op": "lte",
        "value": -3
       }
      ]
     },
     "meaning": "Investors want more pay for long bonds and Treasuries are cheapening against swaps, which points to supply or leveraged selling."
    },
    {
     "id": "fed_repricing",
     "label": "Fed path repriced",
     "when": {
      "all": [
       {
        "indicator": "us_10y_change_20d",
        "op": "gte",
        "value": 0.15
       },
       {
        "indicator": "term_premium_change_20d",
        "op": "lt",
        "value": 0.1
       },
       {
        "indicator": "swap_spread_30y_change_20d",
        "op": "gt",
        "value": -3
       }
      ]
     },
     "meaning": "Yields are up but term premium and swap spreads are calm, so the move is mostly about expected Fed policy."
    }
   ],
   "otherwise": "Long yields are not rising much, or the signs are mixed.",
   "rationale": "Heuristic cut-offs, each near the most extreme 20% to 30% of readings. Swap spread history starts in July 2024, so this test has little past behind it."
  },
  "ai_stress_reach": {
   "id": "ai_stress_reach",
   "title": "AI borrowers vs all credit",
   "question": "Is stress at AI borrowers staying there or reaching other companies?",
   "shows": [
    "orcl_change_60d",
    "crwv_change_60d",
    "ofr_credit_change_20d"
   ],
   "branches": [
    {
     "id": "contained",
     "label": "Contained to AI",
     "when": {
      "all": [
       {
        "node": "ai_refinancing_stress",
        "at_least": "watch"
       },
       {
        "indicator": "ofr_credit_change_20d",
        "op": "lt",
        "value": 0.1
       }
      ]
     },
     "meaning": "AI borrowers are under pressure while wider credit is calm."
    },
    {
     "id": "spreading",
     "label": "Spreading to wider credit",
     "when": {
      "all": [
       {
        "node": "ai_refinancing_stress",
        "at_least": "watch"
       },
       {
        "indicator": "ofr_credit_change_20d",
        "op": "gte",
        "value": 0.2
       }
      ]
     },
     "meaning": "AI borrowers and wider credit are getting worse together."
    }
   ],
   "otherwise": "AI borrowers are not under pressure, or the credit signal is in between.",
   "rationale": "Heuristic cut-offs. A rise of 0.2 is about the watch level for the wider credit measure. AI borrower data starts in 2025, so this has little past behind it."
  },
  "private_credit_reach": {
   "id": "private_credit_reach",
   "title": "Private lenders vs all credit",
   "question": "Is this a private-credit problem or a general credit problem?",
   "shows": [
    "bizd_vs_spx_60d",
    "ofr_credit_change_20d"
   ],
   "branches": [
    {
     "id": "private_only",
     "label": "Private credit only",
     "when": {
      "all": [
       {
        "node": "private_credit_discounts",
        "at_least": "watch"
       },
       {
        "indicator": "ofr_credit_change_20d",
        "op": "lt",
        "value": 0.1
       }
      ]
     },
     "meaning": "Private lenders are falling behind while public credit is calm, so investors doubt these loans in particular."
    },
    {
     "id": "all_credit",
     "label": "All credit",
     "when": {
      "all": [
       {
        "node": "private_credit_discounts",
        "at_least": "watch"
       },
       {
        "indicator": "ofr_credit_change_20d",
        "op": "gte",
        "value": 0.2
       }
      ]
     },
     "meaning": "Private and public credit are getting worse together."
    }
   ],
   "otherwise": "Private lenders are not under pressure, or the credit signal is in between.",
   "rationale": "Heuristic cut-offs. A rise of 0.2 is about the watch level for the wider credit measure."
  },
  "household_stress_cause": {
   "id": "household_stress_cause",
   "title": "Delinquencies vs unemployment",
   "question": "Are households falling behind because of lost jobs or because of debt costs?",
   "shows": [
    "card_delinquency_change_1y",
    "auto_delinquency_change_1y",
    "sahm_gap"
   ],
   "branches": [
    {
     "id": "labor_led",
     "label": "Job losses",
     "when": {
      "all": [
       {
        "node": "household_delinquencies",
        "at_least": "watch"
       },
       {
        "indicator": "sahm_gap",
        "op": "gte",
        "value": 0.3
       }
      ]
     },
     "meaning": "Delinquencies and unemployment are rising together, as in a recession."
    },
    {
     "id": "debt_led",
     "label": "Debt costs",
     "when": {
      "all": [
       {
        "node": "household_delinquencies",
        "at_least": "watch"
       },
       {
        "indicator": "sahm_gap",
        "op": "lt",
        "value": 0.2
       }
      ]
     },
     "meaning": "Delinquencies are rising while jobs hold up, which points to high rates and prices or loose earlier lending."
    }
   ],
   "otherwise": "Delinquencies are not rising much, or the jobs signal is in between.",
   "rationale": "Heuristic cut-offs. The 0.3 point level is the watch level for the labor market."
  },
  "treasury_shock_cause": {
   "id": "treasury_shock_cause",
   "title": "Term premium vs oil and gold",
   "question": "Is term premium rising because of US borrowing or because of a geopolitical shock?",
   "shows": [
    "term_premium_change_20d",
    "oil_etf_change_20d",
    "gold_change_10d"
   ],
   "branches": [
    {
     "id": "fiscal",
     "label": "Fiscal shock",
     "when": {
      "all": [
       {
        "indicator": "term_premium_change_20d",
        "op": "gte",
        "value": 0.1
       },
       {
        "indicator": "oil_etf_change_20d",
        "op": "lt",
        "value": 5
       }
      ]
     },
     "meaning": "Investors want more pay for long bonds without an oil shock, which points to worries about US borrowing or policy."
    },
    {
     "id": "geopolitical",
     "label": "Geopolitical shock",
     "when": {
      "all": [
       {
        "indicator": "term_premium_change_20d",
        "op": "gte",
        "value": 0.1
       },
       {
        "indicator": "oil_etf_change_20d",
        "op": "gte",
        "value": 10
       },
       {
        "indicator": "gold_change_10d",
        "op": "gt",
        "value": 0
       }
      ]
     },
     "meaning": "Term premium, oil and gold are rising together, which points to an outside shock."
    }
   ],
   "otherwise": "Term premium is not rising much, or oil gives no clear answer.",
   "rationale": "Heuristic cut-offs. Term premium can also rise for reasons unrelated to either branch, such as Fed bond sales."
  },
  "geo_second_week": {
   "id": "geo_second_week",
   "title": "Oil persistence vs the VIX curve",
   "question": "After a sudden shock, is it escalating, fading or contained?",
   "shows": [
    "oil_etf_change_10d",
    "oil_etf_change_20d",
    "vix_vix3m_ratio",
    "dollar_change_10d",
    "us_10y_change_10d"
   ],
   "branches": [
    {
     "id": "escalation",
     "label": "Escalation",
     "when": {
      "all": [
       {
        "indicator": "oil_etf_change_10d",
        "op": "gte",
        "value": 8
       },
       {
        "indicator": "vix_vix3m_ratio",
        "op": "gte",
        "value": 1
       }
      ]
     },
     "meaning": "Oil keeps rising and near-term volatility stays above longer-term, so the shock is still growing."
    },
    {
     "id": "de_escalation",
     "label": "De-escalation",
     "when": {
      "all": [
       {
        "indicator": "oil_etf_change_10d",
        "op": "lte",
        "value": -8
       },
       {
        "indicator": "vix_vix3m_ratio",
        "op": "lt",
        "value": 1
       }
      ]
     },
     "meaning": "Oil is falling quickly and the VIX curve is normal, so the risk is being priced out."
    },
    {
     "id": "contained",
     "label": "Contained",
     "when": {
      "all": [
       {
        "indicator": "oil_etf_change_20d",
        "op": "gte",
        "value": 5
       },
       {
        "indicator": "oil_etf_change_10d",
        "op": "gt",
        "value": -8
       },
       {
        "indicator": "oil_etf_change_10d",
        "op": "lt",
        "value": 3
       },
       {
        "indicator": "vix_vix3m_ratio",
        "op": "lt",
        "value": 1
       }
      ]
     },
     "meaning": "Oil jumped but has stopped rising, and the VIX curve is back to normal."
    }
   ],
   "otherwise": "There was no recent oil shock, or the signs conflict.",
   "rationale": "Heuristic cut-offs. Read this only after a known event, about a week in. If the dollar falls while the 10-year yield rises, the shock is also hurting trust in US assets; see the dollar, yields and gold test."
  },
  "foreign_selling_reason": {
   "id": "foreign_selling_reason",
   "title": "Foreign Treasury holdings vs dollar vs gold",
   "question": "Are foreign governments losing trust in the dollar, or selling to defend their own currencies?",
   "shows": [
    "foreign_custody_change_52w",
    "dollar_change_250d",
    "gold_change_250d"
   ],
   "branches": [
    {
     "id": "losing_trust",
     "label": "Losing trust in the dollar",
     "when": {
      "all": [
       {
        "indicator": "foreign_custody_change_52w",
        "op": "lte",
        "value": -3
       },
       {
        "indicator": "dollar_change_250d",
        "op": "lte",
        "value": -2
       },
       {
        "indicator": "gold_change_250d",
        "op": "gte",
        "value": 10
       }
      ]
     },
     "meaning": "Holdings and the dollar are both down over a year while gold is up, which fits a move out of dollar assets."
    },
    {
     "id": "defending_currencies",
     "label": "Defending their currencies",
     "when": {
      "all": [
       {
        "indicator": "foreign_custody_change_52w",
        "op": "lte",
        "value": -3
       },
       {
        "indicator": "dollar_change_250d",
        "op": "gte",
        "value": 2
       }
      ]
     },
     "meaning": "Holdings are down while the dollar is up, which fits governments selling Treasuries to support their own currencies."
    }
   ],
   "otherwise": "Foreign holdings are not down much, or the dollar and gold do not point one way.",
   "rationale": "Heuristic round numbers. Moves to private custodians can look like selling in both cases."
  }
 },
 "scenarios": {
  "ai_capex_neocloud_default": {
   "id": "ai_capex_neocloud_default",
   "title": "AI capex cut and neocloud default",
   "thesis": "AI revenue disappoints or big tech companies cut spending, so rents for AI chips fall and the chips backing neocloud debt lose value. Companies such as CoreWeave struggle to refinance, and losses reach the private-credit funds that financed data centers. Life insurers holding that credit come under pressure, and wider credit follows.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "trigger": {
    "text": "AI chip suppliers fall well behind the market, or AI borrowers find it harder to refinance.",
    "when": {
     "any": [
      {
       "node": "ai_demand_doubts",
       "at_least": "watch"
      },
      {
       "node": "ai_refinancing_stress",
       "at_least": "watch"
      }
     ]
    },
    "within_weekdays": 20,
    "rationale": "Heuristic. Most of the other conditions are shared with the private credit scenario, so without this it would light up with no AI problem."
   },
   "chain": {
    "nodes": [
     "ai_demand_doubts",
     "ai_refinancing_stress",
     "private_credit_discounts",
     "alt_manager_stress",
     "life_insurer_stress",
     "credit_spreads_widening"
    ],
    "edges": [
     {
      "from": "ai_demand_doubts",
      "to": "ai_refinancing_stress",
      "mechanism": "Lower expected AI spending cuts chip rents and customer contracts, which are what neoclouds borrow against.",
      "lag_days": [
       0,
       45
      ],
      "confirms_if": {
       "indicator": "gpu_h100_change_13w",
       "op": "lte",
       "value": -10
      }
     },
     {
      "from": "ai_refinancing_stress",
      "to": "private_credit_discounts",
      "mechanism": "Private-credit funds lent to data-center companies, often through special-purpose vehicles whose accounts are not public, so listed lenders are the first visible sign.",
      "lag_days": [
       0,
       60
      ]
     },
     {
      "from": "private_credit_discounts",
      "to": "alt_manager_stress",
      "mechanism": "Doubts about loan values slow new money and fees at the firms that manage these funds.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "alt_manager_stress",
      "to": "life_insurer_stress",
      "mechanism": "Several managers own or run money for life insurers that hold large amounts of private credit.",
      "lag_days": [
       0,
       60
      ]
     },
     {
      "from": "life_insurer_stress",
      "to": "credit_spreads_widening",
      "mechanism": "Insurers are major buyers of corporate bonds, so when they pull back, all companies pay more to borrow.",
      "lag_days": [
       0,
       60
      ]
     }
    ]
   },
   "forks": [
    "ai_stress_reach"
   ],
   "falsifiers": [
    {
     "text": "Capex guidance is still growing, so demand for AI computing is holding. Each winter the guidance moves to a new year, which can look like growth, so ignore this test for that quarter.",
     "when": {
      "indicator": "capex_guidance_change",
      "op": "gt",
      "value": 0
     }
    },
    {
     "text": "H100 rental prices are stable or rising, so the chips backing the debt keep their value.",
     "when": {
      "indicator": "gpu_h100_change_13w",
      "op": "gte",
      "value": 0
     }
    },
    {
     "text": "CoreWeave refinances a large maturity at a similar or lower rate."
    }
   ],
   "analogs": [
    {
     "name": "DeepSeek selloff",
     "start": "2025-01-27",
     "end": "2025-02-28",
     "note": "A cheaper Chinese model made investors question AI spending. Credit barely reacted, so it tests for false alarms."
    }
   ],
   "amplifiers": [
    {
     "note": "Short-lived collateral: AI chips lose value quickly as new models arrive."
    },
    {
     "note": "Customer concentration: a few large buyers account for most neocloud revenue."
    }
   ],
   "dampeners": [
    {
     "note": "Large tech companies fund most spending from cash flow, not debt."
    }
   ]
  },
  "dollar_trust_loss": {
   "id": "dollar_trust_loss",
   "title": "Loss of trust in the dollar (Suez-type)",
   "thesis": "A geopolitical setback makes other countries doubt US power and reliability, as Suez did for Britain. Foreign governments slowly hold fewer Treasuries and more gold. The dollar then falls even though US yields stay higher, and the US pays more to borrow. Unlike Britain, the US has no fixed exchange rate to defend, so the damage would show in who holds dollars, not in a run on reserves.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "trigger": {
    "text": "A setback that damages US standing. This is your judgment, not a market test.",
    "event": {
     "name": "Hormuz closure",
     "start": "2026-02-28"
    },
    "rationale": "Markets cannot show whether an event damaged trust, so the start date is set by hand."
   },
   "sustained_after_weekdays": 60,
   "chain": {
    "nodes": [
     "foreign_governments_retreat",
     "gold_despite_real_yields",
     "dollar_despite_yields",
     "us_borrowing_premium"
    ],
    "edges": [
     {
      "from": "foreign_governments_retreat",
      "to": "gold_despite_real_yields",
      "mechanism": "Governments that want fewer dollars have few large alternatives, and gold depends on no other country.",
      "lag_days": [
       0,
       365
      ]
     },
     {
      "from": "foreign_governments_retreat",
      "to": "dollar_despite_yields",
      "mechanism": "Fewer steady buyers of dollar assets weaken the dollar even when US yields are attractive.",
      "lag_days": [
       30,
       365
      ]
     },
     {
      "from": "dollar_despite_yields",
      "to": "us_borrowing_premium",
      "mechanism": "Holders who expect a weaker dollar want a higher yield to lend to the US for a long time.",
      "lag_days": [
       0,
       365
      ]
     }
    ]
   },
   "forks": [
    "foreign_selling_reason",
    "treasury_shock_cause"
   ],
   "falsifiers": [
    {
     "text": "The dollar is up over the year along with the US yield advantage, so the usual link between them still holds.",
     "when": {
      "all": [
       {
        "indicator": "dollar_change_250d",
        "op": "gt",
        "value": 0
       },
       {
        "indicator": "us_euro_10y_gap_change_250d",
        "op": "gt",
        "value": 0
       }
      ]
     }
    },
    {
     "text": "Total foreign official holdings are up over the year while the New York Fed figure is down, so Treasuries are moving to other custodians and not being sold.",
     "when": {
      "all": [
       {
        "indicator": "foreign_official_holdings_change_12m",
        "op": "gt",
        "value": 0
       },
       {
        "indicator": "foreign_custody_change_52w",
        "op": "lt",
        "value": 0
       }
      ]
     }
    },
    {
     "text": "The dollar's share of world reserves is no lower than a year ago.",
     "when": {
      "indicator": "dollar_reserve_share_change_1y",
      "op": "gte",
      "value": 0
     }
    },
    {
     "text": "Hormuz reopens on terms that other countries see as a US success."
    }
   ],
   "analogs": [
    {
     "name": "Suez and the pound",
     "start": "1956-10-29",
     "end": "1967-11-18",
     "note": "The run on the pound lasted weeks and ended when Britain agreed to withdraw. The 14% devaluation came 11 years later, after another Middle East war. One reading is that Suez exposed the pound's weakness and did not cause it."
    },
    {
     "name": "End of the dollar's link to gold",
     "start": "1971-08-15",
     "end": "1973-03-31",
     "note": "The closest US case. Foreign governments had been swapping dollars for gold, and the dollar then fell. It had a fixed exchange rate, which it does not have now."
    },
    {
     "name": "Reserve selling in 2022",
     "start": "2022-03-01",
     "end": "2022-11-30",
     "note": "The lookalike. Foreign holdings fell after Russia's reserves were frozen, but the dollar rose, which fits governments defending their own currencies."
    }
   ],
   "amplifiers": [
    {
     "note": "Sanctions or frozen reserves that make governments worry their dollars could be cut off."
    },
    {
     "note": "Large US deficits that need steady foreign buyers."
    },
    {
     "note": "Allies paying for oil, or settling trade, in other currencies."
    }
   ],
   "dampeners": [
    {
     "note": "No other market is large and open enough to replace Treasuries."
    },
    {
     "node": "fed_liquidity_support",
     "note": "Fed dollar lending to foreign central banks keeps them tied to the dollar."
    }
   ]
  },
  "geopolitical_shock_template": {
   "id": "geopolitical_shock_template",
   "title": "Geopolitical shock (template)",
   "thesis": "A sudden event hits markets: volatility jumps, stocks fall and oil rises within days. By the second week the path splits. The shock escalates, fades as the risk is priced out, or stays contained. Lasting damage needs oil to stay high, not just jump.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "trigger": {
    "text": "Geopolitical news is unusually heavy, and oil or gold jumps.",
    "when": {
     "all": [
      {
       "any": [
        {
         "indicator": "geo_news_vs_60d",
         "side": "high",
         "at_least": "watch"
        },
        {
         "indicator": "geo_news_level",
         "side": "high",
         "at_least": "stress"
        }
       ]
      },
      {
       "any": [
        {
         "indicator": "oil_etf_change_5d",
         "side": "high",
         "at_least": "watch"
        },
        {
         "indicator": "gold_change_10d",
         "side": "high",
         "at_least": "watch"
        }
       ]
      }
     ]
    },
    "within_weekdays": 10,
    "rationale": "Heuristic, chosen after looking at 2013 to 2026. Tells a geopolitical shock from an ordinary market drop. The news index updates on Mondays, so the trigger can be a week or more late."
   },
   "chain": {
    "nodes": [
     "risk_off_shock",
     "oil_supply_shock",
     "equity_vol_shock",
     "gold_rising",
     "inflation_expectations_rising",
     "credit_spreads_widening"
    ],
    "edges": [
     {
      "from": "risk_off_shock",
      "to": "oil_supply_shock",
      "mechanism": "If supply is really lost, the first jump in oil turns into a lasting rise.",
      "lag_days": [
       0,
       45
      ],
      "confirms_if": {
       "indicator": "oil_etf_change_20d",
       "op": "gte",
       "value": 10
      }
     },
     {
      "from": "risk_off_shock",
      "to": "equity_vol_shock",
      "mechanism": "Investors buy protection and leveraged funds cut risk.",
      "lag_days": [
       0,
       14
      ],
      "confirms_if": {
       "indicator": "vix_vix3m_ratio",
       "op": "gte",
       "value": 1
      }
     },
     {
      "from": "risk_off_shock",
      "to": "gold_rising",
      "mechanism": "Investors move into assets that do not depend on any government.",
      "lag_days": [
       0,
       45
      ]
     },
     {
      "from": "oil_supply_shock",
      "to": "inflation_expectations_rising",
      "mechanism": "Oil that stays high feeds into expected inflation.",
      "lag_days": [
       5,
       60
      ]
     },
     {
      "from": "equity_vol_shock",
      "to": "credit_spreads_widening",
      "mechanism": "Volatility that does not fade makes investors demand more pay for credit risk.",
      "lag_days": [
       0,
       30
      ]
     }
    ]
   },
   "forks": [
    "geo_second_week",
    "sell_america",
    "oil_rates_driver"
   ],
   "falsifiers": [
    {
     "text": "Oil is falling during the shock, so markets see weak demand or something other than lost supply.",
     "when": {
      "all": [
       {
        "node": "risk_off_shock",
        "at_least": "watch"
       },
       {
        "indicator": "oil_etf_change_5d",
        "op": "lte",
        "value": -3
       }
      ]
     }
    },
    {
     "text": "The VIX curve returns to normal within a week and stays there."
    }
   ],
   "analogs": [
    {
     "name": "Hormuz closure",
     "start": "2026-02-28",
     "end": "ongoing",
     "note": "The escalation case. Oil stayed high for months."
    },
    {
     "name": "Russia invades Ukraine",
     "start": "2022-02-24",
     "end": "2022-04-30",
     "note": "Oil jumped for two weeks, then gave much of it back while inflation worries stayed."
    },
    {
     "name": "June 2025 strikes on Iran",
     "start": "2025-06-13",
     "end": "2025-07-15",
     "note": "The contained case. Oil jumped, then fell back within two weeks when a ceasefire was announced."
    }
   ],
   "amplifiers": [
    {
     "note": "Low oil stocks or little spare production capacity."
    },
    {
     "note": "Several crises at once, which stretch US forces."
    }
   ],
   "dampeners": [
    {
     "note": "Releases from strategic oil reserves."
    },
    {
     "note": "A credible ceasefire or reopened shipping route."
    }
   ]
  },
  "growth_scare_carry_unwind": {
   "id": "growth_scare_carry_unwind",
   "title": "Growth-scare carry unwind (US-led)",
   "thesis": "Weak US jobs data leads investors to price Fed cuts, and US yields fall. The yen jumps as the rate gap narrows, forcing investors out of trades funded in yen. Stock volatility and correlation snap higher until the Fed eases or positions are cleared.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "chain": {
    "nodes": [
     "labor_weakening",
     "fed_cuts_priced",
     "us_yields_falling",
     "yen_carry_unwind",
     "equity_vol_shock",
     "credit_spreads_widening",
     "fed_easing"
    ],
    "edges": [
     {
      "from": "labor_weakening",
      "to": "fed_cuts_priced",
      "mechanism": "Rising unemployment makes investors expect the Fed to lower rates.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "fed_cuts_priced",
      "to": "us_yields_falling",
      "mechanism": "Lower expected short rates pull down Treasury yields.",
      "lag_days": [
       0,
       20
      ]
     },
     {
      "from": "us_yields_falling",
      "to": "yen_carry_unwind",
      "mechanism": "A narrower US-Japan rate gap makes yen-funded trades less attractive, and the rising yen turns them into losses.",
      "lag_days": [
       0,
       20
      ],
      "confirms_if": {
       "indicator": "usdjpy_change_10d",
       "op": "lte",
       "value": -3
      }
     },
     {
      "from": "yen_carry_unwind",
      "to": "equity_vol_shock",
      "mechanism": "Funds sell shares and close dispersion and short-volatility trades to cut risk.",
      "lag_days": [
       0,
       10
      ],
      "confirms_if": {
       "indicator": "vix_vix3m_ratio",
       "op": "gte",
       "value": 1
      }
     },
     {
      "from": "equity_vol_shock",
      "to": "credit_spreads_widening",
      "mechanism": "Investors demand more pay for credit risk when volatility stays high.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "equity_vol_shock",
      "to": "fed_easing",
      "mechanism": "Tighter financial conditions on top of weak jobs data prompt rate cuts.",
      "lag_days": [
       0,
       60
      ]
     }
    ]
   },
   "forks": [
    "carry_unwind_origin"
   ],
   "falsifiers": [
    {
     "text": "The yen surges while US yields rise, so the shock is coming from Japan and not from US growth.",
     "when": {
      "all": [
       {
        "indicator": "usdjpy_change_10d",
        "op": "lte",
        "value": -1.5
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "gte",
        "value": 0.05
       }
      ]
     }
    },
    {
     "text": "The labor market is firm and investors price hikes, so there is no growth scare.",
     "when": {
      "all": [
       {
        "indicator": "sahm_gap",
        "op": "lt",
        "value": 0.2
       },
       {
        "indicator": "us_2y_minus_fed_funds",
        "op": "gte",
        "value": 0.5
       }
      ]
     }
    },
    {
     "text": "The yen moves sharply but the VIX curve stays normal for two weeks, so forced selling is not spreading."
    }
   ],
   "analogs": [
    {
     "name": "August 2024 carry unwind",
     "start": "2024-07-10",
     "end": "2024-08-30",
     "note": "The closest match. USD/JPY fell 9.3% in 10 sessions and VIX/VIX3M reached 1.14."
    },
    {
     "name": "SVB",
     "start": "2023-03-08",
     "end": "2023-03-31",
     "note": "US yields collapsed on bank stress, so it tests whether the chain misreads another kind of shock."
    }
   ],
   "amplifiers": [
    {
     "note": "Large short yen positions, shown by the leveraged-fund yen indicator."
    },
    {
     "note": "Low implied correlation beforehand, which means crowded dispersion trades."
    }
   ],
   "dampeners": [
    {
     "note": "A Bank of Japan signal that it will not raise rates while markets are unstable, as in August 2024."
    },
    {
     "node": "fed_easing",
     "note": "Quick rate cuts can end the scare."
    }
   ]
  },
  "household_credit_cascade": {
   "id": "household_credit_cascade",
   "title": "Household credit cascade (labor-led)",
   "thesis": "Job losses rise, and households fall behind on credit cards and auto loans. Subprime auto bonds and consumer lenders take losses and lend less, and spending slows. Mortgages are a weak link because most are fixed-rate with high equity, and student loan losses fall mostly on the federal government.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "chain": {
    "nodes": [
     "labor_weakening",
     "household_delinquencies",
     "consumer_lender_stress",
     "consumer_spending_slowdown",
     "fed_cuts_priced"
    ],
    "edges": [
     {
      "from": "labor_weakening",
      "to": "household_delinquencies",
      "mechanism": "People who lose income miss card and car payments first. A balance counts as seriously late after 90 days.",
      "lag_days": [
       60,
       270
      ]
     },
     {
      "from": "labor_weakening",
      "to": "consumer_spending_slowdown",
      "mechanism": "Lost income, and fear of losing it, cuts spending directly.",
      "lag_days": [
       0,
       120
      ]
     },
     {
      "from": "household_delinquencies",
      "to": "consumer_lender_stress",
      "mechanism": "Card and auto lenders set aside more for losses, and buyers of subprime auto bonds want more pay.",
      "lag_days": [
       0,
       90
      ]
     },
     {
      "from": "consumer_lender_stress",
      "to": "consumer_spending_slowdown",
      "mechanism": "Lenders cut limits and approvals, so households can borrow less to spend.",
      "lag_days": [
       0,
       180
      ]
     },
     {
      "from": "consumer_spending_slowdown",
      "to": "fed_cuts_priced",
      "mechanism": "Weak spending points to slower growth, so investors expect rate cuts.",
      "lag_days": [
       0,
       60
      ]
     }
    ]
   },
   "forks": [
    "household_stress_cause",
    "fed_path"
   ],
   "falsifiers": [
    {
     "text": "Delinquencies are rising but unemployment is not, so this is not led by job losses.",
     "when": {
      "all": [
       {
        "node": "household_delinquencies",
        "at_least": "watch"
       },
       {
        "indicator": "sahm_gap",
        "op": "lt",
        "value": 0.2
       }
      ]
     }
    },
    {
     "text": "Card and auto delinquencies are both lower than a year ago.",
     "when": {
      "all": [
       {
        "indicator": "card_delinquency_change_1y",
        "op": "lt",
        "value": 0
       },
       {
        "indicator": "auto_delinquency_change_1y",
        "op": "lt",
        "value": 0
       }
      ]
     }
    },
    {
     "text": "Unemployment is rising but real spending grows at least 0.5% in three months, so households are coping.",
     "when": {
      "all": [
       {
        "node": "labor_weakening",
        "at_least": "watch"
       },
       {
        "indicator": "real_spending_change_3m",
        "op": "gte",
        "value": 0.5
       }
      ]
     }
    }
   ],
   "analogs": [
    {
     "name": "Pandemic job losses",
     "start": "2020-03-01",
     "end": "2020-12-31",
     "note": "Unemployment soared but delinquencies fell, because of government payments and paused loans. The chain should break at the second step."
    },
    {
     "name": "Post-pandemic delinquency rise",
     "start": "2022-07-01",
     "end": "2024-06-30",
     "note": "Card and auto delinquencies rose for two years with low unemployment, so it was led by debt costs and not jobs."
    }
   ],
   "amplifiers": [
    {
     "note": "Student loan collections resuming, which takes money from the same households."
    }
   ],
   "dampeners": [
    {
     "note": "Government payments or paused loan bills, as in 2020."
    },
    {
     "node": "fed_easing",
     "note": "Card rates follow the Fed down within weeks."
    }
   ]
  },
  "oil_shock_inflation": {
   "id": "oil_shock_inflation",
   "title": "Oil shock, inflation-led cascade",
   "thesis": "A Hormuz-type supply loss lifts oil and diesel, then inflation expectations, so investors price Fed hikes. Long Treasury yields rise, and Japan's defense of the yen adds to the selling. Treasury volatility then squeezes leveraged holders and reaches credit and AI borrowers.",
   "status": "active",
   "created": "2026-12-27",
   "my_notes": "",
   "chain": {
    "nodes": [
     "oil_supply_shock",
     "refined_products_squeeze",
     "inflation_expectations_rising",
     "fed_hikes_priced",
     "long_end_selloff",
     "japan_pressure",
     "treasury_volatility",
     "basis_trade_stress",
     "credit_spreads_widening",
     "ai_refinancing_stress",
     "fed_liquidity_support",
     "stagflation"
    ],
    "edges": [
     {
      "from": "oil_supply_shock",
      "to": "refined_products_squeeze",
      "mechanism": "Lost crude and damaged or blocked refining capacity hit diesel harder than crude.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "refined_products_squeeze",
      "to": "inflation_expectations_rising",
      "mechanism": "Diesel costs feed into freight, food and goods prices.",
      "lag_days": [
       5,
       60
      ]
     },
     {
      "from": "inflation_expectations_rising",
      "to": "fed_hikes_priced",
      "mechanism": "Investors expect the Fed to respond to inflation instead of looking past it.",
      "lag_days": [
       0,
       45
      ],
      "confirms_if": {
       "indicator": "us_2y_minus_fed_funds",
       "op": "gte",
       "value": 0.5
      }
     },
     {
      "from": "fed_hikes_priced",
      "to": "long_end_selloff",
      "mechanism": "Higher expected short rates and more inflation risk lift long yields.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "long_end_selloff",
      "to": "japan_pressure",
      "mechanism": "Higher US yields weaken the yen, so Tokyo may sell Treasuries to defend it while Japanese investors bring money home.",
      "lag_days": [
       5,
       60
      ]
     },
     {
      "from": "japan_pressure",
      "to": "treasury_volatility",
      "mechanism": "Selling by a large foreign holder makes Treasury prices swing more.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "treasury_volatility",
      "to": "basis_trade_stress",
      "mechanism": "Higher volatility raises margin requirements and repo haircuts for leveraged Treasury holders.",
      "lag_days": [
       0,
       15
      ],
      "confirms_if": {
       "indicator": "sofr_minus_iorb",
       "op": "gte",
       "value": 5
      }
     },
     {
      "from": "basis_trade_stress",
      "to": "credit_spreads_widening",
      "mechanism": "Forced selling and scarcer funding cut dealers' and funds' appetite for corporate risk.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "credit_spreads_widening",
      "to": "ai_refinancing_stress",
      "mechanism": "Heavily indebted AI infrastructure companies depend on open credit markets.",
      "lag_days": [
       0,
       90
      ]
     },
     {
      "from": "basis_trade_stress",
      "to": "fed_liquidity_support",
      "mechanism": "The Fed steps in to keep Treasury and repo markets working.",
      "lag_days": [
       0,
       20
      ]
     },
     {
      "from": "inflation_expectations_rising",
      "to": "stagflation",
      "mechanism": "Persistent energy costs keep inflation high while squeezing spending and jobs.",
      "lag_days": [
       90,
       365
      ]
     },
     {
      "from": "credit_spreads_widening",
      "to": "stagflation",
      "mechanism": "Tighter credit slows hiring and investment while inflation is still high.",
      "lag_days": [
       60,
       270
      ]
     }
    ]
   },
   "forks": [
    "oil_rates_driver",
    "carry_unwind_origin"
   ],
   "falsifiers": [
    {
     "text": "Brent falls more than 15% in 60 sessions, so the supply shock is fading.",
     "when": {
      "indicator": "brent_change_60d",
      "op": "lte",
      "value": -15
     }
    },
    {
     "text": "Breakevens fall while oil is still in shock, so investors do not see lasting inflation.",
     "when": {
      "all": [
       {
        "node": "oil_supply_shock",
        "at_least": "watch"
       },
       {
        "indicator": "breakeven_10y_change_60d",
        "op": "lte",
        "value": -0.1
       }
      ]
     }
    },
    {
     "text": "Investors price cuts instead of hikes, so the shock is being read as a growth problem.",
     "when": {
      "indicator": "us_2y_minus_fed_funds",
      "op": "lte",
      "value": -0.5
     }
    },
    {
     "text": "Long yields jump but Treasury volatility and funding stay calm for a month, so the plumbing is absorbing the shock."
    }
   ],
   "analogs": [
    {
     "name": "UK gilt crisis",
     "start": "2022-09-15",
     "end": "2022-10-31",
     "note": "Rising yields forced leveraged holders to sell until the central bank stepped in."
    },
    {
     "name": "Dash for cash",
     "start": "2020-02-20",
     "end": "2020-04-10",
     "note": "Tests the volatility, basis trade and Fed links. Oil fell in this episode."
    },
    {
     "name": "Hormuz closure",
     "start": "2026-02-28",
     "end": "ongoing",
     "note": "The direct case for the first links. Still closed as of 2026-12-27."
    },
    {
     "name": "October 2026 oil peak",
     "start": "2026-09-15",
     "end": "2026-11-15",
     "note": "Tests whether a second oil peak travelled down the chain."
    }
   ],
   "amplifiers": [
    {
     "node": "yen_carry_unwind",
     "note": "A sudden yen surge would add forced selling across markets."
    },
    {
     "note": "Heavy Treasury supply when foreign demand is weak."
    }
   ],
   "dampeners": [
    {
     "note": "Strategic reserve releases or a reopened Hormuz."
    },
    {
     "node": "fed_liquidity_support",
     "note": "Early Fed action can stop the chain at the funding stage."
    }
   ]
  },
  "private_credit_insurer_stress": {
   "id": "private_credit_insurer_stress",
   "title": "Private credit and insurer stress",
   "thesis": "Private-credit borrowers fall behind, more interest is paid in kind, and investors mark down or leave the funds. Life insurers owned by private-equity firms hold much of this credit, so their asset quality comes into doubt. Downgrades could then trigger policyholder withdrawals and forced asset sales.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "chain": {
    "nodes": [
     "private_credit_discounts",
     "alt_manager_stress",
     "life_insurer_stress",
     "insurer_downgrades",
     "credit_spreads_widening",
     "fed_liquidity_support"
    ],
    "edges": [
     {
      "from": "private_credit_discounts",
      "to": "alt_manager_stress",
      "mechanism": "Withdrawals and lower loan values cut fees and slow fundraising at the managers.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "alt_manager_stress",
      "to": "life_insurer_stress",
      "mechanism": "Managers place private credit with insurers they own or advise, some of it through offshore reinsurance that discloses less.",
      "lag_days": [
       0,
       60
      ]
     },
     {
      "from": "life_insurer_stress",
      "to": "insurer_downgrades",
      "mechanism": "Weaker assets and thinner capital lead agencies to cut ratings, usually well after share prices move.",
      "lag_days": [
       0,
       180
      ]
     },
     {
      "from": "insurer_downgrades",
      "to": "credit_spreads_widening",
      "mechanism": "A downgrade can start policyholder withdrawals. Insurers then sell bonds to raise cash, and state guaranty funds cover each policy only up to a limit.",
      "lag_days": [
       0,
       90
      ]
     },
     {
      "from": "credit_spreads_widening",
      "to": "fed_liquidity_support",
      "mechanism": "The Fed cannot easily lend to insurers directly, so support would come through wider bond-market programs.",
      "lag_days": [
       0,
       120
      ]
     }
    ]
   },
   "forks": [
    "private_credit_reach"
   ],
   "falsifiers": [
    {
     "text": "Private lenders are beating the S&P 500, so investors are not doubting their loans.",
     "when": {
      "indicator": "bizd_vs_spx_60d",
      "op": "gt",
      "value": 0
     }
    },
    {
     "text": "Fund withdrawals stay within normal quarterly limits and no large fund restricts them."
    },
    {
     "text": "The share of income paid in kind falls for two quarters in a row."
    }
   ],
   "analogs": [
    {
     "name": "Private real estate fund withdrawal limits",
     "start": "2022-11-30",
     "end": "2023-01-31",
     "note": "Blackstone limited withdrawals from its BREIT property fund and its shares fell 16% in a month. Other managers fell less, so this tests whether one firm's trouble is mistaken for a wider problem."
    },
    {
     "name": "Tricolor and First Brands failures",
     "start": "2025-09-10",
     "end": "2025-10-31",
     "note": "Two bankruptcies raised doubts about lending standards in private and asset-backed credit."
    },
    {
     "name": "Dash for cash",
     "start": "2020-02-20",
     "end": "2020-04-10",
     "note": "Private lenders fell much more than the market before the Fed supported corporate bonds."
    }
   ],
   "amplifiers": [
    {
     "note": "Slow loan marks, which hide losses until they arrive together."
    },
    {
     "note": "Annuities that customers can cash in after paying a small penalty."
    }
   ],
   "dampeners": [
    {
     "note": "Surrender charges and long contracts, which make insurer runs much slower than bank runs."
    },
    {
     "node": "fed_easing",
     "note": "Lower rates cut interest costs for floating-rate borrowers."
    }
   ]
  },
  "term_premium_sell_america": {
   "id": "term_premium_sell_america",
   "title": "Term premium and \"sell America\"",
   "thesis": "Investors lose confidence in long-term US debt, so long-dated auctions go badly and they demand more pay to hold it. The dollar falls while yields rise, which is unusual, and gold climbs. Foreign governments then cut their Treasury holdings.",
   "status": "watching",
   "created": "2026-12-27",
   "my_notes": "",
   "trigger": {
    "text": "Over the same 20 sessions the dollar falls sharply, stocks fall, and US yields rise by more than euro-area yields.",
    "when": {
     "all": [
      {
       "indicator": "dollar_change_20d",
       "side": "low",
       "at_least": "watch"
      },
      {
       "indicator": "us_10y_change_20d",
       "op": "gt",
       "value": 0
      },
      {
       "indicator": "us_euro_10y_gap_change_20d",
       "op": "gt",
       "value": 0
      },
      {
       "indicator": "spx_change_20d",
       "op": "lt",
       "value": 0
      }
     ]
    },
    "same_dates": true,
    "within_weekdays": 20,
    "needs": 2,
    "rationale": "Heuristic, chosen after looking at 2013 to 2026. Higher US yields normally lift the dollar, so all of these together are unusual. Auctions, term premium and foreign holdings move slowly, so two conditions are enough."
   },
   "chain": {
    "nodes": [
     "weak_long_auctions",
     "term_premium_rising",
     "long_end_selloff",
     "dollar_falling",
     "gold_rising",
     "foreign_custody_falling",
     "treasury_volatility"
    ],
    "edges": [
     {
      "from": "weak_long_auctions",
      "to": "term_premium_rising",
      "mechanism": "Thin demand for new long bonds means buyers want a higher yield to take them.",
      "lag_days": [
       0,
       45
      ]
     },
     {
      "from": "term_premium_rising",
      "to": "long_end_selloff",
      "mechanism": "Term premium is part of long yields, so a quick rise shows up in 10-year and 30-year yields.",
      "lag_days": [
       0,
       30
      ]
     },
     {
      "from": "term_premium_rising",
      "to": "dollar_falling",
      "mechanism": "Higher yields normally lift the dollar. If it falls instead, foreign money is leaving.",
      "lag_days": [
       0,
       45
      ],
      "confirms_if": {
       "indicator": "us_10y_change_10d",
       "op": "gte",
       "value": 0.1
      }
     },
     {
      "from": "dollar_falling",
      "to": "gold_rising",
      "mechanism": "Investors and central banks move from dollar assets into gold.",
      "lag_days": [
       0,
       60
      ]
     },
     {
      "from": "dollar_falling",
      "to": "foreign_custody_falling",
      "mechanism": "Foreign governments hold fewer Treasuries, by choice or to defend their own currencies.",
      "lag_days": [
       0,
       90
      ]
     },
     {
      "from": "long_end_selloff",
      "to": "treasury_volatility",
      "mechanism": "Fast moves in long yields raise the expected swings in bond prices.",
      "lag_days": [
       0,
       30
      ]
     }
    ]
   },
   "forks": [
    "sell_america",
    "treasury_shock_cause",
    "treasury_selloff_driver"
   ],
   "falsifiers": [
    {
     "text": "The dollar is rising with US yields, so money is coming in and not leaving.",
     "when": {
      "all": [
       {
        "indicator": "dollar_change_10d",
        "op": "gte",
        "value": 0.9
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "gte",
        "value": 0.1
       }
      ]
     }
    },
    {
     "text": "The dollar and US yields are falling together, which is an ordinary response to expected Fed cuts.",
     "when": {
      "all": [
       {
        "indicator": "dollar_change_10d",
        "op": "lte",
        "value": -0.9
       },
       {
        "indicator": "us_10y_change_10d",
        "op": "lte",
        "value": -0.1
       }
      ]
     }
    },
    {
     "text": "Foreign official Treasury holdings are higher than 13 weeks ago.",
     "when": {
      "indicator": "foreign_custody_change_13w",
      "op": "gt",
      "value": 0
     }
    }
   ],
   "analogs": [
    {
     "name": "Liberation Day",
     "start": "2025-04-02",
     "end": "2025-05-12",
     "note": "The closest match. The dollar and long Treasuries fell together after the tariff news."
    },
    {
     "name": "2023 long-bond selloff",
     "start": "2023-08-01",
     "end": "2023-10-31",
     "note": "Heavy borrowing and a Fitch downgrade pushed the 10-year yield to about 5%, but the dollar rose, so the chain should stop there."
    }
   ],
   "amplifiers": [
    {
     "note": "Larger long-dated auctions than dealers expect."
    },
    {
     "note": "Leveraged Treasury trades that must sell when prices fall quickly."
    }
   ],
   "dampeners": [
    {
     "note": "The Treasury shifting borrowing to short-term bills, or buying back old bonds."
    },
    {
     "node": "fed_liquidity_support",
     "note": "Fed buying can calm the market quickly."
    }
   ]
  }
 },
 "episodes": {
  "dash_for_cash": {
   "id": "dash_for_cash",
   "name": "Dash for cash",
   "start": "2020-02-20",
   "acute": {
    "date": "2020-03-16",
    "label": "VIX closing high"
   },
   "end": "2020-04-10",
   "note": "The pandemic selloff turned into forced Treasury selling until the Fed bought on a huge scale.",
   "expected": [
    "us_yields_falling",
    "fed_cuts_priced",
    "yen_carry_unwind",
    "equity_vol_shock",
    "treasury_volatility",
    "basis_trade_stress",
    "credit_spreads_widening",
    "fed_easing",
    "fed_liquidity_support"
   ],
   "forks": [
    {
     "fork": "fed_path",
     "branch": "cuts"
    }
   ]
  },
  "uk_gilt_crisis": {
   "id": "uk_gilt_crisis",
   "name": "UK gilt crisis",
   "start": "2022-09-15",
   "acute": {
    "date": "2022-09-28",
    "label": "Bank of England steps in"
   },
   "end": "2022-10-31",
   "note": "Rising yields forced leveraged UK pension funds to sell until the central bank stepped in.",
   "expected": [
    "fed_hikes_priced",
    "long_end_selloff",
    "japan_pressure",
    "treasury_volatility",
    "credit_spreads_widening"
   ],
   "forks": [
    {
     "fork": "fed_path",
     "branch": "hikes"
    }
   ]
  },
  "svb": {
   "id": "svb",
   "name": "SVB",
   "start": "2023-03-08",
   "acute": {
    "date": "2023-03-13",
    "label": "VIX closing high"
   },
   "end": "2023-03-31",
   "note": "A run on regional banks. The Fed's new lending does not show in its bond holdings.",
   "expected": [
    "us_yields_falling",
    "fed_cuts_priced",
    "treasury_volatility",
    "equity_vol_shock",
    "credit_spreads_widening",
    "fed_liquidity_support"
   ],
   "forks": [
    {
     "fork": "fed_path",
     "branch": "cuts"
    }
   ]
  },
  "yen_carry_2024": {
   "id": "yen_carry_2024",
   "name": "August 2024 carry unwind",
   "start": "2024-07-10",
   "acute": {
    "date": "2024-08-05",
    "label": "VIX closing high"
   },
   "end": "2024-08-30",
   "note": "The yen jumped after weak US jobs data and a Bank of Japan hike.",
   "expected": [
    "labor_weakening",
    "fed_cuts_priced",
    "us_yields_falling",
    "yen_carry_unwind",
    "equity_vol_shock",
    "credit_spreads_widening"
   ],
   "forks": [
    {
     "fork": "carry_unwind_origin",
     "branch": "us_led"
    },
    {
     "fork": "fed_path",
     "branch": "cuts"
    }
   ]
  },
  "liberation_day": {
   "id": "liberation_day",
   "name": "Liberation Day",
   "start": "2025-04-02",
   "acute": {
    "date": "2025-04-08",
    "label": "VIX closing high"
   },
   "end": "2025-05-12",
   "note": "Tariff news hit shares, then the dollar and long Treasuries fell together.",
   "expected": [
    "yen_carry_unwind",
    "equity_vol_shock",
    "long_end_selloff",
    "treasury_volatility",
    "basis_trade_stress",
    "credit_spreads_widening"
   ],
   "forks": [
    {
     "fork": "sell_america",
     "branch": "leaving_us"
    }
   ]
  },
  "hormuz_closure": {
   "id": "hormuz_closure",
   "name": "Hormuz closure",
   "start": "2026-02-28",
   "acute": {
    "date": "2026-04-07",
    "label": "Brent closing high"
   },
   "end": "ongoing",
   "note": "The strait closed on February 28, 2026 and has not reopened.",
   "expected": [
    "oil_supply_shock",
    "refined_products_squeeze",
    "inflation_expectations_rising",
    "fed_hikes_priced",
    "long_end_selloff",
    "treasury_volatility"
   ],
   "forks": [
    {
     "fork": "oil_rates_driver",
     "branch": "inflation_led"
    }
   ]
  },
  "october_2026_oil_peak": {
   "id": "october_2026_oil_peak",
   "name": "October 2026 oil peak",
   "start": "2026-09-15",
   "acute": {
    "date": "2026-10-02",
    "label": "Brent closing high"
   },
   "end": "2026-11-15",
   "note": "A second oil peak while the strait was still closed.",
   "expected": [
    "oil_supply_shock",
    "refined_products_squeeze",
    "inflation_expectations_rising",
    "fed_hikes_priced",
    "long_end_selloff",
    "treasury_volatility"
   ],
   "forks": [
    {
     "fork": "oil_rates_driver",
     "branch": "inflation_led"
    }
   ]
  }
 }
}
