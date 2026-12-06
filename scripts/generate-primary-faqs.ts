const outputPath = new URL('../data/primary-faqs.json', import.meta.url);

const sourcePages = [
  'https://www.digital.go.jp/policies/mynumber_faq_01',
  'https://www.digital.go.jp/policies/mynumber_faq_02',
  'https://www.digital.go.jp/policies/mynumber_faq_03',
  'https://www.digital.go.jp/policies/mynumber_faq_04',
  'https://www.digital.go.jp/policies/mynumber_faq_05',
  'https://www.digital.go.jp/policies/mynumber_faq_06',
  'https://www.digital.go.jp/policies/mynumber/local-government/faq',
  'https://www.digital.go.jp/policies/mynumber/private-business/faq',
  'https://www.digital.go.jp/policies/mynumber/faq-insurance-card',
] as const;

const sourceAgency = 'デジタル庁';
const license = {
  name: '公共データ利用規約（第1.0版） (PDL1.0)',
  url: 'https://www.digital.go.jp/resources/open_data/public_data_license_v1.0',
  sourcePolicyUrl: 'https://www.digital.go.jp/copyright-policy',
};

type Heading = { level: number; start: number; end: number; html: string; text: string };
type FAQ = {
  id: string;
  category: string;
  questionLabel: string;
  question: string;
  answer: string;
  answerUpdateDates: string[];
  sourceUrl: string;
  sourceAgency: string;
  sourcePageUpdatedAt: string;
  sourcePageUpdatedAtISO: string;
  sourceLanguage: 'ja';
  license: typeof license;
  attribution: string;
};

function decodeHtml(value: string): string {
  const named: Record<string, string> = {
    amp: '&', apos: "'", gt: '>', lt: '<', quot: '"', nbsp: ' ',
    copy: '©', reg: '®', yen: '¥', ndash: '–', mdash: '—', hellip: '…',
    bull: '•', middot: '・', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  };
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]+);/gi, (entity, token: string) => {
    if (token[0] === '#') {
      const codepoint = token[1]?.toLowerCase() === 'x'
        ? Number.parseInt(token.slice(2), 16)
        : Number.parseInt(token.slice(1), 10);
      return Number.isFinite(codepoint) && codepoint > 0 && codepoint <= 0x10ffff
        ? String.fromCodePoint(codepoint)
        : entity;
    }
    return named[token.toLowerCase()] ?? entity;
  });
}

