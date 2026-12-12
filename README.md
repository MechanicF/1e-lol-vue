# 壹游 1e.lol — Vue 3 重构 + Night Edition 界面

Vue 3 + Vite + SSG（`vite-ssg`）重写。2026-12-12 起界面为 **Night Edition 夜刊**（见下 "Night Edition 界面重构" 一节）；此前是 1:1 还原旧版单文件静态页，旧 CSS 保存在 `src/assets/main-legacy.css`。

旧版备份在 `src-backup/`（**不要动**：`index.html`、`update.py`、`rss-sitemap-robots.txt`、`server-info.txt`）。

## 布局

```
index.html                  # <head> 与旧站逐字相同（meta/OG/Umami/字体/favicon），无 JSON-LD（构建时注入）
vite.config.ts              # Vite 5 + @vitejs/plugin-vue
src/
  main.ts                   # ViteSSG 入口，单路由 '/'
  App.vue                   # 顶栏 + hero + urgency + 工具栏 + 两个列表 + 接下来/刚刚过期 + 页脚
  components/
    TopBar.vue              # 品牌、今日、语言/时区选择
    HeroCarousel.vue        # 倒计时轮播（6s 自动、上一张/下一张/圆点/暂停、悬停+键盘暂停、减弱动效）
    GameRow.vue             # 一行游戏卡片（封面、徽标、倒计时、换算价、领取按钮）
    DealRow.vue             # Steam 每日特价行（折扣徽标、原价划线、现价）
    ComingExpired.vue       # “接下来” + “刚刚过期”
    Footer.vue              # 页脚（来源链接 + RSS）
  data/
    site-data.json          # 唯一数据源：snapshot、fxFallbackDate、perUsd、games[]、deals[]、featured、feat、coming[]、expired[]
    types.ts                # 数据契约
  i18n.ts                   # STR（zh/en/ja），只剩静态文案；凡是以前写死的东西都改成了 builder
  state.ts                  # 响应式共享状态：locale/tz、实时汇率、tick 时钟、筛选/排序、全部派生值
  lib/
    format.ts               # 金额/日期/倒计时等纯函数（旧页内联 JS 的 1:1 移植）
    fx.ts                   # 每日汇率：frankfurter → jsdelivr → er-api，localStorage 按天缓存
  assets/main.css           # Night Edition 夜刊样式；旧版见 main-legacy.css
public/
  rss.xml  sitemap.xml  robots.txt  og-image.jpg   # 构建时原样拷进 dist/
scripts/
  postbuild.mjs             # 构建后往 dist/index.html 注入 JSON-LD + <noscript>（旧 patch_seo 的接班人）
  verify-dist.mjs           # dist 校验（`npm run verify`）
  check-i18n.mjs            # i18n 对照校验（`npm run check-i18n`）
  update.py                 # 新版更新器（见下）
verify-shots/               # 构建验证截图（桌面 + 移动，本地 headless 渲染）
```

## 数据流

```
Epic / Steam / Prime API
        │  scripts/update.py（cron，每 30 分钟）
        ▼
src/data/site-data.json  +  public/rss.xml
        │  npm run build（vite-ssg 预渲染 + postbuild 注入 SEO）
        ▼
dist/  →  同步到 /root/games-static-dist（games-static 容器整目录挂载）
```

关键点：**以前写死在 HTML/STR 里的东西，现在全部由数据算出来**——hero 数量、永久/周末计数、原价总和、最先截止的游戏名+倒计时、页脚核对日期、汇率备注日期、精选文案（`featDesc/featMeta/featCta` 按平台生成）、接下来/刚刚过期行。改数据不再需要改代码。

预渲染是 zh-CN / Asia/Shanghai 默认（和旧页的中文 fallback 一致）；浏览器挂载后按 `localStorage`（`fg.locale`/`fg.tz`，键名不变）+ 浏览器语言/时区重渲染。倒计时、汇率拉取、轮播定时器只在客户端跑，SSR 输出是确定的。

## 更新器（scripts/update.py）

旧 `update.py` 的复制 + 改写。**合并逻辑（`merge`、Epic/Steam/Prime 抓取、Picloom 封面、接下来对账、过期轮换、FX）逐字保留**，变的只有输入输出：

