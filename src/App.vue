<template>
  <a class="skip" href="#main">{{ skipLabelText }}</a>
  <TopBar />

  <main class="wrap" id="main">
    <!-- NIGHT EDITION MASTHEAD -->
    <section class="masthead">
      <p class="kicker">{{ mastheadKickerText }}</p>
      <h1 id="heroTitle" v-html="heroTitleHtml"></h1>
      <p class="lede" id="heroLede">{{ S.heroLede }} {{ fxNoteText }}</p>
      <p class="lede-meta" id="checkedLine">{{ checkedLineText }}</p>
      <HeroCarousel />

      <!-- STATS STRIP -->
      <div class="stats">
        <div class="stat"><div class="v num">{{ keepCount }}</div><div class="k">{{ S.statKeep }}</div></div>
        <div class="stat"><div class="v num">{{ weekendCount }}</div><div class="k">{{ S.statWeekend }}</div></div>
        <div class="stat"><div class="v num" id="statTotal">{{ money(totalUsd, '$') }}</div><div class="k">{{ S.statTotal }}</div></div>
        <div class="stat hot"><div class="v num" id="statUrgent">{{ statUrgentCountdownFull }}</div><div class="k">{{ statUrgentText }}</div></div>
      </div>

      <!-- TOOLBAR -->
      <div class="toolbar">
        <div class="chips" role="group" :aria-label="chipsLabelText">
          <button class="chip" type="button" data-filter="all" :aria-pressed="settings.filter === 'all'" @click="settings.filter = 'all'">{{ S.chipAll }}</button>
          <button class="chip" type="button" data-filter="epic" :aria-pressed="settings.filter === 'epic'" @click="settings.filter = 'epic'">Epic</button>
          <button class="chip" type="button" data-filter="steam" :aria-pressed="settings.filter === 'steam'" @click="settings.filter = 'steam'">Steam</button>
          <button class="chip" type="button" data-filter="prime" :aria-pressed="settings.filter === 'prime'" @click="settings.filter = 'prime'">Amazon Prime Gaming</button>
          <button class="chip" type="button" data-filter="weekend" :aria-pressed="settings.filter === 'weekend'" @click="settings.filter = 'weekend'">{{ S.chipWeekend }}</button>
        </div>
        <div class="search"><input id="q" type="search" :placeholder="S.searchPh" :aria-label="searchLabelText" :value="settings.query" @input="onQuery" /></div>
        <select class="sort" id="sort" :aria-label="sortLabelText" v-model="settings.sort">
          <option value="ending">{{ S.sortEnding }}</option>
          <option value="price">{{ S.sortPrice }}</option>
        </select>
      </div>
    </section>

    <!-- CHAPTER 01 — KEEP FOREVER -->
    <section class="chapter" id="keepSection" v-show="showKeepSection">
      <div class="chapter-head">
        <span class="chno">01</span>
        <h2>{{ S.keepHead }}</h2>
        <span class="note">{{ S.keepNote }}</span>
        <span class="count">{{ chapterCount(keepList.length) }}</span>
      </div>
      <div id="keepGrid">
        <GameRow v-for="(g, i) in keepList" :key="g.id" :game="g" :index="i + 1" />
      </div>
      <div class="empty" id="keepEmpty" v-show="!keepList.length">{{ S.keepEmpty }}</div>
    </section>

    <!-- CHAPTER 02 — FREE WEEKEND -->
    <section class="chapter" id="weekendSection">
      <div class="chapter-head">
        <span class="chno">02</span>
        <h2>{{ S.wkHead }}</h2>
        <span class="note">{{ S.wkNote }}</span>
        <span class="count">{{ chapterCount(weekendList.length) }}</span>
      </div>
      <div id="weekendGrid">
        <GameRow v-for="(g, i) in weekendList" :key="g.id" :game="g" :index="i + 1" />
      </div>
      <div class="empty" id="weekendEmpty" v-show="!weekendList.length">{{ S.wkEmpty }}</div>
    </section>

    <!-- CHAPTER 03 — STEAM DAILY DEALS -->
    <section class="chapter" id="dealsSection" v-if="showDealsSection">
      <div class="chapter-head">
        <span class="chno">03</span>
        <h2>{{ dealsHeadText }}</h2>
        <span class="note">{{ dealsNoteText }}</span>
        <span class="count">{{ chapterCount(dealsList.length) }}</span>
      </div>
      <div id="dealsGrid">
        <DealRow v-for="(d, i) in dealsList" :key="d.id" :deal="d" :index="i + 1" />
      </div>
    </section>

    <ComingExpired />
    <Footer />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import TopBar from './components/TopBar.vue'
import HeroCarousel from './components/HeroCarousel.vue'
import GameRow from './components/GameRow.vue'
import DealRow from './components/DealRow.vue'
import ComingExpired from './components/ComingExpired.vue'
import Footer from './components/Footer.vue'
import { chapterCount, dealsHead, dealsNote, chipsLabel, searchLabel, sortLabel, skipLabel } from './i18n'
import {
  S, settings, resLocale, langKey, keepCount, weekendCount, totalUsd,
  statUrgentText, statUrgentCountdownFull, heroTitleHtml, checkedLineText, fxNoteText,
  mastheadKickerText, keepList, weekendList, showKeepSection, money,
  dealsList, showDealsSection,
  initClientSettings, loadFx,
} from './state'

const dealsHeadText = computed(() => dealsHead(langKey.value))
const dealsNoteText = computed(() => dealsNote(langKey.value))
const chipsLabelText = computed(() => chipsLabel(langKey.value))
const searchLabelText = computed(() => searchLabel(langKey.value))
const sortLabelText = computed(() => sortLabel(langKey.value))
const skipLabelText = computed(() => skipLabel(langKey.value))

// Old page lowercased + trimmed the query on input; matches() only
// compares against the game name.
function onQuery(e: Event): void {
  settings.query = (e.target as HTMLInputElement).value.trim().toLowerCase()
}

let tickTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  initClientSettings()
  loadFx()
  // Keep <html lang> in sync with the resolved locale (old applyI18n did
  // this on every language change).
  const syncLang = () => { document.documentElement.lang = resLocale.value }
  syncLang()
  watch(resLocale, syncLang)
  settings.now = Date.now()
  tickTimer = setInterval(() => { settings.now = Date.now() }, 1000)
})

onUnmounted(() => {
  if (tickTimer) clearInterval(tickTimer)
})
</script>
