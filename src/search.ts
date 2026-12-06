export type SearchableFAQ = { category: string; question: string; answer: string };

function normalize(value: string, locale: string): string {
  return value.normalize('NFKC').toLocaleLowerCase(locale).replace(/[\p{P}\p{S}\s]/gu, '');
}

function grams(value: string): Set<string> {
  const chars = Array.from(value);
  if (chars.length < 2) return new Set(chars);
  const result = new Set<string>();
  for (let i = 0; i < chars.length - 1; i++) result.add(chars[i] + chars[i + 1]);
  return result;
}

function similarity(query: string, question: string): number {
  if (!query || !question) return 0;
  const queryTerms = grams(query);
  const questionTerms = grams(question);
  let overlap = 0;
  for (const term of queryTerms) if (questionTerms.has(term)) overlap++;
  return (2 * overlap) / (queryTerms.size + questionTerms.size);
}

export function findMatches<T extends SearchableFAQ>(faqs: T[], query: string, locale = 'ja'): T[] {
  const normalizedQuery = normalize(query, locale);
  if (!normalizedQuery) return [];

  const exact = faqs.filter(faq => {
    const candidate = normalize(faq.question, locale);
    return normalizedQuery.length >= 5
      ? candidate.includes(normalizedQuery) || normalizedQuery.includes(candidate)
      : candidate === normalizedQuery;
  });
  if (exact.length) return exact.slice(0, 3);

  return faqs.map(faq => ({ faq, score: similarity(normalizedQuery, normalize(faq.question, locale)) }))
    .filter(match => match.score >= 0.34)
    .sort((a, b) => b.score - a.score || a.faq.question.localeCompare(b.faq.question, locale))
    .slice(0, 3)
    .map(match => match.faq);
}
