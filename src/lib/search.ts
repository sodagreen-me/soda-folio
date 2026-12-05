import MiniSearch from 'minisearch';
import { pinyin } from './pinyin';
import { folioLabel, songs } from './data';
import { toHant } from './zh';
import { tokenize } from './tokenize';

export interface SearchDoc {
  id: string;
  title: string;
  titleHant: string;
  aliases: string;
  folio: string;
  pinyin: string;
  initials: string;
  lyrics: string;
  url: string;
}

export const searchOptions = {
  fields: ['title', 'aliases', 'pinyin', 'initials', 'lyrics'],
  storeFields: ['title', 'titleHant', 'folio', 'url'],
  searchOptions: {
    boost: { title: 4, aliases: 2, pinyin: 3, initials: 3 },
    prefix: true,
    fuzzy: 0.2,
  },
  tokenize,
} as const;

function lyricsText(stanzas: readonly (readonly string[])[] | undefined): string {
  if (!stanzas) return '';
  return stanzas.flat().join(' ');
}

export function searchDocs(): SearchDoc[] {
  return songs.map((song) => {
    const titles = [song.title, ...song.aliases].filter(Boolean);
    const lyrics = song.versions
      .flatMap((version) =>
        (version.lyrics ?? []).map((sheet) => lyricsText(sheet.stanzas)),
      )
      .join(' ');

    return {
      id: song.id,
      title: song.title,
      titleHant: toHant(song.title),
      aliases: song.aliases.join(' '),
      folio: folioLabel(song),
      pinyin: pinyin(titles.join(' '), { toneType: 'none', type: 'array' }).join(''),
      initials: pinyin(titles.join(' '), { pattern: 'first', toneType: 'none', type: 'array' })
        .join('')
        .replace(/\s+/g, ''),
      lyrics,
      url: `/lyrics/${song.id}`,
    };
  });
}

/** 构建时生成并写入 /search-index.json */
export function buildSearchIndex(): string {
  const index = new MiniSearch<SearchDoc>({
    fields: [...searchOptions.fields],
    storeFields: [...searchOptions.storeFields],
    tokenize,
  });
  index.addAll(searchDocs());
  return JSON.stringify(index);
}
