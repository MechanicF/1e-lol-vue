<template>
  <article class="entry" :class="{ 'is-urgent': urgent }" :data-id="game.id">
    <div class="no">{{ String(index).padStart(2, '0') }}</div>
    <div class="cover" :class="coverClass(game.id)">
      <div class="big">{{ game.textCover || game.name }}</div>
      <img v-if="showImg" :src="game.img" :alt="game.alt || game.name" loading="lazy" @error="imgFailed = true" />
    </div>
    <div class="emain">
      <h3>{{ game.name }}</h3>
      <div class="eplat">{{ platLabel }} · {{ typeText }}</div>
      <p class="edesc">{{ desc }}</p>
      <div class="etags"><span v-for="t in tags" :key="t">{{ t }}</span></div>
    </div>
    <div class="emeta">
      <div class="edl">{{ deadlineText }}</div>
      <div class="cd num" :class="{ hot: urgent }">{{ countdownText }}</div>
      <div class="eprice"><s class="num">{{ money(game.price, game.currency) }}</s><b>{{ nowText }}</b></div>
      <a class="claim" :href="game.claim" target="_blank" rel="noopener">{{ claimText }} →</a>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Game } from '../data/types'
import { S, settings, langKey, money, fmtCountdown, isUrgent, typeLabel, gameDesc, gameTags, gameClaim, platformLabel } from '../state'
import { fmtDeadline, coverClass } from '../lib/format'
import { freeTrial } from '../i18n'
import { resLocale, resTz } from '../state'

const props = defineProps<{ game: Game; index: number }>()

// Image fallback: on error the img is removed and the gradient + serif
// title underneath shows (same behaviour as the mockup's onerror).
const imgFailed = ref(false)
const showImg = computed(() => !!props.game.img && !imgFailed.value)

const nowMs = computed(() => settings.now || Date.now())
const urgent = computed(() => isUrgent(props.game, nowMs.value))
const platLabel = computed(() => platformLabel(props.game, langKey.value))
const typeText = computed(() => typeLabel(props.game, S.value))
const desc = computed(() => gameDesc(props.game, langKey.value))
const tags = computed(() => gameTags(props.game, langKey.value))
const claimText = computed(() => gameClaim(props.game, langKey.value))
// Weekend rows read "免费试玩", keep rows read "免费" (mockup).
const nowText = computed(() => (props.game.type === 'weekend' ? freeTrial(langKey.value) : S.value.free))
const deadlineText = computed(() => fmtDeadline(props.game, resLocale.value, resTz.value, S.value))
const countdownText = computed(() => {
  if (!props.game.deadline) return S.value.firstCome
  if (!settings.now) return '' // old page rendered the span empty until tick()
  return fmtCountdown(new Date(props.game.deadline).getTime() - settings.now, S.value)
})
</script>
