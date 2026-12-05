# AGENTS.md

## Project Overview

SODA·FOLIO 是面向苏打绿（Sodagreen）粉丝的作品档案：歌词、专辑、演出歌单与创作光谱。

「Folio」取「册叶」之意——既指包含许多内容的小册子，也呼应吴青峰的「册叶」概念。

当前状态：**325 首作品 / 108 张发行物 / 589 个录音版本**。歌词、歌单尚未录入，详见 README 的「待补充」。

## Tech Stack

- **Framework**: Astro 6.4（静态输出，无后端）
- **CSS**: Tailwind 4，**通过 `@tailwindcss/postcss` 接入**
  - 不要改用 `@tailwindcss/vite`：Astro 6 自带 Vite 8（rolldown），该插件会报
    `Missing field tsconfigPaths on BindingViteResolvePluginConfig.resolveOptions`。
- **Language**: TypeScript strict（`astro/tsconfigs/strict` + `noUncheckedIndexedAccess`）
- **Dev Server Port**: 5380
- **Package Manager**: npm
- **Data**: YAML + Zod（构建期校验，失败即中断构建）
- **Chart**: 手写 SVG + `d3-scale`
- **Search**: `minisearch` + `pinyin-pro`，构建时产出 `/search-index`
- **繁简**: 界面文案走 i18n；标题在构建期用 `opencc-js` 转繁体（devDependency，不进浏览器）

命令：`npm run dev` / `build` / `preview` / `check`。

## Project Structure

```
src/data/      songs.yaml / albums.yaml / compositions.yaml / setlists.yaml / schema.ts
src/lib/       data.ts（读取校验推导）、search.ts、tokenize.ts、pinyin.ts、zh.ts
src/i18n/      ui.ts（简繁界面文案）
src/layouts/   BaseLayout.astro（导航、主题、繁简、字体）
src/components/ SongRow、SongArticle、VersionChips、Meta、Tag、Title、Spectrum、EmptyState
src/pages/     路由
design/        风格样张，纯静态、不参与构建
```

## 编辑数据时必须遵守

1. **不要手写编号**。`S.001`（苏打绿）/ `Y.001`（鱼丁糸）/ `W.001`（吴青峰）按各自演唱者内的首次发行日期推导，版本字母 `a/b/c` 按发行时间升序推导。跨艺人版本仍归作品原编号（如吴青峰重录的《窥（20周年版）》留在 S 号下）。
   **双编号**：标 `solo: true` 的作品（目前《窥》《是我的海》）在 S/Y 编号之外同时显示 W 编号，W 号按其中吴青峰版本的首次发行日期排入 W 序列；A-Z 页同时显示「苏打绿」「吴青峰」两个艺人标签，作品页仍按当前版本显示演唱者。
2. **版本 id 只需在作品内唯一**；跨作品可以重名。
3. **发行日期**：`releasedAt` 记「能听到的日期」——专辑取整专可完整收听的日期，单曲取最先上线的日期；
   后上线渠道、分批上线的碟写进 `releaseNote`；分碟差异同时写进版本级 `releasedAt`。
   **不要写「把版本日期同步成专辑日期」的脚本**，会覆盖分碟与先行单曲。
4. **复刻**是专辑级布尔值 `rerecorded: true`，叠加在 `kind` 上，不要把它塞进专辑的 `kind`；
   复刻正规专辑是 `studio + rerecorded`（陪我歌唱、十年一刻 两张实况专辑的复刻也按正规专辑归档）。
   版本级重录用 `version.kind: rerecorded`，与专辑级布尔值各管一层。
5. **括号全角**：`（苏打绿版）`、`（Live in Summer）`；`(feat. …)` 保持半角。
6. **四季标点**（间奏轨道）用全角：春 `・`、夏 `／`、秋 `：`、冬 `：` `／` `・`。
   Disc 2 的交响作品（冬之颂、哼唱光年）不加 `（苏打绿版）` 后缀。
7. 作品还没入库时用 `pending: true` 占位（给死链），作品建好后链接自动连通。
8. 合作署名：`album.artist` 只写分组主体（苏打绿），合作者写 `album.credit` 或版本级 `version.artist`。
9. **id 是拼音 slug**，多音字按歌里实际读法定音，不按字典常用读音；读音存疑时先核对
   歌名原文再定。改动读音须同步 `src/lib/pinyin.ts` 的词表（搜索全拼与组内排序都走它）。
10. **创作光谱**的记录在 `compositions.yaml`，一条创作一行，与作品是两套粒度（给别人的歌可以没有站内作品）。
   `qf.1` 是吴青峰本人排的创作序号，属于**外部事实**：按原写法手写，不由站内数据推导，也不与 S/Y/W 号混用。
   他做过两版编号，`v1` 记旧版、`v2` 记现行版，合并/拆号写数组；`counts` 记他本人给出的每年创作数量
   （只公开部分曲目的年份，表格显示「已录入 / 总数」，不要为了凑数编曲目）。挂 `songId` 的条目会与作品署名交叉校验，
   标了作词/作曲就必须在该作品署名里找到吴青峰，否则构建失败。

## UI / 风格约定

- 768px 单栏、纸/墨两色底、品牌绿 `#18794E` 只用于链接、当前项、标签与光谱例外块。
- 标签跟在名字后面：艺人标签按「包含苏打绿／鱼丁糸／吴青峰」取各自颜色（绿／亮黄／淡靛蓝），都不含时用默认中性色；类型 `ALBUM`/`EP`/`SINGLE`/`LIVE`（各自配色）、复刻另加「复刻」。
- 专辑页的演唱者标签：发行与演唱者都只挂「苏打绿／鱼丁糸／吴青峰」时不标；发行只挂三者、演唱者含其他人时标该曲；发行本身含其他人时整张都标。
- 专辑索引顶部按演唱者分 tab（苏打绿／鱼丁糸／吴青峰），切换用 `history.replaceState` 只改 hash，不压历史栈。
- 作品页的版本切换用 `location.replace`，同样不压历史栈；从作品页返回应回到进入前的页面，而不是逐个版本后退。
- 不显示英文译名；拉丁标题属于原名，保留。
- 移动端：顶栏两行、光谱横向滚动（min-width 620px），任何页面不得出现横向溢出。
- 歌词正文按数据里的 `script` 决定简繁，不做自动转换；标题才做构建期转换。
- 类型分两层：作品级 `song.kind`（歌曲 / 间奏 / 器乐 / 口白 / 空白音轨，走 i18n）；
  录音级 `version.kind`（studio / rerecorded / live / demo / remix / cover，保留英文小写原值）。
  版本类型徽标只在歌词页信息行显示，别处不显示。

## 参考

- 内部：[sodagreen.me](https://sodagreen.me)、[play.sodagreen.me](https://play.sodagreen.me)
- 外部：[anpu.me](https://anpu.me)（版式与信息密度参考）、[mayday.blue](https://mayday.blue)
