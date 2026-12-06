import { expect, test } from 'bun:test';

test('browser client bundles with Bun for a self-hosted page', async () => {
  const result = await Bun.build({
    entrypoints: ['./src/client.ts'],
    target: 'browser',
    write: false,
  });
  expect(result.success).toBe(true);
  expect(result.outputs.length).toBeGreaterThan(0);
  expect(result.outputs[0]?.size).toBeGreaterThan(0);
  expect(result.logs).toEqual([]);
});
