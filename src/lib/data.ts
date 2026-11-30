import { parse } from 'yaml';
import type { ZodType } from 'zod';
import {
  LYRIC_SOURCES,
  albumsFileSchema,
  setlistsFileSchema,
  songsFileSchema,
  type Album,
  type LyricSheet,
  type LyricSource,
  type Script,
  type Setlist,
  type Song,
  type Version,
} from '../data/schema';

export type {
  Album,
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

export function folioOf(index: number): string {
  return `F.${String(index + 1).padStart(3, '0')}`;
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
  versions: VersionView[];
  primary: VersionView;
};

const songsData = readFile('songs', songsFileSchema);
const albumsData = readFile('albums', albumsFileSchema);
const setlistsData = readFile('setlists', setlistsFileSchema);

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

export const songs: SongView[] = songsData.songs.map((song, index) => {
  const folio = folioOf(index);
  const versions: VersionView[] = song.versions.map((version, vi) => ({
    ...version,
    letter: LETTERS[vi] ?? String(vi + 1),
    songId: song.id,
    songTitle: song.title,
    folio,
  }));
  const primary = versions[0];
  if (!primary) throw new Error(`[data] 作品 ${song.id} 至少需要一个版本`);
  return { ...song, number: index + 1, folio, versions, primary };
});

export const albums: Album[] = [...albumsData.albums].sort((a, b) =>
  a.releasedAt.localeCompare(b.releasedAt),
);

export const setlists: Setlist[] = [...setlistsData.setlists].sort((a, b) =>
  b.date.localeCompare(a.date),
);

assertIntegrity(songs, albums, setlists);

/* --------------------------------------------------------------------------
   查询
   -------------------------------------------------------------------------- */

export function songBySlug(slug: string): SongView | undefined {
  return songs.find((song) => song.id === slug);
}

export function albumBySlug(slug: string): Album | undefined {
  return albums.find((album) => album.id === slug);
}

export function albumTracks(album: Album): { song: SongView; version: VersionView }[] {
  return album.tracks.flatMap((track) => {
    const song = songBySlug(track.songId);
    if (!song) return [];
    const version = track.versionId
      ? song.versions.find((v) => v.id === track.versionId)
      : song.primary;
    const resolved = version ?? song.primary;
    return [{ song, version: resolved }];
  });
}

export function albumsOfSong(songId: string): Album[] {
  return albums.filter((album) => album.tracks.some((track) => track.songId === songId));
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
  return albums
    .filter((album) => album.tracks.length > 0)
    .map((album) => ({
      title: album.title,
      year: album.releasedAt.slice(0, 4),
      marks: albumTracks(album).map(({ version }) => ({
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
