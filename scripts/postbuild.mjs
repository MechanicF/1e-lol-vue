// Post-build SEO injection. Mirrors the old updater's patch_seo /
// emit_json_ld / emit_noscript, but reads src/data/site-data.json and
// writes into dist/index.html once, at build time. The Vue app itself
// never emits these blocks (they must exist in the static HTML for
// crawlers that do not run JS).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = JSON.parse(readFileSync(path.join(root, 'src/data/site-data.json'), 'utf8'))

const CURRENCY_ISO = { $: 'USD', '€': 'EUR', '£': 'GBP' }

function zhDate(dt, withYear = false) {
  const d = dt instanceof Date ? dt : new Date(dt)
  // Dates are +08:00; render in Shanghai time like the old zh_date().
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d)
  const o = {}
  parts.forEach((x) => { o[x.type] = x.value })
  const nowYear = new Date().getFullYear()
  if (withYear || +o.year !== nowYear) return `${o.year}年${+o.month}月${+o.day}日`
  return `${+o.month}月${+o.day}日`
}

function deadlineLabel(deadlineIso, gtype) {
  if (!deadlineIso) return '结束时间未公布'
  const dt = new Date(deadlineIso)
  // HH:MM in Asia/Shanghai (the old updater worked in +08:00 throughout).
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(dt)
  const o = {}
  parts.forEach((x) => { o[x.type] = x.value })
  const hm = `${o.hour}:${o.minute}`
  if (gtype === 'weekend') return `试玩至 ${zhDate(dt)} ${hm}`
  return `${zhDate(dt)} 截止`
}

function seoEntries() {
  const entries = [{
    name: data.feat.name,
    platformLabel: data.feat.platformLabel,
    price: data.featured.price,
    currency: data.featured.currency || '$',
    deadlineLabel: deadlineLabel(data.featured.deadline, 'keep'),
    claim: data.feat.claim,
  }]
  for (const g of data.games) {
    entries.push({
      name: g.name,
      platformLabel: g.platformLabel || g.platform || '',
      price: g.price,
      currency: g.currency || '$',
      deadlineLabel: g.deadlineLabel || deadlineLabel(g.deadline, g.type),
      claim: g.claim || 'https://1e.lol/',
    })
  }
  return entries
}

function xmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function jsonLd(entries) {
  const items = entries.map((e, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'VideoGame',
      name: e.name,
      url: e.claim,
      offers: {
        '@type': 'Offer',
        price: 0,
        priceCurrency: CURRENCY_ISO[e.currency] || 'USD',
        availability: 'https://schema.org/InStock',
      },
    },
  }))
  const doc = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: '壹游', url: 'https://1e.lol/', inLanguage: 'zh-CN' },
      { '@type': 'ItemList', name: '今日免费游戏', url: 'https://1e.lol/', numberOfItems: items.length, itemListElement: items },
    ],
  }
  // Escape <, >, & and the JS line separators: game names come from
  // third-party APIs, and a name containing </script> must not be
  // able to break out of the JSON-LD block (2026-12-12 review fix).
  const json = JSON.stringify(doc)
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  return `<script type="application/ld+json">${json}</script>`
}

function noscript(entries) {
  const lines = ['<noscript>', '<!-- SEO-NOSCRIPT-START -->', '<div>', '<h2>今日免费游戏</h2>', '<ul>']
  for (const e of entries) {
    const was = typeof e.price === 'number' ? `${e.currency}${e.price.toFixed(2)}` : '原价未公布'
    lines.push(`  <li><a href="${xmlEscape(e.claim)}">${xmlEscape(e.name)}</a> — ${xmlEscape(e.platformLabel)} · 原价 ${was} · 现价 0 元 · ${xmlEscape(e.deadlineLabel)}</li>`)
  }
  lines.push('</ul>')
  // Steam daily deals (2026-12-12): in the noscript list, but NOT in
  // the JSON-LD ItemList (that stays the free games only).
  const deals = data.deals || []
  if (deals.length) {
    lines.push('<h2>Steam 每日特价</h2>', '<ul>')
    for (const d of deals) {
      lines.push(`  <li><a href="${xmlEscape(d.claim)}">${xmlEscape(d.name)}</a> — Steam · -${d.discount}% · 原价 $${d.originalPrice.toFixed(2)} · 现价 $${d.price.toFixed(2)}</li>`)
    }
    lines.push('</ul>')
  }
  lines.push('</div>', '<!-- SEO-NOSCRIPT-END -->', '</noscript>')
  return lines.join('\n')
}

const entries = seoEntries()
const distIndex = path.join(root, 'dist/index.html')
let html = readFileSync(distIndex, 'utf8')

if (html.includes('application/ld+json')) throw new Error('dist/index.html already contains JSON-LD; refusing to double-inject')
if (!html.includes('</head>') || !html.includes('<body>')) throw new Error('dist/index.html is missing </head> or <body>')

html = html.replace('</head>', jsonLd(entries) + '\n</head>')
html = html.replace('<body>', '<body>\n' + noscript(entries))
writeFileSync(distIndex, html)
console.log(`postbuild: JSON-LD + noscript injected (${entries.length} free items: FEATURED + ${data.games.length} games; ${(data.deals || []).length} deals in noscript only)`)
