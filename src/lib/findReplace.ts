export interface TextMatchRange {
  from: number;
  to: number;
}

export function findTextMatches(
  text: string,
  query: string,
  matchCase = false,
): TextMatchRange[] {
  if (!query) return [];
  const haystack = matchCase ? text : text.toLowerCase();
  const needle = matchCase ? query : query.toLowerCase();
  const matches: TextMatchRange[] = [];
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    matches.push({ from: idx, to: idx + query.length });
    idx = haystack.indexOf(needle, idx + Math.max(1, needle.length));
  }
  return matches;
}

export function replaceAllInText(
  text: string,
  query: string,
  replacement: string,
  matchCase = false,
): { result: string; count: number } {
  const matches = findTextMatches(text, query, matchCase);
  if (matches.length === 0) {
    return { result: text, count: 0 };
  }
  let out = '';
  let cursor = 0;
  for (const m of matches) {
    out += text.slice(cursor, m.from) + replacement;
    cursor = m.to;
  }
  out += text.slice(cursor);
  return { result: out, count: matches.length };
}
