import {
  beginFeedback,
  initialState,
  isValid,
  transition,
  withAnswer,
  type ChatState,
  type Event,
  type Mode,
  type Rating,
} from './workflow';
import { findMatches } from './search';
import { faqSourceLanguage, shouldOfferSpeech, type SourceLanguage } from './faq-language';
import { SAMPLE_FAQS } from './sample-faqs';
import { EMPTY_PROFILE, PREFECTURES, nearestPrefecture, normalizeProfile, suggestQuestions, type SuggestionProfile } from './suggestions';
import primaryFaqDataset from '../data/primary-faqs.json';

type FAQ = {
  id: string;
  category: string;
  question: string;
  answer: string;
  sourceUrl?: string;
  sourceLanguage: SourceLanguage;
  questionLabel?: string;
  answerUpdateDates?: string[];
  sourceAgency?: string;
  sourcePageUpdatedAt?: string;
  sourcePageUpdatedAtISO?: string;
  attribution?: string;
  license?: { name: string; url: string; sourcePolicyUrl?: string };
};
type Media = { mime: string; data: string };

const SUGGESTION_PROFILE_KEY = 'kyotsu-chatbot.suggestion-profile.v1';

const translations = {
  ja: {
    chatStart: 'チャットを始めます。探し方を選んでください。',
    scenario: '分野から探す',
    search: '質問を入力して探す',
    topicPrompt: '分野を選んでください。',
    questionPrompt: '質問を選んでください。',
    queryPrompt: '質問を入力してください。個人情報は入力しないでください。',
    resultsPrompt: '近い質問が見つかりました。回答を表示する項目を選んでください。',
    noAnswer: '一致するFAQが見つかりませんでした。質問を短くするか、FAQを追加してください。',
    answerPrompt: 'ローカルAIの回答 · 元のFAQを確認してください。',
    more: 'ほかの質問を探しますか？',
    helpful: '役に立った',
    notHelpful: '役に立たなかった',
    feedbackPrompt: '評価は保存・送信しません。',
    ended: 'チャットを終了しました。質問と回答はこの画面から消去しました。',
    restart: '最初から',
    close: '終了する',
    manage: 'FAQを管理',
    noFAQs: 'FAQがありません。まずFAQを登録してください。',
    stored: 'このブラウザーに保存しました。',
    invalidFile: '読み込めませんでした。FAQ JSONの形式とファイルサイズを確認してください。',
    faqInvalid: '必須項目とHTTPSの情報源URLを確認してください。',
    loading: 'ローカルLFM3で回答を作成しています。',
    transcribing: '音声を文字起こししています。',
    transcriptConfirm: '認識した質問を確認して送信してください。',
    imageQuestion: '画像についての質問を入力してください。',
    modelUnavailable: 'ローカルLFM3に接続できませんでした。モデルが起動しているか確認してください。',
    listen: '音声で聞く',
    speechLoading: '音声を作成しています。',
    speechReady: '音声ができました。',
    sourceFaq: '元のFAQ',
    sourceFallback: '登録FAQ原文（未翻訳）',
    updated: '更新',
    imageAttached: '画像を添付しました。',
    audioAttached: '音声を添付しました。',
    mediaCleared: '添付を削除しました。',
    mediaInvalid: '画像または音声ファイルを読み込めませんでした。形式と8 MB以下のサイズを確認してください。',
    recording: '録音中です。停止して送信してください。',
    recordingUnavailable: 'このブラウザーではマイク録音を利用できません。',
    uploadImage: '画像',
    uploadAudio: '音声',
    toggleMedia: '画像・音声を追加',
    attachments: '添付',
    closeAttachments: '閉じる',
    imageShort: '画像',
    audioShort: '音声',
    recordShort: '録音',
    removeShort: '削除',
    sendQuestion: '質問する',
    send: '送信',
    record: '録音',
    clearMedia: '削除',
    stopRecording: '録音を停止',
    termsButton: '規約・プライバシー',
    termsTitle: '利用規約',
    privacyTitle: 'プライバシーポリシー',
    termsAffiliation: '政府機関の公式サービスではありません。',
    termsAdvice: 'FAQに基づく参考情報です。公的情報源で確認してください。',
    termsSensitive: '個人情報や秘密を入力しないでください。',
    privacyStorage: 'FAQはこのブラウザーに保存します。',
    privacyProcessing: '質問と添付はローカルLFM3で処理し、外部へ送信しません。',
    privacyContext: '年代・都道府県はこの端末に保存し、外部送信しません。',
    suggestions: '質問例',
    suggestionPrompt: '選ぶとそのまま検索します',
    questionHint: '質問例を選ぶか、ここに入力してください。Enterで送信、Shift+Enterで改行できます。',
    questionPlaceholder: '例：マイナンバーカードをなくしたときは？',
    searchThisQuestion: 'この質問を検索',
    welcomeEyebrow: '質問から情報源まで、FAQでつなぐ',
    welcomeDescription: '質問例を選ぶか、知りたいことを入力してください。回答のもとになったFAQと情報源を確認できます。',
    heroVisualKicker: '3つのステップ',
    heroVisualTitle: '質問から、情報源へ',
    heroQueryLabel: 'あなたの質問',
    heroQueryExample: '知りたい手続きについて質問する',
    heroFaqLabel: '関連するFAQ',
    heroFaqDescription: '回答と元の情報を確認',
    heroSourceLabel: '情報源を開く',
    heroVisualCaption: '利用イメージ：回答とあわせて、参照元のFAQをたどれます。',
    suggestionSettings: '年代・都道府県',
    ageBand: '年代',
    prefecture: '都道府県',
    notSet: '指定なし',
    under18: '17歳以下',
    adult: '18〜64歳',
    senior: '65歳以上',
    noRegionalFaqs: '地域別FAQは未収録',
    suggestionLanguage: '',
    useLocation: '現在地から選ぶ',
    locating: '現在地を確認しています。',
    locationFailed: '現在地を取得できませんでした。都道府県を選んでください。',
    locationSet: '現在地に近い都道府県を選びました。位置情報は保存・送信しません。',
    askAboutAttachment: 'Please answer my question about the attached content.',
    retry: '再試行',
  },
  en: {
    chatStart: 'Start a chat and choose how to search.',
    scenario: 'Browse by topic',
    search: 'Search by question',
    topicPrompt: 'Choose a topic.',
    questionPrompt: 'Choose a question.',
    queryPrompt: 'Enter a question. Do not include personal information.',
    resultsPrompt: 'Related questions were found. Choose one to view its answer.',
    noAnswer: 'No matching FAQ was found. Shorten your question or add an FAQ.',
    answerPrompt: 'Local AI answer · Check the original FAQ.',
    more: 'Would you like to search for another question?',
    helpful: 'Helpful',
    notHelpful: 'Not helpful',
    feedbackPrompt: 'Rating not saved or sent.',
    ended: 'The chat has ended. Questions and answers were cleared from this screen.',
    restart: 'Start over',
    close: 'End chat',
    manage: 'Manage FAQs',
    noFAQs: 'There are no FAQs. Add one to get started.',
    stored: 'Saved in this browser.',
    invalidFile: 'Could not import this file. Check the FAQ JSON format and file size.',
    faqInvalid: 'Check all required fields and the HTTPS source URL.',
    loading: 'LFM3 is preparing an answer locally.',
    transcribing: 'Transcribing locally…',
    transcriptConfirm: 'Review the transcript, then send it.',
    imageQuestion: 'Enter a question about the image.',
    modelUnavailable: 'Could not connect to local LFM3. Check that the model is running.',
    listen: 'Listen to this answer',
    speechLoading: 'Preparing speech…',
    speechReady: 'Audio ready.',
    sourceFaq: 'Source FAQ',
    sourceFallback: 'Original FAQ (not translated)',
    updated: 'Updated',
    imageAttached: 'Image attached.',
    audioAttached: 'Audio attached.',
    mediaCleared: 'Attachment removed.',
    mediaInvalid: 'Could not read this image or audio file. Check its format and size (8 MB max).',
    recording: 'Recording. Stop when you are ready to send.',
    recordingUnavailable: 'Microphone recording is unavailable in this browser.',
    uploadImage: 'Attach an image',
    uploadAudio: 'Attach audio',
    toggleMedia: 'Add image or audio',
    attachments: 'Attach',
    closeAttachments: 'Close',
    imageShort: 'Image',
    audioShort: 'Audio',
    recordShort: 'Record',
    removeShort: 'Remove',
    sendQuestion: 'Ask',
    send: 'Send',
    record: 'Record audio',
    clearMedia: 'Remove attachment',
    stopRecording: 'Stop recording',
    termsButton: 'Terms & privacy',
    termsTitle: 'Terms of Use',
    privacyTitle: 'Privacy Policy',
    termsAffiliation: 'This is not an official government service.',
    termsAdvice: 'Answers are based on saved FAQs. Check public sources.',
    termsSensitive: 'Do not enter personal or confidential information.',
    privacyStorage: 'FAQs are stored in this browser.',
    privacyProcessing: 'Questions and attachments are processed by local LFM3 and are not sent elsewhere.',
    privacyContext: 'Age and prefecture stay on this device and are not sent elsewhere.',
    suggestions: 'Suggested questions',
    suggestionPrompt: 'Select one to search right away',
    questionHint: 'Choose a suggested question or type one here. Press Enter to send, Shift+Enter for a new line.',
    questionPlaceholder: 'e.g. What should I do if I lose my My Number Card?',
    searchThisQuestion: 'Search this question',
    welcomeEyebrow: 'From a question to its source',
    welcomeDescription: 'Choose a suggested question or enter your own. Review the FAQ and source behind each answer.',
    heroVisualKicker: '3 steps',
    heroVisualTitle: 'Question to source',
    heroQueryLabel: 'Your question',
    heroQueryExample: 'Ask about a procedure',
    heroFaqLabel: 'Related FAQ',
    heroFaqDescription: 'Review the answer and its source',
    heroSourceLabel: 'Open the source',
    heroVisualCaption: 'Preview: follow the original FAQ behind the answer.',
    suggestionSettings: 'Age & prefecture',
    ageBand: 'Age',
    prefecture: 'Prefecture',
    notSet: 'Not set',
    under18: 'Under 18',
    adult: '18–64',
    senior: '65+',
    noRegionalFaqs: 'No regional FAQs',
    suggestionLanguage: 'Suggested questions are shown in their source language.',
    useLocation: 'Use my location',
    locating: 'Checking your location.',
    locationFailed: 'Could not get your location. Choose a prefecture.',
    locationSet: 'Selected the nearest prefecture. Your position is not stored or sent.',
    askAboutAttachment: 'Please answer my question about the attached content.',
    retry: 'Try again',
  },
} as const;

