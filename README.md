# SODA·FOLIO

苏打绿歌词、专辑、演出歌单与创作光谱。纯静态站，Astro 6 + Tailwind 4。

当前是骨架：**数据为空**，页面全部走空状态。

## 开发

```bash
npm install
npm run dev      # http://localhost:5380
npm run build    # 输出到 dist/
npm run preview
npm run check    # astro check（TS + Astro 类型）
```

## 目录

```
src/
├─ data/            内容（YAML）+ Zod schema
│  ├─ songs.yaml
│  ├─ albums.yaml
│  ├─ setlists.yaml
│  └─ schema.ts
├─ lib/
│  ├─ data.ts       读取、校验、推导编号、统计、光谱
│  ├─ search.ts     构建时生成搜索索引（/search-index）
│  └─ tokenize.ts   中英混排分词（CJK 单字 + 双字）
├─ i18n/ui.ts       界面文案（简体 / 繁体）
├─ layouts/BaseLayout.astro   导航、主题、繁简、字体
├─ components/      列表行、版本标签、元信息、光谱、空状态
├─ pages/           路由
└─ styles/global.css  设计变量与 Tailwind 主题

design/             风格样张（纯静态，不参与构建，可随时删除）
```

## 路由

| 路径 | 说明 |
| --- | --- |
| `/` | 首页 |
| `/lyrics` | 歌词索引 |
| `/lyrics/[slug]` | 作品（默认显示第一个版本） |
| `/lyrics/[slug]/[version]` | 同一个作品的其它录音版本 |
| `/albums`、`/albums/[slug]` | 专辑与曲目 |
| `/setlists`、`/setlists/[slug]` | 演出歌单 |
| `/spectrum` | 创作光谱 |
| `/stats` | 统计 |
| `/search`、`/search-index` | 搜索页与索引（构建时生成） |
| `/about`、`/404` | — |

## 录入数据

三个 YAML 文件，字段以 `src/data/schema.ts` 为准，构建时校验。

### songs.yaml

```yaml
songs:
  - id: xiao-yu-zhou          # 小写字母/数字/连字符，用作 URL
    title: 小宇宙
    titleEn: Little Universe  # 可选
    aliases: []               # 可选，别名/旧名
    versions:                 # 至少一个；顺序决定版本字母 a/b/c
      - id: "2006"            # 小写字母/数字/连字符
        label: 原版            # 可选，界面上显示的名字
        kind: studio          # studio | live | demo | remix | cover | instrumental
        albumId: xiao-yu-zhou # 可选，指向 albums.yaml
        releasedAt: "2006"    # YYYY / YYYY-MM / YYYY-MM-DD
        duration: "04:02"     # 可选
        isrc: ""              # 可选
        credits:
          lyricist: [吴青峰]
          composer: [吴青峰]
          arranger: [苏打绿]
          producer: [苏打绿]
        lyrics:               # 可有多份稿：不同来源 / 不同字形各一份
          - source: booklet   # 歌词本（默认显示）
            script: zh-Hant
            stanzas:          # 段落 → 行；断行由这里决定
              - ["第一行", "第二行"]
              - ["副歌"]
          - source: streaming # 流媒体（可选）
            script: zh-Hans
            stanzas:
              - ["第一行", "第二行"]
            note: ""          # 可选，显示在歌词下方
```

### albums.yaml

```yaml
albums:
  - id: xiao-yu-zhou
    title: 小宇宙
    artist: 苏打绿          # 缺省即苏打绿；鱼丁糸/吴青峰的作品写这里
    kind: studio              # studio | live | compilation | single | ep | recut
    releasedAt: "2006"
    note: ""                  # 可选，页面上的一段说明
    tracks:
      - songId: xiao-yu-zhou
      - songId: xiao-qing-ge
        versionId: "2006"     # 可选，省略则取该作品的第一个版本

      # 非歌曲轨道：四季专辑里的间奏/口白/静音，标题照原作（就是标点）
      - title: "・"
        track: interlude       # interlude | narration | silence
        duration: "1:03"
```

### setlists.yaml

