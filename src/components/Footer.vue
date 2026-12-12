<template>
  <footer>
    <span>{{ footNoteText }}</span><br />
    <span>{{ S.footSrc }}</span>
    <a href="https://mobilegamesguide.com/free-games-and-giveaways-december/" target="_blank" rel="noopener">Free Games December 2026 汇总</a> ·
    <a href="https://www.swet.ch/en/" target="_blank" rel="noopener">Swetch 免费雷达（12月4日 23:49 检查）</a> ·
    <a href="https://www.gamerscout.io/giveaways" target="_blank" rel="noopener">GamerScout Giveaways（12月5日 feed）</a> ·
    <a href="https://gamerant.com/pc-gog-free-game-promos-december-overclocked/" target="_blank" rel="noopener">GameRant · GOG 赠送报道</a> ·
    <a href="https://drophunter.app/free-games" target="_blank" rel="noopener">DropHunter 本周免费清单</a> ·
    <a href="https://evoseedbox.com/freegameloot/" target="_blank" rel="noopener">FreeGameLoot（12月4日 23:15 UTC 更新）</a>
    <br /><a href="/rss.xml" class="rss-link" target="_blank" rel="noopener"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4.44v2.83c7.03 0 12.73 5.7 12.73 12.73h2.83c0-8.59-6.97-15.56-15.56-15.56zm0 5.66v2.83c3.9 0 7.07 3.17 7.07 7.07h2.83c0-5.47-4.43-9.9-9.9-9.9zM6.18 15.64a2.18 2.18 0 1 0 0 4.36 2.18 2.18 0 0 0 0-4.36z"/></svg><span>{{ S.rssSub }}</span></a>
  </footer>
</template>

<script setup lang="ts">
import { S, footNoteText } from '../state'
</script>
