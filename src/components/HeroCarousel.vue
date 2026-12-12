<template>
  <div class="carousel" id="carousel" ref="carouselEl" aria-roledescription="carousel" :aria-label="carouselLabelText">
    <div class="slides" id="slides">
      <div
        v-for="(d, i) in slides"
        :key="d.id"
        class="slide"
        :class="{ 'is-active': i === carIndex, 'is-urgent': d.urgent }"
        :data-slide="d.id"
        role="group"
        aria-roledescription="slide"
        :aria-label="(i + 1) + ' / ' + slides.length + ' · ' + d.name"
        :aria-hidden="i === carIndex ? 'false' : 'true'"
        :inert="i === carIndex ? null : ''"
      >
        <div class="cover" :class="coverClass(d.id)">
          <div class="big">{{ d.name }}</div>
          <img v-if="!failedImgs.has(d.id)" :src="d.img" :alt="d.alt" @error="failedImgs.add(d.id)" />
        </div>
        <div class="hero-body">
          <div class="tag">{{ d.tag }}</div>
          <h2>{{ d.name }}</h2>
          <p class="desc">{{ d.desc }}</p>
          <div class="hero-price"><span class="was num">{{ d.priceText }}</span><span class="now">{{ S.free }}</span><span v-if="d.save" class="save">{{ d.save }}</span></div>
          <div v-if="d.deadline" class="countdown" :data-deadline="d.deadline">
            <div class="cd-cell"><div class="n num cd-d">{{ cd(d.deadline).d }}</div><div class="u">{{ cdUnit('d') }}</div></div>
            <div class="cd-cell"><div class="n num cd-h">{{ cd(d.deadline).h }}</div><div class="u">{{ cdUnit('h') }}</div></div>
            <div class="cd-cell"><div class="n num cd-m">{{ cd(d.deadline).m }}</div><div class="u">{{ cdUnit('m') }}</div></div>
            <div class="cd-cell"><div class="n num cd-s">{{ cd(d.deadline).s }}</div><div class="u">{{ cdUnit('s') }}</div></div>
            <div class="cd-label"><span>{{ S.cdEnds }}</span><br /><span>{{ d.deadlineText }}</span></div>
          </div>
          <p v-else class="no-deadline">{{ S.firstCome }} · {{ S.noEnd }}</p>
          <div class="cta-row"><a class="cta" :href="d.claim" target="_blank" rel="noopener">{{ d.claimLabel }}</a></div>
          <div class="hero-meta">{{ d.meta }}</div>
        </div>
      </div>
    </div>
    <div class="car-controls">
      <button class="car-arrow" type="button" id="carPrev" :aria-label="S.carPrev" @click="show(carIndex - 1, true)">‹</button>
      <div class="car-dots" id="carDots" role="group" :aria-label="dotsLabelText">
        <button
          v-for="(d, i) in slides"
          :key="'dot-' + d.id"
          class="car-dot"
          type="button"
          :data-dot="i"
          :class="{ 'is-active': i === carIndex }"
          :aria-current="i === carIndex ? 'true' : undefined"
          :aria-label="S.carDot(i + 1, d.name)"
          @click="show(i, true)"
        ></button>
      </div>
      <button class="car-arrow" type="button" id="carNext" :aria-label="S.carNext" @click="show(carIndex + 1, true)">›</button>
      <button class="car-toggle" type="button" id="carToggle" :aria-label="carPaused ? S.carPlay : S.carPause" @click="togglePause">{{ carPaused ? '▶' : '⏸' }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { S, settings, siteData, langKey, resLocale, resTz, money, featDescText, featMetaText, featCtaText, gameDesc, gameClaim, platformLabel, typeLabel } from '../state'
import { cdUnitLabel, carouselLabel, dotsLabel, coverAlt } from '../i18n'
import { fmtDateTime, isUrgent, coverClass } from '../lib/format'
import type { Game } from '../data/types'

interface Slide {
  id: string
  name: string
  tag: string
  desc: string
  priceText: string
  save: string
  deadline: string | null
  deadlineText: string
  claim: string
  claimLabel: string
  meta: string
  img: string
  alt: string
  urgent: boolean
}

const failedImgs = reactive(new Set<string>())

/** Countdown cell unit labels, bilingual like the mockup ("天 DAYS"). */
function cdUnit(unit: 'd' | 'h' | 'm' | 's'): string {
  return cdUnitLabel(langKey.value, unit)
}

const carouselLabelText = computed(() => carouselLabel(langKey.value))
const dotsLabelText = computed(() => dotsLabel(langKey.value))

/** Mirrors the old slideData(): featured first, then up to 4 keep games
 *  with a cover, unexpired, soonest-ending first. Recomputed when the
 *  language changes (like the old buildSlides on applyI18n); the ticking
 *  clock does not reshuffle slides mid-session. */
// Urgency/expiry are judged as of setup time — the data snapshot
// during SSG and hydration (settings.now is still 0 then), so the
// prerendered slides match the client's first render. Captured once,
// non-reactively: the ticking clock must not reshuffle slides
// mid-session (2026-12-12 review fix; was Date.now() in the computed).
const slideNow = settings.now || Date.parse(siteData.snapshot) || 0
const slides = computed((): Slide[] => {
  const now = slideNow
  const s = S.value
  const arr: Slide[] = []
  const f = siteData.featured
  const feat = siteData.feat
  arr.push({
    id: 'featured',
    name: feat.name,
    tag: s.featTag,
    desc: featDescText.value,
    priceText: money(f.price, f.currency),
    save: f.deadline ? s.featSave(money(f.price, f.currency), fmtDateTime(new Date(f.deadline), resLocale.value, resTz.value)) : '',
    deadline: f.deadline,
    deadlineText: f.deadline ? fmtDateTime(new Date(f.deadline), resLocale.value, resTz.value) : '',
    claim: feat.claim,
    claimLabel: featCtaText.value,
    meta: featMetaText.value,
    img: f.img,
    alt: coverAlt(langKey.value, feat.name),
    urgent: !!f.deadline && new Date(f.deadline).getTime() - now < 48 * 3600 * 1000,
  })
  const rest = siteData.games
    .filter((g: Game) => g.type !== 'weekend' && g.img && (!g.deadline || new Date(g.deadline).getTime() > now))
    .sort((a, b) => {
      const da = a.deadline ? new Date(a.deadline).getTime() : Infinity
      const db = b.deadline ? new Date(b.deadline).getTime() : Infinity
      return da - db
    })
    .slice(0, 4) // max 4 + FEATURED = 5 slides; more dots overflow mobile
  rest.forEach((g) => {
    const plat = platformLabel(g, langKey.value)
    arr.push({
      id: g.id,
      name: g.name,
      tag: plat + ' · ' + typeLabel(g, s),
      desc: gameDesc(g, langKey.value),
      priceText: money(g.price, g.currency),
      save: g.deadline ? s.featSave(money(g.price, g.currency), fmtDateTime(new Date(g.deadline), resLocale.value, resTz.value)) : '',
      deadline: g.deadline,
      deadlineText: g.deadline ? fmtDateTime(new Date(g.deadline), resLocale.value, resTz.value) : '',
      claim: g.claim,
      claimLabel: gameClaim(g, langKey.value),
      meta: plat + ' · ' + typeLabel(g, s),
      img: g.img || '',
      alt: g.alt || g.name,
      urgent: isUrgent(g, now),
    })
  })
  return arr
})

const carIndex = ref(0)
const carPaused = ref(false)
const carouselEl = ref<HTMLElement | null>(null)
let carTimer: ReturnType<typeof setInterval> | null = null
let carHover = false
let carKbd = false
let reduced = false

/** Countdown cells. Before mount the clock is not ticking, so the cells
 *  show '–' exactly like the old page's initial HTML. */
function cd(deadline: string): { d: string; h: string; m: string; s: string } {
  const blank = { d: '–', h: '–', m: '–', s: '–' }
  if (!settings.now) return blank
  const ms = Math.max(0, new Date(deadline).getTime() - settings.now)
  const sec = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    d: String(Math.floor(sec / 86400)),
    h: pad(Math.floor((sec % 86400) / 3600)),
    m: pad(Math.floor((sec % 3600) / 60)),
    s: pad(sec % 60),
  }
}

