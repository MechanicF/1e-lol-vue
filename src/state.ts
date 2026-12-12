// Shared reactive state for the app: visitor settings (locale/timezone),
// live FX rates, the ticking clock, and the derived lists/counts.
// The old page kept all of this in globals + direct DOM writes; here it is
// reactive state, and every formerly-hardcoded label is a computed value.
import { computed, reactive, ref } from 'vue'
import data from './data/site-data.json'
import type { Deal, Game, SiteData } from './data/types'
import { STR, heroTitle, statUrgentLabel, featDesc, featMeta, featCta, fxNote, footNote, editionTag, mastheadKicker } from './i18n'
import type { LangKey } from './i18n'
import { fmtMoney as fmtMoneyLib, toUsd as priceToUsd, fmtCountdown, fmtDateTime, isUrgent, typeLabel, gameDesc, gameTags, gameClaim, platformLabel } from './lib/format'
import { FX_CURRENCIES, applyRates, fetchFx, fxTodayKey, loadCachedFx, saveCachedFx } from './lib/fx'

export const siteData = data as SiteData

export const TZ_LIST = [
  'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Tokyo', 'Asia/Singapore',
  'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Chicago',
  'America/Los_Angeles', 'Australia/Sydney', 'UTC',
]

const CUR_BY_LOCALE: Record<string, string> = {
  'zh-CN': 'CNY', 'zh-TW': 'TWD', 'zh-HK': 'HKD', 'en-US': 'USD', 'en-GB': 'GBP',
  'ja-JP': 'JPY', 'ko-KR': 'KRW', 'de-DE': 'EUR', 'fr-FR': 'EUR', 'en-AU': 'AUD',
  'en-CA': 'CAD', 'en-SG': 'SGD',
}

const LS_LOCALE = 'fg.locale'
const LS_TZ = 'fg.tz'
const LS_THEME = 'fg.theme'

function lsGet(k: string): string | null {
  try { return window.localStorage.getItem(k) } catch { return null }
}
function lsSet(k: string, v: string): void {
  try { window.localStorage.setItem(k, v) } catch { /* ignore */ }
}

export const settings = reactive({
  localeSel: 'auto' as string, // 'auto' | 'zh-CN' | 'en-US' | 'ja-JP'
  tzSel: 'auto' as string, // 'auto' | IANA zone
  theme: 'auto' as string, // 'auto' | 'light' | 'dark'
  perUsd: { ...siteData.perUsd } as Record<string, number>,
  fxDate: siteData.fxFallbackDate,
  now: 0, // ms epoch; 0 = not ticking yet (SSR / pre-mount)
  filter: 'all' as string, // all | epic | steam | prime | weekend
  query: '',
  sort: 'ending' as string, // ending | price
})

// True once the app has mounted in a real browser (see
// initClientSettings). Before that — including during SSG prerender —
// locale/timezone resolve to the zh-CN / Asia/Shanghai defaults, so the
// prerendered HTML is deterministic and matches the old page's hardcoded
// zh fallback. (Node 21+ exposes a global `navigator`, so checking for
// `navigator` alone is NOT a reliable SSR test.)
export const clientReady = ref(false)

export const resLocale = computed((): string => {
  if (settings.localeSel !== 'auto') return settings.localeSel
  if (!clientReady.value) return 'zh-CN'
  const l = navigator.language || 'zh-CN'
  if (/^zh/i.test(l)) return 'zh-CN'
  if (/^ja/i.test(l)) return 'ja-JP'
  if (/^en/i.test(l)) return l
  return 'en-US'
})

export const langKey = computed((): LangKey => {
  const l = resLocale.value
  return l.indexOf('zh') === 0 ? 'zh' : l.indexOf('ja') === 0 ? 'ja' : 'en'
})

export const S = computed(() => STR[langKey.value])

export const resTz = computed((): string => {
  if (settings.tzSel !== 'auto') return settings.tzSel
  if (!clientReady.value) return 'Asia/Shanghai'
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'
  } catch {
    return 'Asia/Shanghai'
  }
})

export const resCurrency = computed((): string => {
  const l = resLocale.value
  if (CUR_BY_LOCALE[l]) return CUR_BY_LOCALE[l]
  const p = l.split('-')[0]
  if (p === 'zh') return 'CNY'
  if (p === 'ja') return 'JPY'
  if (p === 'ko') return 'KRW'
  if (p === 'de' || p === 'fr' || p === 'es' || p === 'it') return 'EUR'
  return 'USD'
})

/** TO_USD for the four currencies the page converts from (mirrors the old
 *  TO_USD literal, recomputed whenever live FX rates land). */
export const toUsd = computed((): Record<string, number> => {
  const r: Record<string, number> = { USD: 1 }
  ;['EUR', 'CNY', 'JPY', 'GBP'].forEach((c) => {
    if (settings.perUsd[c]) r[c] = 1 / settings.perUsd[c]
  })
  return r
})

