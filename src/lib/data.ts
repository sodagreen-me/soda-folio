import { parse } from 'yaml';
import type { ZodType } from 'zod';
import {
  LYRIC_SOURCES,
  albumsFileSchema,
  compositionsFileSchema,
  setlistsFileSchema,
  songsFileSchema,
  writingsFileSchema,
  type Album,
  type Composition,
  type CompositionNumber,
  type LyricSheet,
  type LyricSource,
  type Script,
  type Setlist,
  type SongKind,
  type TrackKind,
  type Song,
  type Version,
  type Writing,
} from '../data/schema';

export type {
  Album,
  Composition,
  Writing,
  CompositionNumber,
  Credits,
  LyricSheet,
  LyricSource,
  Script,
  Setlist,
  Song,
  Stanzas,
  Version,
} from '../data/schema';
export { LYRIC_SOURCES } from '../data/schema';

/* --------------------------------------------------------------------------
   读取 src/data/*.yaml（构建时），用 Zod 校验，失败即构建失败。
   -------------------------------------------------------------------------- */

const rawFiles = import.meta.glob('../data/*.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

function readFile<T>(name: string, schema: ZodType<T>): T {
  const key = Object.keys(rawFiles).find((k) => k.endsWith(`/${name}.yaml`));
  if (!key) throw new Error(`[data] 找不到 src/data/${name}.yaml`);

  let parsed: unknown;
  try {
    parsed = parse(rawFiles[key] ?? '');
  } catch (error) {
    throw new Error(`[data] src/data/${name}.yaml 不是合法 YAML：${(error as Error).message}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  · ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`[data] src/data/${name}.yaml 校验未通过：\n${details}`);
  }
  return result.data;
}

/* --------------------------------------------------------------------------
   推导：编号与版本字母
   -------------------------------------------------------------------------- */

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** 编号前缀：按演唱者分组编号，S = 苏打绿，Y = 鱼丁糸，W = 吴青峰 */
const FOLIO_PREFIXES = [
  { artist: '苏打绿', prefix: 'S' },
  { artist: '鱼丁糸', prefix: 'Y' },
  { artist: '吴青峰', prefix: 'W' },
] as const;

/** 合作署名（如 Pada/苏打绿）按其中包含的发行主体归组 */
function folioPrefix(artist: string): string | undefined {
  return FOLIO_PREFIXES.find(({ artist: name }) => artist.includes(name))?.prefix;
}

export function folioOf(prefix: string, index: number): string {
  return `${prefix}.${String(index + 1).padStart(3, '0')}`;
}

export type VersionView = Version & {
  letter: string;
  songId: string;
  songTitle: string;
  folio: string;
};

export type SongView = Omit<Song, 'versions'> & {
  number: number;
  folio: string;
  /** 跨体系作品（《窥》《是我的海》）同时拥有的 W 编号 */
  soloFolio?: string;
  versions: VersionView[];
  primary: VersionView;
};

const songsData = readFile('songs', songsFileSchema);
const albumsData = readFile('albums', albumsFileSchema);
const setlistsData = readFile('setlists', setlistsFileSchema);
const compositionsData = readFile('compositions', compositionsFileSchema);
const writingsData = readFile('writings', writingsFileSchema);

/* --------------------------------------------------------------------------
   交叉校验
   -------------------------------------------------------------------------- */

function assertIntegrity(songs: SongView[], albums: Album[], setlists: Setlist[]): void {
  const problems: string[] = [];

  const seen = new Set<string>();
  for (const song of songs) {
    if (seen.has(song.id)) problems.push(`作品 id 重复：${song.id}`);
    seen.add(song.id);

    const versionIds = new Set<string>();
    for (const version of song.versions) {
      if (versionIds.has(version.id)) {
        problems.push(`作品 ${song.id} 的版本 id 重复：${version.id}`);
      }
      versionIds.add(version.id);
    }
  }

  const albumIds = new Set(albums.map((album) => album.id));
  for (const album of albums) {
    for (const track of album.tracks) {
      if (!track.songId || track.pending) continue; // 非歌曲轨道 / 待补充曲目
      const song = songs.find((item) => item.id === track.songId);
      if (!song) {
        problems.push(`专辑 ${album.id} 引用了不存在的作品：${track.songId}`);
        continue;
      }
      if (track.versionId && !song.versions.some((v) => v.id === track.versionId)) {
        problems.push(
          `专辑 ${album.id} 引用了作品 ${song.id} 不存在的版本：${track.versionId}`,
        );
      }
    }
  }

  for (const song of songs) {
    for (const version of song.versions) {
      if (version.albumId && !albumIds.has(version.albumId)) {
        problems.push(`作品 ${song.id} 的版本 ${version.id} 引用了不存在的专辑：${version.albumId}`);
      }
    }
  }

  const songIds = new Set(songs.map((song) => song.id));
  for (const setlist of setlists) {
    for (const entry of setlist.entries) {
      if (entry.songId && !songIds.has(entry.songId)) {
        problems.push(`演出 ${setlist.id} 引用了不存在的作品：${entry.songId}`);
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(`[data] 数据之间存在问题：\n${problems.map((p) => `  · ${p}`).join('\n')}`);
  }
}

const firstSeen = (song: Song): string => {
  const dates = song.versions
    .map((version) => version.releasedAt)
    .filter((date): date is string => Boolean(date))
    .sort();
  return dates[0] ?? '9999';
};

// 作品按「首次出现」的时间排，早的在前；同日保持数据顺序
const orderedSongs = songsData.songs
  .map((song, index) => ({ song, index }))
  .sort(
    (a, b) =>
      firstSeen(a.song).localeCompare(firstSeen(b.song)) || a.index - b.index,
  );

// 作品进入吴青峰 W 编号的日期：吴青峰作品看首次发行；标 solo 的跨体系作品看吴青峰版本的首次发行
const soloDate = (song: Song): string | undefined => {
  if (song.artist.includes('吴青峰')) return firstSeen(song);
  if (!song.solo) return undefined;
  const dates = song.versions
    .filter((version) => (version.artist ?? '').includes('吴青峰'))
    .map((version) => version.releasedAt)
    .filter((date): date is string => Boolean(date))
    .sort();
  return dates[0];
};

const soloSongs = songsData.songs
  .map((song, index) => ({ song, index, date: soloDate(song) }))
  .filter((entry): entry is { song: Song; index: number; date: string } =>
    Boolean(entry.date),
  )
  .sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index);

// W 编号：吴青峰作品 + 标 solo 的跨体系作品（《窥》《是我的海》）
const soloFolios = new Map(
  soloSongs.map(({ song }, index) => [song.id, folioOf('W', index)]),
);

// S / Y 编号在各自演唱者内计数：苏打绿 S.001…、鱼丁糸 Y.001…
const folioCounters = new Map<string, number>();

export const songs: SongView[] = orderedSongs.map(({ song }) => {
  const prefix = folioPrefix(song.artist);
  if (!prefix) {
    throw new Error(
      `[data] 作品 ${song.id} 的演唱者「${song.artist}」还没有编号前缀，请在 data.ts 的 FOLIO_PREFIXES 里补上`,
    );
  }

  let folio: string;
  let number: number;
  if (prefix === 'W') {
    const solo = soloFolios.get(song.id);
    if (!solo) throw new Error(`[data] 作品 ${song.id} 缺少 W 编号`);
    folio = solo;
    number = Number(solo.slice(2));
  } else {
    const count = folioCounters.get(prefix) ?? 0;
    folioCounters.set(prefix, count + 1);
    folio = folioOf(prefix, count);
    number = count + 1;
  }

  const soloFolio = prefix !== 'W' && song.solo ? soloFolios.get(song.id) : undefined;
  if (song.solo && !soloFolio && prefix !== 'W') {
    throw new Error(`[data] 作品 ${song.id} 标了 solo，但没有吴青峰版本，无法计算 W 编号`);
  }

  // 版本按发行时间排序（早的在前），版本字母 a/b/c 随之分配
  const ordered = [...song.versions].sort((a, b) => {
    const da = a.releasedAt ?? '';
    const db = b.releasedAt ?? '';
    return da.localeCompare(db);
  });

  const versions: VersionView[] = ordered.map((version, vi) => ({
    ...version,
    letter: LETTERS[vi] ?? String(vi + 1),
    songId: song.id,
    songTitle: song.title,
    folio,
  }));
  const primary = versions[0];
  if (!primary) throw new Error(`[data] 作品 ${song.id} 至少需要一个版本`);
  return { ...song, number, folio, soloFolio, versions, primary };
});

/** 列表与页面上的编号：跨体系作品同时显示 S 与 W（如 S.012 / W.063） */
export function folioLabel(song: Pick<SongView, 'folio' | 'soloFolio'>): string {
  return song.soloFolio ? `${song.folio} / ${song.soloFolio}` : song.folio;
}

/** 作品级艺人标签：双编号作品同时带苏打绿与吴青峰两个标签 */
export function artistLabels(song: Pick<SongView, 'artist' | 'soloFolio'>): string[] {
  if (song.soloFolio && !song.artist.includes('吴青峰')) {
    return [song.artist, '吴青峰'];
  }
  return [song.artist];
}

/** 专辑按发行时间倒序（精确到日） */
export const albums: Album[] = [...albumsData.albums].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
);

export const setlists: Setlist[] = [...setlistsData.setlists].sort((a, b) =>
  b.date.localeCompare(a.date),
);

assertIntegrity(songs, albums, setlists);

/* --------------------------------------------------------------------------
   创作记录：与作品交叉校验
   -------------------------------------------------------------------------- */


/** 团体署名（苏打绿）与个人署名都算他参与这一段创作 */
function creditedBy(value: Set<string>, name: string, fallback: string): boolean {
  for (const item of value) if (item.includes(name) || item.includes(fallback)) return true;
  return false;
}

/** 一条创作挂了站内作品时，词曲参与情况不能和作品署名打架 */
function assertCompositionIntegrity(items: Composition[], songList: SongView[]): void {
  const problems: string[] = [];
  const byId = new Map(songList.map((song) => [song.id, song]));
  const albumIds = new Set(albums.map((album) => album.id));
  const seen = new Set<string>();

  for (const item of items) {
    if (seen.has(item.id)) problems.push(`创作记录 id 重复：${item.id}`);
    seen.add(item.id);

    if (item.first?.albumId && !albumIds.has(item.first.albumId)) {
      problems.push(`创作记录 ${item.id} 的首次发行专辑不存在：${item.first.albumId}`);
    }
    for (const include of item.includes ?? []) {
      if (include.albumId && !albumIds.has(include.albumId)) {
        problems.push(`创作记录 ${item.id} 的收录专辑不存在：${include.albumId}`);
      }
    }

    if (!item.songId) continue;
    const song = byId.get(item.songId);
    if (!song) {
      problems.push(`创作记录 ${item.id} 指向不存在的作品：${item.songId}`);
      continue;
    }

    const credits = song.versions.flatMap((version) => (version.credits ? [version.credits] : []));
    const lyricists = new Set(credits.flatMap((credit) => credit.lyricist));
    const composers = new Set(credits.flatMap((credit) => credit.composer));

    if (item.lyric && lyricists.size > 0 && !creditedBy(lyricists, '吴青峰', '苏打绿')) {
      problems.push(`创作记录 ${item.id} 标了作词，但作品 ${song.id} 的署名里没有吴青峰`);
    }
    if (item.music && composers.size > 0 && !creditedBy(composers, '吴青峰', '苏打绿')) {
      problems.push(`创作记录 ${item.id} 标了作曲，但作品 ${song.id} 的署名里没有吴青峰`);
    }
  }

  if (problems.length > 0) {
    throw new Error(`[data] src/data/compositions.yaml 校验未通过：\n${problems.map((p) => `  · ${p}`).join('\n')}`);
  }
}

assertCompositionIntegrity(compositionsData.compositions, songs);

/** 每年他本人给出的创作数量；同一年的曲目数不能超过它 */
const compositionYearCounts = new Map<number | string, { count: number; approx: boolean }>();
for (const entry of compositionsData.counts) {
  if (compositionYearCounts.has(entry.year)) {
    throw new Error(`[data] compositions.yaml 的 counts 里年份重复：${entry.year}`);
  }
  compositionYearCounts.set(entry.year, { count: entry.count, approx: entry.approx });
}
for (const [year, { count: total }] of compositionYearCounts) {
  const recorded = compositionsData.compositions.filter((item) => item.created === year).length;
  if (recorded > total) {
    throw new Error(
      `[data] compositions.yaml 里 ${year} 年录了 ${recorded} 首，超过当年创作数量 ${total}`,
    );
  }
}

/** 专辑类型标签：复刻 = ALBUM + 复刻 两个标签 */
export type AlbumTagId = 'album' | 'ep' | 'single' | 'live' | 'compilation' | 'rerecorded';

export function albumTags(album: Pick<Album, 'kind' | 'rerecorded' | 'tags'>): AlbumTagId[] {
  if (album.tags && album.tags.length > 0) {
    const base = album.tags as AlbumTagId[];
    return album.rerecorded ? [...base, 'rerecorded'] : base;
  }
  const base: AlbumTagId =
    album.kind === 'live'
      ? 'live'
      : album.kind === 'single'
        ? 'single'
        : album.kind === 'ep'
          ? 'ep'
          : album.kind === 'compilation'
            ? 'compilation'
            : 'album';
  return album.rerecorded ? [base, 'rerecorded'] : [base];
}

/* --------------------------------------------------------------------------
   查询
   -------------------------------------------------------------------------- */

export function songBySlug(slug: string): SongView | undefined {
  return songs.find((song) => song.id === slug);
}

export function albumBySlug(slug: string): Album | undefined {
  return albums.find((album) => album.id === slug);
}

export type AlbumTrack =
  | { type: 'song'; no: number; disc: number; song: SongView; version: VersionView }
  | {
      type: 'other';
      no: number;
      disc: number;
      title: string;
      track: TrackKind;
      duration?: string;
    }
  | {
      type: 'pending';
      no: number;
      disc: number;
      songId: string;
      title: string;
      duration?: string;
    };

/** 专辑曲目：歌曲会解析出作品与录音，非歌曲轨道（间奏/口白/静音）只保留标题与位置 */
export function albumTracks(album: Album): AlbumTrack[] {
  const counters = new Map<number, number>();

  return album.tracks.flatMap((track): AlbumTrack[] => {
    const disc = track.disc ?? 1;
    const no = (counters.get(disc) ?? 0) + 1;
    counters.set(disc, no);

    if (track.pending && track.songId) {
      return [
        {
          type: 'pending',
          no,
          disc,
          songId: track.songId,
          title: track.title ?? '',
          duration: track.duration,
        },
      ];
    }

    if (track.songId) {
      const song = songBySlug(track.songId);
      if (!song) return [];
      const version = track.versionId
        ? song.versions.find((v) => v.id === track.versionId)
        : song.primary;
      return [{ type: 'song', no, disc, song, version: version ?? song.primary }];
    }

    return [
      {
        type: 'other',
        no,
        disc,
        title: track.title ?? '',
        track: track.track ?? 'interlude',
        duration: track.duration,
      },
    ];
  });
}

/** 只取歌曲轨道 */
export function albumSongs(album: Album): Extract<AlbumTrack, { type: 'song' }>[] {
  return albumTracks(album).filter(
    (track): track is Extract<AlbumTrack, { type: 'song' }> => track.type === 'song',
  );
}

/** 一个作品所在的专辑，以及该专辑用的是哪个录音版本 */
export function appearances(song: SongView): { album: Album; version: VersionView }[] {
  const seen = new Set<string>();
  const result: { album: Album; version: VersionView }[] = [];

  for (const album of albums) {
    for (const track of album.tracks) {
      if (!track.songId || track.songId !== song.id) continue;
      if (seen.has(album.id)) break;
      const version = track.versionId
        ? song.versions.find((item) => item.id === track.versionId)
        : song.primary;
      seen.add(album.id);
      result.push({ album, version: version ?? song.primary });
      break;
    }
  }

  // 收录于：按发行时间从旧到新
  return result.sort((a, b) => a.album.releasedAt.localeCompare(b.album.releasedAt));
}

/** 该版本显示的标题：版本有标题就用版本的（复刻版后缀、标点），否则用作品标题 */
export function displayTitle(song: SongView, version?: VersionView): string {
  return version?.title ?? song.title;
}

/** 作品页的规范地址：第一个版本用短链，其余版本带版本段 */
export function songHref(song: SongView, version?: VersionView): string {
  if (!version || version.id === song.primary.id) return `/lyrics/${song.id}`;
  return `/lyrics/${song.id}/${version.id}`;
}

/** 作品所属专辑（取第一个录音版本的 albumId） */
export function primaryAlbumOf(song: SongView): Album | undefined {
  const albumId = song.primary.albumId;
  return albumId ? albumBySlug(albumId) : undefined;
}

export function setlistEntries(setlist: Setlist) {
  return setlist.entries.map((entry) => ({
    ...entry,
    song: entry.songId ? songBySlug(entry.songId) : undefined,
  }));
}

/* --------------------------------------------------------------------------
   歌词稿：同一个录音版本可能有「歌词本」「流媒体」两份文本
   -------------------------------------------------------------------------- */

/** 该版本实际有哪些来源，按 booklet → streaming 的固定顺序 */
export function lyricSources(version: VersionView): LyricSource[] {
  const present = new Set((version.lyrics ?? []).map((sheet) => sheet.source));
  return LYRIC_SOURCES.filter((source) => present.has(source));
}

/** 取某来源的稿子；同来源有多种字形时优先 preferredScript */
export function lyricSheet(
  version: VersionView,
  source: LyricSource,
  preferredScript?: Script,
): LyricSheet | undefined {
  const sheets = (version.lyrics ?? []).filter((sheet) => sheet.source === source);
  if (sheets.length === 0) return undefined;
  if (preferredScript) {
    const match = sheets.find((sheet) => sheet.script === preferredScript);
    if (match) return match;
  }
  return sheets[0];
}

/* --------------------------------------------------------------------------
   统计与光谱（全部由数据算出，不写死任何作者）
   -------------------------------------------------------------------------- */

export const stats = {
  songs: songs.length,
  albums: albums.length,
  setlists: setlists.length,
  versions: songs.reduce((sum, song) => sum + song.versions.length, 0),
};

/** 出现次数最多的作词者：只用于给光谱分色，不在界面里写死名字 */
export function dominantLyricist(): string | undefined {
  const counts = new Map<string, number>();
  for (const song of songs) {
    for (const version of song.versions) {
      for (const name of version.credits?.lyricist ?? []) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
  }
  let top: string | undefined;
  let max = 0;
  for (const [name, count] of counts) {
    if (count > max) {
      max = count;
      top = name;
    }
  }
  return top;
}

export type SpectrumMark = { major: boolean; label: string };

export type SpectrumRow = {
  title: string;
  year: string;
  marks: SpectrumMark[];
};

export function spectrumRows(): SpectrumRow[] {
  const major = dominantLyricist();
  return [...albums]
    .sort((a, b) => a.releasedAt.localeCompare(b.releasedAt))
    .filter((album) => album.tracks.length > 0)
    .map((album) => ({
      title: album.title,
      year: album.releasedAt.slice(0, 4),
      marks: albumSongs(album).map(({ version }) => ({
        major:
          !major || (version.credits?.lyricist ?? []).includes(major),
        label: `${album.title} · ${version.songTitle}`,
      })),
    }));
}

/** 最近更新：按版本发行时间倒序，取前 n 条 */
export function recentVersions(limit = 5): VersionView[] {
  return songs
    .flatMap((song) => song.versions)
    .filter((version) => Boolean(version.releasedAt))
    .sort((a, b) => (b.releasedAt ?? '').localeCompare(a.releasedAt ?? ''))
    .slice(0, limit);
}

/* --------------------------------------------------------------------------
   创作记录：创作光谱
   -------------------------------------------------------------------------- */

export type CompositionInclude = {
  year?: number;
  album?: string;
  albumId?: string;
};

export type CompositionView = Composition & {
  song?: SongView;
  /** 现行编号（v2），缺则退回旧版 */
  current?: string;
  /** 旧版编号（v1） */
  previous?: string;
  /** 两版编号不一样，表格里需要画出沿革 */
  changed: boolean;
  /** 首次发行：年份、演唱者、专辑（有 albumId 则可跳转） */
  firstBy?: string;
  firstYear?: number;
  firstAlbum?: string;
  firstAlbumId?: string;
  /** 后续收录（备注列前半段） */
  includes: CompositionInclude[];
  /** 备注列的自由文字：原名、合写等 */
  note?: string;
};

/** 创作年可能是 2008，也可能是 2008-2009：排序只看起始年 */
function startYear(value: number | string | undefined): number {
  if (value === undefined) return Number.POSITIVE_INFINITY;
  return typeof value === 'number' ? value : Number(value.slice(0, 4));
}

/** 编号可能写成单个字符串，也可能写成数组（合号 / 拆号） */
function numberList(value: CompositionNumber | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/** 排序序号：取编号尾部的数字，没有编号的排在同一年末尾 */
function numberOf(value: CompositionNumber | undefined): number {
  const last = numberList(value).at(-1);
  if (!last) return Number.POSITIVE_INFINITY;
  return Number(last.slice(last.lastIndexOf('.') + 1));
}

export const compositions: Composition[] = compositionsData.compositions;

type CompositionEntry = { view: CompositionView; index: number; order: number };

const albumTitles = new Map(albums.map((album) => [album.id, album.title]));

const compositionEntries: CompositionEntry[] = compositions.map((item, index) => {
  const song = item.songId ? songs.find((entry) => entry.id === item.songId) : undefined;
  const previous = numberList(item.number?.v1).join('、');
  const current = numberList(item.number?.v2).join('、') || previous;
  const explicit = item.first;
  // 没写 first 时，回退到站内作品最早那一版：年份、演唱者、专辑都从版本推
  const fallbackYear = song?.primary.releasedAt
    ? Number(song.primary.releasedAt.slice(0, 4))
    : undefined;
  const albumId = explicit?.albumId ?? (explicit ? undefined : song?.primary.albumId);

  return {
    view: {
      ...item,
      song,
      previous: previous || undefined,
      current: current || undefined,
      changed: Boolean(previous && current && previous !== current),
      firstBy: explicit?.by ?? song?.primary.artist ?? song?.artist,
      firstYear: explicit?.year ?? fallbackYear,
      firstAlbumId: albumId,
      firstAlbum: explicit?.album ?? (albumId ? albumTitles.get(albumId) : undefined),
      includes: (item.includes ?? []).map((include) => ({
        year: include.year,
        albumId: include.albumId,
        album: include.album ?? (include.albumId ? albumTitles.get(include.albumId) : undefined),
      })),
    },
    index,
    order: numberOf(item.number?.v2 ?? item.number?.v1),
  };
});

const compositionViews: CompositionView[] = compositionEntries
  .sort(
    (a, b) => startYear(a.view.created) - startYear(b.view.created) || a.order - b.order || a.index - b.index,
  )
  .map(({ view }) => view);

export type CompositionYear = {
  year: number | string | null;
  /** 他本人给出的当年创作数量；未登记则为 undefined */
  total?: number;
  /** 数量是约数（「20+」） */
  approx?: boolean;
  rows: CompositionView[];
};

/** 已录入条数与他给出的创作总数（没登记数量的年份按已录入算） */
export function compositionTotals(): { recorded: number; total: number } {
  const groups = compositionYears();
  return {
    recorded: compositionViews.length,
    total: groups.reduce((sum, group) => sum + (group.total ?? group.rows.length), 0),
  };
}

/** 按创作年份分组；创作年未详的归入最后一组（year 为 null） */
export function compositionYears(): CompositionYear[] {
  const groups: CompositionYear[] = [];
  for (const view of compositionViews) {
    const year = view.created ?? null;
    const last = groups.at(-1);
    if (last && last.year === year) last.rows.push(view);
    else {
      const entry = year === null ? undefined : compositionYearCounts.get(year);
      groups.push({ year, total: entry?.count, approx: entry?.approx, rows: [view] });
    }
  }
  return groups;
}

/* --------------------------------------------------------------------------
   词曲创作：按发表年的大表
   -------------------------------------------------------------------------- */

export type WritingInclude = {
  year?: number;
  album?: string;
  albumId?: string;
};

export type WritingView = Omit<Writing, 'includes'> & {
  song?: SongView;
  includes: WritingInclude[];
  /** 表里显示的专辑名：写了 album 用它，否则退回 albumId 对应的发行物标题 */
  albumTitle?: string;
};

/** 挂了站内作品时，词曲参与情况不能和作品署名打架；编号必须能在创作光谱里找到 */
function assertWritingIntegrity(items: Writing[], songList: SongView[], itemList: Composition[]): void {
  const problems: string[] = [];
  const songsById = new Map(songList.map((song) => [song.id, song]));
  const qfNumbers = new Set<string>();
  for (const item of itemList) {
    for (const raw of [item.number?.v1, item.number?.v2]) {
      if (raw === undefined) continue;
      for (const value of Array.isArray(raw) ? raw : [raw]) qfNumbers.add(value);
    }
  }

  const albumIds = new Set(albums.map((album) => album.id));
  const compositionIds = new Set(itemList.map((item) => item.id));

  for (const item of items) {
    const label = item.title + '（' + item.by + '）';
    if (item.sameAs !== undefined && !compositionIds.has(item.sameAs)) {
      problems.push('词曲创作「' + label + '」关联的创作不存在：' + item.sameAs);
    }
    for (const include of item.includes) {
      if (include.albumId !== undefined && !albumIds.has(include.albumId)) {
        problems.push('词曲创作「' + label + '」的收录专辑不存在：' + include.albumId);
      }
    }
    if (item.albumId !== undefined && !albumIds.has(item.albumId)) {
      problems.push('词曲创作「' + label + '」的专辑不存在：' + item.albumId);
    }
    if (item.qf !== undefined && !qfNumbers.has(item.qf)) {
      problems.push('词曲创作「' + label + '」的编号 ' + item.qf + ' 在 compositions.yaml 里不存在');
    }
    if (item.songId === undefined) continue;
    const song = songsById.get(item.songId);
    if (!song) {
      problems.push('词曲创作「' + label + '」指向不存在的作品：' + item.songId);
      continue;
    }
    const credits = song.versions.flatMap((version) => (version.credits ? [version.credits] : []));
    const lyricists = new Set(credits.flatMap((credit) => credit.lyricist));
    const composers = new Set(credits.flatMap((credit) => credit.composer));
    if (item.lyric && lyricists.size > 0 && !creditedBy(lyricists, '吴青峰', '苏打绿')) {
      problems.push('词曲创作「' + label + '」标了作词，但作品 ' + song.id + ' 的署名里没有吴青峰');
    }
    if (item.music && composers.size > 0 && !creditedBy(composers, '吴青峰', '苏打绿')) {
      problems.push('词曲创作「' + label + '」标了作曲，但作品 ' + song.id + ' 的署名里没有吴青峰');
    }
  }

  if (problems.length > 0) {
    const body = problems.map((problem) => '  · ' + problem).join('\n');
    throw new Error('[data] src/data/writings.yaml 校验未通过：\n' + body);
  }
}

assertWritingIntegrity(writingsData.writings, songs, compositionsData.compositions);

/** 按发表年排序；同一年内保持文件里的顺序，未发表排最后 */
const albumTitlesById = new Map(albums.map((album) => [album.id, album.title]));

const writingViews: WritingView[] = writingsData.writings
  .map((item) => ({
    ...item,
    song: item.songId === undefined ? undefined : songs.find((song) => song.id === item.songId),
    albumTitle:
      item.album ??
      (item.albumId === undefined ? undefined : albumTitlesById.get(item.albumId)),
    includes: item.includes.map((include) => ({
      year: include.year,
      album:
        include.album ??
        (include.albumId === undefined ? undefined : albumTitlesById.get(include.albumId)),
      albumId: include.albumId,
    })),
  }))
  .sort((a, b) => (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY));

export type WritingYear = {
  year: number | null;
  rows: WritingView[];
};

export const writings: WritingView[] = writingViews;

/** 在创作年表里找不到记录的作品：编号、站内作品、曲名三样都对不上创作条目 */
export function unclearWritings(): WritingView[] {
  const tracked = new Set<string>();
  const trackedTitles = new Set<string>();
  for (const item of compositionsData.compositions) {
    trackedTitles.add(item.title.trim());
    if (item.number?.v1) for (const value of Array.isArray(item.number.v1) ? item.number.v1 : [item.number.v1]) tracked.add(value);
    if (item.number?.v2) for (const value of Array.isArray(item.number.v2) ? item.number.v2 : [item.number.v2]) tracked.add(value);
    if (item.songId) tracked.add(item.songId);
  }
  return writingViews
    .filter(
      (view) =>
        (view.qf === undefined || !tracked.has(view.qf)) &&
        (view.songId === undefined || !tracked.has(view.songId)) &&
        view.sameAs === undefined &&
        !trackedTitles.has(view.title.trim()),
    )
    .sort((a, b) => (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY));
}

/** 按发表年分组；年份未详的归入最后一组 */
export function writingYears(): WritingYear[] {
  const groups: WritingYear[] = [];
  for (const view of writingViews) {
    const year = view.year ?? null;
    const last = groups.at(-1);
    if (last && last.year === year) last.rows.push(view);
    else groups.push({ year, rows: [view] });
  }
  return groups;
}