function show(i: number, user: boolean): void {
  const n = slides.value.length
  if (!n) return
  carIndex.value = ((i % n) + n) % n
  if (user) restart()
}

function stop(): void {
  if (carTimer) { clearInterval(carTimer); carTimer = null }
}

function restart(): void {
  stop()
  if (reduced || carPaused.value) return
  carTimer = setInterval(() => {
    if (!carHover && !(carKbd && carouselEl.value && carouselEl.value.contains(document.activeElement))) {
      show(carIndex.value + 1, false)
    }
  }, 6000)
}

function togglePause(): void {
  carPaused.value = !carPaused.value
  if (carPaused.value) stop()
  else restart()
}

function onKeydown(): void { carKbd = true }
function onMousedown(): void { carKbd = false }
function onMouseenter(): void { carHover = true }
function onMouseleave(): void { carHover = false }

onMounted(() => {
  try { reduced = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { /* ignore */ }
  document.addEventListener('keydown', onKeydown, true)
  document.addEventListener('mousedown', onMousedown, true)
  carouselEl.value?.addEventListener('mouseenter', onMouseenter)
  carouselEl.value?.addEventListener('mouseleave', onMouseleave)
  if (carIndex.value >= slides.value.length) carIndex.value = 0
  restart()
})

onUnmounted(() => {
  stop()
  document.removeEventListener('keydown', onKeydown, true)
  document.removeEventListener('mousedown', onMousedown, true)
  carouselEl.value?.removeEventListener('mouseenter', onMouseenter)
  carouselEl.value?.removeEventListener('mouseleave', onMouseleave)
})
</script>
