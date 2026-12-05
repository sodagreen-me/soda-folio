# SODA·FOLIO

苏打绿的作品档案：歌词、专辑、演出歌单与创作光谱。纯静态站，Astro 6 + Tailwind 4。

当前数据规模：**325 首作品 / 108 张发行物 / 589 个录音版本 / 0 条创作记录**，构建约 706 页。
歌词尚未录入（全部为空），演出歌单为 0，因此「演出记录」「统计排行」还没有数据可算。

## 开发

```bash
npm install
npm run dev      # http://localhost:5380
npm run build    # 输出到 dist/
npm run preview
npm run check    # astro check（TS + Astro 类型）
```

构建时会用 Zod 校验 `src/data/*.yaml`，任何一条不合规都会**中断构建**并打印文件与字段路径。

## 目录

```
src/
├─ data/
│  ├─ songs.yaml     作品与录音版本
│  ├─ albums.yaml    发行物与曲目
│  ├─ compositions.yaml 吴青峰创作记录（创作光谱）
│  ├─ setlists.yaml  演出歌单（暂空）
│  └─ schema.ts      Zod schema，字段以此为准
├─ lib/
│  ├─ data.ts        读取、校验、推导编号、排序、统计、光谱
│  ├─ search.ts      构建时生成搜索索引（/search-index）
│  ├─ tokenize.ts    中英混排分词（CJK 单字 + 双字）
│  ├─ pinyin.ts      首字母、排序键
│  └─ zh.ts          简体 → 繁体（OpenCC，仅构建期）
├─ i18n/ui.ts        界面文案（简体 / 繁体）
├─ layouts/BaseLayout.astro  导航、主题、繁简切换、字体
├─ components/       列表行、版本标签、元信息、标签、光谱、空状态
├─ pages/            路由
└─ styles/global.css 设计变量与 Tailwind 主题

design/              风格样张（纯静态，不参与构建，可删除）
```

## 路由

| 路径 | 说明 |
| --- | --- |
| `/` | 首页：入口、搜索、最近更新 |
| `/lyrics` | 歌词索引（按拼音首字母分组） |
| `/lyrics/[slug]` | 作品页（默认显示最早的录音版本） |
| `/lyrics/[slug]/[version]` | 该作品的其它录音版本 |
| `/albums` | 发行物索引（按艺人分组、发行时间倒序） |
| `/albums/[slug]` | 发行物详情（多碟分 Disc 展示） |
| `/setlists`、`/setlists/[slug]` | 演出歌单 |
| `/spectrum` | 创作光谱：吴青峰创作年表 |
| `/stats` | 统计 |
| `/search`、`/search-index` | 搜索页与索引（构建时生成） |
| `/about`、`/404` | — |

## 数据模型

### 作品 `songs.yaml`

```yaml
- id: xiao-yu-zhou            # 小写字母/数字/连字符，即 URL
  title: 小宇宙
  kind: song                  # song | interlude | instrumental | narration | silence
  artist: 苏打绿               # 缺省值；合作可写「苏打绿/张韶涵」
  aliases: [小宇宙]            # 可选，别名/繁体原名，进搜索
  versions: [...]
```

### 录音版本

```yaml
- id: "2006"                  # 只需在作品内唯一
  kind: studio                # studio | rerecorded | live | demo | remix | cover
  title: 小宇宙（苏打绿版）      # 可选，缺省用作品名；复刻/现场差异写这里
  artist: 苏打绿/张韶涵          # 可选，覆盖作品级艺人（仅这一版是合唱时用）
  albumId: xiao-yu-zhou       # 所属发行物
  releasedAt: "2022-02-18"    # YYYY / YYYY-MM / YYYY-MM-DD
  duration: "4:24"
  isrc: TWF670600302
  credits: { lyricist: [吴青峰], composer: [吴青峰] }
  lyrics: [...]
```

### 歌词

一个版本可以存多份稿，按「来源 + 字形」区分：

```yaml
lyrics:
  - source: booklet           # booklet（歌词本，默认显示） | streaming（流媒体）
    script: zh-Hant
    stanzas:                  # 段落 → 行；断行由数据决定
      - ["第一行", "第二行"]
  - source: streaming
    script: zh-Hans
    stanzas: [["第一行"]]
    note: 流媒体版标点经过平台规范化
```

### 发行物 `albums.yaml`

```yaml
- id: xiao-yu-zhou
  title: 小宇宙
  kind: studio                # studio | live | single | ep | compilation
  rerecorded: false           # true = 复刻，标签叠加（[ALBUM][复刻] / [LIVE][复刻]）
  artist: 苏打绿               # 分组用
  credit: 苏打绿/张韶涵          # 可选，发行者署名（显示成标签）
  tags: [live, ep]            # 可选，手动指定标签（如迷你实况）
  releasedAt: "2006-10-20"
  streamingAt: "2024-01-26"   # 可选，与实体不同时
  releaseNote: 实体 2024-02-02  # 可选，显示在元信息的「发行备注」
  discTitles: [冬　未了, 冬之颂, 故事未了]   # 可选，多碟命名
  tracks:
    - songId: xiao-yu-zhou
      versionId: "2006"
      disc: 1                 # 默认 1
```

非歌曲轨道（四季的标点间奏、静音、器乐）用另一种写法，不占编号：

