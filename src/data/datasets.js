// ---------------------------------------------------------------------------
// Sample datasets
// ---------------------------------------------------------------------------
// Business users don't start from a blank canvas — they start from data that
// already looks like theirs. We ship two realistic, self-contained datasets so
// the tool is useful the moment it loads (no upload, no connection, no SQL).
//
// Data is generated deterministically from a seeded PRNG so every reload — and
// every reviewer — sees the exact same numbers. That makes the demo reproducible
// and the charts stable.
// ---------------------------------------------------------------------------

// Mulberry32 — a tiny, fast, deterministic PRNG. Seeded so output never changes.
function makeRng(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)]
const between = (rng, min, max) => min + rng() * (max - min)

// Field roles let the UI reason about data without the user writing any schema:
//   dimension  -> a category you can group / filter by (text or date)
//   measure    -> a number you can aggregate (sum / average / etc.)
// `format` drives how numbers are displayed everywhere (KPIs, axes, tooltips).

// --- Dataset 1: SaaS revenue -------------------------------------------------
function buildSaaS() {
  const rng = makeRng(1042)
  const regions = ['North America', 'Europe', 'APAC', 'Latin America']
  const segments = ['SMB', 'Mid-Market', 'Enterprise']
  const plans = ['Starter', 'Pro', 'Business']
  const channels = ['Inbound', 'Outbound', 'Partner', 'Self-serve']

  // Relative weightings make the data feel real: Enterprise deals are bigger and
  // rarer, Pro is the volume tier, North America over-indexes, etc.
  const segMult = { SMB: 1, 'Mid-Market': 3.2, Enterprise: 9.5 }
  const planMult = { Starter: 1, Pro: 2.6, Business: 5.1 }
  const regShare = { 'North America': 0.42, Europe: 0.28, APAC: 0.2, 'Latin America': 0.1 }

  const rows = []
  const start = new Date(Date.UTC(2024, 6, 1)) // Jul 2024
  for (let d = 0; d < 365; d++) {
    const date = new Date(start.getTime() + d * 86400000)
    const month = date.getUTCMonth()
    // Gentle seasonality + upward growth trend over the year.
    const season = 1 + 0.18 * Math.sin(((month + 2) / 12) * Math.PI * 2)
    const growth = 1 + d / 900
    const dealsToday = Math.round(between(rng, 6, 14) * season)
    for (let i = 0; i < dealsToday; i++) {
      // Region drawn from its share so the mix looks intentional.
      let r = rng()
      let region = regions[0]
      for (const reg of regions) {
        if (r < regShare[reg]) { region = reg; break }
        r -= regShare[reg]
      }
      const segment = pick(rng, segments)
      const plan = pick(rng, plans)
      const seats = Math.max(1, Math.round(between(rng, 3, 40) * segMult[segment] * 0.25))
      const base = between(rng, 180, 520) * segMult[segment] * planMult[plan] * growth
      const revenue = Math.round(base)
      rows.push({
        date: date.toISOString().slice(0, 10),
        region,
        segment,
        plan,
        channel: pick(rng, channels),
        revenue,
        seats,
        deals: 1,
        churned: rng() < (segment === 'SMB' ? 0.14 : segment === 'Mid-Market' ? 0.07 : 0.03) ? 1 : 0,
      })
    }
  }
  return rows
}

// --- Dataset 2: Retail store sales ------------------------------------------
function buildRetail() {
  const rng = makeRng(7731)
  const stores = ['Downtown', 'Airport', 'Suburban Mall', 'Outlet', 'Flagship']
  const categories = ['Apparel', 'Footwear', 'Accessories', 'Home', 'Beauty']
  const methods = ['Card', 'Cash', 'Mobile Pay', 'Gift Card']
  const catMult = { Apparel: 2.4, Footwear: 3.1, Accessories: 1.2, Home: 2.0, Beauty: 1.5 }

  const rows = []
  const start = new Date(Date.UTC(2024, 9, 1)) // Oct 2024
  for (let d = 0; d < 273; d++) {
    const date = new Date(start.getTime() + d * 86400000)
    const dow = date.getUTCDay()
    const weekendBoost = dow === 0 || dow === 6 ? 1.6 : 1
    const txToday = Math.round(between(rng, 20, 34) * weekendBoost)
    for (let i = 0; i < txToday; i++) {
      const category = pick(rng, categories)
      const units = Math.max(1, Math.round(between(rng, 1, 5)))
      const price = between(rng, 18, 90) * catMult[category]
      rows.push({
        date: date.toISOString().slice(0, 10),
        store: pick(rng, stores),
        category,
        method: pick(rng, methods),
        sales: Math.round(price * units),
        units,
        transactions: 1,
        returned: rng() < 0.06 ? 1 : 0,
      })
    }
  }
  return rows
}

export const DATASETS = {
  saas: {
    id: 'saas',
    name: 'SaaS Revenue',
    description: 'Daily new-business deals across regions, segments and plans.',
    icon: 'cloud',
    rows: buildSaaS(),
    dimensions: [
      { key: 'region', label: 'Region' },
      { key: 'segment', label: 'Segment' },
      { key: 'plan', label: 'Plan' },
      { key: 'channel', label: 'Channel' },
    ],
    dateField: 'date',
    measures: [
      { key: 'revenue', label: 'Revenue', format: 'currency' },
      { key: 'seats', label: 'Seats', format: 'number' },
      { key: 'deals', label: 'Deals', format: 'number' },
      { key: 'churned', label: 'Churned accounts', format: 'number' },
    ],
  },
  retail: {
    id: 'retail',
    name: 'Retail Sales',
    description: 'In-store transactions across five locations and five categories.',
    icon: 'store',
    rows: buildRetail(),
    dimensions: [
      { key: 'store', label: 'Store' },
      { key: 'category', label: 'Category' },
      { key: 'method', label: 'Payment method' },
    ],
    dateField: 'date',
    measures: [
      { key: 'sales', label: 'Sales', format: 'currency' },
      { key: 'units', label: 'Units', format: 'number' },
      { key: 'transactions', label: 'Transactions', format: 'number' },
      { key: 'returned', label: 'Returns', format: 'number' },
    ],
  },
}

export const DATASET_LIST = Object.values(DATASETS)