const STORAGE_KEY = 'kyotsu-chatbot.faqs.v1';
const DATASET_VERSION = 'primary-faqs-1';
const PRIMARY_FAQS = primaryFaqDataset.faqs.map(record => normalizeFAQ(record)).filter((faq): faq is FAQ => faq !== null);
const PRIMARY_FAQ_IDS = new Set(PRIMARY_FAQS.map(faq => faq.id));
const SAMPLE_IDS = new Set([...SAMPLE_FAQS.ja, ...SAMPLE_FAQS.en].map(faq => faq.id));
const elements = {
  welcome: document.querySelector<HTMLElement>('#welcome')!,
  chat: document.querySelector<HTMLElement>('#chat')!,
  start: document.querySelector<HTMLButtonElement>('#start-chat')!,
  conversation: document.querySelector<HTMLElement>('#conversation')!,
  actions: document.querySelector<HTMLElement>('#chat-actions')!,
  form: document.querySelector<HTMLFormElement>('#question-form')!,
  input: document.querySelector<HTMLTextAreaElement>('#question-input')!,
  label: document.querySelector<HTMLLabelElement>('#question-label')!,
  language: document.querySelector<HTMLSelectElement>('#language')!,
  faqDialog: document.querySelector<HTMLDialogElement>('#faq-dialog')!,
  infoDialog: document.querySelector<HTMLDialogElement>('#info-dialog')!,
  faqForm: document.querySelector<HTMLFormElement>('#faq-form')!,
  faqList: document.querySelector<HTMLUListElement>('#faq-list')!,
  faqStatus: document.querySelector<HTMLElement>('#faq-status')!,
  imageInput: document.querySelector<HTMLInputElement>('#image-input')!,
  audioInput: document.querySelector<HTMLInputElement>('#audio-input')!,
  record: document.querySelector<HTMLButtonElement>('#record-audio')!,
  clearMedia: document.querySelector<HTMLButtonElement>('#clear-media')!,
  mediaActions: document.querySelector<HTMLElement>('#media-actions')!,
  mediaToggle: document.querySelector<HTMLButtonElement>('#media-toggle')!,
  send: document.querySelector<HTMLButtonElement>('#send-question')!,
  mediaStatus: document.querySelector<HTMLElement>('#media-status')!,
  suggestions: document.querySelector<HTMLUListElement>('#suggestion-list')!,
  ageBand: document.querySelector<HTMLSelectElement>('#age-band')!,
  prefecture: document.querySelector<HTMLSelectElement>('#prefecture')!,
  locate: document.querySelector<HTMLButtonElement>('#use-location')!,
  suggestionStatus: document.querySelector<HTMLElement>('#suggestion-status')!,
} as const;

let locale: keyof typeof translations = 'ja';
let usingSampleFaqs = false;
let removedFAQIds = new Set<string>();
let state: ChatState = initialState();
let faqs = readFAQs();
let suggestionProfile = readSuggestionProfile();
let currentMatches: FAQ[] = [];
let imageAttachment: Media | undefined;
let audioAttachment: Media | undefined;
let recorder: MediaRecorder | undefined;
let recordingStream: MediaStream | undefined;
let lifecycleGeneration = 0;
let recordingGeneration = 0;
let microphoneRequestId = 0;
let microphoneBusy = false;
const activeRequests = new Set<AbortController>();
const speechUrls = new Set<string>();

