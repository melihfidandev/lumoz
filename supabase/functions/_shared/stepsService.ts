// Kendi görüntü işleme servisimiz (Google). Önünde kimlik kontrolü yapan kapı var:
// `x-api-key` kapının, `X-Steps-Key` servisin anahtarı. Servis fotoğraf saklamaz.
import { requireEnv } from './env.ts';
import { request, StepError } from './errors.ts';

const TIMEOUT_MS = 110_000;
/** Servis doluyken (429/503) beklenecek süreler; yeni kopya birkaç saniyede açılır. */
const BUSY_WAITS_MS = [2_000, 4_000, 8_000, 12_000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Record<string, unknown>> {
  for (let i = 0; ; i++) {
    const res = await request(
      `${requireEnv('STEPS_URL')}${path}`,
      {
        method,
        headers: {
          'x-api-key': requireEnv('STEPS_API_KEY'),
          'X-Steps-Key': requireEnv('STEPS_SECRET'),
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      TIMEOUT_MS,
      'service',
    );
    const text = await res.text();
    if (res.ok) return JSON.parse(text);
    const wait = BUSY_WAITS_MS[i];
    if ((res.status === 429 || res.status === 503) && wait !== undefined) {
      await sleep(wait);
      continue;
    }
    throw new StepError(`service_http_${res.status}`, res.status >= 500 || res.status === 429, text);
  }
}

/** Servisi, ana model çalışırken uyandırır; hata önemsiz (asıl istek yine dener). */
export async function wakeService(): Promise<void> {
  await call('GET', '/wake').catch((err) => console.warn('wake failed', err instanceof Error ? err.message : err));
}

export function findFaces(originalUrl: string): Promise<Record<string, unknown>> {
  return call('POST', '/faces', { original_url: originalUrl });
}

export type RenderRequest = {
  step: string;
  params: Record<string, unknown>;
  base_url: string;
  original_url: string;
  upload_url: string;
  depth_url?: string;
  matte_url?: string;
  bria_url?: string;
  faces?: unknown;
};

export async function render(body: RenderRequest): Promise<void> {
  await call('POST', '/render', body);
}
