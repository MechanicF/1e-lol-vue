// Data contract for src/data/site-data.json.
// Field-for-field the same shape the old updater maintained inside the
// page's `var GAMES` / `var FEATURED` / `var FEAT` literals, plus the
// coming/expired rows the old updater kept as HTML + STR keys.
// `deadlineLabel` / `typeLabel` are RSS/SEO-only (kept for the updater);
// the page itself computes deadline/type labels from `deadline`/`type`.
export interface Game {
  id: string
  name: string
  platform: string
  platformLabel: string
  platformLabelEn?: string | null
  type: string // 'keep' | 'weekend' | 'prime'
  typeLabel: string
  img?: string
  alt?: string
  textCover?: string
  desc: string
  descEn: string
  tags: string[]
  tagsEn: string[]
  price: number
  currency: string // '$' | '€' | ...
  deadline: string | null // ISO +08:00
  deadlineLabel: string
  claim: string
  claimLabel: string
  claimLabelEn: string
}

export interface Featured {
  price: number
  currency: string
  deadline: string | null
  img: string
}

export interface Feat {
  id: string
  name: string
  platform: string
  platformLabel: string
  platformLabelEn?: string | null
  claim: string
  desc: string
  descEn: string
}

export interface ComingRow {
  title: string
  titleEn: string
  titleJa: string
  start: string | null // ISO +08:00
  fmt: string // 'dt' (date+time) | 'd' (date only)
  badge: string // 'badgeSoon' (待揭晓) | 'badgeTeaser' (预告)
  zh: string
  en: string
  ja: string
}

export interface ExpiredRow {
  name: string
  badge: string
  deadline: string | null // ISO +08:00, when it ended
  zh: string
  en: string
  ja: string
}

export interface Deal {
  id: number // Steam appid (bundle/package id for type 1/2 items)
  name: string
  discount: number // percent, e.g. 75
  price: number // final price, USD
  originalPrice: number // USD
  currency: string // '$'
  img: string // Steam CDN capsule, direct link (not Picloom)
  claim: string // Steam store URL
}

export interface SiteData {
  snapshot: string // ISO +08:00, when the data was last checked
  fxFallbackDate: string // YYYY-MM-DD of the bundled PER_USD rates
  perUsd: Record<string, number>
  games: Game[]
  deals?: Deal[] // Steam daily deals (2026-12-12); absent in pre-deals data
  featured: Featured
  feat: Feat
  coming: ComingRow[]
  expired: ExpiredRow[]
}