| 旧版 | 新版 |
|---|---|
| 读 `/root/games-static/index.html` + `rss.xml` | 读 `src/data/site-data.json` + `public/rss.xml` |
| `patch_html` 定向替换 GAMES/FEATURED 字面量、hero 数、urgency 数、statUrgent、tick 日期、页脚日期、STR | `build_site_data()` 组装新 dict；上述各项渲染时算出，无需 patch |
| `emit_json_ld` / `emit_noscript` / `patch_seo` | 删掉，`scripts/postbuild.mjs` 在构建时从同一份数据生成 |
| FX 改写 `PER_USD`/`TO_USD` 字面量 | `fetch_fx_rates` / `apply_fx_rates` 写 `perUsd` + `fxFallbackDate` |
| `upload_file` 逐文件写 `/root/games-static/`（单文件 bind mount） | 写 `site-data.json` + `rss.xml` → `npm run build` → `sync_dist()` 整个 `dist/` 同步到 `DEPLOY_DIR`（默认 `/root/games-static-dist`，可用 `GAMES_DEPLOY_DIR` 覆盖） |
| `node --check` 校验内联 script | 重解析 `site-data.json` + RSS XML 良构 + `check_dist()` 验构建产物 JSON-LD/noscript 数量 |
| 探针数硬编码期望 20 | 只和部署前基线比，变了就警告（探针现在是 13 台，旧的 20 已过期） |

用法和旧版一样（`--dry-run`、`--force`、`--now ISO`），新增：

- `--bootstrap-from-html OLD_INDEX.HTML OLD_RSS.XML`：一次性迁移，从旧格式页面解析出 `site-data.json`（`parse live` 那节函数就是为它留的）。已验证：对当前线上页跑 bootstrap，产出的 `site-data.json` 与项目里这份**逐字节相同**（连 sha 都一样）。
- `--data` / `--rss`：覆盖数据文件路径（测试用）。
- `--no-build`：只写数据 + RSS，不构建不部署。

换 hash 算法注意：`state.json` 的 `hash` 现在覆盖 games/featured/feat/coming/expired/perUsd/fxFallbackDate（旧的只覆盖前三项）。第一次跑新版时 hash 一定对不上，会触发一次全量重建 + 部署，之后就正常了——这是预期的自愈，不是故障。

`state.json`、`update.log`、`picloom_token.txt`（0600）、`proxy.conf` 都放在 `scripts/` 旁边，**不在仓库里**；部署时从服务器原位置拷过来。不要把任何 token 写进项目。

### 采集器修补（2026-12-12，本地已验证，未部署）

审计发现的 5 个问题 + 1 个潜伏 bug，全部修在 `scripts/update.py`（备份 `scripts/update.py.bak-20261212-collector-fixes`）：

1. **精选原价 0**：新增 `resolve_epic_price()`——Epic API 的神秘游戏占位元素 `originalPrice` 就是 0，旧代码照抄导致精选卡显示“省 ¥0.00”。0/None 价格改走 Steam 商店价兜底（先精确标题、再剥掉 Deluxe/Standard 等后缀重试），再不行保留上一次的非零价，绝不写 0。Epic 确认循环、新游戏添加、精选同步三处都走它。
2. **精选 4 小时换 8 次**：新增 `promote_epic_featured()`——有 Epic 当前免费游戏时直接推它当精选，哪怕暂时没封面（轮播/卡片有大字封面兜底）；只有 Epic 无当前免费游戏且精选已过期时，才退回“最快截止的 keep 游戏”。另修了轮换的另一半：Epic/Prime/Steam 三路添加循环都跳过当前精选名的游戏（Epic 本来就有，Prime/Steam 是新加的），被推上去的游戏不再下一轮被 feed 当新游戏加回来。
3. **汇率 fallback 卡在 12-10**：`fetch_fx_rates` 接受部分汇率——核心币种（EUR/CNY/JPY/GBP）齐了就收，缺的币种保留旧值（`apply_fx_rates` 合并，不再全量重建）；删掉了 `api_date == cur → return None` 的短路（日期相同但汇率变了也收；比 bundled 日期旧的源才跳过）；服务端补了 er-api 作第三源，与客户端 `src/lib/fx.ts` 的顺序一致。
4. **封面失败永不重试**：每轮对已有、无封面的 kept 游戏重试一次 `set_cover()`（按截止排序，上限 5 次/轮，本轮新加的不重复试）；`resolve_cover()` 所有失败路径都打带原因的 warning（以前是静默 `return None`，2026-12-11 早上所有新游戏封面 n/a，日志里一条原因都没有）。
5. **WarBreeds 货币 $ 应为 €**：Prime 确认循环现在允许 feed 刷新已存在游戏的价格与货币；价格变动超 25% 时记一条 LARGE change 日志（feed 价只是 hint 的谨慎保留为日志而非拒绝）。
6. **潜伏 bug（修补时发现）**：`fetch_steam_app()` 拿 int appid 查 appdetails JSON（键是字符串）会静默 KeyError 返回 None——`steam_search_appid` 返回的正是 int，两个函数以前从没组合过；现在开头 `str(appid)`。没有它，修补 1 的 Steam 兜底在实盘上是跑不通的（本地干跑实测抓到的）。

