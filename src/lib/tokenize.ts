/** 中英混排的检索分词：CJK 取单字与双字，拉丁与数字按词 */
export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  const chunks = text.toLowerCase().match(/[\u4e00-\u9fff]+|[a-z0-9]+/g) ?? [];
  for (const chunk of chunks) {
    if (/^[a-z0-9]+$/.test(chunk)) {
      tokens.push(chunk);
      continue;
    }
    const chars = [...chunk];
    for (let i = 0; i < chars.length; i += 1) {
      const char = chars[i];
      if (char) tokens.push(char);
      const next = chars[i + 1];
      if (next) tokens.push(char + next);
    }
  }
  return tokens;
}
