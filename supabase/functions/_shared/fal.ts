// Yapay zekâ sağlayıcısı (fal.ai) kuyruğu: istek gönderme ve webhook imzası.
// Hangi modelin hangi ayarla çalıştığı burada değil, gizli tablolarda (effect_secrets, helper_models).
import { requireEnv } from './env.ts';
import { request, StepError } from './errors.ts';

const QUEUE_URL = 'https://queue.fal.run';
const JWKS_URL = 'https://rest.fal.ai/.well-known/jwks.json';
const JWKS_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_SKEW_S = 300;
/** Sırada bu kadar bekleyip başlayamayan istek düşer (15 dk'lık iade sınırından önce; boşa para gitmesin). */
const START_TIMEOUT_S = 600;
/** Üretilen dosyaların sağlayıcıda kalma süresi. */
const FILE_TTL_S = Number(Deno.env.get('FAL_FILE_TTL_SECONDS') ?? 3600);

/** Fotoğrafla ilgili hatalar: yeniden denemek sonucu değiştirmez. */
const FINAL_ERRORS = new Set([
  'content_policy_violation',
  'image_too_small',
  'image_too_large',
  'file_too_large',
  'unsupported_image_format',
]);

/** İsteği kuyruğa koyar, sonucu webhook getirir. Dönen değer isteğin numarasıdır. */
export async function submitToFal(model: string, input: Record<string, unknown>, token: string): Promise<string> {
  const webhook = `${requireEnv('SUPABASE_URL')}/functions/v1/fal-webhook?t=${token}`;
  const res = await request(
    `${QUEUE_URL}/${model}?fal_webhook=${encodeURIComponent(webhook)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Key ${requireEnv('FAL_KEY')}`,
        'Content-Type': 'application/json',
        // İstek geçmişi tutulmasın, üretilen dosyalar kısa sürede silinsin.
        'X-Fal-Store-IO': '0',
        'X-Fal-Object-Lifecycle-Preference': JSON.stringify({ expiration_duration_seconds: FILE_TTL_S }),
        'X-Fal-Request-Start-Timeout': String(START_TIMEOUT_S),
      },
      body: JSON.stringify(input),
    },
    20_000,
    'provider',
  );
  if (!res.ok) {
    const text = await res.text();
    const code = res.status === 403 && /balance|locked/i.test(text) ? 'provider_balance' : `provider_http_${res.status}`;
    throw new StepError(code, res.status === 429 || res.status >= 500, text);
  }
  const { request_id: requestId }: { request_id?: string } = await res.json();
  if (!requestId) throw new StepError('provider_no_request_id', false);
  return requestId;
}

export type FalWebhook = {
  request_id: string;
  status: 'OK' | 'ERROR';
  payload: Record<string, unknown> | null;
  error?: string;
  payload_error?: string;
};

/** Webhook'un taşıdığı hatayı bizim hata koduna çevirir. */
export function falError(hook: FalWebhook): StepError {
  const detail = hook.payload?.detail;
  const first: unknown = Array.isArray(detail) ? detail[0] : null;
  const type =
    first && typeof first === 'object' && 'type' in first && typeof first.type === 'string' ? first.type : 'model_error';
  const text = `${hook.error ?? ''} ${JSON.stringify(detail ?? hook.payload_error ?? '')}`;
  return new StepError(type, !FINAL_ERRORS.has(type), text);
}

let jwks: { keys: CryptoKey[]; at: number } | null = null;

async function publicKeys(): Promise<CryptoKey[]> {
  if (jwks && Date.now() - jwks.at < JWKS_TTL_MS) return jwks.keys;
  const res = await request(JWKS_URL, {}, 10_000, 'jwks');
  if (!res.ok) throw new StepError('jwks_failed', true);
  const body: { keys?: { x?: string }[] } = await res.json();
  const keys: CryptoKey[] = [];
  for (const { x } of body.keys ?? []) {
    if (!x) continue;
    // fal anahtarı sonda '=' ile yolluyor; JWK standardı dolguyu kabul etmez.
    const jwk = { kty: 'OKP', crv: 'Ed25519', x: x.replace(/=+$/, '') };
    keys.push(await crypto.subtle.importKey('jwk', jwk, { name: 'Ed25519' }, false, ['verify']));
  }
  jwks = { keys, at: Date.now() };
  return keys;
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** İsteği gerçekten fal mı gönderdi? (Ed25519 imza + 5 dakikalık zaman sınırı) */
export async function isSignedByFal(headers: Headers, body: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const requestId = headers.get('x-fal-webhook-request-id');
  const userId = headers.get('x-fal-webhook-user-id');
  const timestamp = headers.get('x-fal-webhook-timestamp');
  const signature = fromHex(headers.get('x-fal-webhook-signature') ?? '');
  if (!requestId || !userId || !timestamp || !signature) return false;
  if (!(Math.abs(Date.now() / 1000 - Number(timestamp)) <= MAX_SKEW_S)) return false;

  const hash = toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', body)));
  const message = new TextEncoder().encode([requestId, userId, timestamp, hash].join('\n'));
  for (const key of await publicKeys()) {
    if (await crypto.subtle.verify('Ed25519', key, signature, message)) return true;
  }
  return false;
}
