<template>
  <header class="topbar">
    <div class="topbar-in">
      <a class="brand" href="#">壹游<em>.</em><small>1e.lol</small></a>
      <span class="edition">{{ editionTagText }}</span>
      <span class="dateline"><b id="todayLine">{{ todayLineText }}</b> · <span id="updatedNote">{{ S.updatedNote }}</span></span>
      <span class="setbar">
        <select id="themeSel" :aria-label="themeLabelText" :value="settings.theme" @change="onTheme">
          <option value="auto">{{ themeOptionText('auto') }}</option>
          <option value="light">{{ themeOptionText('light') }}</option>
          <option value="dark">{{ themeOptionText('dark') }}</option>
        </select>
        <select id="localeSel" :aria-label="S.langLabel" :value="settings.localeSel" @change="onLocale">
          <option value="auto">{{ S.optAuto }}</option>
          <option value="zh-CN">简体中文</option>
          <option value="en-US">English</option>
          <option value="ja-JP">日本語</option>
        </select>
        <select id="tzSel" :aria-label="S.tzLabel" :value="settings.tzSel" @change="onTz">
          <option value="auto">{{ autoTzLabel }}</option>
          <option v-for="z in tzOptions" :key="z" :value="z">{{ z.replace(/_/g, ' ') }}</option>
        </select>
      </span>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { S, settings, langKey, todayLineText, editionTagText, setLocale, setTz, setTheme, TZ_LIST } from '../state'
import { themeLabel, themeOption } from '../i18n'

// The visitor's own time zone, prepended to the list when it is not one
// of the 12 built-ins (mirrors the old page's tz-select IIFE). Filled in
// onMounted only, so the SSG prerender stays deterministic and hydration
// does not see a different option list.
const browserTz = ref('')

onMounted(() => {
  try { browserTz.value = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch { browserTz.value = '' }
})

const tzOptions = computed((): string[] => {
  const list = TZ_LIST.slice()
  const cur = browserTz.value
  if (cur && list.indexOf(cur) === -1) list.unshift(cur)
  if (settings.tzSel !== 'auto' && list.indexOf(settings.tzSel) === -1) list.unshift(settings.tzSel)
  return list
})

const autoTzLabel = computed(() => {
  const cur = browserTz.value
  return S.value.optAutoTz + (cur ? ' · ' + cur.replace(/_/g, ' ') : '')
})

const themeLabelText = computed(() => themeLabel(langKey.value))
function themeOptionText(mode: 'auto' | 'light' | 'dark'): string {
  return themeOption(langKey.value, mode)
}

function onTheme(e: Event): void {
  setTheme((e.target as HTMLSelectElement).value)
}
function onLocale(e: Event): void {
  setLocale((e.target as HTMLSelectElement).value)
}
function onTz(e: Event): void {
  setTz((e.target as HTMLSelectElement).value)
}
</script>
