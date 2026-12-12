// Verification for dist/ after `npm run build`.
// Every check prints PASS/FAIL; exit code is non-zero if any check fails.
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
const names = [data.feat.name, ...data.games.map((g) => g.name)]

// 1. All 12 game names rendered in the static HTML (SSG, not an empty shell).
const missing = names.filter((n) => !html.includes(n))
check('all 12 game names in dist/index.html', missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : `${names.length}/12 present`)

// 2. No legacy data literal.
check('no `var GAMES` literal in dist', !html.includes('var GAMES'))

// 3. JSON-LD: parses, 12 items, featured first, positions 1..12.
let ldOk = false
let ldDetail = ''
try {
  const m = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)
  const doc = JSON.parse(m[1])
  const items = doc['@graph'][1].itemListElement
  ldOk = items.length === 12 && items[0].item.name === data.feat.name &&
    items.every((it, i) => it.position === i + 1) &&
    items.map((it) => it.item.name).join('|') === names.join('|')
  ldDetail = `${items.length} items, first=${items[0].item.name}`
} catch (e) { ldDetail = String(e) }
check('JSON-LD: 12 items, featured first, positions 1..12', ldOk, ldDetail)

// 4. noscript list: free games + Steam deals, <li> count matches both.
const deals = data.deals || []
const ns = html.match(/<noscript>[\s\S]*?<\/noscript>/)
const liCount = ns ? (ns[0].match(/<li>/g) || []).length : 0
check(`noscript list has ${12 + deals.length} items (12 free + ${deals.length} deals)`, liCount === 12 + deals.length, `${liCount} <li>`)

// 5. Hero count computed from data (Night Edition masthead: giant lime
//    number + "款游戏").
check('hero title shows computed count 12', html.includes('class="bignum num">12</span>') && html.includes('class="l2">款游戏</span>'), 'bignum 12 + 款游戏')

// 6. Urgency counts computed (keep 11 incl. featured, weekend 1) — Night
//    Edition stats strip cells.
check('stats keep count 11', html.includes('<div class="v num">11</div>'))
check('stats weekend count 1', html.includes('<div class="v num">1</div>'))
check('chapter counts', html.includes('11 GAMES') && html.includes('1 GAME'), '11 GAMES / 1 GAME')

// 6b. Night Edition identity: edition tag, lime CTA, dark base, no
//     all-caps "需 PRIME 会员" quirk (badges keep original casing).
check('edition tag rendered', html.includes('夜刊 · NIGHT EDITION'))
check('lime CTA present', html.includes('class="cta"'))
check('no PRIME all-caps quirk', !html.includes('需 PRIME 会员') && !html.includes('PRIME 会员'))
{
  const cssFiles = existsSync(path.join(dist, 'assets')) ? readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.css')) : []
  const css = cssFiles.length ? readFileSync(path.join(dist, 'assets', cssFiles[0]), 'utf8') : ''
  check('Night Edition palette', css.includes('--lime:#c8f04a') && css.includes('--bg:#0a0b0d'), 'lime #c8f04a on #0a0b0d')
  check('fixed dark, no light mode', css.includes('color-scheme:dark') && !css.includes('prefers-color-scheme'), 'color-scheme:dark, no prefers-color-scheme')
}

// 7. Total price: old JS logic on this data = $260.89; SSR default locale
//    is zh-CN so it renders in CNY (¥1,740.15). The old hardcoded HTML
//    said $70.93 — stale, from an older game list; the Vue value matches
//    what the old page's own JS computed at runtime.
{
  const toUsd = { USD: 1, EUR: 1 / data.perUsd.EUR, CNY: 1 / data.perUsd.CNY, JPY: 1 / data.perUsd.JPY, GBP: 1 / data.perUsd.GBP }
  let total = data.featured.price
  data.games.forEach((g) => { if (g.type !== 'weekend') total += g.price * (toUsd[g.currency === '€' ? 'EUR' : 'USD'] || 1) })
  const cny = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(total * data.perUsd.CNY)
  check('statTotal computed from data (zh default)', html.includes(cny), `expected ${cny} (USD ${total.toFixed(2)})`)
}

// 8. Soonest-ending label computed (was hardcoded "Palworld" + tick date).
check('statUrgent label computed: Palworld (Steam)', html.includes('最先截止 · Palworld（Steam）'))
check('statUrgent countdown pre-mount placeholder', html.includes('id="statUrgent">--:--<'))

// 9. Coming + expired rows rendered from data.
const comingMissing = data.coming.filter((c) => !html.includes(c.title))
check('coming rows rendered', comingMissing.length === 0, data.coming.map((c) => c.title).join(' / '))
const expMissing = data.expired.filter((e) => !html.includes(e.name))
check('expired rows rendered', expMissing.length === 0, data.expired.map((e) => e.name).join(' / '))

// 9b. Steam daily deals chapter (2026-12-12): chapter head, one row per
//     deal with a lime discount badge, every deal name rendered, and the
//     deals kept OUT of the hero count / JSON-LD / RSS (checked above).
{
  check('deals data has 12 deals', deals.length === 12, `${deals.length} deals`)
  check('deals chapter head rendered', html.includes('Steam 每日特价') && html.includes('id="dealsSection"'))
  const rowCount = (html.match(/class="entry deal"/g) || []).length
  check('12 deal rows rendered', rowCount === deals.length, `${rowCount} rows`)
  const badgeCount = (html.match(/class="deal-badge num"/g) || []).length
  check('discount badge per deal', badgeCount === deals.length, `${badgeCount} badges`)
  const dealMissing = deals.filter((d) => !html.includes(d.name))
  check('all deal names in dist/index.html', dealMissing.length === 0, dealMissing.length ? 'missing: ' + dealMissing.map((d) => d.name).join(', ') : `${deals.length}/${deals.length} present`)
  const badgeMissing = deals.filter((d) => !html.includes(`-${d.discount}%`))
  check('all discount percents rendered', badgeMissing.length === 0, badgeMissing.length ? 'missing: ' + badgeMissing.map((d) => d.name).join(', ') : deals.map((d) => `-${d.discount}%`).join(' '))
  const cssFiles2 = existsSync(path.join(dist, 'assets')) ? readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.css')) : []
  const css2 = cssFiles2.length ? readFileSync(path.join(dist, 'assets', cssFiles2[0]), 'utf8') : ''
  check('deal badge is lime', /\.deal-badge\{[^}]*background:var\(--lime\)/.test(css2), '.deal-badge background var(--lime)')
}

// 10. Static files in dist.
for (const f of ['rss.xml', 'sitemap.xml', 'robots.txt', 'og-image.jpg']) {
  check(`dist/${f} exists`, existsSync(path.join(dist, f)))
}
{
  const rss = readFileSync(path.join(dist, 'rss.xml'), 'utf8')
  const items = (rss.match(/<item>/g) || []).length
  check('rss.xml has 12 items', items === 12, `${items} items`)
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
