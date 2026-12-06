import { describe, expect, test } from 'bun:test';
import { faqSourceLanguage, shouldOfferSpeech } from '../src/faq-language';
import { SAMPLE_FAQS } from '../src/sample-faqs';

describe('Japanese sample FAQ speech eligibility', () => {
  test('keeps authored Japanese samples in Japanese and offers speech', () => {
    for (const faq of SAMPLE_FAQS.ja) {
      expect(faqSourceLanguage(faq.question, faq.answer)).toBe('ja');
      expect(shouldOfferSpeech(false, faq.sourceLanguage)).toBe(true);
    }
  });

  test('keeps authored English samples in English and offers speech', () => {
    for (const faq of SAMPLE_FAQS.en) {
      expect(faqSourceLanguage(faq.question, faq.answer)).toBe('en');
      expect(shouldOfferSpeech(false, faq.sourceLanguage)).toBe(true);
    }
  });

  test('suppresses speech for an unknown-language source fallback', () => {
    expect(shouldOfferSpeech(true, 'unknown')).toBe(false);
  });
});
