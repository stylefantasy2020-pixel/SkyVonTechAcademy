import { GoogleGenAI } from '@google/genai';
import {
  buildConversationPrompt,
  buildSkyVonSystemInstruction,
  chatRequestSchema,
  type ChatApiError,
  type ChatApiSuccess,
} from './chat-contract.ts';

/**
 * Shared server-side handler for `/api/chat`.
 * Used by both Express (`server.ts`) and Netlify Functions (`netlify/functions/chat.ts`).
 * Keeps GEMINI_API_KEY strictly on the server.
 */

const CHAT_MODEL = 'gemini-helium';
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 12;
const MAX_RATE_KEYS = 2_000;

interface RateEntry {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateEntry>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  if (rateBuckets.size > MAX_RATE_KEYS) {
    for (const [k, v] of rateBuckets) {
      if (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] < cutoff) {
        rateBuckets.delete(k);
      }
    }
    if (rateBuckets.size > MAX_RATE_KEYS) {
      rateBuckets.clear();
    }
  }

  const existing = rateBuckets.get(clientKey);
  const recent = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(clientKey, { timestamps: recent });
    return true;
  }

  recent.push(now);
  rateBuckets.set(clientKey, { timestamps: recent });
  return false;
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const candidate = err as { status?: unknown; code?: unknown; response?: { status?: unknown } };
  if (typeof candidate.status === 'number') return candidate.status;
  if (typeof candidate.response?.status === 'number') return candidate.response.status;
  if (typeof candidate.code === 'number') return candidate.code;
  return undefined;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

async function runWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = getErrorStatus(err);
      const retryable = status === 503 || status === 500;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  throw lastErr;
}

export interface ChatHandlerResult {
  status: number;
  body: ChatApiSuccess | ChatApiError;
}

export async function handleChatRequest(
  rawBody: unknown,
  clientIp: string,
): Promise<ChatHandlerResult> {
  const ipKey = (clientIp || 'anonymous').slice(0, 80);
  if (isRateLimited(ipKey)) {
    return {
      status: 429,
      body: {
        error: 'Too many messages right now. Please wait a minute and try again.',
        code: 'RATE_LIMITED',
      },
    };
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message || 'Invalid chat request.',
        code: 'INVALID_INPUT',
      },
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: 'AI Assistant is not configured yet. Please contact us on WhatsApp: 01902128292.',
        code: 'MISSING_KEY',
      },
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = buildSkyVonSystemInstruction(parsed.data);
  const input = buildConversationPrompt(parsed.data.message, parsed.data.history);

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: CHAT_MODEL,
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      }),
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return {
        status: 502,
        body: {
          error: 'Could not generate a response right now. Please try again or reach us on WhatsApp.',
          code: 'UPSTREAM_ERROR',
        },
      };
    }

    return {
      status: 200,
      body: { reply },
    };
  } catch (err) {
    const status = getErrorStatus(err);
    const message = getErrorMessage(err);

    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      return {
        status: 502,
        body: {
          error: 'AI service authorization failed. Please check the API key configuration.',
          code: 'AUTH_ERROR',
        },
      };
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
      return {
        status: 429,
        body: {
          error: 'AI Assistant quota is temporarily busy. Please try again shortly or message WhatsApp: 01902128292.',
          code: 'QUOTA_EXCEEDED',
        },
      };
    }

    console.error('SkyVon chat API error:', status ?? 'unknown');
    return {
      status: 502,
      body: {
        error: 'Something went wrong while connecting to the AI Assistant. Please try again.',
        code: 'UPSTREAM_ERROR',
      },
    };
  }
}