验证（本地，`/tmp/test_collector_fixes.py`，27 项全过；另有实盘干跑）：(a) Epic 价 0 → Steam 价 €29.99，Steam 找不到则保留旧价；(b) 无封面的 Epic 当前游戏直接当选精选；(c) 被推的 Prime 游戏两轮 merge 不抖动，换精选后才正常回列表；(d) 缺 TWD 的 frankfurter 被接受、TWD 保留旧值、无警告刷屏，日期相同但汇率变了也收，过期源跳到下一源；(e) 无封面 kept 游戏每轮重试、本轮新加的不重复试；(f) `resolve_cover` 失败带原因。`--dry-run --now 2026-12-11T09:35:01+08:00` 对本地数据只产生预期变化：WarBreeds $→€、精选 0/$→€29.99、FX 2026-12-10→2026-12-11（TWD 保留）；`--bootstrap-from-html` 复现同一份数据（同一 sha）。`npm run verify` 仍全过。

部署时注意：因为精选价和 WarBreeds 货币会变，新版第一次跑会触发一次全量重建 + 部署（hash 变了），是预期的。

## 构建与验证（本地已跑过）

```bash
npm install
npm run build     # vite-ssg build && node scripts/postbuild.mjs
npm run verify    # scripts/verify-dist.mjs
npm run check-i18n
```

Node：本机 v24.22.1；HostSailor 是 v20.20.2。依赖的 engines 要求：vite `^18 || >=20`、vite-ssg `>=14`、其余无限制——Node 20 兼容。

验证结果（2026-12-11，全部通过）：

- `npm run build` 成功；`dist/index.html` 29 KiB，已含渲染好的 12 款游戏（不是空壳 SPA）。
- `npm run verify`：21/21 PASS——12 个游戏名、JSON-LD 12 项（精选第一、position 1–12）、noscript 12 条、无 `var GAMES`、hero 数 12、永久 11 / 周末 1、原价总和、soonest 标签、接下来/过期行、rss.xml 12 项、assets 齐全。
- `npm run check-i18n`：PASS——旧 STR 每语言 70 个键逐字对照，16 个有意删除的键（heroTitle、statUrgent、featDesc/featMeta/featCta、fxNote、footNote、come1–3T/D、exp1–3D）全部改为数据计算。
- 可见文本逐项对照：60 个中文字符串全部在 dist 里；keep 列表按截止升序、周末只有 Palworld、轮播为精选 + 4 款最快截止的 keep 游戏，和旧逻辑一致。
- 新版更新器 `--dry-run`（`--now` 冻在快照时刻）：合并后产出的 `site-data.json` 与当前数据**完全相同**，RSS 也相同；用已灌入的 state hash 再跑一次报 `changed no`，变化检测正常。
- Headless 截图（桌面 1280 + 移动 390，见 `verify-shots/`）：布局、配色、排版与旧站一致； hydration 后语言/时区按浏览器走（截图环境是 en-US/UTC，所以显示英文——这是旧站也一样的行为）。截图里封面显示为文字兜底，是因为截图用的 headless shell 走代理时 `img.1e.lol` 报 `ERR_TUNNEL_CONNECTION_FAILED`（curl 直连是 200）；`@error` 兜底按设计工作，旧站同环境下也一样。

已知的旧文件“假差异”（不是回归，是 Vue 修掉的旧 bug / 旧文件里的过期字面量）：

