// Daily FX rates, ported from the old page's fxLoad/fxFetch/fxApply.
// 3 public sources in order (frankfurter -> jsdelivr -> er-api), cached
// per visitor-day in localStorage under fg.fx. Client-only: never called
// during SSG (the bundled PER_USD fallback rates are used for prerender).
export interface FxSource {
  name: string
  url: string
  parse: (j: any) => { date: string; rates: Record<string, number> } | null
}

export const FX_SOURCES: FxSource[] = [
  {
    name: 'frankfurter',
    url: 'https://api.frankfurter.dev/v1/latest?from=USD',
    parse: (j) => (j && j.rates ? { date: j.date, rates: j.rates } : null),
  },
  {
    name: 'jsdelivr',
    url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    parse: (j) => {
      if (!j || !j.usd) return null
      const r: Record<string, number> = {}
      Object.keys(j.usd).forEach((k) => { r[k.toUpperCase()] = j.usd[k] })
      return { date: j.date, rates: r }
    },
  },
  {
    name: 'erapi',
    url: 'https://open.er-api.com/v6/latest/USD',
    parse: (j) => {
      if (!j || !j.rates) return null
      let d = ''
      try { d = new Date(j.time_last_update_utc).toISOString().slice(0, 10) } catch { /* keep empty */ }
      return { date: d, rates: j.rates }
    },
  },
]

export const FX_CURRENCIES = ['EUR', 'CNY', 'JPY', 'GBP', 'TWD', 'KRW', 'HKD', 'SGD', 'AUD', 'CAD']

export function fxTodayKey(tz: string): string {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
    const o: Record<string, string> = {}
    p.forEach((x) => { o[x.type] = x.value })
    return o.year + '-' + o.month + '-' + o.day
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

export interface FxApply {
  rates: Record<string, number>
  fxDate: string
}

/** Merge fetched rates into the fallback table (same rule as old fxApply:
 *  only the 10 listed currencies are overwritten). */
export function applyRates(current: Record<string, number>, fetched: Record<string, number>, rateDate: string): FxApply {
  const rates = { ...current }
  FX_CURRENCIES.forEach((c) => {
    if (fetched[c] && isFinite(fetched[c]) && fetched[c] > 0) rates[c] = fetched[c]
  })
  return { rates, fxDate: rateDate || '' }
}

export function loadCachedFx(todayKey: string): { rates: Record<string, number>; fxDate: string } | null {
  try {
    const cached = JSON.parse(localStorage.getItem('fg.fx') || 'null')
    if (cached && cached.date === todayKey && cached.rates) {
      return { rates: cached.rates, fxDate: cached.fxDate || todayKey }
    }
  } catch { /* ignore */ }
  return null
}

export function saveCachedFx(todayKey: string, fxDate: string, rates: Record<string, number>): void {
  try {
    localStorage.setItem('fg.fx', JSON.stringify({ date: todayKey, fxDate, rates }))
  } catch { /* ignore */ }
}

/** Fetch today's rates from the first source that answers. Returns null
 *  when every source fails (caller keeps the fallback rates).
 *  Each source gets a hard 4s budget via AbortController and must
 *  answer with an OK status — a hung or erroring first source must
 *  actually fall through to the next one (2026-12-12 review fix: no
 *  timeout and no r.ok check meant one black-holed source stalled
 *  the whole chain forever). */
export async function fetchFx(): Promise<{ date: string; rates: Record<string, number> } | null> {
  for (const src of FX_SOURCES) {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 4000)
    try {
      const r = await fetch(src.url, { signal: ctl.signal })
      if (!r.ok) continue
      const j = await r.json()
      const parsed = src.parse(j)
      if (parsed && parsed.rates) return parsed
    } catch { /* timeout / network / bad JSON: try next source */ }
    finally { clearTimeout(timer) }
  }
  return null
}
