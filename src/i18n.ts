// STR ported from the old page, minus everything that is now computed
// from data (see the builders at the bottom):
//   - heroTitle        -> heroTitle(count)
//   - statUrgent       -> statUrgent(name, platform)
//   - featDesc/featMeta/featCta -> featDesc(feat), featMeta(platform), featCta(platform)
//   - fxNote           -> fxNote(fxDate)          (date comes from live FX / fallback)
//   - footNote         -> footNote(snapshotDate)  (date comes from SNAPSHOT)
//   - come1T/come1D/come2T/come2D/come3T/come3D -> site-data.json `coming[]`
//   - exp1D/exp2D/exp3D                          -> site-data.json `expired[]`
// Every remaining string below is copied verbatim from the old STR.
export type LangKey = 'zh' | 'en' | 'ja'

export interface Str {
  langLabel: string
  tzLabel: string
  optAuto: string
  optAutoTz: string
  updatedNote: string
  checkedAt: (d: string) => string
  heroLede: string
  statKeep: string
  statTotal: string
  statWeekend: string
  featTag: string
  typeKeep: string
  typeWeekend: string
  typePrime: string
  free: string
  cdEnds: string
  cdD: string
  cdH: string
  cdM: string
  cdS: string
  carPrev: string
  carNext: string
  carPause: string
  carPlay: string
  carDot: (n: number, name: string) => string
  featSave: (p: string, d: string) => string
  chipAll: string
  chipWeekend: string
  searchPh: string
  sortEnding: string
  sortPrice: string
  keepHead: string
  keepNote: string
  keepEmpty: string
  wkHead: string
  wkNote: string
  wkEmpty: string
  comingHead: string
  comingNote: string
  badgeSoon: string
  badgeTeaser: string
  expHead: string
  expNote: string
  ended: string
  rssSub: string
  footSrc: string
  today: string
  tomorrow: string
  endsAt: (day: string, time: string) => string
  playUntil: (day: string, time: string) => string
  noEnd: string
  firstCome: string
  endedCd: string
  cdLeft: (d: number, h: number, m: number, s: number) => string
}

