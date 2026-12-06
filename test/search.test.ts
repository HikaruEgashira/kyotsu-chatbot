import { expect, test } from 'bun:test';
import { findMatches } from '../src/search';

const faqs = [
  { id: 'storage', category: '使い方', question: '質問やFAQはどこに保存されますか', answer: 'ブラウザーに保存します' },
  { id: 'register', category: '使い方', question: 'FAQはどうやって登録しますか', answer: 'FAQを管理から追加します' },
  { id: 'about', category: '基本', question: 'このサービスは何ですか', answer: 'FAQ検索のサンプルです' },
];

test('exact Japanese query does not return neighboring FAQs with shared terms', () => {
  expect(findMatches(faqs, 'FAQはどこに保存されますか').map(faq => faq.id)).toEqual(['storage']);
});

test('unrelated query returns no FAQ instead of a weak guess', () => {
  expect(findMatches(faqs, '海外旅行の荷物は何キロまでですか')).toEqual([]);
});

test('an empty query never matches', () => {
  expect(findMatches(faqs, '   ')).toEqual([]);
});
