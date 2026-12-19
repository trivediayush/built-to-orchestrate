import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_TARGET_LANGS = new Set(['hi', 'es']);
const MAX_ITEMS_PER_REQUEST = 160;
const MAX_CHARS_PER_ITEM = 2500;
const GOOGLE_BATCH_MAX_ITEMS = 35;
const GOOGLE_BATCH_MAX_CHARS = 2800;
const CACHE_LIMIT = 12000;

// In-memory translation cache keyed by `${targetLang}\0${text}`
const translationCache = new Map<string, string>();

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

async function fetchGoogleTranslateBatch(
  targetLang: string,
  texts: string[]
): Promise<string[]> {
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
    throw new Error(`Translation upstream responded with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  const parsed = parseTranslatePayload(payload, texts.length);

  if (parsed.length !== texts.length) {
    throw new Error(`Translation count mismatch: expected ${texts.length}, received ${parsed.length}`);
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

  // Translate batches with modest concurrency (max 3 in parallel) for snappy page switches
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
          // If a batch fails, fall back cleanly to original text without breaking the UI
          for (const src of batch) {
            result[src] = src;
          }
        }
      })
    );
  }

  return result;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.post('/api/translate', async (req, res) => {
    const body = req.body as { targetLang?: unknown; texts?: unknown } | undefined;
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
      res.json({ targetLang, translations: {} });
      return;
    }

    try {
      const translations = await translateTexts(targetLang, sanitized);
      res.json({ targetLang, translations });
    } catch {
      res.status(502).json({ error: 'Translation service temporarily unavailable.' });
    }
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

void startServer();