```yaml
setlists:
  - id: 2024-01-01-taipei
    date: "2024-01-01"
    city: 台北
    venue: ""                 # 可选
    tour: ""                  # 可选
    entries:
      - songId: xiao-qing-ge
      - title: 翻唱曲目         # 未收录/翻唱直接写标题
```

### 歌词的两个来源

同一个录音版本可以存两份歌词文本：

- `source: booklet`（歌词本）—— 默认显示
- `source: streaming`（流媒体）

只有两种来源都存在时，歌词上方才会出现「歌词本 / 流媒体」切换；只有一份时不显示切换。
选择会记在浏览器本地，换页后保持。同一来源可以有多份不同 `script` 的稿子，
页面按站点默认字形（简体）取用，取不到就用第一份。

### 同一首歌出现在多张专辑

原专和复刻收录同一首作品，用版本区分即可——专辑的曲目里写 `versionId`，指向该专辑实际使用的那次录音：

```yaml
# albums.yaml
- id: yuan            # 2006 原专
  tracks:
    - songId: xiao-yu-zhou
      versionId: orig

- id: fuke            # 2022 复刻
  tracks:
    - songId: xiao-yu-zhou
      versionId: recut
    - songId: xiao-yu-zhou
      versionId: live   # 同一张专辑也可以收同曲的另一个版本
```

- 作品共用一个页面「同一首歌」，不同录音各有地址：`/lyrics/xiao-yu-zhou`（第一个版本）、`/lyrics/xiao-yu-zhou/recut`。
- 从专辑页点进去，落到的是**该专辑使用的那一版**，不会跳到原版。
- 作品页顶部版本标签可在各录音间跳转；底部「收录于」列出所有收录它的专辑；「同专辑」也按各自的版本链接。

> 版本 id（`orig` / `recut`）只要求在同一作品内唯一，不同作品可以重名。

### 版本标题（复刻版）

同一首歌在不同录音里可以显示不同标题：版本上写 `title` 即可，不写就用作品标题。

```yaml
versions:
  - id: orig
    title: 小宇宙            # 可选，缺省用 song.title
  - id: recut
    title: 小宇宙（苏打绿版）  # 复刻版统一带（苏打绿版）后缀
```

### 非歌曲轨道

四季专辑里有 12 条不是歌的轨道（春的 `・`、夏的 `/`、秋的 `:`、冬的 `:` `/` `.`），
它们是乐队用标点做的间奏/口白/静音。写法是 `title` + `track` + `duration`：

- 出现在专辑曲目表里，占原来的轨位，不生成页面、不进歌词索引、不占编号。
- `track` 取 `interlude`（间奏）、`narration`（口白）、`silence`（静音）。

> 四季专辑的 12 条已经**作为作品编号**（`kind: interlude|narration|silence`），
> 标题用原始专辑名，复刻版接入时用 `version.title` 改成全角标点：
>
> | 原版标题 | 复刻版标题 |
> | --- | --- |
> | 配乐1 | `・` |
> | 配乐2 | `・・` |
> | 口白 - 英文诗 1 / 2 / 3 | `／` / `／／` / `／／／` |
> | Interlude 1 | `：` |
> | Soliloquy 1 | `：：` |
> | Soliloquy 2 | `：：：` |
> | Interlude 2 | `：：：：` |
> | Silent Track I / II / III | `：` / `／` / `・` |
>
> 标点一律全角，且中间不留空格。

### 发行日期怎么写

**`releasedAt` 记「能听到的日期」**：专辑用整张可完整收听的日期，单曲用它最先上线的日期。
后上线的渠道、或分批上线的碟，写进 `releaseNote`；分碟差异同时反映在版本级 `releasedAt` 上。

| 情况 | releasedAt | releaseNote | 版本日期 |
| --- | --- | --- | --- |
| 流媒体 2024-01-26、实体 2024-02-02 | 2024-01-26 | 实体 2024-02-02 | 2024-01-26 |
| 春复刻：CD1 流媒体 05-03，实体与 CD2 05-30 | 2024-05-30 | CD1 流媒体 2024-05-03，实体与 CD2 2024-05-30 | CD1 05-03 / CD2 05-30 |
| 二十年一刻：仅流媒体，BD 提前 | 2025-10-31 | 仅流媒体发行，BD 于 2025-08-12 发行 | 2025-10-31 |

