// POST /functions/v1/generate  { effectId, inputPath, simulate? }
//
// 1. Kullanıcıyı doğrular.
// 2. start_generation: kredi düşer, satır 'pending' (yetersiz kredide 402).
// 3. Hemen 202 + üretim satırını döndürür; uygulama galeriyi Realtime ile izler.
// 4. Arka planda sağlayıcıyı çalıştırır → complete_generation / fail_generation (iade).
//
// Şimdilik sağlayıcı SAHTE (mockProvider). fal.ai bağlanınca sadece runProvider değişir.
import { applyMockFilter, isMockFilter } from './mockProvider.ts';
import { admin, dbErrorCode, devToolsEnabled, errorResponse, getUser, json } from '../_shared/server.ts';

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

type Generation = {
  id: string;
  user_id: string;
  effect_id: string;
  input_path: string;
  status: string;
  created_at: string;
};

// Geliştirici menüsünden "sonraki çekim": başarısız (05c/05b) ya da yavaş (işleniyor
// hâllerini denemek için). Sadece lumoz-dev'de geçerli.
const SIMULATIONS = ['content_filtered', 'model_error', 'slow'] as const;
type Simulation = (typeof SIMULATIONS)[number];

function parseSimulate(value: unknown): Simulation | null {
  if (!devToolsEnabled) return null;
  return SIMULATIONS.find((f) => f === value) ?? null;
}

const STATUS_BY_DB_ERROR: Record<string, number> = {
  insufficient_credits: 402,
  effect_not_found: 404,
  input_not_found: 404,
  invalid_input_path: 400,
  unknown_user: 403,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runProvider(gen: Generation, simulate: Simulation | null): Promise<void> {
  try {
    const { data: secret, error: secretError } = await admin
      .from('effect_secrets')
      .select('model, params')
      .eq('effect_id', gen.effect_id)
      .single();
    if (secretError || !secret) throw new Error('effect_secret_missing');

    const marked = await admin.rpc('mark_generation_processing', {
      p_generation_id: gen.id,
      p_provider_request_id: `mock-${gen.id}`,
      p_model: secret.model,
    });
    if (marked.error) throw new Error(dbErrorCode(marked.error));

    // Gerçek model süresini taklit et.
    await sleep(simulate === 'slow' ? 40_000 : 8000);

    if (simulate && simulate !== 'slow') {
      await admin.rpc('fail_generation', { p_generation_id: gen.id, p_error_code: simulate });
      return;
    }

    const params: Record<string, unknown> = secret.params ?? {};
    const filter = isMockFilter(params.mock_filter) ? params.mock_filter : 'flash';

    const download = await admin.storage.from('originals').download(gen.input_path);
    if (download.error || !download.data) throw new Error('input_download_failed');

    const output = await applyMockFilter(new Uint8Array(await download.data.arrayBuffer()), filter);
    const outputPath = `${gen.user_id}/${gen.id}.jpg`;
    const upload = await admin.storage
      .from('results')
      .upload(outputPath, output, { contentType: 'image/jpeg', upsert: true });
    if (upload.error) throw new Error('output_upload_failed');

    const completed = await admin.rpc('complete_generation', {
      p_generation_id: gen.id,
      p_output_path: outputPath,
    });
    if (completed.error) throw new Error(dbErrorCode(completed.error));
  } catch (err) {
    console.error('generate failed', gen.id, err);
    // Ne olursa olsun kullanıcının kredisi iade edilir.
    await admin.rpc('fail_generation', { p_generation_id: gen.id, p_error_code: 'model_error' });
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return errorResponse(405, 'method_not_allowed');

  const user = await getUser(req);
  if (!user) return errorResponse(401, 'not_authenticated');

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, 'invalid_body');
  }
  const { effectId, inputPath, simulate } = body;
  if (typeof effectId !== 'string' || typeof inputPath !== 'string') {
    return errorResponse(400, 'invalid_body');
  }

  const { data, error } = await admin
    .rpc('start_generation', {
      p_user_id: user.id,
      p_effect_id: effectId,
      p_input_path: inputPath,
    })
    .single<Generation>();

  if (error || !data) {
    const code = dbErrorCode(error);
    return errorResponse(STATUS_BY_DB_ERROR[code] ?? 500, code);
  }

  EdgeRuntime.waitUntil(runProvider(data, parseSimulate(simulate)));
  return json(202, { generation: data });
});
