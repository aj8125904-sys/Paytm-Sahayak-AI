import { GoogleGenAI } from '@google/genai';

interface ProviderState {
  cooldownUntil: number;
  groundedCooldownUntil: number;
  consecutiveErrors: number;
}

const state: ProviderState = {
  cooldownUntil: 0,
  groundedCooldownUntil: 0,
  consecutiveErrors: 0,
};

let cachedClient: GoogleGenAI | null = null;
let cachedKeySignature = '';

function classifyGeminiError(err: unknown): {
  isRateLimit: boolean;
  isTimeout: boolean;
  statusCode?: number;
} {
  const rec = err && typeof err === 'object' ? (err as { status?: unknown; code?: unknown; message?: unknown }) : {};
  const msg = err instanceof Error ? err.message : String(rec.message ?? err ?? '');
  const statusCode =
    typeof rec.status === 'number' ? rec.status : typeof rec.code === 'number' ? rec.code : undefined;
  const isRateLimit = statusCode === 429 || /\b429\b|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg);
  const isTimeout = /timed out|timeout|aborted/i.test(msg);
  return { isRateLimit, isTimeout, statusCode };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  const sig = `${apiKey.length}:${apiKey.slice(0, 3)}`;
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKeySignature = sig;
  }
  return cachedClient;
}

export function isGeminiAvailable(): boolean {
  if (Date.now() < state.cooldownUntil) return false;
  return Boolean(getGeminiClient());
}

export function isGroundedSearchAvailable(): boolean {
  const now = Date.now();
  if (now < state.cooldownUntil || now < state.groundedCooldownUntil) return false;
  return Boolean(getGeminiClient());
}

export interface GroundedSource {
  title: string;
  url: string;
}

export async function runGeminiTextOrFallback<T>(opts: {
  prompt: string;
  systemInstruction: string;
  imageBase64?: string;
  imageMimeType?: string;
  responseSchema?: Record<string, unknown>;
  fallback: () => T;
}): Promise<{ data: T; provider: 'gemini' | 'deterministic-fallback'; note?: string }> {
  const client = isGeminiAvailable() ? getGeminiClient() : null;
  if (!client) {
    return {
      data: opts.fallback(),
      provider: 'deterministic-fallback',
      note: 'Running deterministic smart parser (API key unavailable or in cooldown).',
    };
  }

  try {
    const input =
      opts.imageBase64 && opts.imageMimeType
        ? [
            {
              type: 'image' as const,
              mime_type: opts.imageMimeType,
              data: opts.imageBase64,
            },
            {
              type: 'text' as const,
              text: opts.prompt,
            },
          ]
        : opts.prompt;

    const timeoutMs = opts.imageBase64 ? 18_000 : 9_000;
    const interactionPromise = client.interactions.create({
      model: 'gemini-helium',
      input,
      system_instruction: opts.systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      ...(opts.responseSchema
        ? {
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: opts.responseSchema,
            },
          }
        : {}),
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('AI request timed out')), timeoutMs);
    });
    const interaction = await Promise.race([interactionPromise, timeoutPromise]).finally(() => {
      if (timer) clearTimeout(timer);
    });

    state.consecutiveErrors = 0;
    const raw = (interaction.output_text || '').trim();
    if (!raw) {
      return { data: opts.fallback(), provider: 'deterministic-fallback', note: 'Empty model output; used fallback.' };
    }

    if (opts.responseSchema) {
      const parsed = JSON.parse(raw) as T;
      return { data: parsed, provider: 'gemini' };
    }

    return { data: raw as unknown as T, provider: 'gemini' };
  } catch (err: unknown) {
    const { isRateLimit, isTimeout } = classifyGeminiError(err);
    state.consecutiveErrors += 1;
    if (isRateLimit) {
      state.cooldownUntil = Date.now() + 90_000;
    } else if (isTimeout || state.consecutiveErrors >= 2) {
      state.cooldownUntil = Date.now() + 30_000;
    }
    return {
      data: opts.fallback(),
      provider: 'deterministic-fallback',
      note: isRateLimit
        ? 'Provider rate-limited; routed safely to deterministic parser.'
        : 'AI temporarily unavailable; used deterministic parser.',
    };
  }
}

export async function runGeminiGroundedSearch(opts: {
  prompt: string;
  systemInstruction: string;
}): Promise<{
  ok: boolean;
  text: string;
  sources: GroundedSource[];
  provider: 'gemini-google-search' | 'offline-unavailable';
  note?: string;
}> {
  const client = isGroundedSearchAvailable() ? getGeminiClient() : null;
  if (!client) {
    return {
      ok: false,
      text: '',
      sources: [],
      provider: 'offline-unavailable',
      note: 'Live web search grounding temporarily unavailable; showing verified official portals.',
    };
  }

  try {
    const interactionPromise = client.interactions.create({
      model: 'gemini-helium',
      input: opts.prompt,
      system_instruction: opts.systemInstruction,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Grounded search timed out')), 10_000);
    });
    const interaction = await Promise.race([interactionPromise, timeoutPromise]).finally(() => {
      if (timer) clearTimeout(timer);
    });

    state.consecutiveErrors = 0;
    state.groundedCooldownUntil = 0;
    const sourcesByUrl = new Map<string, GroundedSource>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
                sourcesByUrl.set(ann.url, {
                  url: ann.url,
                  title: ann.title || ann.url,
                });
              }
            }
          }
        }
      }
    }

    const text = (interaction.output_text || '').trim();
    if (!text) {
      return {
        ok: false,
        text: '',
        sources: [],
        provider: 'offline-unavailable',
        note: 'No live results were returned for this query.',
      };
    }

    return {
      ok: true,
      text,
      sources: Array.from(sourcesByUrl.values()).slice(0, 8),
      provider: 'gemini-google-search',
    };
  } catch (err: unknown) {
    const { isRateLimit, isTimeout } = classifyGeminiError(err);
    state.consecutiveErrors += 1;
    if (isRateLimit) {
      state.cooldownUntil = Date.now() + 90_000;
      state.groundedCooldownUntil = Date.now() + 90_000;
    } else if (isTimeout) {
      state.groundedCooldownUntil = Date.now() + 45_000;
    } else {
      state.groundedCooldownUntil = Date.now() + 45_000;
    }
    return {
      ok: false,
      text: '',
      sources: [],
      provider: 'offline-unavailable',
      note: isRateLimit
        ? 'Live search rate-limited; showing verified official portals.'
        : 'Live search could not complete right now; showing verified official portals.',
    };
  }
}
