// i18n parity check: every STR key in the old page must exist in the new
// src/i18n.ts with the identical value — except the keys that were
// deliberately removed because they are now computed from data.
// Usage: npm run check-i18n   (needs node_modules for esbuild)
//
// The old STR lives in scripts/fixtures/old-str.json (frozen copy,
// extracted 2026-12-12). It used to be parsed out of
// src-backup/index.html, but src-backup/ is gitignored, so a clean
// clone (and the server) crashed with ENOENT (2026-12-12 review fix).
// Function values are stored as source strings in the fixture and
// revived here.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixture = JSON.parse(readFileSync(path.join(root, 'scripts/fixtures/old-str.json'), 'utf8'))
const oldStr = {}
for (const lang of ['zh', 'en', 'ja']) {
  oldStr[lang] = {}
  for (const [key, val] of Object.entries(fixture[lang])) {
    oldStr[lang][key] = val && typeof val === 'object' && typeof val.fn === 'string'
      ? new Function('return (' + val.fn + ')')()
      : val
  }
}

// Keys removed on purpose (now computed from site-data.json / snapshot / FX).
const REMOVED = new Set([
  'heroTitle', 'statUrgent', 'featDesc', 'featMeta', 'featCta', 'fxNote', 'footNote',
  'come1T', 'come1D', 'come2T', 'come2D', 'come3T', 'come3D',
  'exp1D', 'exp2D', 'exp3D',
])

// Bundle the new i18n.ts with esbuild (ships with vite) and import it.
// The bundle goes to a temp dir and is always cleaned up — the old
// scripts/.i18n-check.mjs artifact was left behind on every run.
// The binary is resolved per platform and quoted: the old
// `./node_modules/.bin/esbuild` hardcode only worked in a POSIX shell and
// died on Windows ("'.' is not recognized"), which is where the local
// checks actually run (2026-12-12 review fix).
const tmpDir = mkdtempSync(path.join(tmpdir(), 'i18n-check-'))
let STR
try {
  const tmpOut = path.join(tmpDir, 'i18n.mjs')
  const bin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild')
  execSync(`"${bin}" "${path.join('src', 'i18n.ts')}" --bundle --format=esm --outfile="${tmpOut}"`, { cwd: root, stdio: 'pipe' })
  ;({ STR } = await import(pathToFileURL(tmpOut).href))
} finally {
  rmSync(tmpDir, { recursive: true, force: true })
}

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