export const STR: Record<LangKey, Str> = {
  zh: {
    langLabel: '语言', tzLabel: '时区', optAuto: '跟随浏览器', optAutoTz: '跟随浏览器',
    updatedNote: '今天这批已经更新完了',
    checkedAt: (d) => '数据核对：' + d + ' · 每天早上更新一遍',
    heroLede: 'Epic、Steam、Amazon Prime Gaming 三家挨个看了一遍，都在这儿了。能永久入库的和周末试玩的分开放——后者到期就收回，别当成自己的。',
    statKeep: '款能永久留下', statTotal: '这几款原价加起来', statWeekend: '款只是周末试玩',
    featTag: '本周主打', typeKeep: '永久保留', typeWeekend: '免费周末', typePrime: '需 Amazon Prime 会员',
    free: '免费', cdEnds: '领取截止', cdD: '天', cdH: '时', cdM: '分', cdS: '秒', carPrev: '上一款', carNext: '下一款', carPause: '暂停轮播', carPlay: '继续轮播', carDot: (n, name) => '第 ' + n + ' 张 · ' + name,
    featSave: (p, d) => '省 ' + p + ' · ' + d + ' 截止',
    chipAll: '全部', chipWeekend: '免费周末',
    searchPh: '搜游戏名，如 Fallout…',
    sortEnding: '先看快截止的', sortPrice: '原价从高到低',
    keepHead: '领了就永久保留', keepNote: '截止前领到手，以后想玩随时下',
    keepEmpty: '这个筛选下没有能永久留下的，换个平台看看。',
    wkHead: 'Steam 免费周末', wkNote: '免费玩几天，到期收回，不进库',
    wkEmpty: '这个筛选下没有免费周末的。',
    comingHead: '接下来', comingNote: '已经官宣、还没开领的',
    badgeSoon: '待揭晓', badgeTeaser: '预告',
    expHead: '刚刚过期', expNote: '没了，等下次吧', ended: '已结束',
    rssSub: 'RSS 订阅',
    footSrc: '数据来源：',
    today: '今天', tomorrow: '明天',
    endsAt: (day, time) => day + ' ' + time + ' 截止',
    playUntil: (day, time) => '试玩至 ' + day + ' ' + time,
    noEnd: '没公布结束时间', firstCome: '先领先得', endedCd: '已截止',
    cdLeft: (d, h, m, s) => {
      if (d > 0) return '剩 ' + d + '天 ' + h + '时'
      if (h > 0) return '剩 ' + h + '时 ' + m + '分'
      return '剩 ' + m + '分 ' + s + '秒'
    },
  },
  en: {
    langLabel: 'Language', tzLabel: 'Time zone', optAuto: 'Browser default', optAutoTz: 'Browser default',
    updatedNote: "Today's list is up to date",
    checkedAt: (d) => 'Prices & dates checked ' + d + ' · refreshed every morning',
    heroLede: 'Epic, Steam and Amazon Prime Gaming, all checked and in one place. The ones you keep forever are listed separately from the free-weekend trials — those get taken back when the weekend ends.',
    statKeep: 'games you keep forever', statTotal: 'combined original price', statWeekend: 'free-weekend trials',
    featTag: 'Pick of the week', typeKeep: 'Keep forever', typeWeekend: 'Free weekend', typePrime: 'Prime members',
    free: 'Free', cdEnds: 'Claim before', cdD: 'd', cdH: 'h', cdM: 'm', cdS: 's', carPrev: 'Previous', carNext: 'Next', carPause: 'Pause slideshow', carPlay: 'Resume slideshow', carDot: (n, name) => 'Slide ' + n + ' · ' + name,
    featSave: (p, d) => 'Save ' + p + ' · ends ' + d,
    chipAll: 'All', chipWeekend: 'Free weekend',
    searchPh: 'Search games, e.g. Fallout…',
    sortEnding: 'Ending soonest', sortPrice: 'Price: high to low',
    keepHead: 'Claim it, keep it', keepNote: 'Claim before the deadline, play whenever',
    keepEmpty: 'Nothing to keep forever under this filter — try another platform.',
    wkHead: 'Steam free weekend', wkNote: 'Free for a few days, then it goes back — not added to your library',
    wkEmpty: 'No free-weekend games under this filter.',
    comingHead: 'Coming up', comingNote: 'Announced, not claimable yet',
    badgeSoon: 'TBA', badgeTeaser: 'Teaser',
    expHead: 'Just expired', expNote: 'Gone — wait for the next round', ended: 'Ended',
    rssSub: 'Subscribe via RSS',
    footSrc: 'Sources:',
    today: 'Today', tomorrow: 'Tomorrow',
    endsAt: (day, time) => 'Ends ' + day + ' ' + time,
    playUntil: (day, time) => 'Play until ' + day + ' ' + time,
    noEnd: 'No end date announced', firstCome: 'While it lasts', endedCd: 'Ended',
    cdLeft: (d, h, m, s) => {
      if (d > 0) return d + 'd ' + h + 'h left'
      if (h > 0) return h + 'h ' + m + 'm left'
      return m + 'm ' + s + 's left'
    },
  },
  ja: {
    langLabel: '言語', tzLabel: 'タイムゾーン', optAuto: 'ブラウザに従う', optAutoTz: 'ブラウザに従う',
    updatedNote: '本日分は更新済みです',
    checkedAt: (d) => '価格と日時は ' + d + ' に確認 · 毎朝更新',
    heroLede: 'Epic、Steam、Amazon Prime Gaming の3ストアをまとめて確認しました。永久に手元に残るものと、週末だけ遊べるものは分けて載せています。後者は期間が終わると遊べなくなります。',
    statKeep: '本が永久にもらえる', statTotal: '定価の合計', statWeekend: '本は週末無料プレイ',
    featTag: '今週のおすすめ', typeKeep: '永久保持', typeWeekend: '無料週末', typePrime: 'Prime会員向け',
    free: '無料', cdEnds: '受け取り締切', cdD: '日', cdH: '時', cdM: '分', cdS: '秒', carPrev: '前へ', carNext: '次へ', carPause: 'スライドショーを一時停止', carPlay: 'スライドショーを再開', carDot: (n, name) => n + '枚目 · ' + name,
    featSave: (p, d) => p + ' お得 · ' + d + ' まで',
    chipAll: 'すべて', chipWeekend: '無料週末',
    searchPh: 'ゲーム名で検索（例：Fallout）…',
    sortEnding: '締切が近い順', sortPrice: '定価が高い順',
    keepHead: 'もらえばずっと自分のもの', keepNote: '締切までに受け取れば、あとは好きなときに遊べます',
    keepEmpty: 'この絞り込みでは永久保持のゲームがありません。別のストアを見てみてください。',
    wkHead: 'Steam 無料週末', wkNote: '数日間だけ無料。期間が終わると遊べなくなり、ライブラリにも残りません',
    wkEmpty: 'この絞り込みでは無料週末のゲームがありません。',
    comingHead: 'これから', comingNote: '発表済み・まだ受け取れません',
    badgeSoon: '発表待ち', badgeTeaser: '予告',
    expHead: '終了したばかり', expNote: '終わりました。次回を待ちましょう', ended: '終了',
    rssSub: 'RSS で購読',
    footSrc: 'データ出典：',
    today: '今日', tomorrow: '明日',
    endsAt: (day, time) => day + ' ' + time + ' まで',
    playUntil: (day, time) => day + ' ' + time + ' までプレイ可',
    noEnd: '終了日時は未発表', firstCome: 'なくなり次第終了', endedCd: '終了',
    cdLeft: (d, h, m, s) => {
      if (d > 0) return '残り ' + d + '日 ' + h + '時間'
      if (h > 0) return '残り ' + h + '時間 ' + m + '分'
      return '残り ' + m + '分 ' + s + '秒'
    },
  },
}

