import test from 'node:test';
import assert from 'node:assert/strict';
import { generateStructured, MODEL_ID, ollamaHealth } from './ollama.ts';

test('Default model is MedGemma 4B unless explicitly overridden', () => {
  assert.equal(MODEL_ID, process.env.OLLAMA_MODEL?.trim() || 'medgemma:4b');
});

test('Ollama health and structured request, retry, validation and errors (mock HTTP)', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  const schema = { type: 'object', properties: { answer: { type: 'string' } }, required: ['answer'] };
  try {
    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith('/api/tags')) return Response.json({ models: [{ name: MODEL_ID }] });
      assert.ok(String(url).endsWith('/api/chat'));
      const request = JSON.parse(String(init?.body));
      assert.equal(request.model, MODEL_ID);
      assert.deepEqual(request.format, schema);
      assert.equal(request.stream, false);
      calls++;
      return Response.json({ message: { content: calls === 1 ? '{}' : '{"answer":"B"}' }, done: true });
    };
    assert.equal((await ollamaHealth()).ok, true);
    assert.deepEqual(JSON.parse(await generateStructured('test question', schema)), { answer: 'B' });
    assert.equal(calls, 2);
    globalThis.fetch = async () => Response.json({ error: 'model not found' }, { status: 404 });
    await assert.rejects(generateStructured('test', schema), /ollama pull/);
    globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
    await assert.rejects(ollamaHealth(), /Cannot connect/);
    globalThis.fetch = async () => Response.json({ message: { content: '{}' } });
    await assert.rejects(generateStructured('test', schema), /valid structured output/);
  } finally { globalThis.fetch = original; }
});
