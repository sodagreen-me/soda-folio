export type Lang = 'zh-Hans' | 'zh-Hant';

export const LANGS: Lang[] = ['zh-Hans', 'zh-Hant'];

export const DEFAULT_LANG: Lang = 'zh-Hans';

/** 界面文案：只放框架用语，作品内容一律来自数据层 */
const messages = {
  'zh-Hans': {
    'site.name': 'SODA·FOLIO',
    'site.tagline': '苏打绿歌词、专辑、演出歌单与创作光谱',
    'site.description': '苏打绿歌词、专辑、演出歌单与创作光谱的收录站。',

    'nav.lyrics': '歌词',
    'nav.albums': '专辑',
    'nav.setlists': '演出歌单',
    'nav.spectrum': '创作光谱',
    'nav.stats': '统计',
    'nav.about': '关于',

    'action.theme.toDark': '深色',
    'action.theme.toLight': '浅色',
    'action.lang.toHant': '繁體',
    'action.lang.toHans': '简体',

    'search.placeholder': '搜歌名、歌词或拼音',
    'search.label': '搜索',
    'search.empty': '没有找到相关内容。',
    'search.hint': '输入歌名、歌词片段或拼音，例如 xiaoqingge。',
    'search.results': '结果',

    'home.entries': '站点内容',
    'home.recent': '最近更新',
    'home.about': '关于本站',
    'home.aboutText':
      '粉丝自发制作，非官方站。歌词版权属原作者，本站仅作记录与检索。',

    'lyrics.title': '歌词',
    'lyrics.intro': '按收录顺序排列。每首歌有编号，不同录音归在同一个编号下。',
    'lyrics.count': '共 {n} 首',
    'lyrics.groupOther': '其他',
    'lyrics.source.label': '歌词来源',
    'lyrics.source.booklet': '歌词本',
    'lyrics.source.streaming': '流媒体',

    'albums.title': '专辑',
    'albums.intro': '录音室专辑、现场与复刻。',
    'albums.count': '共 {n} 张',
    'albums.tracks': '曲目',
    'album.kind': '类型',
    'album.date': '发行',
    'album.trackCount': '共 {n} 首',
    'kind.studio': '录音室专辑',
    'kind.live': '现场',
    'kind.compilation': '精选',
    'kind.single': '单曲',
    'kind.ep': 'EP',
    'kind.recut': '复刻',

    'setlists.title': '演出歌单',
    'setlists.intro': '按日期倒序。',
    'setlists.count': '共 {n} 场',
    'setlists.songs': '歌单',
    'setlist.date': '日期',
    'setlist.venue': '场地',
    'setlist.tour': '巡回',

    'song.versions': '版本',
    'song.credits': '制作',
    'song.info': '信息',
    'song.lyricist': '作词',
    'song.composer': '作曲',
    'song.arranger': '编曲',
    'song.producer': '制作人',
    'song.album': '收录',
    'song.released': '发行',
    'song.duration': '时长',
    'song.isrc': 'ISRC',
    'song.folio': '编号',
    'song.sameAlbum': '同专辑',
    'song.noLyrics': '暂无歌词。',
    'song.tbd': '待录入',

    'spectrum.title': '创作光谱',
    'spectrum.intro': '每行一张专辑，每格一首歌，颜色区分作词者。',
    'spectrum.legendMajor': '多数作词',
    'spectrum.legendOther': '其他作词',
    'spectrum.empty': '录入作品后，这里会生成光谱。',

    'stats.title': '统计',
    'stats.intro': '数字全部由数据层直接算出。',
    'stats.songs': '作品',
    'stats.albums': '专辑',
    'stats.setlists': '演出',
    'stats.versions': '录音版本',

    'about.title': '关于',
    'about.about': '关于本站',
    'about.data': '数据',
    'about.dataText': '数据以 YAML 入库，构建时用 Zod 校验；编号按收录顺序生成。',
    'about.contact': '联系',

    'empty.default': '尚未录入。',
    'empty.dataHint': '在 src/data 下添加内容后即可显示。',

    'a11y.skip': '跳到内容',
    'error.notFound': '页面不存在',
    'action.back': '返回首页',
    'footer.disclaimer': '粉丝自发制作，非官方站 · 歌词版权属原作者',
  },
  'zh-Hant': {
    'site.name': 'SODA·FOLIO',
    'site.tagline': '蘇打綠歌詞、專輯、演出歌單與創作光譜',
    'site.description': '蘇打綠歌詞、專輯、演出歌單與創作光譜的收錄站。',

    'nav.lyrics': '歌詞',
    'nav.albums': '專輯',
    'nav.setlists': '演出歌單',
    'nav.spectrum': '創作光譜',
    'nav.stats': '統計',
    'nav.about': '關於',

    'action.theme.toDark': '深色',
    'action.theme.toLight': '淺色',
    'action.lang.toHant': '繁體',
    'action.lang.toHans': '簡體',

    'search.placeholder': '搜歌名、歌詞或拼音',
    'search.label': '搜尋',
    'search.empty': '沒有找到相關內容。',
    'search.hint': '輸入歌名、歌詞片段或拼音，例如 xiaoqingge。',
    'search.results': '結果',

    'home.entries': '站點內容',
    'home.recent': '最近更新',
    'home.about': '關於本站',
    'home.aboutText':
      '粉絲自發製作，非官方站。歌詞版權屬原作者，本站僅作記錄與檢索。',

    'lyrics.title': '歌詞',
    'lyrics.intro': '按收錄順序排列。每首歌有編號，不同錄音歸在同一個編號下。',
    'lyrics.count': '共 {n} 首',
    'lyrics.groupOther': '其他',
    'lyrics.source.label': '歌詞來源',
    'lyrics.source.booklet': '歌詞本',
    'lyrics.source.streaming': '串流',

    'albums.title': '專輯',
    'albums.intro': '錄音室專輯、現場與復刻。',
    'albums.count': '共 {n} 張',
    'albums.tracks': '曲目',
    'album.kind': '類型',
    'album.date': '發行',
    'album.trackCount': '共 {n} 首',
    'kind.studio': '錄音室專輯',
    'kind.live': '現場',
    'kind.compilation': '精選',
    'kind.single': '單曲',
    'kind.ep': 'EP',
    'kind.recut': '復刻',

    'setlists.title': '演出歌單',
    'setlists.intro': '按日期倒序。',
    'setlists.count': '共 {n} 場',
    'setlists.songs': '歌單',
    'setlist.date': '日期',
    'setlist.venue': '場地',
    'setlist.tour': '巡迴',

    'song.versions': '版本',
    'song.credits': '製作',
    'song.info': '資訊',
    'song.lyricist': '作詞',
    'song.composer': '作曲',
    'song.arranger': '編曲',
    'song.producer': '製作人',
    'song.album': '收錄',
    'song.released': '發行',
    'song.duration': '時長',
    'song.isrc': 'ISRC',
    'song.folio': '編號',
    'song.sameAlbum': '同專輯',
    'song.noLyrics': '暫無歌詞。',
    'song.tbd': '待錄入',

    'spectrum.title': '創作光譜',
    'spectrum.intro': '每行一張專輯，每格一首歌，顏色區分作詞者。',
    'spectrum.legendMajor': '多數作詞',
    'spectrum.legendOther': '其他作詞',
    'spectrum.empty': '錄入作品後，這裡會生成光譜。',

    'stats.title': '統計',
    'stats.intro': '數字全部由數據層直接算出。',
    'stats.songs': '作品',
    'stats.albums': '專輯',
    'stats.setlists': '演出',
    'stats.versions': '錄音版本',

    'about.title': '關於',
    'about.about': '關於本站',
    'about.data': '數據',
    'about.dataText': '數據以 YAML 入庫，構建時用 Zod 校驗；編號按收錄順序生成。',
    'about.contact': '聯絡',

    'empty.default': '尚未錄入。',
    'empty.dataHint': '在 src/data 下添加內容後即可顯示。',

    'a11y.skip': '跳到內容',
    'error.notFound': '頁面不存在',
    'action.back': '返回首頁',
    'footer.disclaimer': '粉絲自發製作，非官方站 · 歌詞版權屬原作者',
  },
} as const;

export type MessageKey = keyof (typeof messages)['zh-Hans'];

export function t(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  const raw = messages[lang][key] ?? messages[DEFAULT_LANG][key] ?? key;
  if (!vars) return raw;
  return Object.entries(vars).reduce<string>(
    (out, [k, v]) => out.replaceAll(`{${k}}`, String(v)),
    raw,
  );
}

/** 供客户端切换语言使用 */
export function getMessages(): typeof messages {
  return messages;
}