- 旧 HTML 里 `statTotal` 硬编码 `$70.93` 是过期值；旧页自己的 JS 在运行时算出来是 **$260.89**（中文默认 ¥1,740.15）。Vue 显示的是 JS 那个正确值。
- 旧 HTML 的 `checkedLine` 写 `2026年12月11日 09:35`、`todayLine` 写 `2026年12月11日 星期五`、`fxNote` 写 `2026-12-05`，都是静态 fallback；旧 JS 运行时实际渲染 `12月11日 09:35`、`2026年12月11日星期五`、`2026-12-10`。Vue 与运行时一致。
- `featDesc` 英文/日文就是精选游戏名本身（旧 STR 就这样），Vue 从 `feat.descEn` 取，保持一致。

## Night Edition 界面重构（2026-12-12，已本地验证，未部署）

Simon 选了设计稿 C（`designs/C.html`，夜刊 Night Edition），按稿实现进 Vue 应用。线上仍是旧版界面，部署见下。

- **视觉**：全站固定深色 `#0a0b0d`，旧的跟随系统浅/深没了；衬线大标题（Georgia / 宋体系统栈，不再拉 Google Fonts——`index.html` 里的字体链接已删）；等宽 mono 小标签 + 青柠绿 `#c8f04a` 点缀；刊头（壹游 1e.lol · 夜刊 NIGHT EDITION · 日期）→ 巨字头版标题（青柠绿大数字）→ 精选通栏 → 四格统计 → mono 工具栏 → 第一章永久保留（编号索引行 01–11）→ 第二章免费周末 → 接下来 / 刚刚过期双栏 → mono 小字页脚。
- **旧 CSS 保留**：`src/assets/main-legacy.css`（改版前 `main.css` 的逐字拷贝），回滚就是换回这个文件 + 重建。
- **锁定的决定**：
  - ~~固定深色 only，不保留浅色模式。~~ **2026-12-12 改为双外观**：默认跟随系统（`color-scheme: light dark`），顶栏新增「外观」下拉（跟随系统 / 浅色 / 深色），选择存 `localStorage` 的 `fg.theme`，由 `index.html` 的内联脚本在首屏前应用，不会闪一下另一种外观。详见下面「Code review 修复」一节。
  - 永久保留计数是 **11**（精选算在内，和线上一致），不是稿子里写错的 10。
  - 稿子的 "需 PRIME 会员" 全大写已修：平台/类型徽标（`.eplat`、`.chip`、`.badge`）一律不用 `text-transform: uppercase`，保持原文大小写（"需 Prime 会员"）。只有静态 micro-label（`.kicker`、`.edition`、`.stat .k`）还用大写——那是固定文案，不是动态平台/类型名。
  - 轮播行为全保留（精选 + 最多 4 款最快截止 keep 游戏，6s 自动、前后/圆点/暂停、悬停+键盘暂停、减弱动效），只换了夜刊皮肤；倒计时格标签改成双语（"天 DAYS"）。
  - 封面逻辑没动（img.1e.lol + 文字兜底），只换样式：兜底从纯色块改成按游戏 id 哈希取 6 种渐变（`coverClass()`，`src/lib/format.ts`），和稿子一样每款封面颜色不同。
  - 周末行价格显示 "免费试玩"（稿子如此；旧版统一显示 "免费"）。