```yaml
- title: ・
  track: interlude            # interlude | narration | silence | instrumental
  duration: "1:03"
  disc: 1
```

作品还没入库时，占位成死链，等作品建好后自动连通：

```yaml
- songId: wo-de-wei-lai-bu-shi-meng
  title: 我的未来不是梦（Live in Summer）
  pending: true
```

### 创作记录 `compositions.yaml`

「创作光谱」按创作年份列吴青峰的词曲创作，一条创作一行。它和作品是两套粒度：
一首歌可以有很多录音版本，但创作只有一条；给别人的歌可以完全没有站内作品。

```yaml
- id: kui
  title: 窥
  created: 2000               # 创作年；定不下来就留空，归入「年份未详」
  lyric: true                 # 参与作词
  music: true                 # 参与作曲（二者至少一个为 true）
  number:
    v1: NO.1                  # 旧版编号
    v2: qf.1                  # 现行编号
    note: 两版相同
  first:                      # 首次发行；整块不写就从站内作品最早一版回退
    year: 2001
    by: 苏打绿
    album: 少年ㄞ国            # 发行物名，显示成《少年ㄞ国》（单曲、EP 也写这里）
  songId: kui                 # 可选，站内作品，有则曲名可点开
  note: 也收录于大学毕业设计手工EP   # 可选，备注列
```

- 合并 / 拆号时编号写成数组：`v1: [qf.41, qf.42]`，`v2: qf.40`。
- `counts` 记他本人给出的**每年创作数量**；当年只公开了部分曲目时，表格显示「已录入 / 总数」：

```yaml
counts:
  - year: 2000
    count: 9
```

- 某年录入的曲目数超过 `counts` 里的数量，构建失败。
- 挂了 `songId` 的条目，构建期会核对：标了作词 → 该作品署名里必须有吴青峰，作曲同理；
  对不上就中断构建。
- `first` 整块不写时，从站内作品的最早版本回退（年份 + 演唱者 + 专辑）；
  写了 `albumId` 的专辑在表格里可跳转 `/albums/...`，没写就只是文字。

## 约定

**编号**：`S.001` 起，按作品**首次出现的日期**排（同日保持数据顺序），不手写。

**创作编号**：`qf.1` 是吴青峰自己给创作排的序号，属于**外部事实**，必须按原样手写进
`compositions.yaml`，不由站内数据推导，和上面按发行日期推出来的 S/Y/W 号不是一套东西。
他先后做过两版，`v1` 记旧版、`v2` 记现行版，表格里两版不同时用「旧号 → 新号」标出。版本字母 `a/b/c` 按发行时间升序分配，短链 `/lyrics/[slug]` 指向最早那一版。

**发行日期**：

- `releasedAt` 记「能听到的日期」：专辑取整专可完整收听的日期，单曲取它最先上线的日期。
- 后上线的渠道、分批上线的碟写进 `releaseNote`；分碟差异同时反映在版本级 `releasedAt` 上。
- 反例警告：不要写「把所有版本日期同步成专辑日期」的脚本，会覆盖分碟与先行单曲的差异。

**标点**：四季专辑的间奏是乐队用标点命名的，一律全角——春用 `・`、夏用 `／`、秋用 `：`、冬用 `：` `／` `・`。

**括号**：`（苏打绿版）`、`（Live in Summer）` 等一律全角；`(feat. …)` 这类仍用半角。

**繁简**：界面文案走 `src/i18n/ui.ts`；作品与专辑标题在构建期用 OpenCC 转成繁体，简体/繁体两份都存在 `data-zh` 属性里，切换时替换文本。歌词正文不转换，按数据的 `script` 字段显示。

## 页面功能

- 歌词索引：按拼音首字母分组，**组内按完整拼音排序**；每行带演唱者标签（苏打绿／鱼丁糸／吴青峰）。
- 发行物索引：顶部按演唱者分 **tab**（苏打绿 → 鱼丁糸 → 吴青峰 → 其他），组内按发行时间倒序、精确到日；类型标签跟在标题后，带颜色。
- 作品页：版本标签按时间排列，切换版本只替换当前历史记录（返回时直接回到进入前的页面）；可切歌词来源（歌词本 / 流媒体）、分享歌词（复制正文 + 编号 + 链接）、字号三档；底部列出「收录于」（按时间正序）与「同专辑」。
- 双编号：吴青峰重录的苏打绿作品《窥》《是我的海》同时显示 S（苏打绿）与 W（吴青峰）两个编号。
- 搜索：MiniSearch + pinyin-pro，支持歌名、别名、拼音全拼与首字母、歌词整句。
- 光谱：手写 SVG + d3-scale，无署名数据时只画曲目密度并注明。
- 主题：纸/墨两套，记在 localStorage。

## 待补充

- 歌词：325 首全部为空。
- 词曲署名：仅 93 首有。
- 空发行物 4 张：Walk Together、空气中的视听与幻觉（2015 实况）、故事未了、日光狂热遗珠之憾。
- 碟名：多碟发行物里只有「冬　未了（苏打绿版）」有。
- 演出歌单：`setlists.yaml` 仍为空，导致统计与作品页的「演出记录」没有内容。

## 参考

- 内部：[sodagreen.me](https://sodagreen.me)、[play.sodagreen.me](https://play.sodagreen.me)
- 外部：[anpu.me](https://anpu.me)、[mayday.blue](https://mayday.blue)
