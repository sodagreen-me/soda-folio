import { z } from 'zod';

/**
 * 数据层 schema。
 * 约定：
 * - 一切内容来自 src/data/*.yaml，构建时用本文件校验，校验失败即构建失败。
 * - 编号（S.001）与版本字母（a/b/c）由此处的顺序推导，不手写。
 */

const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

export const SCRIPT = z.enum(['zh-Hant', 'zh-Hans']);
export type Script = z.infer<typeof SCRIPT>;

const nonEmpty = z.string().min(1);

/* — 歌词：段落数组，每段是行数组；断行由数据决定，不由排版决定 — */
const stanza = z.array(nonEmpty).min(1);
export const stanzasSchema = z.array(stanza).min(1);
export type Stanzas = z.infer<typeof stanzasSchema>;

/** 歌词稿的来源：歌词本（默认）或流媒体 */
export const LYRIC_SOURCES = ['booklet', 'streaming'] as const;
export type LyricSource = (typeof LYRIC_SOURCES)[number];

export const lyricSheetSchema = z.object({
  source: z.enum(LYRIC_SOURCES).default('booklet'),
  script: SCRIPT,
  stanzas: stanzasSchema,
  /** 可选说明，例如「流媒体版省略了标点」 */
  note: z.string().optional(),
});
export type LyricSheet = z.infer<typeof lyricSheetSchema>;

/** 一个录音版本可以有多个歌词稿：不同来源、不同字形各存一份 */
export const lyricsSchema = z.array(lyricSheetSchema).min(1);

/* — 署名 — */
export const creditsSchema = z.object({
  lyricist: z.array(nonEmpty).default([]),
  composer: z.array(nonEmpty).default([]),
  arranger: z.array(nonEmpty).default([]),
  producer: z.array(nonEmpty).default([]),
});
export type Credits = z.infer<typeof creditsSchema>;

/* — 录音版本 — */
export const VERSION_KINDS = [
  'studio',
  'rerecorded',
  'live',
  'demo',
  'remix',
  'cover',
] as const;

export const versionSchema = z.object({
  id: nonEmpty.regex(SLUG, 'id 只能用小写字母、数字和连字符'),
  /** 版本名，如「苏打绿版」「In Summer 现场」 */
  label: z.string().optional(),
  kind: z.enum(VERSION_KINDS).default('studio'),
  albumId: z.string().optional(),
  releasedAt: z.string().regex(DATE, '日期格式 YYYY / YYYY-MM / YYYY-MM-DD').optional(),
  duration: z.string().regex(/^\d{1,2}:\d{2}$/, '时长格式 mm:ss').optional(),
  isrc: z.string().optional(),
  credits: creditsSchema.optional(),
  lyrics: lyricsSchema.optional(),
  /** 版本标题：复刻版带（苏打绿版）后缀、四季间奏在复刻版里用标点 */
  title: z.string().optional(),
  /** 版本级演唱者：个别版本是合唱/客座时覆盖作品级艺人 */
  artist: z.string().optional(),
  note: z.string().optional(),
});
export type Version = z.infer<typeof versionSchema>;

/* — 作品 — */
export const SONG_KINDS = ['song', 'interlude', 'instrumental', 'narration', 'silence'] as const;
export type SongKind = (typeof SONG_KINDS)[number];

export const songSchema = z.object({
  id: nonEmpty.regex(SLUG, 'id 只能用小写字母、数字和连字符'),
  title: nonEmpty,
  /** 作品类别：歌曲 / 间奏 / 器乐 / 口白 / 静音（后四种也编号，但不是歌词正文） */
  kind: z.enum(SONG_KINDS).default('song'),
  /** 演唱者；本站以苏打绿为主，之后可区分其他演唱者 */
  artist: z.string().default('苏打绿'),
  /** 同时属于吴青峰个人编号：在 S/Y 编号外再给一个 W 号（目前只有《窥》《是我的海》） */
  solo: z.boolean().default(false),
  titleEn: z.string().optional(),
  aliases: z.array(nonEmpty).default([]),
  versions: z.array(versionSchema).min(1, '至少需要一个录音版本'),
});
export type Song = z.infer<typeof songSchema>;

