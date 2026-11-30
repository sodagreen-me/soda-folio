import { pinyin } from 'pinyin-pro';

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