function createRequest(): AbortController {
  const controller = new AbortController();
  activeRequests.add(controller);
  return controller;
}

function releaseRequest(controller: AbortController): void {
  activeRequests.delete(controller);
}

function cancelPendingWork(): void {
  lifecycleGeneration++;
  recordingGeneration++;
  microphoneRequestId++;
  microphoneBusy = false;
  activeRequests.forEach(controller => controller.abort());
  activeRequests.clear();
  if (recorder?.state === 'recording') recorder.stop();
  recordingStream?.getTracks().forEach(track => track.stop());
  recordingStream = undefined;
  elements.conversation.querySelectorAll('audio').forEach(audio => audio.pause());
  setRecordButtonState(false);
  speechUrls.forEach(url => URL.revokeObjectURL(url));
  speechUrls.clear();
}

function setRecordButtonState(recording: boolean): void {
  const label = recording ? t('stopRecording') : t('record');
  elements.record.title = label;
  elements.record.setAttribute('aria-label', label);
  elements.record.innerHTML = recording
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z"/></svg><span class="media-action-label">${t('stopRecording')}</span>`
    : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6.5 10.5v.5a5.5 5.5 0 0 0 11 0v-.5M12 16.5V21m-3 0h6"/></svg><span class="media-action-label">${t('recordShort')}</span>`;
}

function readFAQs(): FAQ[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      usingSampleFaqs = true;
      return defaultFAQs('ja');
    }
    const value: unknown = JSON.parse(saved);
    const isVersionTwoWrapper = typeof value === 'object' && value !== null && !Array.isArray(value)
      && (value as Record<string, unknown>).schemaVersion === 2
      && Array.isArray((value as Record<string, unknown>).faqs);
    const isCurrentDataset = isVersionTwoWrapper
      && (value as Record<string, unknown>).datasetVersion === DATASET_VERSION;
    const records = isVersionTwoWrapper ? (value as { faqs: unknown[] }).faqs : value;
    if (!Array.isArray(records)) {
      usingSampleFaqs = true;
      return defaultFAQs('ja');
    }
    const normalized = records.map(normalizeFAQ);
    if (normalized.some(faq => faq === null)) {
      usingSampleFaqs = true;
      return defaultFAQs('ja');
    }
    usingSampleFaqs = false;
    const migrated = normalized as FAQ[];
    const savedRemovedFAQIds = isVersionTwoWrapper ? (value as Record<string, unknown>).removedFAQIds : undefined;
    removedFAQIds = new Set(Array.isArray(savedRemovedFAQIds)
      ? savedRemovedFAQIds.filter((id): id is string => typeof id === 'string' && id.length <= 100)
      : []);
    const merged = isCurrentDataset ? migrated : mergeFAQs(PRIMARY_FAQS, migrated);
    const withoutRemoved = merged.filter(faq => !removedFAQIds.has(faq.id));
    return replaceLocalizedSamples(withoutRemoved, 'ja', !isVersionTwoWrapper);
  } catch {
    usingSampleFaqs = true;
    removedFAQIds = new Set();
    return defaultFAQs('ja');
  }
}

function uniqueFAQs(faqs: FAQ[]): FAQ[] {
  const byId = new Map<string, FAQ>();
  for (const faq of faqs) byId.set(faq.id, faq);
  return [...byId.values()];
}

function mergeFAQs(base: FAQ[], saved: FAQ[]): FAQ[] {
  return uniqueFAQs([...base, ...saved]);
}

function replaceLocalizedSamples(faqs: FAQ[], locale: 'ja' | 'en', includeMissing = true): FAQ[] {
  const presentSampleIds = new Set(faqs.filter(faq => SAMPLE_IDS.has(faq.id)).map(faq => faq.id));
  const localized = SAMPLE_FAQS[locale].filter(faq => includeMissing || presentSampleIds.has(faq.id));
  return uniqueFAQs([...faqs.filter(faq => !SAMPLE_IDS.has(faq.id)), ...localized]);
}

function defaultFAQs(locale: 'ja' | 'en'): FAQ[] {
  return replaceLocalizedSamples(PRIMARY_FAQS, locale);
}

function normalizeFAQ(value: unknown): FAQ | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.category !== 'string' || typeof record.question !== 'string' || typeof record.answer !== 'string'
      || record.id.length > 100 || record.category.length < 1 || record.category.length > 60
      || record.question.length < 1 || record.question.length > 200 || record.answer.length < 1 || record.answer.length > 2000
      || (record.sourceUrl !== undefined && (typeof record.sourceUrl !== 'string' || record.sourceUrl.length > 2048 || !isSafeSource(record.sourceUrl)))) return null;
  const hasSourceLanguage = ['ja', 'en', 'unknown'].includes(String(record.sourceLanguage));
  const licenseValue = record.license;
  let license: FAQ['license'];
  if (licenseValue !== undefined) {
    if (typeof licenseValue !== 'object' || licenseValue === null) return null;
    const candidate = licenseValue as Record<string, unknown>;
    if (typeof candidate.name !== 'string' || candidate.name.length > 200
        || typeof candidate.url !== 'string' || candidate.url.length > 2048 || !isSafeSource(candidate.url)
        || (candidate.sourcePolicyUrl !== undefined && (typeof candidate.sourcePolicyUrl !== 'string' || candidate.sourcePolicyUrl.length > 2048 || !isSafeSource(candidate.sourcePolicyUrl)))) return null;
    license = {
      name: candidate.name,
      url: candidate.url,
      ...(typeof candidate.sourcePolicyUrl === 'string' ? { sourcePolicyUrl: candidate.sourcePolicyUrl } : {}),
    };
  }
  const optionalText = (key: string, max: number): string | undefined => {
    const value = record[key];
    return typeof value === 'string' && value.length <= max ? value : undefined;
  };
  const answerUpdateDates = record.answerUpdateDates;
  if (answerUpdateDates !== undefined && (!Array.isArray(answerUpdateDates)
      || answerUpdateDates.length > 20
      || answerUpdateDates.some(date => typeof date !== 'string' || date.length > 100))) return null;
  const sourcePageUpdatedAtISO = optionalText('sourcePageUpdatedAtISO', 10);
  if (sourcePageUpdatedAtISO !== undefined && !/^\d{4}-\d{2}-\d{2}$/u.test(sourcePageUpdatedAtISO)) return null;
  return {
    id: record.id,
    category: record.category,
    question: record.question,
    answer: record.answer,
    ...(typeof record.sourceUrl === 'string' ? { sourceUrl: record.sourceUrl } : {}),
    ...(optionalText('questionLabel', 300) !== undefined ? { questionLabel: optionalText('questionLabel', 300) } : {}),
    ...(Array.isArray(answerUpdateDates) ? { answerUpdateDates: answerUpdateDates as string[] } : {}),
    ...(optionalText('sourceAgency', 120) !== undefined ? { sourceAgency: optionalText('sourceAgency', 120) } : {}),
    ...(optionalText('sourcePageUpdatedAt', 100) !== undefined ? { sourcePageUpdatedAt: optionalText('sourcePageUpdatedAt', 100) } : {}),
    ...(sourcePageUpdatedAtISO ? { sourcePageUpdatedAtISO } : {}),
    ...(optionalText('attribution', 2000) !== undefined ? { attribution: optionalText('attribution', 2000) } : {}),
    ...(license ? { license } : {}),
    sourceLanguage: hasSourceLanguage ? faqSourceLanguage(record.question, record.answer) : 'unknown',
  };
}