- **新文案的放法**：夜刊新增的字符串（夜刊标签、头版 kicker、章节计数 "11 GAMES"、倒计时双语单位、"免费试玩"）都以 builder 函数放在 `src/i18n.ts`（`editionTag` / `mastheadKicker` / `chapterCount` / `cdUnitLabel` / `freeTrial`），没有往 STR 里加键——`check-i18n` 仍按旧页 70 键逐字对照，全过。头版标题结构改了（`heroTitle` builder 现在输出 l1 + 大数字 + l2），`verify-dist.mjs` 的 hero/stats 检查已按新 markup 更新，另加夜刊检查（edition 标签、lime CTA、配色、固定深色、无 PRIME 大写）。
- **验证（2026-12-12，本地全过）**：`npm run build` 成功（dist/index.html 28 KiB，已渲染）；`npm run verify` 全过；`npm run check-i18n` 全过。截图在 `verify-shots-night/`：`night-desktop.png` / `night-mobile.png`（英文环境，hydration 后按浏览器语言/时区走；倒计时在跳、轮播 5 张圆点正常）、`night-desktop-zh.png`（zh-CN / Asia/Shanghai：头版 "今天免费领 12 款游戏"、统计 11 / 1 / ¥1,740.15 / 剩 3天 1时）；桌面 + 移动均无横向溢出（scrollWidth == innerWidth）。
- **已知、未修的数据问题（和改版无关，改版前就存在）**：英文环境下 Palworld 的描述里会原样显示 `&quot;Pals&quot;`——`site-data.json` 里 `descEn` 本身就带 HTML 实体（源自 Steam API），旧版 Vue 和旧静态页都一样原样显示。修法应在更新器里清洗 `descEn` 的实体，不宜直接改 `site-data.json`（下次更新会被覆盖）。这次没动。
- **部署（未执行）**：和 Vue 上线时一样——把 `~/workspace/1e-lol-vue/` 同步到主服 `/root/1e-lol-vue/`（`npm ci` + `npm run build` + `npm run verify` 全过后再走更新器；`dist/` 同步进 `/root/games-static-dist/` 即上线，容器挂载不用变）。回滚：换回 `main-legacy.css` 重建，或直接恢复部署备份 `/root/1e-lol-vue-deploy-backup-20261211/` 的旧站。

## Steam 特价板块（2026-12-12 已上线）

Simon 批准新增「Steam 每日特价」第三章（接在免费周末之后、接下来/刚刚过期之前），付费板块与免费游戏严格分开：hero 计数、四格统计、原价总和、JSON-LD、RSS 全部仍是免费游戏口径，特价不计入。

- **数据源**：更新器第四路 `fetch_steam_deals()`，与免费周末同一接口 `store.steampowered.com/api/featuredcategories?cc=US&l=en`（美区 USD，无需 key）。`specials` 分区只有约 10 款，所以池子 = specials + Daily Deal + top_sellers 里的打折款（都是 Steam 精选位），去重后不足 12 款时才用 new_releases 的打折款补位（原价 ≥ $9.99，避免 $1.99 填充货）。按折扣率降序、原价降序 tie-break，取前 12。无特价截止时间（官方接口不以可靠形式提供，Simon 已接受；注：payload 里其实有 `discount_expiration` epoch 字段，将来想加随时可加）。
- **数据**：`site-data.json` 新增 `deals[]`，每条 `{id, name, discount, price, originalPrice, currency:"$", img, claim}`（价格为美元数）。封面是 Steam CDN capsule 直链（large → small → header_image 兜底链，Daily Deal 条目只有 header_image），不经 Picloom。`claim` 一般是 `/app/<id>/`；type 2 的捆绑包用 `/bundle/<id>/`（`/app/1417/` 实测跳回商店首页，`/bundle/1417/` 才是真页面），type 1 用 `/sub/<id>/`。
- **失败行为**：与现有三路一致——抓取失败或返回空时保留上一轮 deals 并打 warning，绝不清空板块；成功时整表替换，变化时记一条 `Steam deals updated: …`。hash 已包含 deals，特价单独变化也会触发重建 + 部署。`check_dist()` 的 noscript 计数已改为免费游戏 + deals。
- **前端**：新组件 `src/components/DealRow.vue`（编号行，青柠绿 `-75%` 徽标、原价划线 + 现价 + 省多少，价格走现有 `money()` 汇率换算）；文案是 `src/i18n.ts` 的 builder（`dealsHead`/`dealsNote`/`dealTag`/`dealCta`/`dealSave`，zh/en/ja），没加 STR 键。工具栏平台筛选选 Epic/Prime/免费周末时整章隐藏，全部/Steam 时显示；搜索框对特价同样生效。noscript 含特价名单（独立小节），JSON-LD 不含。
- **验证（2026-12-12 本地全过）**：接口探针 specials 10 款全打折，合并池恰好 12 款（Spyro -90% $3.99 居首）；`--dry-run --force` 显示 deals 变化行；本地 `--no-build` 实跑灌入真实 deals（顺带把本地过期数据修了：精选价 0→€29.99、WarBreeds $→€、FX 到 12-11）；`npm run build` 成功（dist/index.html 37 KiB）；`npm run verify` 全过（新增 7 项特价断言：12 行、12 徽标、名字/折扣齐全、徽标青柠绿、noscript 24 项、JSON-LD 仍 12 项）；`npm run check-i18n` 全过；merge 失败保留/空返回保留/成功替换/相同静默四种情形单测全过。截图在 `verify-shots-deals/`（桌面/移动/中文桌面）；截图环境里 Steam CDN 与 img.1e.lol 一样走代理失败、封面显示文字兜底（curl 直连 capsule 是 200，真实浏览器正常）。
- **部署实录（2026-12-12 10:07 CST）**：Simon 点头后同步代码（排除本地 `site-data.json`/`rss.xml`），主服 `npm ci` + 干跑（deals:ok(12)，榜首 Spyro -90% $3.99）+ 实跑 `--force` 灌入 deals 并部署，`npm run verify`/`check-i18n` 全过，公网 200、12 个折扣徽标、RSS 仍 12 项。备份 `/root/1e-lol-vue-backup-20261212-deals/`。

