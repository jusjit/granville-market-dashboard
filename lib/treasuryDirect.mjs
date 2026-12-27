// Recent Treasury note and bond auctions from TreasuryDirect, reshaped to the field names of Fiscal
// Data's auctions_query, which stopped updating about 2026-10-20. Served by /api/reference?type=auctions
// because TreasuryDirect does not allow requests from a browser.
const BASE = 'https://www.treasurydirect.gov/TA_WS/securities'
const text = v => (v == null || v === '' ? null : String(v))
const day = v => (v ? v.slice(0, 10) : null)

export function toFiscalRow(r) {
  return {
    cusip: r.cusip,
    auction_date: day(r.competitiveAuctionCloseDate ?? r.auctionDate),
    issue_date: day(r.issueDate),
    security_type: r.originalSecurityTerm === '20-Year' || r.originalSecurityTerm === '30-Year' ? 'Bond' : 'Note',
    security_term: r.securityTerm,
    original_security_term: text(r.originalSecurityTerm) ?? r.securityTerm,
    reopening: r.reopening,
    floating_rate: r.floatingRate,
    inflation_index_security: r.inflationProtected ?? r.tips,
    offering_amt: text(r.offeringAmount),
    high_yield: text(r.highYield),
    avg_med_yield: text(r.medianYield ?? r.averageMedianYield),
    high_discnt_margin: text(r.highDiscountMargin),
    bid_to_cover_ratio: text(r.bidToCoverRatio),
    comp_accepted: text(r.subtotalCompetitiveParAwardedInsideOfOfferingAmount ?? r.competitiveAccepted),
    total_accepted: text(r.grandTotalParAwarded ?? r.totalAccepted),
    direct_bidder_accepted: text(r.directBiddersCompetitiveParAwarded ?? r.directBidderAccepted),
    indirect_bidder_accepted: text(r.indirectBiddersCompetitiveParAwarded ?? r.indirectBidderAccepted),
    primary_dealer_accepted: text(r.primaryDealersCompetitiveParAwarded ?? r.primaryDealerAccepted),
  }
}

export async function fetchTreasuryDirect({ days = 180, fetchImpl = fetch } = {}) {
  const lists = await Promise.all(['auctioned', 'announced'].flatMap(kind => ['Note', 'Bond', 'TIPS', 'FRN'].map(async type => {
    const r = await fetchImpl(`${BASE}/${kind}?format=json&days=${days}&type=${type}`, { signal: AbortSignal.timeout(15000) })
    if (!r.ok) throw new Error(`TreasuryDirect HTTP ${r.status}`)
    return (await r.json()).map(toFiscalRow)
  })))
  const rows = new Map()
  // Results come first, so an announcement never replaces them.
  for (const row of lists.flat()) {
    const key = `${row.cusip}|${row.auction_date}`
    if (row.auction_date && !rows.has(key)) rows.set(key, row)
  }
  return [...rows.values()]
}
