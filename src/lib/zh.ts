import * as OpenCC from 'opencc-js';

/** 简体 → 繁体（台湾用字），只在构建期跑，不进浏览器 */
const toTW = OpenCC.Converter({ from: 'cn', to: 'tw' });

export function toHant(text: string): string {
  if (!text) return text;
  return toTW(text);
}
