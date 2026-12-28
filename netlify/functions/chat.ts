import { handleChatRequest } from '../../src/chatbot/chat-server.ts';

/**
 * Netlify Serverless Function adapter for `/api/chat`.
 * Set `GEMINI_API_KEY` inside Netlify Site Settings > Environment Variables.
 */

interface NetlifyEvent {
  httpMethod: string;
  body: string | null;
  headers: Record<string, string | undefined>;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed.', code: 'INVALID_INPUT' }),
    };
  }

  let parsedBody: unknown = null;
  try {
    if (event.body && event.body.length > 32_768) {
      return {
        statusCode: 413,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Request payload too large.', code: 'INVALID_INPUT' }),
      };
    }
    parsedBody = event.body ? JSON.parse(event.body) : null;
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Invalid JSON payload.', code: 'INVALID_INPUT' }),
    };
  }

  const forwarded = event.headers['x-forwarded-for'] || event.headers['X-Forwarded-For'] || '';
  const clientIp =
    event.headers['x-nf-client-connection-ip'] ||
    (forwarded ? forwarded.split(',')[0].trim() : 'anonymous');

  try {
    const result = await handleChatRequest(parsedBody, clientIp);
    return {
      statusCode: result.status,
      headers: JSON_HEADERS,
      body: JSON.stringify(result.body),
    };
  } catch (err) {
    console.error('Netlify chat handler error:', err instanceof Error ? err.message : 'unknown');
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Something went wrong while connecting to the AI Assistant. Please try again.',
        code: 'UPSTREAM_ERROR',
      }),
    };
  }
};
