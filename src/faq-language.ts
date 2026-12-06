export type SourceLanguage = 'ja' | 'en' | 'unknown';

function faqTextLanguage(text: string): SourceLanguage {
  const hasKana = /[\u3040-\u30ff]/u.test(text);
  const hasHan = /[\u3400-\u9fff]/u.test(text);
  const hasLatin = /[A-Za-z]/u.test(text);
  const hasNonAsciiLetter = [...text].some(char => /[^\x00-\x7f]/u.test(char) && /\p{L}/u.test(char));
  if (hasKana) return hasLatin ? 'unknown' : 'ja';
  if (hasHan || hasNonAsciiLetter || !hasLatin) return 'unknown';
  const englishMarkers = /\b(?:a|an|and|are|as|at|be|before|by|can|closed|do|does|fee|for|from|has|have|holiday|how|hours|in|is|it|may|must|no|not|of|on|only|open|office|or|please|submit|the|this|to|until|was|were|what|when|where|which|will|with|yes)\b/giu;
  return new Set([...text.matchAll(englishMarkers)].map(match => match[0].toLowerCase())).size >= 2 ? 'en' : 'unknown';
}

export function faqSourceLanguage(question: string, answer: string): SourceLanguage {
  const questionLanguage = faqTextLanguage(question);
  const answerLanguage = faqTextLanguage(answer);
  return questionLanguage === answerLanguage ? answerLanguage : 'unknown';
}

export function shouldOfferSpeech(sourceFallback: boolean, sourceLanguage?: SourceLanguage): boolean {
  return !(sourceFallback && sourceLanguage === 'unknown');
}