// ---- Builders for the strings the old page hardcoded ---------------------
// These were STR keys / HTML literals in the old page; they are computed
// from live data now, so a data change can never leave a stale label.

export function heroTitle(lang: LangKey, total: number): string {
  // Night Edition masthead: line 1 + giant lime number + line 2.
  if (lang === 'zh') return `<span class="l1">今天免费领</span><span class="bignum num">${total}</span> <span class="l2">款游戏</span>`
  if (lang === 'ja') return `<span class="l1">今日無料でもらえる</span><span class="bignum num">${total}</span> <span class="l2">本</span>`
  return `<span class="l1">Free to claim today</span><span class="bignum num">${total}</span> <span class="l2">games</span>`
}

/** Night Edition masthead labels. Builders (not STR keys) so the
 *  i18n parity check against the old page is unaffected. */
export function editionTag(lang: LangKey): string {
  if (lang === 'en') return 'NIGHT EDITION'
  return '夜刊 · NIGHT EDITION'
}

export function mastheadKicker(lang: LangKey): string {
  if (lang === 'zh') return 'Epic · Steam · Amazon Prime Gaming — 官方免费，每日一期'
  if (lang === 'ja') return 'Epic · Steam · Amazon Prime Gaming — 公式無料ゲーム、毎日更新'
  return 'Epic · Steam · Amazon Prime Gaming — official free games, daily'
}

/** Chapter head count, as the mockup renders it: "11 GAMES" / "1 GAME". */
export function chapterCount(n: number): string {
  return n === 1 ? '1 GAME' : `${n} GAMES`
}