function isSafeSource(value: string): boolean {
  if (value === '') return true;
  try { return new URL(value).protocol === 'https:'; }
  catch { return false; }
}

function saveFAQs(): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 2,
      datasetVersion: DATASET_VERSION,
      removedFAQIds: [...removedFAQIds],
      faqs,
    }));
    usingSampleFaqs = false;
    return true;
  } catch {
    elements.faqStatus.textContent = '保存できませんでした。ブラウザーの保存容量を確認してください。';
    return false;
  }
}

function t(key: keyof typeof translations.ja): string {
  return translations[locale][key];
}

function formatSourceDate(faq: FAQ): string | undefined {
  if (locale === 'en' && faq.sourcePageUpdatedAtISO) {
    return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
      .format(new Date(`${faq.sourcePageUpdatedAtISO}T00:00:00Z`));
  }
  return faq.sourcePageUpdatedAt;
}

function readSuggestionProfile(): SuggestionProfile {
  try {
    const saved = localStorage.getItem(SUGGESTION_PROFILE_KEY);
    return saved ? normalizeProfile(JSON.parse(saved)) : { ...EMPTY_PROFILE };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

function saveSuggestionProfile(): void {
  try {
    localStorage.setItem(SUGGESTION_PROFILE_KEY, JSON.stringify(suggestionProfile));
  } catch {
    // Suggestions still work for this page view when storage is blocked.
  }
}

function renderSuggestions(): void {
  const ageLabels: Record<string, string> = { '': t('notSet'), under18: t('under18'), adult: t('adult'), senior: t('senior') };
  elements.ageBand.replaceChildren(...Object.entries(ageLabels).map(([value, label]) => new Option(label, value, false, value === suggestionProfile.ageBand)));
  elements.prefecture.replaceChildren(
    new Option(t('notSet'), '', false, suggestionProfile.prefecture === ''),
    ...PREFECTURES.map(([ja, en]) => new Option(locale === 'ja' ? ja : en, ja, false, ja === suggestionProfile.prefecture)),
  );
  document.querySelector<HTMLElement>('#suggestion-title')!.textContent = t('suggestions');
  document.querySelector<HTMLElement>('#suggestion-prompt')!.textContent = t('suggestionPrompt');
  document.querySelector<HTMLElement>('#suggestion-settings-label')!.textContent = t('suggestionSettings');
  document.querySelector<HTMLElement>('#age-band-label')!.textContent = t('ageBand');
  document.querySelector<HTMLElement>('#prefecture-label')!.textContent = t('prefecture');
  document.querySelector<HTMLElement>('#prefecture-note')!.textContent = t('noRegionalFaqs');
  elements.locate.textContent = t('useLocation');
  const items = suggestQuestions(faqs, suggestionProfile).map(faq => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'suggestion-link';
    button.textContent = faq.question;
    button.lang = faq.sourceLanguage === 'en' ? 'en' : 'ja';
    button.setAttribute('aria-label', `${t('searchThisQuestion')}: ${faq.question}`);
    button.addEventListener('click', () => {
      elements.input.value = faq.question;
      resizeQuestion();
      elements.form.requestSubmit();
    });
    item.append(button);
    return item;
  });
  elements.suggestions.replaceChildren(...items);
  document.querySelector<HTMLElement>('#suggestion-language')!.textContent = locale === 'en' && suggestQuestions(faqs, suggestionProfile).some(faq => faq.sourceLanguage !== 'en') ? t('suggestionLanguage') : '';
}

function useCurrentLocation(): void {
  if (!navigator.geolocation) {
    elements.suggestionStatus.textContent = t('locationFailed');
    return;
  }
  elements.suggestionStatus.textContent = t('locating');
  navigator.geolocation.getCurrentPosition(
    position => {
      suggestionProfile = { ...suggestionProfile, prefecture: nearestPrefecture(position.coords.latitude, position.coords.longitude) };
      saveSuggestionProfile();
      renderSuggestions();
      elements.suggestionStatus.textContent = t('locationSet');
    },
    () => { elements.suggestionStatus.textContent = t('locationFailed'); },
    { maximumAge: 600_000, timeout: 8000 },
  );
}

function setLocale(value: string): void {
  locale = value === 'en' ? 'en' : 'ja';
  faqs = usingSampleFaqs ? defaultFAQs(locale) : replaceLocalizedSamples(faqs, locale, false);
  document.documentElement.lang = locale;
  document.querySelector<HTMLElement>('.brand span:last-child')!.textContent = locale === 'ja' ? '行政FAQチャット' : 'Public FAQ chat';
  document.querySelector<HTMLElement>('.language-control')!.textContent = locale === 'ja' ? '言語' : 'Language';
  elements.language.setAttribute('aria-label', locale === 'ja' ? '表示言語' : 'Display language');
  document.querySelector<HTMLButtonElement>('#manage-faq')!.textContent = t('manage');
  document.querySelector<HTMLElement>('#start-chat-label')!.textContent = locale === 'ja' ? '分野から探す' : 'Browse by topic';
  elements.label.textContent = locale === 'ja' ? '質問を入力' : 'Ask a question';
  elements.input.placeholder = t('questionPlaceholder');
  document.querySelector<HTMLElement>('#question-hint')!.textContent = t('questionHint');
  document.querySelector<HTMLButtonElement>('#end-chat')!.textContent = t('close');
  document.querySelector<HTMLButtonElement>('#restart-chat')!.textContent = t('restart');
  document.querySelector<HTMLButtonElement>('#show-terms')!.textContent = t('termsButton');
  document.querySelector<HTMLElement>('#welcome h1')!.textContent = locale === 'ja' ? '知りたいことから、FAQを探せます' : 'Find an answer to your question';
  document.querySelector<HTMLElement>('#welcome-eyebrow')!.textContent = t('welcomeEyebrow');
  document.querySelector<HTMLElement>('#welcome-description')!.textContent = t('welcomeDescription');
  document.querySelector<HTMLElement>('#hero-visual-kicker')!.textContent = t('heroVisualKicker');
  document.querySelector<HTMLElement>('#hero-visual-title')!.textContent = t('heroVisualTitle');
  document.querySelector<HTMLElement>('#hero-query-label')!.textContent = t('heroQueryLabel');
  document.querySelector<HTMLElement>('#hero-query-example')!.textContent = t('heroQueryExample');
  document.querySelector<HTMLElement>('#hero-faq-label')!.textContent = t('heroFaqLabel');
  document.querySelector<HTMLElement>('#hero-faq-description')!.textContent = t('heroFaqDescription');
  document.querySelector<HTMLElement>('#hero-source-label')!.textContent = t('heroSourceLabel');
  document.querySelector<HTMLElement>('#hero-visual-caption')!.textContent = t('heroVisualCaption');
  const notice = document.querySelector<HTMLElement>('.notice p')!;
  const lead = document.createElement('strong');
  lead.textContent = locale === 'ja' ? '独立したサンプルです。' : 'Independent sample.';
  notice.replaceChildren(lead, document.createTextNode(locale === 'ja' ? ' 政府機関のサービスではありません。' : ' Not a government service.'));
  for (const [id, label, shortLabel] of [['image-control', t('uploadImage'), t('imageShort')], ['audio-control', t('uploadAudio'), t('audioShort')]] as const) {
    const control = document.querySelector<HTMLElement>(`#${id}`)!;
    control.title = label;
    control.querySelector('.media-action-label')!.textContent = shortLabel;
  }
  if (recorder?.state !== 'recording') setRecordButtonState(false);
  elements.clearMedia.title = t('clearMedia');
  elements.clearMedia.setAttribute('aria-label', t('clearMedia'));
  document.querySelector<HTMLElement>('#clear-media-label')!.textContent = t('removeShort');
  document.querySelector<HTMLElement>('#media-toggle-label')!.textContent = elements.mediaToggle.getAttribute('aria-expanded') === 'true' ? t('closeAttachments') : t('attachments');
  elements.mediaToggle.title = t('toggleMedia');
  elements.mediaToggle.setAttribute('aria-label', elements.mediaToggle.getAttribute('aria-expanded') === 'true' ? t('closeAttachments') : t('toggleMedia'));
  elements.send.title = t('send');
  elements.send.setAttribute('aria-label', t('sendQuestion'));
  elements.send.querySelector('.send-label')!.textContent = t('sendQuestion');
  if (!imageAttachment && !audioAttachment) elements.mediaStatus.textContent = '';
  document.querySelector<HTMLElement>('#chat .eyebrow')!.textContent = locale === 'ja' ? 'FAQ検索' : 'FAQ search';
  document.querySelector<HTMLElement>('#chat-title')!.textContent = locale === 'ja' ? '会話' : 'Chat';
  document.querySelector<HTMLElement>('#faq-dialog-title')!.textContent = locale === 'ja' ? 'FAQ管理' : 'Manage FAQs';
  document.querySelector<HTMLElement>('#faq-dialog .dialog-intro')!.textContent = locale === 'ja' ? 'FAQはこのブラウザーに保存されます。' : 'FAQs are saved in this browser.';
  document.querySelector<HTMLLabelElement>('label[for="faq-category"]')!.textContent = locale === 'ja' ? '分野' : 'Topic';
  document.querySelector<HTMLLabelElement>('label[for="faq-question"]')!.textContent = locale === 'ja' ? '質問' : 'Question';
  document.querySelector<HTMLLabelElement>('label[for="faq-answer"]')!.textContent = locale === 'ja' ? '回答' : 'Answer';
  document.querySelector<HTMLLabelElement>('label[for="faq-source"]')!.textContent = locale === 'ja' ? '情報源 URL' : 'Source URL';
  document.querySelector<HTMLInputElement>('#faq-category')!.placeholder = locale === 'ja' ? '例：子育て' : 'e.g. Childcare';
  document.querySelector<HTMLButtonElement>('.faq-form button[type="submit"]')!.textContent = locale === 'ja' ? '追加' : 'Add';
  document.querySelector<HTMLButtonElement>('#export-faq')!.textContent = locale === 'ja' ? '書き出す' : 'Export';
  document.querySelector<HTMLLabelElement>('label[for="import-faq"]')!.textContent = locale === 'ja' ? '読み込む' : 'Import';
  document.querySelector<HTMLElement>('.faq-list-heading')!.textContent = locale === 'ja' ? '登録済み' : 'Saved FAQs';
  document.querySelector<HTMLElement>('#info-title')!.textContent = t('termsTitle');
  document.querySelector<HTMLElement>('#privacy-title')!.textContent = t('privacyTitle');
  document.querySelector<HTMLElement>('#terms-affiliation')!.textContent = t('termsAffiliation');
  document.querySelector<HTMLElement>('#terms-advice')!.textContent = t('termsAdvice');
  document.querySelector<HTMLElement>('#terms-sensitive')!.textContent = t('termsSensitive');
  document.querySelector<HTMLElement>('#privacy-storage')!.textContent = t('privacyStorage');
  document.querySelector<HTMLElement>('#privacy-processing')!.textContent = t('privacyProcessing');
  document.querySelector<HTMLElement>('#privacy-context')!.textContent = t('privacyContext');
  document.querySelector<HTMLButtonElement>('#info-dialog form[method="dialog"]:last-child button')!.textContent = locale === 'ja' ? '閉じる' : 'Close';
  renderFAQList();
  renderSuggestions();
  if (!elements.chat.hidden && state.phase === 'welcome') renderWelcome();
}

function resizeQuestion(): void {
  elements.input.style.height = 'auto';
  const maxHeight = Number.parseFloat(getComputedStyle(elements.input).maxHeight);
  const height = Math.min(elements.input.scrollHeight, Number.isFinite(maxHeight) ? maxHeight : 144);
  elements.input.style.height = `${height}px`;
  elements.input.style.overflowY = elements.input.scrollHeight > height ? 'auto' : 'hidden';
}

function setMediaMenuExpanded(expanded: boolean): void {
  elements.mediaToggle.setAttribute('aria-expanded', String(expanded));
  elements.mediaToggle.setAttribute('aria-label', expanded ? t('closeAttachments') : t('toggleMedia'));
  elements.mediaToggle.parentElement?.classList.toggle('expanded', expanded);
  document.querySelector<HTMLElement>('#media-toggle-label')!.textContent = expanded ? t('closeAttachments') : t('attachments');
  elements.mediaActions.hidden = !expanded;
}

function move(event: Event): void {
  const next = transition(state, event);
  if (next === state) return;
  if (!isValid(next)) throw new Error(`Invalid chat transition: ${event.type}`);
  state = next;
}

function addMessage(text: string, who: 'bot' | 'user' = 'bot'): HTMLDivElement {
  const box = document.createElement('div');
  box.className = `message ${who === 'user' ? 'message-user' : ''}`;
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  box.append(paragraph);
  elements.conversation.append(box);
  box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return box;
}

function clearActions(): void {
  elements.actions.replaceChildren();
}

function addChoice(label: string, action: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice-button';
  button.textContent = label;
  button.addEventListener('click', action);
  elements.actions.append(button);
  return button;
}

function byCategory(): string[] {
  return [...new Set(faqs.map(faq => faq.category))].sort((a, b) => a.localeCompare(b, locale));
}

function beginChat(openTopics = false): void {
  cancelPendingWork();
  const initialMedia = state.phase === 'home' ? state.inputMedia : 'none';
  if (state.phase !== 'home') {
    imageAttachment = undefined;
    audioAttachment = undefined;
    elements.imageInput.value = '';
    elements.audioInput.value = '';
    setMediaStatus('');
  }
  elements.welcome.hidden = true;
  elements.chat.hidden = false;
  elements.conversation.replaceChildren();
  clearActions();
  elements.chat.append(elements.form);
  elements.form.hidden = false;
  state = { ...initialState(), inputMedia: initialMedia };
  move({ type: 'start' });
  if (openTopics) {
    move({ type: 'choose-mode', mode: 'scenario' });
    showTopics();
  } else renderWelcome();
  document.querySelector<HTMLElement>('#chat-title')!.focus({ preventScroll: true });
  elements.chat.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderWelcome(): void {
  clearActions();
  elements.form.hidden = false;
  addMessage(t('chatStart'));
  addChoice(t('scenario'), () => {
    move({ type: 'choose-mode', mode: 'scenario' });
    showTopics();
  });
  addChoice(t('search'), () => {
    move({ type: 'choose-mode', mode: 'question' });
    showQuestionInput();
  });
}

function showTopics(): void {
  move({ type: 'show-topics' });
  elements.form.hidden = true;
  addMessage(t('topicPrompt'));
  clearActions();
  const categories = byCategory();
  if (!categories.length) {
    addMessage(t('noFAQs'));
    addChoice(t('manage'), () => elements.faqDialog.showModal());
    return;
  }
  categories.forEach(category => addChoice(category, () => showQuestions(category)));
}

function showQuestions(category: string): void {
  move({ type: 'choose-category', category });
  elements.form.hidden = true;
  addMessage(category);
  addMessage(t('questionPrompt'));
  clearActions();
  faqs.filter(faq => faq.category === category).forEach(faq => addChoice(faq.question, () => showAnswerFromScenario(faq)));
}

function showAnswerFromScenario(faq: FAQ): void {
  move({ type: 'choose-question', question: faq.question });
  addMessage(faq.question, 'user');
  void answerWithModel(faq.question, faq, { image: imageAttachment, audio: audioAttachment });
}

function showQuestionInput(): void {
  addMessage(t('queryPrompt'));
  clearActions();
  elements.form.hidden = false;
  elements.input.focus();
}

function toDataUrl(file: File): Promise<Media> {
  return new Promise((resolve, reject) => {
    if (file.size > 8 * 1024 * 1024) return reject(new Error('large'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const value = String(reader.result ?? '');
      const comma = value.indexOf(',');
      if (comma < 0) return reject(new Error('format'));
      resolve({ mime: file.type, data: value.slice(comma + 1) });
    };
    reader.readAsDataURL(file);
  });
}

function setMediaStatus(message: string): void {
  elements.mediaStatus.textContent = message;
  elements.clearMedia.hidden = !imageAttachment && !audioAttachment;
}

async function wavFromRecording(blob: Blob): Promise<Blob> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const sampleRate = 16_000;
    const count = Math.floor(decoded.duration * sampleRate);
    const dataBytes = count * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);
    const write = (offset: number, value: string) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
    write(0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); write(8, 'WAVE'); write(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, dataBytes, true);
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, channel) => decoded.getChannelData(channel));
    const ratio = decoded.sampleRate / sampleRate;
    for (let index = 0; index < count; index++) {
      const source = Math.floor(index * ratio);
      const sample = channels.reduce((sum, channel) => sum + (channel[source] ?? 0), 0) / channels.length;
      view.setInt16(44 + index * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 32767), true);
    }
    return new Blob([buffer], { type: 'audio/wav' });
  } finally { await context.close(); }
}

