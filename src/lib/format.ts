// Pure formatting helpers, ported 1:1 from the old page's inline JS.
// Every function takes locale/timezone explicitly so it is usable both
// during SSG prerender (defaults) and in the browser (visitor settings).
import type { LangKey, Str } from '../i18n'
import type { Game } from '../data/types'

export function toUsd(price: number, currencySymbol: string, toUsdRates: Record<string, number>): number {
  return price * (toUsdRates[currencySymbol === '€' ? 'EUR' : 'USD'] || 1)
}

/** Convert a game price (in its own currency) into the visitor's currency
 *  and format it. Mirrors the old fmtMoney(). */
export function fmtMoney(
  price: number,
  currencySymbol: string,
  locale: string,
  currency: string,
  perUsd: Record<string, number>,
  toUsdRates: Record<string, number>,
): string {
  const usd = toUsd(price, currencySymbol, toUsdRates)
  const val = usd * (perUsd[currency] || 1)
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(val)
  } catch {
    return currency + ' ' + val.toFixed(2)
  }
}

function dateParts(d: Date, tz: string): Record<string, string> {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const o: Record<string, string> = {}
  p.forEach((x) => { o[x.type] = x.value })
  return o
}

export function dayKey(d: Date, tz: string): string {
  try {
    const o = dateParts(d, tz)
    return o.year + '-' + o.month + '-' + o.day
  } catch {
    return d.toDateString()
  }
}

export function fmtTime(d: Date, locale: string, tz: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
}

export function fmtDate(d: Date, locale: string, tz: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: tz, month: 'short', day: 'numeric' }).format(d)
}

export function fmtDateTime(d: Date, locale: string, tz: string): string {
  return fmtDate(d, locale, tz) + ' ' + fmtTime(d, locale, tz)
}

export function dayLabel(d: Date, locale: string, tz: string, s: Str): string {
  const k = dayKey(d, tz)
  const now = new Date()
  if (k === dayKey(now, tz)) return s.today
  if (k === dayKey(new Date(now.getTime() + 86400000), tz)) return s.tomorrow
  return fmtDate(d, locale, tz)
}

export function fmtDeadline(g: Game, locale: string, tz: string, s: Str): string {
  if (!g.deadline) return s.noEnd
  const d = new Date(g.deadline)
  if (g.type === 'weekend') return s.playUntil(dayLabel(d, locale, tz, s), fmtTime(d, locale, tz))
  return s.endsAt(dayLabel(d, locale, tz, s), fmtTime(d, locale, tz))
}

export function typeLabel(g: Game, s: Str): string {
  if (g.type === 'weekend') return s.typeWeekend
  if (g.type === 'prime') return s.typePrime
  return s.typeKeep
}

export function gameDesc(g: Game, lang: LangKey): string {
  return lang === 'zh' ? g.desc : g.descEn || g.desc
}

export function gameTags(g: Game, lang: LangKey): string[] {
  return lang === 'zh' ? g.tags : g.tagsEn || g.tags
}

export function gameClaim(g: Game, lang: LangKey): string {
  return lang === 'zh' ? g.claimLabel : g.claimLabelEn || g.claimLabel
}

export function platformLabel(g: { platformLabel: string; platformLabelEn?: string | null }, lang: LangKey): string {
  return lang === 'zh' ? g.platformLabel : g.platformLabelEn || g.platformLabel
}

/** "剩 2天 3时" / "2d 3h left" / "残り 2日 3時間". Mirrors fmtCountdown(). */
export function fmtCountdown(ms: number, s: Str): string {
  if (ms <= 0) return s.endedCd
  const sec = Math.floor(ms / 1000)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const ss = sec % 60
  return s.cdLeft(d, h, m, ss)
}

export function isUrgent(g: Game, nowMs: number): boolean {
  if (!g.deadline) return false
  return new Date(g.deadline).getTime() - nowMs < 48 * 3600 * 1000
}

/** Deterministic cover-fallback gradient per game (Night Edition mockup
 *  varies the gradient per cover; the hash keeps it stable per id). */
export function coverClass(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return 'cov-' + (h % 6)
}
