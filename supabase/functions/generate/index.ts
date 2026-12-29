// POST /functions/v1/generate  { effectId, inputPath, simulate? }
//
// 1. Kullanıcıyı doğrular.
// 2. start_generation: yapay zekâ izni yoksa 403; kredi düşer, satır 'pending' (yetersiz kredide 402).
// 3. Hemen 202 + üretim satırını döndürür; uygulama galeriyi Realtime ile izler.
// 4. Arka planda üretim akışını başlatır (_shared/pipeline.ts); devamını fal-webhook sürdürür.
import { failGeneration, startPipeline } from '../_shared/pipeline.ts';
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
// hâllerini denemek için). Yapay zekâ çağrılmaz, para harcanmaz. Sadece lumoz-dev'de geçerli.
const SIMULATIONS = ['content_filtered', 'model_error', 'slow'] as const;
type Simulation = (typeof SIMULATIONS)[number];

function parseSimulate(value: unknown): Simulation | null {
  if (!devToolsEnabled) return null;
  return SIMULATIONS.find((f) => f === value) ?? null;
}

const STATUS_BY_DB_ERROR: Record<string, number> = {
  insufficient_credits: 402,
  consent_required: 403,
  effect_not_found: 404,
  input_not_found: 404,
  invalid_input_path: 400,
  unknown_user: 403,
  daily_limit: 503,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sonuç olarak orijinal fotoğrafın kopyasını verir ya da istenen hatayla bitirir. */
async function simulateGeneration(gen: Generation, simulate: Simulation): Promise<void> {
  if (simulate !== 'slow') {
    await sleep(8000);
    await failGeneration(gen.id, simulate);
    return;
  }
  await sleep(40_000);
  const outputPath = `${gen.user_id}/${gen.id}.jpg`;
  const copy = await admin.storage
    .from('originals')
    .copy(gen.input_path, outputPath, { destinationBucket: 'results' });
  if (copy.error) return failGeneration(gen.id, 'model_error');
  await admin.rpc('complete_generation', { p_generation_id: gen.id, p_output_path: outputPath });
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

  const simulation = parseSimulate(simulate);
  EdgeRuntime.waitUntil(simulation ? simulateGeneration(data, simulation) : startPipeline(data.id));
  return json(202, { generation: data });
});