## Code review 修复（2026-12-12）

外部 review 的 10 条（P1×2 / P2×3 / P3×5）逐条核实属实后全修：

1. **原价总和少算**：`totalUsd` 精选价以前直接当 USD 累加（€29.99 精选少算约 $2.61，页面 ¥1,946.57 → 正确 ¥1,963.99）；`verify-dist.mjs` 抄了同一段错公式所以测不出来，现改为从原始数据 + perUsd 独立推导。
2. **check-i18n 干净克隆必崩**：以前读 gitignore 的 `src-backup/index.html`；旧 STR 已冻结进 `scripts/fixtures/old-str.json`（函数存源码字符串），临时 bundle 改走 tmpdir 并清理。
3. **fetchFx 无超时**：每源 4s AbortController + 查 `r.ok`，挂一个源能真正切下一个。
4. **JSON-LD 未转义**：内联前 `<`/`>`/`&`/U+2028/U+2029 转 `\uXXXX`，游戏名含 `</script>` 也截不断。
5. **verify 写死规模**：12 款/11/1/Palworld/12 deals/RSS 12 全部改从 `site-data.json` 推导。
6. 价格排序先换 USD 再比；删死代码 `statUrgentCountdown`；HeroCarousel/GameRow 的 `Date.now()` 改走 `settings.now || snapshot`（SSR 与 hydration 一致，轮播不因 tick 重排）。
7. 更新器 `clean_desc()` 清洗 desc/descEn 的 HTML 实体（Palworld `&quot;Pals&quot;`），存量数据下一轮 merge 自动规范化并记日志；名字不清洗（是匹配键）。
8. `index.html` 删四条同 URL 的 hreflang；Umami 只在 `location.hostname === '1e.lol'` 时加载，本地/测试不污染统计。

## 部署清单（HostSailor，未执行）

1. 把项目拷到主服，如 `/root/1e-lol-vue/`（`src-backup/` 随项目一起拷，供 bootstrap/对照；`node_modules/` 在主服上 `npm ci`）。
2. 从服务器原位置拷过来（不要进仓库）：`scripts/state.json`、`/root/games-auto-update/picloom_token.txt` → `scripts/picloom_token.txt`（0600）、`proxy.conf`（如有）。
3. 在主服跑一次 `python3 scripts/update.py --dry-run --force`，确认 `changed` 判断和输出正常；再跑一次 `--bootstrap-from-html /root/games-static/index.html /root/games-static/rss.xml --dry-run --force`，确认产出的 `site-data.json` 与项目里这份一致。
4. `npm run build`，确认 `dist/index.html` 含 12 款游戏 + JSON-LD 12 项。
5. **一次性挂载变更**：停掉 `games-static` 容器，改成整目录只读挂载 `/root/games-static-dist:/usr/share/nginx/html:ro`（原来是 index.html、rss.xml、sitemap.xml、robots.txt、og-image.jpg 五个单文件挂载；SSG 产物含 `assets/` 下的哈希 JS/CSS，单文件挂载装不下）。建空目录 `/root/games-static-dist/`，先手动 `npm run build` + 同步一次，再起容器。确认 UFW 容器网段放行 8930 的规则不用变（端口不变）。
6. 换 cron：`5,35 * * * * /usr/bin/python3 /root/1e-lol-vue/scripts/update.py >> /root/1e-lol-vue/scripts/update.log 2>&1`（旧 cron 指向 `/root/games-auto-update/update.py`，停用；旧目录先留着当回滚）。
7. 上线后验：`curl -s http://127.0.0.1:8930/ | grep -c` 含精选名；公网 `https://1e.lol/` 200 且含 12 款游戏；`https://1e.lol/rss.xml` 12 项；Umami 有数据；Anubis 挑战正常。
8. 回滚：把 NPM/容器挂载改回五个单文件挂载 + 恢复 `/root/games-static/` 下旧文件（部署前备份在 `scripts/*.bak.*-autoupdate`，另有旧 `index.html` 备份），cron 指回旧更新器。旧版 `update.py` 和旧 `index.html` 都还在，不用重建。

