export interface WordFrequencyItem {
  word: string;
  count: number;
}

export interface AdvancedDocumentStats {
  words: number;
  charsWithSpaces: number;
  charsWithoutSpaces: number;
  paragraphs: number;
  sentences: number;
  readingTimeMinutes: number;
  topWords: WordFrequencyItem[];
}

const STOP_WORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau', 'ini', 'itu',
  'adalah', 'sebagai', 'dalam', 'akan', 'oleh', 'juga', 'sudah', 'tidak', 'ada', 'bisa',
  'dapat', 'kita', 'kami', 'anda', 'saya', 'mereka', 'lebih', 'seperti', 'karena', 'jika',
  'the', 'and', 'to', 'of', 'in', 'a', 'is', 'that', 'for', 'on', 'with', 'as', 'by', 'it',
  'are', 'be', 'or', 'an', 'this', 'from', 'at',
]);

export function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|h1|h2|h3|h4|h5|h6|li|blockquote|div|tr|pre)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function computeAdvancedStats(html: string): AdvancedDocumentStats {
  const rawText = htmlToPlainText(html);
  const normalized = rawText.replace(/[ \t]+/g, ' ').trim();

  const wordsList = normalized
    ? normalized.split(/\s+/).filter((w) => w.length > 0)
    : [];
  const words = wordsList.length;

  const flatText = normalized.replace(/\n+/g, ' ');
  const charsWithSpaces = flatText.length;
  const charsWithoutSpaces = flatText.replace(/\s+/g, '').length;

  // Paragraph count based on non-empty block lines or HTML block tags
  const blockMatches = html.match(/<(p|h1|h2|h3|h4|h5|h6|li|blockquote|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi) || [];
  const nonEmptyHtmlBlocks = blockMatches.filter((blk) => {
    const inner = blk.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim();
    return inner.length > 0;
  }).length;
  const fallbackParagraphs = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean).length;
  const paragraphs = nonEmptyHtmlBlocks > 0 ? nonEmptyHtmlBlocks : fallbackParagraphs;

  // Sentence count
  const sentenceParts = flatText
    .split(/[.!?]+(?:\s|$)/)
    .map((s) => s.trim())
    .filter((s) => /[a-zA-Z0-9\u00C0-\u024F]/.test(s));
  const sentences = words > 0 ? Math.max(1, sentenceParts.length) : 0;

  // Average reading speed ~200 words/minute
  const readingTimeMinutes = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;

  // Frequency count (ignoring punctuation & short stop words)
  const freq = new Map<string, number>();
  for (const token of wordsList) {
    const cleaned = token
      .toLowerCase()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (cleaned.length < 2 || STOP_WORDS.has(cleaned)) continue;
    freq.set(cleaned, (freq.get(cleaned) || 0) + 1);
  }

  const topWords: WordFrequencyItem[] = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  return {
    words,
    charsWithSpaces,
    charsWithoutSpaces,
    paragraphs,
    sentences,
    readingTimeMinutes,
    topWords,
  };
}