async function useFile(input: HTMLInputElement, kind: 'image' | 'audio'): Promise<void> {
  const generation = lifecycleGeneration;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const mime = file.type === 'audio/x-wav' ? 'audio/wav' : file.type;
    if (kind === 'image' && !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mime)) throw new Error('format');
    if (kind === 'audio' && !['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/flac'].includes(mime)) throw new Error('format');
    const media = await toDataUrl(new File([file], file.name, { type: mime }));
    if (generation !== lifecycleGeneration) return;
    if (kind === 'image') imageAttachment = media; else audioAttachment = media;
    setMediaMenuExpanded(false);
    move({ type: 'attach-media', media: kind });
    setMediaStatus(t(kind === 'image' ? 'imageAttached' : 'audioAttached'));
  } catch { setMediaStatus(t('mediaInvalid')); }
}

type GeneratedAnswer = { text: string; sourceFallback: boolean; sourceLanguage?: 'ja' | 'en' | 'unknown' };

async function generateAnswer(query: string, faq: FAQ, attachments: { image?: Media; audio?: Media }, signal: AbortSignal): Promise<GeneratedAnswer> {
  const response = await fetch('/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, language: locale, faqs: [{ question: faq.question, answer: faq.answer, sourceUrl: faq.sourceUrl, sourceLanguage: faq.sourceLanguage }], ...attachments }),
    signal,
  });
  const result = await response.json() as { answer?: string; error?: string; sourceFallback?: boolean; sourceLanguage?: 'ja' | 'en' | 'unknown' };
  if (!response.ok || !result.answer) throw new Error(result.error ?? t('modelUnavailable'));
  return { text: result.answer, sourceFallback: result.sourceFallback === true, sourceLanguage: result.sourceLanguage };
}

