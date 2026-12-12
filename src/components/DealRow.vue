<template>
  <article class="entry deal" :data-deal-id="deal.id">
    <div class="no">{{ String(index).padStart(2, '0') }}</div>
    <div class="cover" :class="coverClass(String(deal.id))">
      <div class="big">{{ deal.name }}</div>
      <img v-if="showImg" :src="deal.img" :alt="deal.name" loading="lazy" @error="imgFailed = true" />
    </div>
    <div class="emain">
      <h3>{{ deal.name }}</h3>
      <div class="eplat">{{ tagText }}</div>
    </div>
    <div class="emeta">
      <div class="deal-badge num">-{{ deal.discount }}%</div>
      <div class="eprice"><s class="num">{{ money(deal.originalPrice, deal.currency) }}</s><b class="num">{{ money(deal.price, deal.currency) }}</b></div>
      <div class="deal-save">{{ saveText }}</div>
      <a class="claim" :href="deal.claim" target="_blank" rel="noopener">{{ ctaText }}</a>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Deal } from '../data/types'
import { langKey, money } from '../state'
import { coverClass } from '../lib/format'
import { dealTag, dealCta, dealSave } from '../i18n'

const props = defineProps<{ deal: Deal; index: number }>()

// Same cover fallback as GameRow: gradient + serif title underneath,
// Steam CDN capsule on top; on error the img drops out.
const imgFailed = ref(false)
const showImg = computed(() => !!props.deal.img && !imgFailed.value)

const tagText = computed(() => dealTag(langKey.value))
const ctaText = computed(() => dealCta(langKey.value))
const saveText = computed(() =>
  dealSave(langKey.value, money(props.deal.originalPrice - props.deal.price, props.deal.currency)))
</script>
