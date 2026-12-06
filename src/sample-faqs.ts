import type { SourceLanguage } from './faq-language';

export type SampleFAQ = { id: string; category: string; question: string; answer: string; sourceLanguage: SourceLanguage };

export const SAMPLE_FAQS: Record<'ja' | 'en', SampleFAQ[]> = {
  ja: [
    { id: 'sample-about', category: '使い方', question: 'このサービスは何ですか', answer: '登録したよくある質問に基づいて端末内の言語モデルが回答するサンプルです。行政機関の公式サービスではありません。', sourceLanguage: 'ja' },
    { id: 'sample-add', category: '使い方', question: 'よくある質問はどうやって登録しますか', answer: '「よくある質問の管理」から分野、質問、回答、情報源を追加できます。', sourceLanguage: 'ja' },
    { id: 'sample-storage', category: '使い方', question: '質問や登録内容はどこに保存されますか', answer: '登録したよくある質問はこの閲覧ソフトに保存されます。質問と添付は端末内の言語モデルで処理し、外部へ送信しません。', sourceLanguage: 'ja' },
  ],
  en: [
    { id: 'sample-about', category: 'Using the app', question: 'What is this app?', answer: 'A sample that answers from your saved FAQs with a local AI. It is not an official government service.', sourceLanguage: 'en' },
    { id: 'sample-add', category: 'Using the app', question: 'How do I add an FAQ?', answer: 'Use Manage FAQs to add a topic, question, answer, and source.', sourceLanguage: 'en' },
    { id: 'sample-storage', category: 'Using the app', question: 'Where are questions and FAQs stored?', answer: 'FAQs stay in this browser. Questions and attachments are processed by local LFM3 and are not sent elsewhere.', sourceLanguage: 'en' },
  ],
};
