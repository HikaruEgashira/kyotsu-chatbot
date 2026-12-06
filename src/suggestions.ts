// Question suggestions from an optional age band and prefecture. Everything runs on the device.
export type AgeBand = '' | 'under18' | 'adult' | 'senior';
export type SuggestionProfile = { ageBand: AgeBand; prefecture: string };
export type SuggestibleFAQ = { id: string; category: string; question: string };

// [Japanese, English, prefectural capital latitude, longitude]
export const PREFECTURES = [
  ['北海道', 'Hokkaido', 43.064, 141.347], ['青森県', 'Aomori', 40.824, 140.74], ['岩手県', 'Iwate', 39.704, 141.153], ['宮城県', 'Miyagi', 38.269, 140.872],
  ['秋田県', 'Akita', 39.719, 140.102], ['山形県', 'Yamagata', 38.24, 140.364], ['福島県', 'Fukushima', 37.75, 140.468], ['茨城県', 'Ibaraki', 36.342, 140.447],
  ['栃木県', 'Tochigi', 36.566, 139.884], ['群馬県', 'Gunma', 36.391, 139.061], ['埼玉県', 'Saitama', 35.857, 139.649], ['千葉県', 'Chiba', 35.605, 140.123],
  ['東京都', 'Tokyo', 35.689, 139.692], ['神奈川県', 'Kanagawa', 35.448, 139.643], ['新潟県', 'Niigata', 37.902, 139.023], ['富山県', 'Toyama', 36.695, 137.211],
  ['石川県', 'Ishikawa', 36.594, 136.626], ['福井県', 'Fukui', 36.065, 136.222], ['山梨県', 'Yamanashi', 35.664, 138.568], ['長野県', 'Nagano', 36.651, 138.181],
  ['岐阜県', 'Gifu', 35.391, 136.722], ['静岡県', 'Shizuoka', 34.977, 138.383], ['愛知県', 'Aichi', 35.18, 136.907], ['三重県', 'Mie', 34.73, 136.509],
  ['滋賀県', 'Shiga', 35.005, 135.869], ['京都府', 'Kyoto', 35.021, 135.756], ['大阪府', 'Osaka', 34.686, 135.52], ['兵庫県', 'Hyogo', 34.691, 135.183],
  ['奈良県', 'Nara', 34.685, 135.833], ['和歌山県', 'Wakayama', 34.226, 135.168], ['鳥取県', 'Tottori', 35.504, 134.238], ['島根県', 'Shimane', 35.472, 133.051],
  ['岡山県', 'Okayama', 34.662, 133.935], ['広島県', 'Hiroshima', 34.396, 132.46], ['山口県', 'Yamaguchi', 34.186, 131.471], ['徳島県', 'Tokushima', 34.066, 134.559],
  ['香川県', 'Kagawa', 34.34, 134.043], ['愛媛県', 'Ehime', 33.842, 132.766], ['高知県', 'Kochi', 33.56, 133.531], ['福岡県', 'Fukuoka', 33.607, 130.418],
  ['佐賀県', 'Saga', 33.249, 130.299], ['長崎県', 'Nagasaki', 32.745, 129.874], ['熊本県', 'Kumamoto', 32.79, 130.742], ['大分県', 'Oita', 33.238, 131.613],
  ['宮崎県', 'Miyazaki', 31.911, 131.424], ['鹿児島県', 'Kagoshima', 31.56, 130.558], ['沖縄県', 'Okinawa', 26.212, 127.681],
] as const;

export const EMPTY_PROFILE: SuggestionProfile = { ageBand: '', prefecture: '' };

const AGE_TERMS: Record<Exclude<AgeBand, ''>, [RegExp, number][]> = {
  under18: [[/子供|子ども|未成年|新たに誕生|15歳|親権者|法定代理/, 4], [/申請/, 1], [/暗証番号/, 1]],
  adult: [[/申請|受け取|交付/, 2], [/保険証|健康保険/, 3], [/スマートフォン|スマホ/, 2], [/副業|会社|勤務先|事業者/, 1]],
  senior: [[/高齢|認知症|代理|窓口|市役所|出向|郵送/, 4], [/紛失|更新|有効期限/, 2], [/暗証番号/, 2], [/保険証|健康保険/, 1]],
};
const REGION_TERMS = /市区町村|市役所|窓口|自治体|役所/;
const GENERAL_TERMS: [RegExp, number][] = [[/とは|どのようなもの/, 2], [/申請/, 2], [/紛失/, 2], [/有効期限/, 1]];

export function isPrefecture(value: string): boolean {
  return PREFECTURES.some(([ja]) => ja === value);
}

export function normalizeProfile(value: unknown): SuggestionProfile {
  const record = typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
  const ageBand = record.ageBand === 'under18' || record.ageBand === 'adult' || record.ageBand === 'senior' ? record.ageBand : '';
  const prefecture = typeof record.prefecture === 'string' && isPrefecture(record.prefecture) ? record.prefecture : '';
  return { ageBand, prefecture };
}

// Nearest prefectural capital by great-circle distance. Coordinates never leave the device.
export function nearestPrefecture(latitude: number, longitude: number): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';
  const radians = (degrees: number) => degrees * Math.PI / 180;
  let best = '';
  let bestDistance = Infinity;
  for (const [ja, , lat, lon] of PREFECTURES) {
    const a = Math.sin(radians(lat - latitude) / 2) ** 2 +
      Math.cos(radians(latitude)) * Math.cos(radians(lat)) * Math.sin(radians(lon - longitude) / 2) ** 2;
    if (a < bestDistance) { bestDistance = a; best = ja; }
  }
  return best;
}

function score(faq: SuggestibleFAQ, profile: SuggestionProfile): number {
  let total = 0;
  for (const [pattern, weight] of profile.ageBand ? AGE_TERMS[profile.ageBand] : GENERAL_TERMS) if (pattern.test(faq.question)) total += weight;
  if (profile.prefecture) {
    if (faq.question.includes(profile.prefecture)) total += 6;
    if (REGION_TERMS.test(faq.question)) total += profile.ageBand ? 1 : 3;
  }
  return total;
}

// Deterministic: higher score first, one question per category before repeating a category.
export function suggestQuestions<T extends SuggestibleFAQ>(faqs: T[], profile: SuggestionProfile, limit = 3): T[] {
  const seenQuestions = new Set<string>();
  const ranked = faqs
    .filter(faq => faq.question.length <= 60)
    .filter(faq => {
      const key = faq.question.normalize('NFKC').replace(/[\s\p{P}]/gu, '');
      return seenQuestions.has(key) ? false : (seenQuestions.add(key), true);
    })
    .map(faq => ({ faq, value: score(faq, profile) }))
    .sort((a, b) => b.value - a.value || a.faq.question.length - b.faq.question.length || a.faq.id.localeCompare(b.faq.id));
  const picked: T[] = [];
  const seen = new Set<string>();
  for (const pass of [true, false]) {
    for (const { faq } of ranked) {
      if (picked.length >= limit) return picked;
      if (picked.includes(faq) || (pass && seen.has(faq.category))) continue;
      picked.push(faq);
      seen.add(faq.category);
    }
  }
  return picked;
}
