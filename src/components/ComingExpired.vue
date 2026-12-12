<template>
  <div class="foot2">
    <!-- COMING -->
    <section>
      <h2>{{ S.comingHead }}</h2>
      <p class="sub">{{ S.comingNote }}</p>
      <div v-for="row in siteData.coming" :key="row.title" class="frow">
        <div class="when num">{{ comingWhen(row) }}</div>
        <div class="what"><b>{{ comingTitle(row) }}</b><span>{{ comingDesc(row) }}</span></div>
        <span :class="row.badge === 'badgeSoon' ? 'badge amber' : 'badge'">{{ row.badge === 'badgeSoon' ? S.badgeSoon : S.badgeTeaser }}</span>
      </div>
    </section>

    <!-- EXPIRED -->
    <section>
      <h2>{{ S.expHead }}</h2>
      <p class="sub">{{ S.expNote }}</p>
      <div v-for="row in siteData.expired" :key="row.name" class="frow gone">
        <div class="when num"><span>{{ expiredWhen(row) }}</span> <span>{{ S.ended }}</span></div>
        <div class="what"><b><s>{{ row.name }}</s></b><span>{{ expiredDesc(row) }}</span></div>
        <span class="badge">{{ row.badge }}</span>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { S, siteData, langKey, resLocale, resTz } from '../state'
import { fmtDate, fmtDateTime } from '../lib/format'
import type { ComingRow, ExpiredRow } from '../data/types'

// Coming/expired rows used to live as hardcoded HTML + STR come*N*/exp*N*
// keys. They are data now: title/desc per locale travel with the row in
// site-data.json, so the updater can add/drop rows without touching code.
function comingTitle(row: ComingRow): string {
  return langKey.value === 'zh' ? row.title : langKey.value === 'en' ? row.titleEn : row.titleJa
}
function comingDesc(row: ComingRow): string {
  return langKey.value === 'zh' ? row.zh : langKey.value === 'en' ? row.en : row.ja
}
function comingWhen(row: ComingRow): string {
  if (!row.start) return ''
  const d = new Date(row.start)
  return row.fmt === 'dt' ? fmtDateTime(d, resLocale.value, resTz.value) : fmtDate(d, resLocale.value, resTz.value)
}
function expiredDesc(row: ExpiredRow): string {
  return langKey.value === 'zh' ? row.zh : langKey.value === 'en' ? row.en : row.ja
}
function expiredWhen(row: ExpiredRow): string {
  if (!row.deadline) return ''
  return fmtDate(new Date(row.deadline), resLocale.value, resTz.value)
}
</script>
