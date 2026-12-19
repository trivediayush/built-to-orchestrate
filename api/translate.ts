const ALLOWED_TARGET_LANGS = new Set(['hi', 'es']);
const MAX_ITEMS_PER_REQUEST = 160;
const MAX_CHARS_PER_ITEM = 2500;
const GOOGLE_BATCH_MAX_ITEMS = 35;
const GOOGLE_BATCH_MAX_CHARS = 2800;
const CACHE_LIMIT = 12000;

const translationCache = new Map<string, string>();

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
}

function setCache(key: string, value: string): void {
  if (translationCache.size >= CACHE_LIMIT) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey !== undefined) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, value);
}

function splitBatches(texts: string[]): string[][] {
  const batches: string[][] = [];
  let current: string[] = [];
  let chars = 0;

  for (const text of texts) {
    if (
      current.length > 0 &&
      (current.length >= GOOGLE_BATCH_MAX_ITEMS || chars + text.length > GOOGLE_BATCH_MAX_CHARS)
    ) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(text);
    chars += text.length;
  }

  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

function parseTranslatePayload(data: unknown, expectedLen: number): string[] {
  if (typeof data === 'string') {
    return expectedLen === 1 ? [data] : [];
  }
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((entry) => {
    if (typeof entry === 'string') return entry;
    if (Array.isArray(entry) && typeof entry[0] === 'string') return entry[0];
    return '';
  });
}

async function fetchGoogleTranslateBatch(targetLang: string, texts: string[]): Promise<string[]> {
  if (texts.length === 0) return [];

  const params = new URLSearchParams();
  for (const text of texts) {
    params.append('q', text);
  }

  const endpoint = `https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': 'Mozilla/5.0',
    },
    body: params.toString(),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Upstream status ${response.status}`);
  }

  const payload: unknown = await response.json();
  const parsed = parseTranslatePayload(payload, texts.length);

  if (parsed.length !== texts.length) {
    throw new Error(`Translation count mismatch: expected ${texts.length}, got ${parsed.length}`);
  }

  return parsed.map((translated, idx) => translated || texts[idx]);
}

async function translateTexts(targetLang: string, texts: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const missingSet = new Set<string>();

  for (const raw of texts) {
    const cacheKey = `${targetLang}\0${raw}`;
    const cached = translationCache.get(cacheKey);
    if (cached !== undefined) {
      result[raw] = cached;
    } else {
      missingSet.add(raw);
    }
  }

  const missing = Array.from(missingSet);
  if (missing.length === 0) {
    return result;
  }

  const batches = splitBatches(missing);
  const CONCURRENCY = 3;
  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const slice = batches.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (batch) => {
        try {
          const translated = await fetchGoogleTranslateBatch(targetLang, batch);
          batch.forEach((src, idx) => {
            const tr = translated[idx] ?? src;
            setCache(`${targetLang}\0${src}`, tr);
            result[src] = tr;
          });
        } catch {
          for (const src of batch) {
            result[src] = src;
          }
        }
      })
    );
  }

  return result;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  }

  const body =
    parsedBody && typeof parsedBody === 'object'
      ? (parsedBody as { targetLang?: unknown; texts?: unknown })
      : undefined;

  const targetLang = typeof body?.targetLang === 'string' ? body.targetLang.toLowerCase() : '';
  if (!ALLOWED_TARGET_LANGS.has(targetLang)) {
    res.status(400).json({ error: 'Unsupported targetLang. Allowed: hi, es.' });
    return;
  }

  if (!Array.isArray(body?.texts)) {
    res.status(400).json({ error: 'texts must be an array of strings.' });
    return;
  }

  const sanitized = body.texts
    .slice(0, MAX_ITEMS_PER_REQUEST)
    .filter((t): t is string => typeof t === 'string')
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= MAX_CHARS_PER_ITEM);

  if (sanitized.length === 0) {
    res.status(200).json({ targetLang, translations: {} });
    return;
  }

  try {
    const translations = await translateTexts(targetLang, sanitized);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ targetLang, translations });
  } catch {
    res.status(502).json({ error: 'Translation service temporarily unavailable.' });
  }
}
