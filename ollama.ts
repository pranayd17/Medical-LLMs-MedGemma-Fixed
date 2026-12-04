/** Local Ollama transport. No API key, cloud SDK, or synthetic fallback. */
export const MODEL_ID = process.env.OLLAMA_MODEL?.trim() || 'medgemma:4b';
const BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const TIMEOUT = Number(process.env.OLLAMA_TIMEOUT_MS || 900000);
const NUM_CTX = Number(process.env.OLLAMA_NUM_CTX || 4096);

type Schema = {
  type: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  enum?: string[];
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  description?: string;
};

async function request(endpoint: string, body?: unknown, timeout = TIMEOUT) {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      ...(body === undefined ? {} : {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }),
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    if (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) {
      throw new Error(`Ollama timed out. Try a smaller model or increase OLLAMA_TIMEOUT_MS in .env.`);
    }
    throw new Error(`Cannot connect to Ollama at ${BASE_URL}. Start the Ollama application or run ollama serve.`);
  }
  const raw = await response.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { throw new Error(`Ollama returned a non-JSON HTTP response (${response.status}). Check OLLAMA_BASE_URL.`); }
  if (!response.ok || data.error) {
    if (response.status === 404 && endpoint === '/api/chat') {
      throw new Error(`Ollama model ${MODEL_ID} is unavailable. Run ollama pull ${MODEL_ID}. (${data.error || '404'})`);
    }
    throw new Error(`Ollama error (${response.status}): ${data.error || response.statusText}`);
  }
  return data;
}

export async function ollamaHealth() {
  const data = await request('/api/tags', undefined, 5000);
  const models: string[] = (data.models || []).map((m: any) => m.name || m.model).filter(Boolean);
  const installed = models.includes(MODEL_ID) || models.includes(`${MODEL_ID}:latest`);
  return { ok: installed, provider: 'ollama', model: MODEL_ID, installedModels: models,
    ...(installed ? {} : { error: `Model not installed. Run ollama pull ${MODEL_ID}.` }) };
}

function validate(value: unknown, schema: Schema, location = '$'): void {
  const fail = () => { throw new Error(`Invalid structured response at ${location}`); };
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
    const obj = value as Record<string, unknown>;
    for (const key of schema.required || []) if (!(key in obj)) fail();
    for (const [key, child] of Object.entries(schema.properties || {})) {
      if (key in obj) validate(obj[key], child, `${location}.${key}`);
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value)) return fail();
    if (value.length < (schema.minItems ?? 0) || value.length > (schema.maxItems ?? Infinity)) fail();
    if (schema.items) value.forEach((item, i) => validate(item, schema.items!, `${location}[${i}]`));
  } else if (typeof value !== schema.type) {
    fail();
  } else if (typeof value === 'number' && (!Number.isFinite(value) || value < (schema.minimum ?? -Infinity) || value > (schema.maximum ?? Infinity))) {
    fail();
  }
  if (schema.enum && !schema.enum.includes(value as string)) fail();
}

export async function generateStructured(prompt: string, schema: Schema, settings: { maxTokens?: number; attempts?: number; timeout?: number; label?: string } = {}): Promise<string> {
  // Retry malformed model output once; never replace failed inference with invented predictions.
  let problem = '';
  for (let attempt = 0; attempt < (settings.attempts ?? 2); attempt++) {
    const started = Date.now();
    console.log(`[Ollama] ${settings.label ?? "Structured inference"} started (attempt ${attempt + 1})`);
    const data = await request('/api/chat', {
      model: MODEL_ID,
      messages: [
        { role: 'system', content: 'You are a medical QA research assistant, not a clinician. Return only JSON matching the supplied schema. State uncertainty; do not invent clinical facts.' },
        { role: 'user', content: `${prompt}\n\nReturn exactly one JSON object matching this schema: ${JSON.stringify(schema)}${problem ? '\nYour previous output was invalid. Check all fields carefully.' : ''}` },
      ],
      format: schema,
      stream: false,
      keep_alive: '10m',
      options: { temperature: 0, seed: 42, num_ctx: NUM_CTX, num_predict: settings.maxTokens ?? 2048 },
    }, settings.timeout ?? TIMEOUT);
    console.log(`[Ollama] Inference returned after ${Math.round((Date.now() - started) / 1000)}s`);
    try {
      if (data.done_reason === 'length') throw new Error('Output was truncated');
      const content = data.message?.content;
      if (typeof content !== 'string') throw new Error('Missing message content');
      const parsed = JSON.parse(content);
      validate(parsed, schema);
      return JSON.stringify(parsed);
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`Ollama failed to return valid structured output: ${problem}. Try a larger model or increase OLLAMA_NUM_CTX.`);
}