async function transcribeAudio(audio: Media, signal: AbortSignal): Promise<string> {
  const response = await fetch('/api/transcribe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audio }),
    signal,
  });
  const result = await response.json() as { transcript?: string; error?: string };
  if (!response.ok || !result.transcript) throw new Error(result.error ?? t('modelUnavailable'));
  return result.transcript;
}

async function answerWithModel(query: string, faq: FAQ, attachments: { image?: Media; audio?: Media } = {}): Promise<void> {
  const generation = lifecycleGeneration;
  const controller = createRequest();
  const loading = addMessage(t('loading'));
  clearActions();
  try {
    const answer = await generateAnswer(query, faq, attachments, controller.signal);
    if (generation !== lifecycleGeneration) return;
    loading.remove();
    state = withAnswer(state, answer.text, Boolean(attachments.image));
    showAnswer(faq, answer);
  } catch (error) {
    if (generation !== lifecycleGeneration) return;
    loading.remove();
    addMessage(error instanceof Error ? error.message : t('modelUnavailable'));
    addChoice(t('retry'), () => answerWithModel(query, faq, attachments));
    addChoice(t('close'), endChat);
  } finally {
    releaseRequest(controller);
  }
}

elements.form.addEventListener('submit', async event => {
  event.preventDefault();
  let query = elements.input.value.trim();
  if (!query && !imageAttachment && !audioAttachment) return;
  if (elements.chat.hidden) beginChat();
  if (!query && imageAttachment && !audioAttachment) {
    addMessage(t('imageQuestion'));
    elements.input.focus();
    return;
  }
  if (!query && audioAttachment) {
    const generation = lifecycleGeneration;
    const controller = createRequest();
    move({ type: 'begin-transcription' });
    elements.form.hidden = true;
    clearActions();
    const waiting = addMessage(t('transcribing'));
    try {
      query = await transcribeAudio(audioAttachment, controller.signal);
      if (generation !== lifecycleGeneration) return;
      if (query.length > 300) throw new Error(locale === 'ja' ? '認識結果が長すぎます。短くして送信してください。' : 'Transcript is too long. Shorten it before sending.');
      waiting.remove();
      move({ type: 'finish-transcription', query });
      audioAttachment = undefined;
      elements.audioInput.value = '';
      move({ type: 'clear-media' });
      if (imageAttachment) move({ type: 'attach-media', media: 'image' });
      setMediaStatus(imageAttachment ? t('imageAttached') : '');
      elements.input.value = query;
      resizeQuestion();
      elements.form.hidden = false;
      addMessage(t('transcriptConfirm'));
      elements.input.focus();
    } catch (error) {
      if (generation !== lifecycleGeneration) return;
      waiting.remove();
      move({ type: 'fail-transcription' });
      elements.form.hidden = false;
      addMessage(error instanceof Error ? error.message : t('modelUnavailable'));
      elements.input.focus();
    } finally {
      releaseRequest(controller);
    }
    return;
  }
  elements.input.value = '';
  resizeQuestion();
  addMessage(query, 'user');
  currentMatches = findMatches(faqs, query, locale);
  move({ type: 'submit-query', query, hasMatches: currentMatches.length > 0 });
  elements.form.hidden = true;
  clearActions();
  if (!currentMatches.length) {
    addMessage(t('noAnswer'));
    addChoice(t('search'), () => {
      move({ type: 'restart' });
      move({ type: 'choose-mode', mode: 'question' });
      showQuestionInput();
    });
    addChoice(t('manage'), () => elements.faqDialog.showModal());
    addChoice(t('close'), endChat);
    return;
  }
  addMessage(t('resultsPrompt'));
  const attachments = { image: imageAttachment, audio: audioAttachment };
  currentMatches.forEach(faq => addChoice(`${faq.question}（${faq.category}）`, () => {
    move({ type: 'choose-result', question: faq.question });
    addMessage(faq.question, 'user');
    void answerWithModel(query, faq, attachments);
  }));
});

