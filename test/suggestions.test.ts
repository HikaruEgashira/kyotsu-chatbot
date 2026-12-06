import { expect, test } from 'bun:test';
import { nearestPrefecture, normalizeProfile, suggestQuestions } from '../src/suggestions';

const faqs = [
  { id: 'a', category: 'カード', question: 'マイナンバーとは何ですか。' },
  { id: 'b', category: 'カード', question: '子供でもマイナンバーカードの申請はできますか。' },
  { id: 'c', category: '高齢', question: '高齢で認知症の親が市役所に行けません。どうしたらよいですか。' },
  { id: 'd', category: '保険', question: 'マイナンバーカードを保険証として使えますか。' },
];

test('age band changes the first suggestion', () => {
  expect(suggestQuestions(faqs, { ageBand: 'under18', prefecture: '' })[0]?.id).toBe('b');
  expect(suggestQuestions(faqs, { ageBand: 'senior', prefecture: '' })[0]?.id).toBe('c');
  expect(suggestQuestions(faqs, { ageBand: 'adult', prefecture: '' })[0]?.id).toBe('d');
});

test('suggestions spread across categories and respect the limit', () => {
  const ids = suggestQuestions(faqs, { ageBand: '', prefecture: '' }, 3).map(faq => faq.id);
  expect(ids).toHaveLength(3);
  expect(new Set(ids.map(id => faqs.find(faq => faq.id === id)!.category)).size).toBe(3);
});

test('a selected prefecture favours window and municipality questions', () => {
  expect(suggestQuestions(faqs, { ageBand: '', prefecture: '東京都' })[0]?.id).toBe('c');
});

test('current position maps to the nearest prefecture on the device', () => {
  expect(nearestPrefecture(35.68, 139.76)).toBe('東京都');
  expect(nearestPrefecture(34.69, 135.5)).toBe('大阪府');
  expect(nearestPrefecture(Number.NaN, 0)).toBe('');
});

test('stored profiles drop unknown values', () => {
  expect(normalizeProfile({ ageBand: 'x', prefecture: 'Mars' })).toEqual({ ageBand: '', prefecture: '' });
  expect(normalizeProfile({ ageBand: 'senior', prefecture: '沖縄県' })).toEqual({ ageBand: 'senior', prefecture: '沖縄県' });
  expect(normalizeProfile(null)).toEqual({ ageBand: '', prefecture: '' });
});

test('duplicate questions are suggested once', () => {
  const dup = [
    { id: 'x1', category: 'A', question: '電子証明書とは何ですか。' },
    { id: 'x2', category: 'B', question: '電子証明書とは何ですか。' },
    { id: 'x3', category: 'C', question: '暗証番号は必要ですか。' },
  ];
  expect(suggestQuestions(dup, { ageBand: '', prefecture: '' }, 3).map(faq => faq.question).length).toBe(2);
});

test('age relevance outranks a broad municipality match', () => {
  const list = [
    { id: 'p', category: 'A', question: '高齢で認知症の親が市役所に行けません。どうしたらよいですか。' },
    { id: 'q', category: 'B', question: 'マイナンバーカードを保険証として使えますか。' },
  ];
  expect(suggestQuestions(list, { ageBand: 'adult', prefecture: '大阪府' })[0]?.id).toBe('q');
});