/** Countdown cell unit labels, bilingual like the mockup ("天 DAYS"). */
export function cdUnitLabel(lang: LangKey, unit: 'd' | 'h' | 'm' | 's'): string {
  const zh = { d: '天 DAYS', h: '时 HRS', m: '分 MIN', s: '秒 SEC' }
  const en = { d: 'DAYS', h: 'HRS', m: 'MIN', s: 'SEC' }
  const ja = { d: '日 DAYS', h: '時 HRS', m: '分 MIN', s: '秒 SEC' }
  return (lang === 'zh' ? zh : lang === 'ja' ? ja : en)[unit]
}

/** Weekend rows show "免费试玩" (not the generic "免费") for the price. */
export function freeTrial(lang: LangKey): string {
  if (lang === 'ja') return '無料トライアル'
  if (lang === 'en') return 'Free trial'
  return '免费试玩'
}

/** Steam daily deals chapter (2026-12-12). Builders, not STR keys,
 *  same as the other Night Edition strings. */
export function dealsHead(lang: LangKey): string {
  if (lang === 'ja') return 'Steam デイリーセール'
  if (lang === 'en') return 'Steam daily deals'
  return 'Steam 每日特价'
}

export function dealsNote(lang: LangKey): string {
  if (lang === 'ja') return '割引率の高い順に12本。価格はストア表示が正です'
  if (lang === 'en') return 'The 12 deepest discounts today — the store price wins'
  return '折扣最深的 12 款，价格以商店为准'
}

export function dealTag(lang: LangKey): string {
  if (lang === 'ja') return 'Steam · セール中'
  if (lang === 'en') return 'Steam · On sale'
  return 'Steam · 特价中'
}

export function dealCta(lang: LangKey): string {
  if (lang === 'ja') return 'Steam で見る →'
  if (lang === 'en') return 'View on Steam →'
  return '去 Steam 看 →'
}

export function dealSave(lang: LangKey, amount: string): string {
  if (lang === 'ja') return amount + ' お得'
  if (lang === 'en') return 'Save ' + amount
  return '省 ' + amount
}

export function statUrgentLabel(lang: LangKey, name: string, platform: string, platformEn?: string | null): string {
  if (lang === 'zh') return `最先截止 · ${name}（${platform}）`
  if (lang === 'ja') return `一番早い締切 · ${name}（${platform}）`
  return `Ends first · ${name} (${platformEn || platform})`
}

/** Featured slide description: zh uses FEAT.desc, en/ja use FEAT.descEn
 *  (which for the current featured game is just its name — same as the
 *  old STR featDesc values). */
export function featDesc(lang: LangKey, desc: string, descEn: string): string {
  return lang === 'zh' ? desc : descEn
}

/** Featured slide meta line / CTA. Formulas copied from the old updater's
 *  patch_html (feat_changed branch), which generated these per platform. */
export function featMeta(lang: LangKey, platform: string, platformEn?: string | null): string {
  const p = lang === 'en' ? platformEn || platform : platform
  if (lang === 'zh') return `领法：登录 ${p} → 打开游戏页 → 点「获取」，0 元下单就入库了。`
  if (lang === 'ja') return `受け取り方：${p} にログイン → ゲームページを開く → 「入手」で 0 円購入すればライブラリに入ります。`
  return `How: sign in to ${p} → open the game page → hit “Get” and check out at $0. It's yours.`
}

export function featCta(lang: LangKey, platform: string, platformEn?: string | null): string {
  const p = lang === 'en' ? platformEn || platform : platform
  if (lang === 'zh') return `去 ${p} 领 →`
  if (lang === 'ja') return `${p} で受け取る →`
  return `Claim on ${p} →`
}

/** FX note. Mirrors the old fxNoteText(): zh keeps the ISO date as-is,
 *  ja renders 年月日, en renders "Dec 5, 2026". */