## 部署实录（2026-12-11 23:43–23:49 CST，已上线）

- 按清单部署完成：项目在 `/root/1e-lol-vue/`，`npm ci`（151 包）+ `npm run build` + `npm run verify`（全过）均在主服 Node v20.20.2 上跑通；`games-static` 容器已改成整目录只读挂载 `/root/games-static-dist:/usr/share/nginx/html:ro`（nginx:alpine，8930，unless-stopped）；cron 已改指新更新器，旧 cron 行注释保留。
- 备份在 `/root/1e-lol-vue-deploy-backup-20261211/`（games-static 全量、crontab、docker inspect、state.json）。容器无 compose 文件定义，是 ad-hoc `docker run` 起的，回滚按 inspect 里的参数重建即可。旧 `/root/games-static/index.html`（sha `09916af5…`）和旧更新器原封未动。
- 上线后实盘跑通一次新更新器（23:48，exit 0，`DEPLOYED: 11 games`，state.json 已更新为新 hash；下次 cron 00:05）。公网 `https://1e.lol/` 200、含精选名、无 `var GAMES`、核对时间 23:48；RSS 12 项；Umami 标签在位；anubis-games 容器未动。
- **部署中修掉的两个 bug（已同步回本地仓库）**：
  1. `scripts/update.py` 的 `run()` 不接受 `cwd`，但两处 `npm run build` 调用传了 `cwd=PROJECT_DIR`，实盘首次运行在构建步抛 `TypeError`（dry-run 测不出来，因为跳过构建）。已修：`run(cmd, timeout=120, cwd=None)` 并透传给 `subprocess.run`。
  2. `public/` 下的 rss.xml / sitemap.xml / robots.txt / og-image.jpg 是 660 权限（本机 umask 0007 建的文件），nginx worker 读不到，上线后这 4 个文件一度 403。已修：`chmod 644`（本地和服务器的 `public/`、`dist/`、`games-static-dist` 全改过；服务器 root umask 是 0022，更新器新写的文件默认就是 644，不会复发）。

## Night Edition 部署实录（2026-12-12 00:09–00:10 CST，已上线）
- 备份：`/root/1e-lol-vue-backup-20261212-night/`（含 scripts/state.json）。
- 同步时排除了本地过期数据：本地 `src/data/site-data.json` 是 2026-12-11 09:35 的旧快照、本地 `public/rss.xml` 也是旧的，主服的（快照 23:48、00:05 刚跑过）原样保留；另排除了 node_modules、dist、scripts/state.json、*.log、picloom_token.txt、*.bak.*。同步后核对：主服 site-data.json 快照仍是 2026-12-11T23:48:19+08:00，state.json（last_run 2026-12-12T00:05:01）和 picloom_token.txt（0600）完好。
- 主服 `npm ci` + `npm run build` + `npm run verify` + `npm run check-i18n` 全过（构建用的是主服的新鲜数据，核对行显示 12月11日 23:48）。
- `dist/` 手动 `cp -a` 同步进 `/root/games-static-dist/`（index.html 40786B → 39995B），清掉了上一版残留的旧哈希资源（app-BOgy79qF.css、app-DE2rLArx.js）；容器挂载和 cron 均未动。
- 验证：`:8930/` 与 `https://1e.lol/` 均为 200、39995B、含 NIGHT EDITION 与精选名、无 `var GAMES`；RSS 12 项；统计 11 永久保留 / 1 周末试玩、总价 ¥1,740.15；JSON-LD 12 项；新 CSS/JS 资源 200，含青柠绿 #c8f04a 与 #0a0b0d；Umami 脚本 200；cron 5,35 行仍在。
- 回滚：恢复 `/root/1e-lol-vue-backup-20261212-night/` 的项目目录 + 重建 + 同步 dist，或直接恢复 `/root/1e-lol-vue-deploy-backup-20261211/` 的旧站；旧 CSS 在 `src/assets/main-legacy.css`。

