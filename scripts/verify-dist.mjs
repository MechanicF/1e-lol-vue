// Verification for dist/ after `npm run build`.
// Every check prints PASS/FAIL; exit code is non-zero if any check fails.
//
// All expected counts/names are DERIVED from src/data/site-data.json
// (2026-12-12 review fix: they used to be hardcoded — 12 games, 11/1,
// Palworld, 12 deals — so the first cron data change turned every
// check red and the gate was worthless). The total-price expectation
// is computed here from the raw data + perUsd, independently of
// src/state.ts, so a formula bug in the app cannot rubber-stamp
// itself (that is exactly how the featured-€-as-USD bug shipped).
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const data = JSON.parse(readFileSync(path.join(root, 'src/data/site-data.json'), 'utf8'))
const html = readFileSync(path.join(dist, 'index.html'), 'utf8')

let failures = 0
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) failures++
}

// Derived expectations (featured counts as one keep game, never weekend).
const names = [data.feat.name, ...data.games.map((g) => g.name)]
const total = names.length
const keepCount = 1 + data.games.filter((g) => g.type !== 'weekend').length
const weekendCount = data.games.filter((g) => g.type === 'weekend').length
const deals = data.deals || []
const chapterCount = (n) => (n === 1 ? '1 GAME' : `${n} GAMES`)

// 1. Every free game name rendered in the static HTML (SSG, not a shell).
const missing = names.filter((n) => !html.includes(n))
check(`all ${total} game names in dist/index.html`, missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : `${names.length}/${total} present`)

// 2. No legacy data literal.
check('no `var GAMES` literal in dist', !html.includes('var GAMES'))

// 3. JSON-LD: parses, one item per free game, featured first, positions
//    1..total, names in data order.
let ldOk = false
let ldDetail = ''
try {
  const m = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)
  const doc = JSON.parse(m[1])
  const items = doc['@graph'][1].itemListElement
  ldOk = items.length === total && items[0].item.name === data.feat.name &&
    doc['@graph'][1].numberOfItems === total &&
    items.every((it, i) => it.position === i + 1) &&
    items.map((it) => it.item.name).join('|') === names.join('|')
  ldDetail = `${items.length} items, first=${items[0].item.name}`
} catch (e) { ldDetail = String(e) }
check(`JSON-LD: ${total} items, featured first, positions 1..${total}`, ldOk, ldDetail)

// 4. noscript list: free games + Steam deals, <li> count matches both.
const ns = html.match(/<noscript>[\s\S]*?<\/noscript>/)
const liCount = ns ? (ns[0].match(/<li>/g) || []).length : 0
check(`noscript list has ${total + deals.length} items (${total} free + ${deals.length} deals)`, liCount === total + deals.length, `${liCount} <li>`)

// 5. Hero count computed from data (Night Edition masthead: giant lime
//    number + "款游戏").
check(`hero title shows computed count ${total}`, html.includes(`class="bignum num">${total}</span>`) && html.includes('class="l2">款游戏</span>'), `bignum ${total} + 款游戏`)

// 6. Urgency counts computed (keep incl. featured / weekend) — Night
//    Edition stats strip cells + chapter heads.
check(`stats keep count ${keepCount}`, html.includes(`<div class="v num">${keepCount}</div>`))
check(`stats weekend count ${weekendCount}`, html.includes(`<div class="v num">${weekendCount}</div>`))
check('chapter counts', html.includes(chapterCount(keepCount)) && html.includes(chapterCount(weekendCount)), `${chapterCount(keepCount)} / ${chapterCount(weekendCount)}`)

