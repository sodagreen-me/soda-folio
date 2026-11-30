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
    kind: studio              # studio | live | compilation | single | ep | recut
    releasedAt: "2006"
    note: ""                  # 可选，页面上的一段说明
    tracks:
      - songId: xiao-yu-zhou
      - songId: xiao-qing-ge
        versionId: "2006"     # 可选，省略则取该作品的第一个版本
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

### 编号规则

- `F.001` 起，按 `songs.yaml` 的顺序生成，**不手写**；调整顺序即调整编号。
- 版本字母 `a/b/c` 按 `versions` 顺序生成。
- 构建时会交叉校验：作品 id 唯一、专辑曲目引用存在、版本引用存在、演出引用存在。

## 一些约定

- 正文用系统黑体，歌名用 Noto Serif；霞鹜文楷目前只在 `design/` 样张里出现，尚未接入。
- 字体走 Google Fonts / jsDelivr CDN。大陆网络下这两处经常不可达，正式上线前建议自托管并做子集化。
- 主题色 `#18794E` 只用于链接、当前项、版本标签和光谱里的例外块。
- 繁简切换只换界面文案；作品内容以数据里的 `script` 为准。

## 还没做

- 专辑封面
- 歌词的繁简对照显示（数据层 `alt` 已预留）
- 统计页细分（作词/作曲/编曲构成）
- 光谱按角色分层（现在只按作词者）
- 数据 npm 包
