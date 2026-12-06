import { describe, expect, test } from 'bun:test';
import { createRequestHandler } from '../src/server';

const origin = 'http://127.0.0.1:3000';

function request(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${origin}${path}`, {
    method: 'POST',
    headers: { Origin: origin, Host: '127.0.0.1:3000', 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const faq = [{ question: '窓口の開庁時間は？', answer: '平日の9時から17時までです。祝日は休みです。', sourceUrl: 'https://example.gov/office', sourceLanguage: 'ja' }];
const chatBody = { query: 'When are you open?', language: 'ja', faqs: faq };

describe('local model API boundary', () => {
  test('rejects DNS-rebinding hosts and mismatched origins before model access', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const rebound = new Request('http://attacker.example/api/chat', {
      method: 'POST',
      headers: { Origin: 'http://attacker.example', Host: 'attacker.example', 'Content-Type': 'application/json' },
      body: JSON.stringify(chatBody),
    });
    const mismatch = request('/api/chat', chatBody, { Origin: 'https://attacker.example' });

    expect((await route(rebound)).status).toBe(403);
    expect((await route(mismatch)).status).toBe(403);
    expect(calls).toBe(0);
  });

  test('answers in the selected language while retaining FAQ evidence and conditions', async () => {
    let prompt = '';
    let forwardedQuestion = '';
    const route = createRequestHandler(async (_url, init) => {
      const payload = JSON.parse(String(init?.body)) as { messages: Array<{ role: string; content: string | Array<{ text?: string }> }> };
      prompt = String(payload.messages.find(message => message.role === 'system')?.content);
      forwardedQuestion = JSON.stringify(payload.messages.find(message => message.role === 'user')?.content);
      return Response.json({ choices: [{ message: { content: 'Weekdays, 9:00–17:00.' } }] });
    });
    const englishFaq = [{ question: 'What are the office hours?', answer: 'Weekdays, 9:00–17:00. Closed on national holidays.', sourceUrl: 'https://example.gov/office', sourceLanguage: 'en' }];
    const response = await route(request('/api/chat', { ...chatBody, language: 'en', faqs: englishFaq }));

    expect(response.status).toBe(200);
    expect(prompt).toContain('Write the answer in English');
    expect(prompt).toContain('Translate the complete relevant FAQ answer faithfully, sentence by sentence');
    expect(prompt).toContain('Preserve every relevant restriction, qualification, date, amount, and exception');
    expect(prompt).toContain('Do not omit conditions to shorten an answer or add unsupported facts');
    expect(forwardedQuestion).toContain('Weekdays, 9:00–17:00. Closed on national holidays.');
  });

  test('returns the exact Japanese FAQ instead of an unsafe English translation', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({ choices: [{ message: { content: 'Hachiōji City is open.' } }] }); });
    const original = '花子市の窓口は平日9時から17時までです。祝日は休みです。';
    const response = await route(request('/api/chat', {
      query: 'What are the office hours in Hanako City?',
      language: 'en',
      faqs: [{ question: '花子市の窓口時間は？', answer: original, sourceUrl: 'https://example.gov/hanako', sourceLanguage: 'ja' }],
    }));
    const body = await response.json() as { answer: string; sourceFallback: boolean; sourceLanguage: string };

    expect(response.status).toBe(200);
    expect(body.answer).toBe(original);
    expect(body.sourceFallback).toBe(true);
    expect(body.sourceLanguage).toBe('ja');
    expect(calls).toBe(0);
  });

  test('returns the exact English FAQ instead of an unsafe Japanese translation', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({ choices: [{ message: { content: '花子市です。' } }] }); });
    const original = 'The Hanako City office is open weekdays from 9:00 to 17:00. It is closed on holidays.';
    const response = await route(request('/api/chat', {
      query: '窓口の時間は？',
      language: 'ja',
      faqs: [{ question: 'What are Hanako City office hours?', answer: original, sourceUrl: 'https://example.gov/hanako', sourceLanguage: 'en' }],
    }));
    const body = await response.json() as { answer: string; sourceFallback: boolean; sourceLanguage: string };

    expect(response.status).toBe(200);
    expect(body.answer).toBe(original);
    expect(body.sourceFallback).toBe(true);
    expect(body.sourceLanguage).toBe('en');
    expect(calls).toBe(0);
  });

  test('returns legacy FAQs tagged unknown verbatim without model inference', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const original = 'Le bureau ferme les jours fériés.';
    const response = await route(request('/api/chat', {
      query: 'When is the office closed?', language: 'en',
      faqs: [{ question: 'Horaires du bureau', answer: original, sourceUrl: 'https://example.gov/fr', sourceLanguage: 'unknown' }],
    }));
    const body = await response.json() as { answer: string; sourceFallback: boolean; sourceLanguage: string };

    expect(response.status).toBe(200);
    expect(body.answer).toBe(original);
    expect(body.sourceFallback).toBe(true);
    expect(body.sourceLanguage).toBe('unknown');
    expect(calls).toBe(0);
  });

  test('rejects invalid FAQ source-language metadata', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const response = await route(request('/api/chat', {
      ...chatBody, faqs: [{ ...faq[0], sourceLanguage: 'fr' }],
    }));

    expect(response.status).toBe(400);
    expect(calls).toBe(0);
  });

  test('does not trust a UI-derived language tag that conflicts with FAQ text', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({ choices: [{ message: { content: 'Hachiōji City.' } }] }); });
    const original = '花子市では平日のみ受付します。';
    const response = await route(request('/api/chat', {
      query: '花子市ではいつ受付しますか？', language: 'en',
      faqs: [{ question: '花子市の受付時間は？', answer: original, sourceLanguage: 'en' }],
    }));
    const body = await response.json() as { answer: string; sourceFallback: boolean; sourceLanguage: string };

    expect(response.status).toBe(200);
    expect(body.answer).toBe(original);
    expect(body.sourceFallback).toBe(true);
    expect(body.sourceLanguage).toBe('ja');
    expect(calls).toBe(0);
  });

  test('rejects unsupported or missing answer languages before model access', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const { language: _language, ...withoutLanguage } = chatBody;

    expect((await route(request('/api/chat', { ...chatBody, language: 'fr' }))).status).toBe(400);
    expect((await route(request('/api/chat', withoutLanguage))).status).toBe(400);
    expect(calls).toBe(0);
  });

  test('returns the no-FAQ abstention in the selected language', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const response = await route(request('/api/chat', { query: 'Where?', language: 'en', faqs: [] }));
    const body = await response.json() as { answer: string };

    expect(response.status).toBe(200);
    expect(body.answer).toBe('No saved FAQ supports an answer. Add an FAQ and try again.');
    expect(calls).toBe(0);
  });

  test('rejects malformed and MIME-spoofed media', async () => {
    let calls = 0;
    const route = createRequestHandler(async () => { calls += 1; return Response.json({}); });
    const badBase64 = request('/api/chat', { ...chatBody, image: { mime: 'image/png', data: 'not-base64' } });
    const wrongMagic = request('/api/chat', { ...chatBody, image: { mime: 'image/png', data: Buffer.from('plain text').toString('base64') } });
    const badAudio = request('/api/transcribe', { audio: { mime: 'audio/wav', data: Buffer.from('not wav data').toString('base64') } });

    expect((await route(badBase64)).status).toBe(400);
    expect((await route(wrongMagic)).status).toBe(400);
    expect((await route(badAudio)).status).toBe(400);
    expect(calls).toBe(0);
  });

  test('accepts only the JSON media type', async () => {
    const route = createRequestHandler();
    const response = await route(request('/api/chat', chatBody, { 'Content-Type': 'application/jsonp' }));
    expect(response.status).toBe(415);
  });

  test('normalizes alternate WAV MIME types for the local model API', async () => {
    let forwardedFormat = '';
    const route = createRequestHandler(async (_url, init) => {
      const payload = JSON.parse(String(init?.body)) as { messages: Array<{ content: Array<{ input_audio?: { format: string } }> }> };
      forwardedFormat = payload.messages[1]!.content[1]!.input_audio!.format;
      return Response.json({ choices: [{ message: { content: 'Question' } }] });
    });
    const wav = Buffer.from('RIFF0000WAVE');
    const response = await route(request('/api/transcribe', { audio: { mime: 'audio/x-wav', data: wav.toString('base64') } }));

    expect(response.status).toBe(200);
    expect(forwardedFormat).toBe('wav');
  });

  test('allows only one active model request and releases the slot after completion', async () => {
    let entered!: () => void;
    let release!: () => void;
    const started = new Promise<void>(resolve => { entered = resolve; });
    const wait = new Promise<void>(resolve => { release = resolve; });
    const route = createRequestHandler(async () => {
      entered();
      await wait;
      return Response.json({ choices: [{ message: { content: 'Weekdays, 9:00–17:00.' } }] });
    });

    const first = route(request('/api/chat', chatBody));
    await started;
    const second = await route(request('/api/speech', { text: 'Hello', lang: 'en' }));
    expect(second.status).toBe(429);

    release();
    expect((await first).status).toBe(200);
    const third = await route(request('/api/chat', chatBody));
    expect(third.status).toBe(200);
  });

  test('aborts model inference when the caller disconnects and releases its slot', async () => {
    let entered!: () => void;
    let modelSignal: AbortSignal | undefined;
    let calls = 0;
    const started = new Promise<void>(resolve => { entered = resolve; });
    const route = createRequestHandler((_url, init) => {
      calls += 1;
      if (calls > 1) return Promise.resolve(Response.json({ choices: [{ message: { content: 'Weekdays, 9:00–17:00.' } }] }));
      modelSignal = init?.signal as AbortSignal;
      entered();
      return new Promise<Response>((_resolve, reject) => {
        modelSignal!.addEventListener('abort', () => reject(modelSignal!.reason), { once: true });
      });
    });
    const controller = new AbortController();
    const inbound = new Request(`${origin}/api/chat`, {
      method: 'POST',
      headers: { Origin: origin, Host: '127.0.0.1:3000', 'Content-Type': 'application/json' },
      body: JSON.stringify(chatBody),
      signal: controller.signal,
    });
    const first = route(inbound);
    await started;
    controller.abort();

    expect(modelSignal?.aborted).toBe(true);
    expect((await first).status).toBe(503);
    expect((await route(request('/api/chat', chatBody))).status).toBe(200);
  });

  test('serves the DADS stylesheet with no-store and security headers', async () => {
    const route = createRequestHandler();
    const response = await route(new Request(`${origin}/dads-tokens.css`, { headers: { Host: '127.0.0.1:3000' } }));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect((await response.text()).includes('--color-key-800')).toBe(true);
    const home = await route(new Request(`${origin}/`, { headers: { Host: '127.0.0.1:3000' } }));
    expect(home.headers.get('Cache-Control')).toBe('no-store');
  });
});