function htmlText(fragment: string): string {
  return decodeHtml(fragment
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n・')
    .replace(/<\/(?:p|div|li|h[1-6]|section|ul|ol|blockquote|tr|table|dl|dt|dd)\s*>/gi, '\n')
    .replace(/<t[dh]\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, ''))
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map(line => line.replace(/[\t\f\v ]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

function extractPage(html: string, url: string): { title: string; updatedAt: string; updatedAtISO: string; faqs: FAQ[]; unsupported: string[] } {
  const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article\s*>/i)?.[1];
  if (!article) throw new Error(`${url}: unsupported page structure: article not found`);
  const titleHtml = article.match(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/i)?.[1];
  const title = titleHtml ? htmlText(titleHtml) : '';
  const dateMatch = article.match(/<dt\b[^>]*>\s*最終更新日\s*:?\s*<\/dt\s*>[\s\S]*?<time\b[^>]*datetime="([^"]+)"[^>]*>([\s\S]*?)<\/time\s*>/i);
  const updatedAtISO = dateMatch?.[1] ?? '';
  const updatedAt = dateMatch ? htmlText(dateMatch[2]) : '';
  if (!title || !updatedAt || !/^\d{4}-\d{2}-\d{2}$/.test(updatedAtISO)) {
    throw new Error(`${url}: unsupported page metadata (title/date missing)`);
  }

  const headings: Heading[] = [];
  const headingPattern = /<h([2-5])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi;
  for (const match of article.matchAll(headingPattern)) {
    const start = match.index ?? 0;
    headings.push({ level: Number(match[1]), start, end: start + match[0].length, html: match[2], text: htmlText(match[2]) });
  }

  const questions = headings.filter(heading => /^Q\d+(?:-\d+)*\b/u.test(heading.text));
  if (questions.length === 0) throw new Error(`${url}: unsupported page structure (no Q headings)`);
  const faqs: FAQ[] = [];
  const unsupported: string[] = [];
  const pagePath = new URL(url).pathname.replace(/^\/|\/$/g, '').replaceAll('/', '-');

  for (let index = 0; index < questions.length; index++) {
    const questionHeading = questions[index];
    const nextQuestionStart = questions[index + 1]?.start ?? article.length;
    const qid = questionHeading.text.match(/^Q(\d+(?:-\d+)*)/u)?.[1];
    if (!qid) {
      unsupported.push(`${questionHeading.text.slice(0, 100)} (question ID missing)`);
      continue;
    }
    const answerHeading = headings.find(heading => heading.start >= questionHeading.end
      && heading.start < nextQuestionStart
      && heading.level > questionHeading.level
      && heading.text === `A${qid}`);
    if (!answerHeading) {
      unsupported.push(`${questionHeading.text.slice(0, 100)} (matching answer heading missing)`);
      continue;
    }
    const question = questionHeading.text.replace(/^Q\d+(?:-\d+)*[.．、:：]?\s*/u, '').trim();
    const answerHtml = article.slice(answerHeading.end, nextQuestionStart);
    const answer = htmlText(answerHtml);
    if (!question || !answer) {
      unsupported.push(`${questionHeading.text.slice(0, 100)} (empty question or answer)`);
      continue;
    }
    const answerUpdateDates = [...answer.matchAll(/[（(](\d{4}年\d{1,2}月(?:回答|更新))[）)]/gu)].map(match => match[0]);
    const sourcePageUpdatedAtISO = updatedAtISO;
    const attribution = `出典：デジタル庁「${title}」（${url}）、PDL1.0。HTMLから質問・回答を抽出し、kyotsu-chatbot project がデータ化。`;
    faqs.push({
      id: `${pagePath}:${qid}`,
      category: title,
      questionLabel: questionHeading.text,
      question,
      answer,
      answerUpdateDates,
      sourceUrl: url,
      sourceAgency,
      sourcePageUpdatedAt: updatedAt,
      sourcePageUpdatedAtISO,
      sourceLanguage: 'ja',
      license,
      attribution,
    });
  }

  return { title, updatedAt, updatedAtISO, faqs, unsupported };
}

async function main(): Promise<void> {
  const allFaqs: FAQ[] = [];
  const pageMetadata: Array<{ url: string; title: string; sourceAgency: string; pageUpdatedAt: string; pageUpdatedAtISO: string; faqCount: number }> = [];
  const pageErrors: string[] = [];
  const unsupportedRecords: string[] = [];

  for (const url of sourcePages) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'kyotsu-chatbot data generator (PDL1.0 attribution)' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const finalUrl = new URL(response.url);
      if (finalUrl.protocol !== 'https:' || finalUrl.hostname !== 'www.digital.go.jp') {
        throw new Error(`unexpected redirect target: ${response.url}`);
      }
      const extracted = extractPage(await response.text(), url);
      allFaqs.push(...extracted.faqs);
      pageMetadata.push({
        url,
        title: extracted.title,
        sourceAgency,
        pageUpdatedAt: extracted.updatedAt,
        pageUpdatedAtISO: extracted.updatedAtISO,
        faqCount: extracted.faqs.length,
      });
      unsupportedRecords.push(...extracted.unsupported.map(message => `${url}: ${message}`));
    } catch (error) {
      pageErrors.push(`${url}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (pageErrors.length || unsupportedRecords.length) {
    throw new AggregateError(
      [...pageErrors, ...unsupportedRecords].map(message => new Error(message)),
      `FAQ generation stopped: ${pageErrors.length} page errors and ${unsupportedRecords.length} unsupported records.`,
    );
  }
  if (allFaqs.length === 0 || new Set(allFaqs.map(faq => faq.id)).size !== allFaqs.length) {
    throw new Error('FAQ generation stopped: no records or duplicate IDs found.');
  }

  const dataset = {
    schemaVersion: 1,
    sourceAgency,
    sourcePageInventory: 'https://huggingface.co/datasets/matsuxr/JaGovFaqs-22k/tree/a9fd35ae0f7d984cef7c054cfa6ae68bc7b5d354',
    sourcePageInventoryCommit: 'a9fd35ae0f7d984cef7c054cfa6ae68bc7b5d354',
    sourcePageInventoryUse: 'Source URLs only; no question or answer text from the dataset is included.',
    license,
    generatedBy: 'scripts/generate-primary-faqs.ts',
    sourcePages: pageMetadata,
    faqs: allFaqs,
  };
  await Bun.write(outputPath, `${JSON.stringify(dataset, null, 2)}\n`);
  console.log(`Generated ${allFaqs.length} FAQs from ${pageMetadata.length} Digital Agency pages.`);
  for (const page of pageMetadata) console.log(`${page.faqCount}\t${page.pageUpdatedAt}\t${page.url}`);
  console.log(`Output: ${outputPath.pathname}`);
}

await main();