/** "Now" for urgency/deadline rendering. Before mount (SSG prerender and
 *  the client's first hydration render) settings.now is 0, so fall back
 *  to the data snapshot time — SSR HTML and hydration then agree even
 *  across a 48h/deadline boundary, and the ticking clock takes over
 *  after mount. (2026-12-12 review fix: components used to call
 *  Date.now() directly in computeds.) */
export const nowMs = computed((): number =>
  settings.now || Date.parse(siteData.snapshot) || 0)

export function money(price: number, currencySymbol: string): string {
  return fmtMoneyLib(price, currencySymbol, resLocale.value, resCurrency.value, settings.perUsd, toUsd.value)
}

/** Appearance: 'auto' leaves data-theme off so the CSS
 *  `prefers-color-scheme` query decides (and keeps following the system
 *  live); 'light' / 'dark' pin an explicit `data-theme` on <html>.
 *  The same rule runs in a tiny inline script in index.html before first
 *  paint, so a pinned theme never flashes the other appearance. */
export function applyTheme(v: string): void {
  const el = document.documentElement
  if (v === 'light' || v === 'dark') el.setAttribute('data-theme', v)
  else el.removeAttribute('data-theme')
}

export function setTheme(v: string): void {
  settings.theme = v
  lsSet(LS_THEME, v)
  applyTheme(v)
}

/** Client-only init: read stored locale/timezone (old page did this in an
 *  IIFE at load; here it runs onMounted so SSR output stays deterministic). */
export function initClientSettings(): void {
  clientReady.value = true
  const l = lsGet(LS_LOCALE)
  if (l === 'auto' || l === 'zh-CN' || l === 'en-US' || l === 'ja-JP') settings.localeSel = l
  const t = lsGet(LS_TZ)
  if (t) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: t })
      settings.tzSel = t
    } catch { settings.tzSel = 'auto' }
  }
  const th = lsGet(LS_THEME)
  settings.theme = th === 'light' || th === 'dark' ? th : 'auto'
  applyTheme(settings.theme)
}

export function setLocale(v: string): void {
  settings.localeSel = v
  lsSet(LS_LOCALE, v)
}

export function setTz(v: string): void {
  settings.tzSel = v
  lsSet(LS_TZ, v)
}

/** Client-only FX load: daily cache first, then the 3 public sources. */
export function loadFx(): void {
  const today = fxTodayKey(resTz.value)
  const cached = loadCachedFx(today)
  if (cached) {
    const applied = applyRates(settings.perUsd, cached.rates, cached.fxDate)
    settings.perUsd = applied.rates
    settings.fxDate = applied.fxDate
    return
  }
  fetchFx().then((parsed) => {
    if (!parsed) return
    const applied = applyRates(settings.perUsd, parsed.rates, parsed.date)
    settings.perUsd = applied.rates
    settings.fxDate = applied.fxDate
    saveCachedFx(today, applied.fxDate, applied.rates)
  }).catch(() => { /* keep fallback rates */ })
}

// ---- Derived data (the point of the refactor: formerly hardcoded) --------

/** The featured game as a grid card, so the platform filter can include it
 *  (mirrors the old featuredGame()). */
export const featuredAsGame = computed((): Game => {
  const feat = siteData.feat
  const f = siteData.featured
  const p = feat.platform
  return {
    id: feat.id,
    name: feat.name,
    platform: p,
    platformLabel: feat.platformLabel,
    platformLabelEn: feat.platformLabelEn ?? null,
    type: p === 'prime' ? 'prime' : 'keep',
    typeLabel: p === 'prime' ? '需 Prime 会员' : '永久保留',
    textCover: feat.name,
    alt: feat.name,
    desc: feat.desc,
    descEn: feat.descEn,
    tags: p === 'epic' ? ['Epic 免费'] : p === 'prime' ? ['Amazon Prime 会员'] : [],
    tagsEn: p === 'epic' ? ['Epic Free'] : p === 'prime' ? ['Amazon Prime Members'] : [],
    price: f.price,
    currency: f.currency,
    deadline: f.deadline,
    deadlineLabel: '',
    claim: feat.claim,
    claimLabel: p === 'epic' ? '去 Epic 领取' : p === 'prime' ? '去 Amazon Prime 领取' : '去领取',
    claimLabelEn: p === 'epic' ? 'Claim on Epic' : p === 'prime' ? 'Claim on Amazon Prime' : 'Claim',
    img: f.img,
  }
})

export const allGames = computed((): Game[] => [...siteData.games, featuredAsGame.value])

export const totalCount = computed(() => allGames.value.length)
export const keepCount = computed(() => allGames.value.filter((g) => g.type !== 'weekend').length)
export const weekendCount = computed(() => allGames.value.filter((g) => g.type === 'weekend').length)

/** Combined original price of the keep-forever games, in USD: featured
 *  + Σ keep games, EVERY price converted through toUsd. (2026-12-12
 *  review fix: the featured price used to be added raw as if it were
 *  USD — with a €29.99 featured game the total undercounted by ~$2.61.
 *  The old page's hardcoded HTML $70.93 was stale from an older game
 *  list; that part is long gone.) */