> 注意：版本日期不要写「全量同步专辑日期」的脚本，它会覆盖分碟与先行单曲的差异。

### 多碟专辑

曲目有 `disc` 字段（默认 1）。专辑页按碟分组，**编号在碟内重新起算**，碟数大于 1 时显示 `CD 1` / `CD 2`。

```yaml
tracks:
  - songId: xiao-yu-zhou
    disc: 1
  - title: "第二乐章 慢板"     # 非歌曲轨道
    track: instrumental
    duration: "4:47"
    disc: 2
```

### 复刻与待补充曲目

10 张复刻（`kind: recut`）已接入，CD1 逐位对应原版专辑，自动生成带 `（苏打绿版）` 的版本标题。

附赠碟里**还没有入库的曲目**用 `pending` 占位，先给死链，等录入后链接自然就通：

```yaml
tracks:
  - songId: wo-de-wei-lai-bu-shi-meng   # 未来的作品 id
    title: 我的未来不是梦（Live In Summer）
    pending: true
    duration: "4:02"
```

`pending` 曲目：有链接（当前 404）、不进歌词索引、不占编号、不参与完整性校验。
目前共 109 条待补充。

### 编号规则

- `S.001` 起，按 `songs.yaml` 的顺序生成，**不手写**；调整顺序即调整编号。
- 版本字母 `a/b/c` 按 `versions` 顺序生成。
- 构建时会交叉校验：作品 id 唯一、专辑曲目引用存在、版本引用存在、演出引用存在。

## 发行物类型

`kind` 决定标签，`recut` 叠加在它上面：

| kind | 标签 |
| --- | --- |
| `studio` | ALBUM |
| `live` | LIVE |
| `single` | SINGLE |
| `ep` | EP |
| `compilation` | COMPILATION |
| 任意 kind + `recut: true` | 上面那个 + 复刻 |

复刻的正规专辑是 `studio + recut`（[ALBUM][复刻]），复刻的实况专辑是 `live + recut`（[LIVE][复刻]）。

## 页面上的小功能

- 歌词索引：按拼音首字母分组，**组内按完整拼音排序**；每行带「苏打绿」标签（绿色），用于之后区分其他演唱者。
- 专辑索引：**先按演唱者分组**（苏打绿 → 鱼丁糸 → 吴青峰 → 其他），组内按发行时间倒序、日期精确到日；类型标签跟在专辑名后面，带色：
  `ALBUM`（蓝墨）、`复刻`（琥珀，复刻专辑同时带 `ALBUM` + `复刻`）、`LIVE`（砖红）、`SINGLE`（靛蓝）、`EP`（紫）、`COMPILATION`（青灰）。
- 站内不显示英文译名，标题只用作品本名。

- 歌词索引按拼音首字母分组，顶部有 A–Z 跳转。
- 歌词页右上角：分享歌词（复制当前版本的正文 + 编号 + 链接）、字号三档（小/中/大，记在本地）。
- 歌词来源（歌词本/流媒体）与字号、主题一起存在 localStorage。

## 一些约定

- 正文用系统黑体，歌名用 Noto Serif；霞鹜文楷目前只在 `design/` 样张里出现，尚未接入。
- 字体走 Google Fonts / jsDelivr CDN。大陆网络下这两处经常不可达，正式上线前建议自托管并做子集化。
- 主题色 `#18794E` 只用于链接、当前项、版本标签和光谱里的例外块。
- 繁简切换：界面文案走 i18n，**作品与专辑标题在构建期用 OpenCC 转成繁体**（`src/lib/zh.ts`），
  同时输出简/繁两份在 `data-zh` 属性里，切换时替换文本；歌词正文不转换，以数据里的 `script` 为准。

## 还没做

- 专辑封面
- 歌词的繁简对照显示（数据层 `alt` 已预留）
- 统计页细分（作词/作曲/编曲构成）
- 光谱按角色分层（现在只按作词者）
- 数据 npm 包