/* — 专辑 — */
export const ALBUM_KINDS = ['studio', 'live', 'compilation', 'single', 'ep'] as const;

/** 非歌曲轨道类型 */
export const TRACK_KINDS = ['interlude', 'narration', 'silence', 'instrumental'] as const;
export type TrackKind = (typeof TRACK_KINDS)[number];

export const albumSchema = z.object({
  id: nonEmpty.regex(SLUG),
  title: nonEmpty,
  /** 分组用的发行主体（苏打绿 / 鱼丁糸 / 吴青峰） */
  artist: z.string().default('苏打绿'),
  /** 发行者署名（可含合作者），显示成标签；缺省同 artist */
  credit: z.string().optional(),
  titleEn: z.string().optional(),
  kind: z.enum(ALBUM_KINDS),
  /** 复刻：可与 studio / live 叠加，界面上是 [ALBUM|LIVE] + [复刻] 两个标签 */
  rerecorded: z.boolean().default(false),
  /** 手动指定类型标签（如迷你实况同时挂 LIVE + EP）；不写则按 kind 推导 */
  tags: z.array(z.string()).optional(),
  /** 分碟名称，索引 0 对应 Disc 1 */
  discTitles: z.array(z.string()).optional(),
  releasedAt: nonEmpty.regex(DATE, '日期格式 YYYY / YYYY-MM / YYYY-MM-DD'),
  /** 流媒体上线日；与实体发行日不同时用 */
  streamingAt: z.string().regex(DATE).optional(),
  /** 发行备注：放在元数据区的「发行备注」一行 */
  releaseNote: z.string().optional(),
  cover: z.string().optional(),
  note: z.string().optional(),
  tracks: z
    .array(
      z
        .object({
          /** 歌曲轨道 */
          songId: z.string().optional(),
          versionId: z.string().optional(),
          /** 非歌曲轨道：间奏 / 口白 / 静音，标题照原作（四季专辑的标点标题） */
          title: z.string().optional(),
          track: z.enum(TRACK_KINDS).optional(),
          duration: z.string().regex(/^\d{1,2}:\d{2}$/).optional(),
          /** 碟号，默认 1；复刻与冬 未了原版都是多碟 */
          disc: z.number().int().min(1).default(1),
          /** 待补充：作品还没入库，先按 songId 生成链接（暂时 404） */
          pending: z.boolean().default(false),
        })
        .refine((track) => Boolean(track.songId) || Boolean(track.title), {
          message: '曲目需要 songId 或 title',
        })
        .refine((track) => !(track.songId && track.title) || track.pending, {
          message: '曲目不能同时是歌曲和独立标题（pending 除外）',
        })
        .refine((track) => !track.pending || Boolean(track.songId && track.title), {
          message: 'pending 曲目需要同时给 songId 与 title',
        }),
    )
    .default([]),
});
export type Album = z.infer<typeof albumSchema>;

/* — 演出歌单 — */
export const setlistSchema = z.object({
  id: nonEmpty.regex(SLUG),
  date: nonEmpty.regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式 YYYY-MM-DD'),
  city: z.string().optional(),
  venue: z.string().optional(),
  tour: z.string().optional(),
  note: z.string().optional(),
  entries: z
    .array(
      z.object({
        songId: z.string().optional(),
        /** 翻唱或未收录曲目，直接写标题 */
        title: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .default([]),
});
export type Setlist = z.infer<typeof setlistSchema>;

/* — 文件根 — */
export const songsFileSchema = z.object({ songs: z.array(songSchema) });
export const albumsFileSchema = z.object({ albums: z.array(albumSchema) });
export const setlistsFileSchema = z.object({ setlists: z.array(setlistSchema) });