function showAnswer(faq: FAQ, generated: GeneratedAnswer): void {
  const answer = generated.text;
  addMessage(`${generated.sourceFallback ? t('sourceFallback') : t('answerPrompt')}\n\n${answer}`);
  if (!generated.sourceFallback) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const original = document.createElement('p');
    summary.textContent = t('sourceFaq');
    original.textContent = faq.answer;
    details.append(summary, original);
    elements.conversation.lastElementChild?.append(details);
  }
  if (faq.sourceUrl) {
    const source = document.createElement('p');
    source.className = 'message-source';
    const link = document.createElement('a');
    link.href = faq.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = faq.sourceAgency
      ? (faq.sourceAgency === 'デジタル庁' && locale === 'en' ? 'Digital Agency' : faq.sourceAgency)
      : (locale === 'ja' ? '情報源を確認する' : 'Check source');
    source.append(link);
    const sourceDate = formatSourceDate(faq);
    if (sourceDate) source.append(document.createTextNode(` · ${t('updated')} ${sourceDate}`));
    elements.conversation.lastElementChild?.append(source);
  }
  clearActions();
  const speechLanguage = generated.sourceFallback
    ? generated.sourceLanguage
    : locale;
  if (shouldOfferSpeech(generated.sourceFallback, speechLanguage)) {
    const listen = addChoice(t('listen'), () => void readAnswer(answer, listen, speechLanguage === 'ja' || speechLanguage === 'en' ? speechLanguage : locale));
  }
  addChoice(t('helpful'), () => chooseRating('helpful'));
  addChoice(t('notHelpful'), () => chooseRating('not-helpful'));
  addChoice(t('close'), endChat);
}

async function readAnswer(answer: string, button: HTMLButtonElement, language: 'ja' | 'en' = locale): Promise<void> {
  const generation = lifecycleGeneration;
  const controller = createRequest();
  button.disabled = true;
  const status = addMessage(t('speechLoading'));
  try {
    const response = await fetch('/api/speech', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: answer, lang: language }),
      signal: controller.signal,
    });
    if (generation !== lifecycleGeneration) return;
    if (!response.ok) {
      const problem = await response.json() as { error?: string };
      throw new Error(problem.error ?? t('modelUnavailable'));
    }
    status.remove();
    addMessage(t('speechReady'));
    const audio = document.createElement('audio');
    audio.controls = true;
    const url = URL.createObjectURL(await response.blob());
    if (generation !== lifecycleGeneration) {
      URL.revokeObjectURL(url);
      return;
    }
    speechUrls.add(url);
    audio.src = url;
    audio.lang = language;
    const spokenLanguage = language === 'ja' ? (locale === 'ja' ? '日本語' : 'Japanese') : (locale === 'ja' ? '英語' : 'English');
    audio.setAttribute('aria-label', `${t('listen')} (${spokenLanguage})`);
    audio.addEventListener('ended', () => { URL.revokeObjectURL(url); speechUrls.delete(url); }, { once: true });
    const audioMessage = elements.conversation.lastElementChild;
    if (language !== locale) {
      const languageLabel = document.createElement('p');
      languageLabel.className = 'message-source';
      languageLabel.textContent = spokenLanguage;
      audioMessage?.append(languageLabel);
    }
    audioMessage?.append(audio);
  } catch (error) {
    if (generation === lifecycleGeneration) { status.remove(); addMessage(error instanceof Error ? error.message : t('modelUnavailable')); }
  } finally {
    releaseRequest(controller);
    if (generation === lifecycleGeneration) button.disabled = false;
  }
}

function chooseRating(rating: Rating): void {
  move({ type: 'rate', rating });
  state = beginFeedback(state);
  clearActions();
  addMessage(t('feedbackPrompt'));
  addChoice(t('restart'), beginChat);
  addChoice(t('close'), endChat);
}

function endChat(): void {
  cancelPendingWork();
  move({ type: 'end' });
  elements.form.hidden = true;
  elements.input.value = '';
  imageAttachment = undefined;
  audioAttachment = undefined;
  elements.imageInput.value = '';
  elements.audioInput.value = '';
  setMediaStatus('');
  currentMatches = [];
  clearActions();
  elements.conversation.replaceChildren();
  addMessage(t('ended'));
  addChoice(t('restart'), beginChat);
}

