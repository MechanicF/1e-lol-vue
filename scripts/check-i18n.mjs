// i18n parity check: every STR key in the old page must exist in the new
// src/i18n.ts with the identical value — except the keys that were
// deliberately removed because they are now computed from data.
// Usage: npm run check-i18n   (needs node_modules for esbuild)
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const oldHtml = readFileSync(path.join(root, 'src-backup/index.html'), 'utf8')

// Keys removed on purpose (now computed from site-data.json / snapshot / FX).
const REMOVED = new Set([
  'heroTitle', 'statUrgent', 'featDesc', 'featMeta', 'featCta', 'fxNote', 'footNote',
  'come1T', 'come1D', 'come2T', 'come2D', 'come3T', 'come3D',
  'exp1D', 'exp2D', 'exp3D',
])

// Extract the old STR object literal by brace matching.
const start = oldHtml.indexOf('var STR = {')
if (start < 0) throw new Error('var STR not found in old index.html')
let depth = 0
let i = oldHtml.indexOf('{', start)
let inStr = null
let esc = false
for (; i < oldHtml.length; i++) {
  const c = oldHtml[i]
  if (inStr) {
    if (esc) esc = false
    else if (c === '\\') esc = true
    else if (c === inStr) inStr = null
  } else if (c === '"' || c === "'") inStr = c
  else if (c === '{') depth++
  else if (c === '}') { depth--; if (depth === 0) break }
}
const oldStr = new Function('return (' + oldHtml.slice(oldHtml.indexOf('{', start), i + 1) + ')')()

// Bundle the new i18n.ts with esbuild (ships with vite) and import it.
const tmpOut = path.join(root, 'scripts/.i18n-check.mjs')
execSync(`./node_modules/.bin/esbuild src/i18n.ts --bundle --format=esm --outfile=${tmpOut}`, { cwd: root, stdio: 'pipe' })
const { STR } = await import(tmpOut)

const FN_ARGS = {
  checkedAt: ['2026年12月11日 09:35'],
  carDot: [2, 'Test Game'],
  featSave: ['$5.99', '12月18日 00:00'],
  endsAt: ['12月18日', '00:00'],
  playUntil: ['12月15日', '02:00'],
  cdLeft: [[2, 3, 4, 5], [0, 3, 4, 5], [0, 0, 4, 5]],
}

let failures = 0
for (const lang of ['zh', 'en', 'ja']) {
  for (const key of Object.keys(oldStr[lang])) {
    if (REMOVED.has(key)) {
      if (key in STR[lang]) { console.log(`FAIL  ${lang}.${key} should have been removed but still exists`); failures++ }
      continue
    }
    const oldVal = oldStr[lang][key]
    const newVal = STR[lang][key]
    if (newVal === undefined) { console.log(`FAIL  ${lang}.${key} missing in new STR`); failures++; continue }
    if (typeof oldVal === 'function') {
      const argSets = FN_ARGS[key] || []
      const sets = Array.isArray(argSets[0]) ? argSets : [argSets]
      for (const args of sets) {
        const a = oldVal(...args)
        const b = newVal(...args)
        if (a !== b) { console.log(`FAIL  ${lang}.${key}(${JSON.stringify(args)}) old=${JSON.stringify(a)} new=${JSON.stringify(b)}`); failures++ }
      }
    } else if (oldVal !== newVal) {
      console.log(`FAIL  ${lang}.${key} old=${JSON.stringify(oldVal)} new=${JSON.stringify(newVal)}`); failures++
    }
  }
  for (const key of Object.keys(STR[lang])) {
    if (!(key in oldStr[lang])) { console.log(`FAIL  ${lang}.${key} is new in STR (not in old page)`); failures++ }
  }
}
console.log(failures === 0
  ? `ALL I18N CHECKS PASSED (${Object.keys(oldStr.zh).length} old keys per locale; ${REMOVED.size} intentionally removed as computed-from-data)`
  : `${failures} I18N CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
