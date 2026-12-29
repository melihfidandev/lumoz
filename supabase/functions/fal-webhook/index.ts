// POST /functions/v1/fal-webhook?t=<token>
//
// fal bir isteği bitirince çağırır. Kullanıcı oturumu yoktur (verify_jwt kapalı); yerine:
//   * fal'ın imzası doğrulanır,
//   * token, o anda bekleyen bir adımın tahmin edilemez token'ı olmalıdır
//     (başka bir fal hesabının imzalı isteği hiçbir işe yaramaz).
import { isSignedByFal, type FalWebhook } from '../_shared/fal.ts';
import { handleFalWebhook } from '../_shared/pipeline.ts';
import { errorResponse, json } from '../_shared/server.ts';

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

const MAX_BODY = 1024 * 1024;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function parseHook(body: Uint8Array): FalWebhook | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(body));
    if (!value || typeof value !== 'object') return null;
    const hook = value as FalWebhook;
    const validStatus = hook.status === 'OK' || hook.status === 'ERROR';
    return validStatus && typeof hook.request_id === 'string' ? hook : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return errorResponse(405, 'method_not_allowed');
  const token = new URL(req.url).searchParams.get('t') ?? '';
  if (!UUID.test(token)) return errorResponse(404, 'not_found');
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return errorResponse(413, 'too_large');

  const body = new Uint8Array(await req.arrayBuffer());
  if (body.length > MAX_BODY) return errorResponse(413, 'too_large');
  if (!(await isSignedByFal(req.headers, body))) return errorResponse(401, 'invalid_signature');
  const hook = parseHook(body);
  if (!hook) return errorResponse(400, 'invalid_body');

  // fal 15 saniye içinde cevap ister; devamı arka planda.
  EdgeRuntime.waitUntil(handleFalWebhook(token, hook).catch((err) => console.error('webhook failed', err)));
  return json(200, { received: true });
});