function renderFAQList(): void {
  elements.faqList.replaceChildren();
  if (!faqs.length) {
    const item = document.createElement('li');
    item.textContent = t('noFAQs');
    elements.faqList.append(item);
    return;
  }
  faqs.forEach(faq => {
    const item = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'faq-item-row';
    const title = document.createElement('span');
    title.textContent = `${faq.category}：${faq.question}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button button-link';
    remove.textContent = locale === 'ja' ? '削除' : 'Remove';
    remove.setAttribute('aria-label', `${remove.textContent}: ${faq.question}`);
    remove.addEventListener('click', () => {
      if (PRIMARY_FAQ_IDS.has(faq.id)) removedFAQIds.add(faq.id);
      faqs = faqs.filter(entry => entry.id !== faq.id);
      if (saveFAQs()) {
        renderFAQList();
        elements.faqStatus.textContent = t('stored');
      }
    });
    row.append(title, remove);
    item.append(row);
    if (faq.sourceAgency || faq.sourcePageUpdatedAt) {
      const metadata = document.createElement('small');
      const agency = faq.sourceAgency === 'デジタル庁' && locale === 'en' ? 'Digital Agency' : faq.sourceAgency;
      const sourceDate = formatSourceDate(faq);
      metadata.textContent = [agency, sourceDate ? `${t('updated')} ${sourceDate}` : ''].filter(Boolean).join(' · ');
      item.append(metadata);
    }
    elements.faqList.append(item);
  });
}

elements.faqForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(elements.faqForm);
  const faq: FAQ = {
    id: crypto.randomUUID(),
    category: String(data.get('category') ?? '').trim(),
    question: String(data.get('question') ?? '').trim(),
    answer: String(data.get('answer') ?? '').trim(),
    sourceUrl: String(data.get('sourceUrl') ?? '').trim(),
    sourceLanguage: faqSourceLanguage(String(data.get('question') ?? '').trim(), String(data.get('answer') ?? '').trim()),
  };
  const normalized = normalizeFAQ(faq);
  if (!normalized) {
    elements.faqStatus.textContent = t('faqInvalid');
    return;
  }
  faqs.push(normalized);
  if (saveFAQs()) {
    elements.faqForm.reset();
    renderFAQList();
    elements.faqStatus.textContent = t('stored');
  }
});

document.querySelector<HTMLButtonElement>('#manage-faq')!.addEventListener('click', () => {
  renderFAQList();
  elements.faqStatus.textContent = '';
  elements.faqDialog.showModal();
});

document.querySelector<HTMLButtonElement>('#show-terms')!.addEventListener('click', () => elements.infoDialog.showModal());
document.querySelector<HTMLButtonElement>('#restart-chat')!.addEventListener('click', beginChat);
document.querySelector<HTMLButtonElement>('#end-chat')!.addEventListener('click', endChat);
elements.start.addEventListener('click', () => beginChat(true));
elements.language.addEventListener('change', () => setLocale(elements.language.value));
for (const control of [elements.ageBand, elements.prefecture]) {
  control.addEventListener('change', () => {
    suggestionProfile = normalizeProfile({ ageBand: elements.ageBand.value, prefecture: elements.prefecture.value });
    saveSuggestionProfile();
    elements.suggestionStatus.textContent = '';
    renderSuggestions();
  });
}
elements.locate.addEventListener('click', useCurrentLocation);
elements.mediaToggle.addEventListener('click', () => {
  setMediaMenuExpanded(elements.mediaActions.hidden);
});
elements.input.addEventListener('input', resizeQuestion);
elements.input.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  elements.form.requestSubmit();
});
elements.imageInput.addEventListener('change', () => void useFile(elements.imageInput, 'image'));
elements.audioInput.addEventListener('change', () => void useFile(elements.audioInput, 'audio'));
elements.clearMedia.addEventListener('click', () => {
  imageAttachment = undefined;
  audioAttachment = undefined;
  move({ type: 'clear-media' });
  setMediaStatus(t('mediaCleared'));
});
elements.record.addEventListener('click', async () => {
  if (recorder?.state === 'recording') {
    recorder.stop();
    recordingStream?.getTracks().forEach(track => track.stop());
    return;
  }
  if (microphoneBusy) return;
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    setMediaStatus(t('recordingUnavailable'));
    return;
  }
  const generation = lifecycleGeneration;
  const requestId = ++microphoneRequestId;
  microphoneBusy = true;
  let requestedStream: MediaStream | undefined;
  try {
    requestedStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const stream = requestedStream;
    if (requestId !== microphoneRequestId || generation !== lifecycleGeneration || state.phase !== 'home' && state.phase !== 'welcome') {
      stream.getTracks().forEach(track => track.stop());
      if (requestId === microphoneRequestId) microphoneBusy = false;
      return;
    }
    recordingStream = stream;
    const currentRecording = ++recordingGeneration;
    const chunks: BlobPart[] = [];
    const activeRecorder = new MediaRecorder(stream);
    recorder = activeRecorder;
    activeRecorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    activeRecorder.onstop = async () => {
      stream.getTracks().forEach(track => track.stop());
      if (recordingStream === stream) recordingStream = undefined;
      if (recorder === activeRecorder) setRecordButtonState(false);
      if (generation !== lifecycleGeneration || currentRecording !== recordingGeneration) return;
      try {
        const wav = await wavFromRecording(new Blob(chunks, { type: activeRecorder.mimeType || 'audio/webm' }));
        if (wav.size > 8 * 1024 * 1024) throw new Error('large');
        audioAttachment = await toDataUrl(new File([wav], 'question.wav', { type: 'audio/wav' }));
        if (generation !== lifecycleGeneration || currentRecording !== recordingGeneration) return;
        move({ type: 'attach-media', media: 'audio' });
        setMediaStatus(t('audioAttached'));
        setMediaMenuExpanded(false);
      } catch { setMediaStatus(t('mediaInvalid')); }
      finally { if (requestId === microphoneRequestId) microphoneBusy = false; }
    };
    activeRecorder.start();
    setRecordButtonState(true);
    setMediaStatus(t('recording'));
    setTimeout(() => { if (recorder?.state === 'recording') recorder.stop(); }, 30_000);
  } catch {
    requestedStream?.getTracks().forEach(track => track.stop());
    if (recordingStream === requestedStream) recordingStream = undefined;
    if (requestId === microphoneRequestId) microphoneBusy = false;
    if (generation === lifecycleGeneration) setMediaStatus(t('recordingUnavailable'));
  }
});

document.querySelector<HTMLButtonElement>('#export-faq')!.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(faqs, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'faqs.json';
  link.click();
  URL.revokeObjectURL(link.href);
  elements.faqStatus.textContent = locale === 'ja' ? 'FAQを書き出しました。' : 'FAQs exported.';
});

document.querySelector<HTMLInputElement>('#import-faq')!.addEventListener('change', async event => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error('too large');
    const value: unknown = JSON.parse(await file.text());
    if (!Array.isArray(value) || value.length > 5000) throw new Error('invalid shape');
    const normalized = value.map(normalizeFAQ);
    if (normalized.some(faq => faq === null)) throw new Error('invalid shape');
    faqs = uniqueFAQs(normalized as FAQ[]);
    const importedIds = new Set(faqs.map(faq => faq.id));
    removedFAQIds = new Set([...removedFAQIds].filter(id => !importedIds.has(id)));
    for (const id of PRIMARY_FAQ_IDS) if (!importedIds.has(id)) removedFAQIds.add(id);
    if (saveFAQs()) {
      renderFAQList();
      elements.faqStatus.textContent = t('stored');
    }
  } catch {
    elements.faqStatus.textContent = t('invalidFile');
  }
});

setLocale('ja');
renderFAQList();
