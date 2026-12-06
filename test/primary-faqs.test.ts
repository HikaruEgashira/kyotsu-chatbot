import { describe, expect, test } from 'bun:test';
import dataset from '../data/primary-faqs.json';

describe('built-in Digital Agency FAQ dataset', () => {
  test('contains 175 unique records mapped to nine dated source pages', () => {
    expect(dataset.faqs).toHaveLength(175);
    expect(dataset.sourcePages).toHaveLength(9);
    expect(dataset.sourcePages.reduce((sum, page) => sum + page.faqCount, 0)).toBe(175);
    expect(new Set(dataset.faqs.map(faq => faq.id)).size).toBe(175);
    for (const faq of dataset.faqs) {
      expect(faq.sourceAgency).toBe('デジタル庁');
      expect(dataset.sourcePages.some(page => page.url === faq.sourceUrl
        && page.sourceAgency === faq.sourceAgency
        && page.pageUpdatedAtISO === faq.sourcePageUpdatedAtISO)).toBe(true);
      expect(faq.license.name).toContain('PDL1.0');
      expect(faq.attribution).toContain('デジタル庁');
    }
  });

  test('client preserves source attribution through links, normalization, and export', async () => {
    const client = await Bun.file(new URL('../src/client.ts', import.meta.url)).text();

    expect(client).toContain("faq.sourceAgency === 'デジタル庁' && locale === 'en' ? 'Digital Agency'");
    expect(client).toContain('faq.sourcePageUpdatedAt');
    expect(client).toContain('attribution: optionalText');
    expect(client).toContain('license ? { license }');
    expect(client).toContain('JSON.stringify(faqs, null, 2)');
  });

  test('migrates stale schema-v2 wrappers by merging primary rows without duplicate IDs', async () => {
    const client = await Bun.file(new URL('../src/client.ts', import.meta.url)).text();
    const readStart = client.indexOf('function readFAQs(): FAQ[]');
    const readEnd = client.indexOf('function uniqueFAQs', readStart);
    const readFAQs = client.slice(readStart, readEnd);

    expect(client).toContain('function mergeFAQs(base: FAQ[], saved: FAQ[])');
    expect(client).toContain('byId.set(faq.id, faq)');
    expect(readFAQs).toContain('isVersionTwoWrapper ? (value as { faqs: unknown[] }).faqs : value');
    expect(readFAQs).toContain('isCurrentDataset ? migrated : mergeFAQs(PRIMARY_FAQS, migrated)');
    expect(readFAQs).not.toContain('localStorage.setItem');
  });

  test('preserves deleted built-in IDs as tombstones, including curated import omissions', async () => {
    const client = await Bun.file(new URL('../src/client.ts', import.meta.url)).text();
    const readStart = client.indexOf('function readFAQs(): FAQ[]');
    const readEnd = client.indexOf('function uniqueFAQs', readStart);
    const readFAQs = client.slice(readStart, readEnd);

    expect(readFAQs).toContain("typeof id === 'string' && id.length <= 100");
    expect(readFAQs).toContain('merged.filter(faq => !removedFAQIds.has(faq.id))');
    expect(client).toContain('PRIMARY_FAQ_IDS.has(faq.id)) removedFAQIds.add(faq.id)');
    expect(client).toContain('[...removedFAQIds].filter(id => !importedIds.has(id))');
    expect(client).toContain('for (const id of PRIMARY_FAQ_IDS) if (!importedIds.has(id)) removedFAQIds.add(id)');
    expect(client).toContain('removedFAQIds: [...removedFAQIds]');
  });
});