// 6b. Masthead identity: no edition tag (removed 2026-12-12 — it no
//     longer fits with a light theme), accent CTA, no all-caps
//     "需 PRIME 会员" quirk (badges keep original casing).
check('edition tag absent', !html.includes('NIGHT EDITION') && !html.includes('夜刊 ·'))
check('accent CTA present', html.includes('class="cta"'))
check('no PRIME all-caps quirk', !html.includes('需 PRIME 会员') && !html.includes('PRIME 会员'))
{
  const cssFiles = existsSync(path.join(dist, 'assets')) ? readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.css')) : []
  const css = cssFiles.length ? readFileSync(path.join(dist, 'assets', cssFiles[0]), 'utf8') : ''
  // Two appearances since 2026-12-12 (the review asked for a light/dark
  // switch): one light-dark() token set, system-following by default, with
  // a pinned data-theme override and a pre-paint script so no flash.
  check('both appearances defined', css.includes('light-dark(') && css.includes('color-scheme:light dark'), 'light-dark() tokens + color-scheme: light dark')
  check('pinned theme overrides', /:root\[data-theme=["']?light["']?\]\{color-scheme:light\}/.test(css) && /:root\[data-theme=["']?dark["']?\]\{color-scheme:dark\}/.test(css), 'data-theme pins color-scheme')
  check('no-light-dark fallback', css.includes('@supports not (color:light-dark('), 'old browsers get the dark edition')
  check('contrast floors met in both appearances', css.includes('--faint:light-dark(#6c6f77,#8a8d96)') && css.includes('--accent:light-dark(#2f6b0a,#c8f04a)'), 'faint 4.74:1 light / 5.94:1 dark')
  check('increase-contrast raises text', /prefers-contrast:more[\s\S]{0,200}--faint:light-dark/.test(css))
  check('appearance switch rendered', html.includes('id="themeSel"') && html.includes("localStorage.getItem('fg.theme')"))
  check('skip link + main landmark', html.includes('class="skip"') && html.includes('<main class="wrap" id="main">'))
  check('interactive hit regions', /@media \(pointer:coarse\)[\s\S]*\.car-dot\{width:2\.75rem/.test(css) && css.includes('.claim{display:inline-flex'))
  check('rem type scale', !/font-size:\d+px/.test(css), 'no px font sizes left')
}

// 7. Total price, derived independently: featured + keep games, each
//    converted from its own currency via perUsd (price / perUsd[ISO]
//    = USD), then rendered in CNY for the zh-CN SSR default. This
//    deliberately does NOT mirror src/state.ts's formula shape.
{
  const ISO = { $: 'USD', '€': 'EUR', '£': 'GBP' }
  const entries = [
    { price: data.featured.price, currency: data.featured.currency },
    ...data.games.filter((g) => g.type !== 'weekend'),
  ]
  let totalUsd = 0
  for (const e of entries) {
    const rate = data.perUsd[ISO[e.currency] || 'USD'] || 1
    totalUsd += e.price / rate
  }
  const cny = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(totalUsd * data.perUsd.CNY)
  check('statTotal computed from data (zh default)', html.includes(cny), `expected ${cny} (USD ${totalUsd.toFixed(2)})`)
}

// 8. Soonest-ending label computed from deadlines (featured + games).
{
  const cands = []
  if (data.featured.deadline) cands.push({ name: data.feat.name, platform: data.feat.platformLabel, deadline: data.featured.deadline })
  for (const g of data.games) if (g.deadline) cands.push({ name: g.name, platform: g.platformLabel, deadline: g.deadline })
  cands.sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
  const s = cands[0]
  check(`statUrgent label computed: ${s ? s.name : '(none)'}`, !!s && html.includes(`最先截止 · ${s.name}（${s.platform}）`), s ? `ends ${s.deadline}` : 'no deadlines in data')
  check('statUrgent countdown pre-mount placeholder', html.includes('id="statUrgent">--:--<'))
}

// 9. Coming + expired rows rendered from data.
const comingMissing = data.coming.filter((c) => !html.includes(c.title))
check('coming rows rendered', comingMissing.length === 0, data.coming.map((c) => c.title).join(' / '))
const expMissing = data.expired.filter((e) => !html.includes(e.name))
check('expired rows rendered', expMissing.length === 0, data.expired.map((e) => e.name).join(' / '))

// 9b. Steam daily deals chapter: chapter head, one row per deal with a
//     lime discount badge, every deal name rendered, and the deals kept
//     OUT of the hero count / JSON-LD / RSS (checked above/below).
{
  if (deals.length) {
    check('deals chapter head rendered', html.includes('Steam 每日特价') && html.includes('id="dealsSection"'))
  }
  const rowCount = (html.match(/class="entry deal"/g) || []).length
  check(`${deals.length} deal rows rendered`, rowCount === deals.length, `${rowCount} rows`)
  const badgeCount = (html.match(/class="deal-badge num"/g) || []).length
  check('discount badge per deal', badgeCount === deals.length, `${badgeCount} badges`)
  const dealMissing = deals.filter((d) => !html.includes(d.name))
  check('all deal names in dist/index.html', dealMissing.length === 0, dealMissing.length ? 'missing: ' + dealMissing.map((d) => d.name).join(', ') : `${deals.length}/${deals.length} present`)
  const badgeMissing = deals.filter((d) => !html.includes(`-${d.discount}%`))
  check('all discount percents rendered', badgeMissing.length === 0, badgeMissing.length ? 'missing: ' + badgeMissing.map((d) => d.name).join(', ') : deals.map((d) => `-${d.discount}%`).join(' '))
  const cssFiles2 = existsSync(path.join(dist, 'assets')) ? readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.css')) : []
  const css2 = cssFiles2.length ? readFileSync(path.join(dist, 'assets', cssFiles2[0]), 'utf8') : ''
  check('deal badge is accent', /\.deal-badge\{[^}]*background:var\(--accent\)/.test(css2), '.deal-badge background var(--accent)')
}

// 9c. Head hygiene (2026-12-12 review fix): no same-URL hreflang set,
//     Umami gated to the production hostname.
check('no hreflang links', !/hreflang=/.test(html))
check('umami gated to 1e.lol', html.includes("location.hostname === '1e.lol'") && html.includes('umami.1e.lol/script.js'))

// 10. Static files in dist.
for (const f of ['rss.xml', 'sitemap.xml', 'robots.txt', 'og-image.jpg']) {
  check(`dist/${f} exists`, existsSync(path.join(dist, f)))
}
{
  const rss = readFileSync(path.join(dist, 'rss.xml'), 'utf8')
  const items = (rss.match(/<item>/g) || []).length
  check(`rss.xml has ${total} items`, items === total, `${items} items`)
}

// 11. Built assets linked from the HTML.
const assets = existsSync(path.join(dist, 'assets')) ? readdirSync(path.join(dist, 'assets')) : []
check('dist/assets has JS + CSS bundles', assets.some((f) => f.endsWith('.js')) && assets.some((f) => f.endsWith('.css')), assets.join(', '))
check('dist/index.html references the JS bundle', /assets\/[^"']+\.js/.test(html))
check('dist/index.html references the CSS bundle', /assets\/[^"']+\.css/.test(html))

// 12. Visible-text spot check: strip tags and show the key lines.
{
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const i = text.indexOf('今天免费领')
  console.log('TEXT  hero/stats excerpt:', text.slice(i, i + 220))
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