export function fxNote(lang: LangKey, fxDate: string): string {
  let disp = fxDate
  try {
    if (lang === 'ja') {
      const p = fxDate.split('-')
      disp = p[0] + '年' + (+p[1]) + '月' + (+p[2]) + '日'
    } else if (lang === 'en') {
      disp = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(fxDate + 'T12:00:00'))
    }
  } catch { disp = fxDate }
  if (lang === 'zh') return '价格按 ' + disp + ' 的参考汇率换算，图个大概，结账以商店为准'
  if (lang === 'ja') return '価格は ' + disp + '時点の参考レートで換算した目安です。実際の価格は各ストアでご確認ください'
  return 'Prices converted at ' + disp + ' reference rates — ballpark only, the store\'s price wins'
}

/** Footer check-date note. `snapshotIso` is the snapshot timestamp; the
 *  date is rendered in Asia/Shanghai (the old updater formatted it from
 *  its +08:00 run time, independent of the visitor's time zone).
 *  zh/ja: YYYY年M月D日, en: Dec 11, 2026. */
export function footNote(lang: LangKey, snapshotIso: string): string {
  const d = new Date(snapshotIso)
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d)
  const o: Record<string, string> = {}
  parts.forEach((x) => { o[x.type] = x.value })
  const ymd = `${o.year}年${+o.month}月${+o.day}日`
  if (lang === 'zh') return `价格和截止时间是 ${ymd}一个个核对过的，之后有变动以各家商店页面为准。领取都在官方商店完成，这儿不存游戏文件。`
  if (lang === 'ja') return `価格と締切は ${ymd}に1本ずつ確認したものです。変更があれば各ストアの表示が正です。受け取りはすべて公式ストアで行い、ここではゲームファイルを配布していません。`
  const en = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', month: 'short', day: 'numeric', year: 'numeric' }).format(d)
  return `Prices and deadlines were checked one by one on ${en}; if anything changes, the store page is the source of truth. Claiming happens on the official stores — no game files are hosted here.`
}

/** Appearance control + a11y labels (2026-12-12 review fixes). Builders,
 *  not STR keys, so the i18n parity check against the old page still
 *  compares exactly the old 70 keys per locale. The old page had no
 *  appearance switch and hardcoded Chinese aria-labels, so these are
 *  new strings by definition. */
export function themeLabel(lang: LangKey): string {
  if (lang === 'zh') return '外观'
  if (lang === 'ja') return '外観'
  return 'Appearance'
}

export function themeOption(lang: LangKey, mode: 'auto' | 'light' | 'dark'): string {
  const zh = { auto: '跟随系统', light: '浅色', dark: '深色' }
  const ja = { auto: 'システムに合わせる', light: 'ライト', dark: 'ダーク' }
  const en = { auto: 'Auto', light: 'Light', dark: 'Dark' }
  return (lang === 'zh' ? zh : lang === 'ja' ? ja : en)[mode]
}

export function chipsLabel(lang: LangKey): string {
  if (lang === 'zh') return '按平台筛选'
  if (lang === 'ja') return 'プラットフォームで絞り込む'
  return 'Filter by platform'
}

export function searchLabel(lang: LangKey): string {
  if (lang === 'zh') return '搜索游戏'
  if (lang === 'ja') return 'ゲームを検索'
  return 'Search games'
}

export function sortLabel(lang: LangKey): string {
  if (lang === 'zh') return '排序'
  if (lang === 'ja') return '並び替え'
  return 'Sort'
}

export function carouselLabel(lang: LangKey): string {
  if (lang === 'zh') return '本周主打'
  if (lang === 'ja') return '今週の注目'
  return "This week's featured"
}

export function dotsLabel(lang: LangKey): string {
  if (lang === 'zh') return '选择主打游戏'
  if (lang === 'ja') return '注目ゲームを選択'
  return 'Choose a featured game'
}

export function coverAlt(lang: LangKey, name: string): string {
  if (lang === 'zh') return name + ' 封面'
  if (lang === 'ja') return name + ' カバー'
  return name + ' cover'
}

export function skipLabel(lang: LangKey): string {
  if (lang === 'zh') return '跳到主要内容'
  if (lang === 'ja') return 'メインコンテンツへスキップ'
  return 'Skip to main content'
}