## 界面复审修复 + 明暗双外观（2026-12-12 已部署）

按 apple-design 技能（HIG 基础层：accessibility / color / typography / layout / writing；平台惯例不适用于网页）复审后逐条修复，并新增明暗双外观。

**双外观**：全部颜色改成 `light-dark()` 成对 token，取值跟随元素的 `color-scheme`；`:root` 默认 `color-scheme: light dark`（跟随系统且实时变化），`:root[data-theme="light"|"dark"]` 钉死。顶栏「外观」下拉写 `localStorage.fg.theme`，`index.html` 内联脚本在首屏前读它设 `data-theme`（无闪烁）；`src/state.ts` 的 `applyTheme/setTheme` 负责后续切换，`auto` 会移除属性回到系统跟随。浅色是纸刊配色（`#faf8f3` 底 / `#17181b` 字 / 深绿 `#2f6b0a` 强调）——青柠在白底上不可读，所以浅色强调色换成深绿。不支持 `light-dark()` 的旧浏览器走 `@supports` 兜底，仍是深色。

**无障碍（Critical）**：`.claim` 领取链接从 22px 高的文本行改成真实点击区（触屏 44pt / 指针 32pt）；`--faint` 由 `#6b6e77`（3.86:1，不达 AA）提到 `#8a8d96`（5.94:1），浅色对应 `#6c6f77`（4.74:1）；`prefers-contrast:more` 现在真正提高文字对比（原来只加粗边框）。

**排版与缩放**：60 处 `font-size` 全部由 px 改 rem（原先浏览器字号设置完全无效）；标题/统计值/徽标加 `overflow-wrap:anywhere`；巨字 12 的 clamp 最小值改 `min(7.5rem,55vw)`，放大字号时不再溢出列宽。

**窄屏（High）**：`.stats` 改 `minmax(0,1fr)`（原来 320/360px 下统计条溢出容器）；轮播圆点改可换行、≤560px 独占一行（原来 320px 只剩 3/5 可见）；`.setbar` 可换行 + `min-width:0`（原来 320px 时区下拉把整页撑出 18px）；`.search` 最小宽度改 `min(11.25rem,100%)`；`.frow` 首列改 `minmax(0,6.875rem)`。

**其它**：轮播圆点未激活态 2.25:1 → 4.79:1（浅色 3.34:1），当前页除颜色外加 `scale(1.4)`（不再只靠颜色）；页脚链接给 28pt 点击区；`.cd-cell .u` 10px → 11px；5 处硬编码中文 `aria-label` 改为 `i18n.ts` builder（英文/日文读屏不再读中文）；新增 skip link + `<main>` 地标；青柠收敛到「可交互 + 状态 + 刊头身份」（倒计时数字、行内现价、章节编号改中性色）；页脚链接文案去掉写死的检查日期；删除死 token `--prime/--panel2/--lime-dim`；`check-i18n.mjs` 的 esbuild 路径按平台解析并加引号（原来在 Windows 上直接失败）。

**验证**：`npm run build` / `verify`（新增 9 项外观与无障碍断言）/ `check-i18n` 三项全过（Windows 与 Linux 均跑通）；Edge headless 同源 iframe 在 320/360/390/414/768/1024/1280 × 根字号 100%/125%/200% × 明暗两套外观下量化复测：**100% 与 125% 字号下七个宽度零页面溢出、零容器裁切、圆点 5/5 可见**；200% 极端字号下页面溢出已消除，仅剩 320px（7px+25px）、360px（11px）、1024px（3px）的容器内轻微溢出。外观切换功能实测：无存储→跟随系统；写 `fg.theme=dark/light`→首屏即生效；下拉切换→即时生效并落盘；选回「跟随系统」→移除 `data-theme`。