export const totalUsd = computed((): number => {
  let total = priceToUsd(siteData.featured.price, siteData.featured.currency, toUsd.value)
  siteData.games.forEach((g) => {
    if (g.type !== 'weekend') {
      total += priceToUsd(g.price, g.currency, toUsd.value)
    }
  })
  return total
})

export interface Soonest {
  name: string
  platform: string
  platformEn?: string | null
  deadline: string
}

/** Soonest-ending game across featured + all games (old page hardcoded
 *  "Palworld" and its deadline into the HTML and tick()). */
export const soonest = computed((): Soonest | null => {
  const cands: Soonest[] = []
  if (siteData.featured.deadline) {
    cands.push({ name: siteData.feat.name, platform: siteData.feat.platformLabel, platformEn: siteData.feat.platformLabelEn, deadline: siteData.featured.deadline })
  }
  siteData.games.forEach((g) => {
    if (g.deadline) cands.push({ name: g.name, platform: g.platformLabel, platformEn: g.platformLabelEn, deadline: g.deadline })
  })
  if (!cands.length) return null
  cands.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
  return cands[0]
})

export const heroTitleHtml = computed(() => heroTitle(langKey.value, totalCount.value))
export const editionTagText = computed(() => editionTag(langKey.value))
export const mastheadKickerText = computed(() => mastheadKicker(langKey.value))
export const statUrgentText = computed(() => {
  const s = soonest.value
  if (!s) return ''
  return statUrgentLabel(langKey.value, s.name, s.platform, s.platformEn)
})
/** Stats-strip version of the soonest countdown: keeps the "剩 …" prefix
 *  the mockup shows ("剩 3天 1时"), same '--:--' pre-mount placeholder. */
export const statUrgentCountdownFull = computed(() => {
  const s = soonest.value
  if (!s || !settings.now) return '--:--'
  return fmtCountdown(new Date(s.deadline).getTime() - settings.now, S.value)
})
export const fxNoteText = computed(() => fxNote(langKey.value, settings.fxDate))
export const footNoteText = computed(() => footNote(langKey.value, siteData.snapshot))
export const featDescText = computed(() => featDesc(langKey.value, siteData.feat.desc, siteData.feat.descEn))
export const featMetaText = computed(() => featMeta(langKey.value, siteData.feat.platformLabel, siteData.feat.platformLabelEn))
export const featCtaText = computed(() => featCta(langKey.value, siteData.feat.platformLabel, siteData.feat.platformLabelEn))
export const checkedLineText = computed(() => S.value.checkedAt(fmtDateTime(new Date(siteData.snapshot), resLocale.value, resTz.value)))
export const todayLineText = computed(() => {
  const snap = new Date(siteData.snapshot)
  return new Intl.DateTimeFormat(resLocale.value, { timeZone: resTz.value, year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(snap)
})

// ---- Filtering / sorting (mirrors matches() + sorted()) -------------------

function matches(g: Game): boolean {
  if (settings.filter === 'weekend' && g.type !== 'weekend') return false
  if (settings.filter !== 'all' && settings.filter !== 'weekend' && g.platform !== settings.filter) return false
  if (settings.query && g.name.toLowerCase().indexOf(settings.query) === -1) return false
  return true
}

function sorted(list: Game[]): Game[] {
  return list.slice().sort((a, b) => {
    // Compare in USD: raw numbers across currencies misorder as soon
    // as a $ game sits next to € games (2026-12-12 review fix).
    if (settings.sort === 'price') return priceToUsd(b.price, b.currency, toUsd.value) - priceToUsd(a.price, a.currency, toUsd.value)
    const da = a.deadline ? new Date(a.deadline).getTime() : Infinity
    const db = b.deadline ? new Date(b.deadline).getTime() : Infinity
    return da - db
  })
}

export const keepList = computed(() => sorted(allGames.value.filter((g) => g.type !== 'weekend' && matches(g))))
export const weekendList = computed(() => sorted(allGames.value.filter((g) => g.type === 'weekend' && matches(g))))
export const showKeepSection = computed(() => !(settings.filter === 'weekend' && !settings.query))

/** Steam daily deals (2026-12-12): a paid section, kept apart from the
 *  free-game counts/total/hero. The toolbar's platform filter hides it
 *  unless All/Steam is selected; the search box still applies. Order is
 *  the updater's (discount desc), never re-sorted here. */
export const dealsList = computed((): Deal[] => {
  const deals = siteData.deals ?? []
  if (!settings.query) return deals
  return deals.filter((d) => d.name.toLowerCase().indexOf(settings.query) !== -1)
})
export const showDealsSection = computed(() =>
  (settings.filter === 'all' || settings.filter === 'steam') && dealsList.value.length > 0)

// Re-export helpers so components import from one place.
export { fmtCountdown, isUrgent, typeLabel, gameDesc, gameTags, gameClaim, platformLabel, fmtDateTime, FX_CURRENCIES }
