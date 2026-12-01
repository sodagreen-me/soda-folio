import { customPinyin, pinyin } from 'pinyin-pro';

/**
 * 多音字按词定音。
 *
 * pinyin-pro 默认取常用读音，歌名里的「喔」是叹词，读 o 而不是 wo：
 * 「你喔！」ni-o、「一起喔喔」yi-qi-o-o。
 * 只覆盖整词，歌词里「喔喔喔」（鸡鸣）依旧读 wo。
 *
 * 所有模块只从这里拿 pinyin，保证词典一定已注册。
 */
customPinyin({
  你喔: 'ni o',
  一起喔喔: 'yi qi o o',
});

export { pinyin };

/** 取标题的拼音首字母，用于索引分组；拉丁字母直接用，其余归到 # */
export function initialOf(title: string): string {
  const first = [...title.trim()][0] ?? '';
  if (/[A-Za-z]/.test(first)) return first.toUpperCase();
  if (/[0-9]/.test(first)) return '#';

  const initial = pinyin(first, { pattern: 'first', toneType: 'none' });
  const letter = initial.trim()[0]?.toUpperCase() ?? '';
  return /[A-Z]/.test(letter) ? letter : '#';
}

/** 完整拼音串，用于组内排序 */
export function pinyinSortKey(title: string): string {
  return pinyin(title, { toneType: 'none', type: 'array' })
    .join('')
    .toLowerCase()
    .replace(/\s+/g, '');
}
