// Üretim akışı. Sunucu beklemez: her adım bitince webhook akışı kaldığı yerden sürdürür.
//
//   1. Haritalar + yüz yeri, orijinal fotoğrafta, aynı anda (ucuz). Bu sırada servis uyanır.
//   2. Hepsi başarılıysa ana model (pahalı kısım).
//   3. Efektin kod adımı varsa servis işler ve sonucu depoya koyar; yoksa sonuç doğrudan kaydedilir.
//
// Hata veren adım sessizce bir kez daha denenir; yine olmazsa üretim başarısız olur ve kredi iade edilir.
import { StepError, toStepError, withoutUrls } from './errors.ts';
import { falError, type FalWebhook, submitToFal } from './fal.ts';
import { admin, dbErrorCode } from './server.ts';
import { findFaces, render, type RenderRequest, wakeService } from './stepsService.ts';

const EDIT = 'edit';
const RENDER = 'render';
const FACES = 'faces';
const SKY = 'sky';
const MAX_ATTEMPTS = 2;
/** Gökyüzü araması: bu güvenin altındaki bulgular sayılmaz. */
const SKY_MIN_SCORE = 0.5;
const ORIGINAL_URL_TTL_S = 3600;

type Json = Record<string, unknown>;

type Generation = { id: string; user_id: string; effect_id: string; input_path: string; status: string };

type EffectSecret = {
  model: string;
  params: Json;
  prompt: string;
  prompt_no_sky: string | null;
  helpers: string[];
  step: string | null;
  step_params: Json;
};

type Step = { generation_id: string; step: string; attempt: number; status: 'running' | 'done'; token: string; output: Json | null };

type Context = { gen: Generation; secret: EffectSecret };

const STEP_COLUMNS = 'generation_id, step, attempt, status, token, output';

/** Üretim hâlâ sürüyorsa bağlamını yükler; bitmiş ya da silinmişse null. */
async function loadContext(generationId: string): Promise<Context | null> {
  const { data: gen, error } = await admin
    .from('generations')
    .select('id, user_id, effect_id, input_path, status')
    .eq('id', generationId)
    .in('status', ['pending', 'processing'])
    .maybeSingle<Generation>();
  if (error) throw new StepError('db', true, dbErrorCode(error));
  if (!gen) return null;

  const { data: secret, error: secretError } = await admin
    .from('effect_secrets')
    .select('model, params, prompt, prompt_no_sky, helpers, step, step_params')
    .eq('effect_id', gen.effect_id)
    .single<EffectSecret>();
  if (secretError || !secret) throw new StepError('effect_secret_missing', false);
  return { gen, secret };
}

const helpersOf = ({ secret }: Context) => (secret.prompt_no_sky ? [...secret.helpers, SKY] : secret.helpers);

async function originalUrl({ gen }: Context): Promise<string> {
  const { data, error } = await admin.storage.from('originals').createSignedUrl(gen.input_path, ORIGINAL_URL_TTL_S);
  if (error || !data) throw new StepError('original_url', true, error?.message);
  return data.signedUrl;
}

/** Modelin döndürdüğü görselin adresi: `images[0]`, `mask_image` ya da `image`. */
function imageUrl(output: Json | null | undefined): string {
  const first = Array.isArray(output?.images) ? output.images[0] : null;
  for (const item of [first, output?.mask_image, output?.image]) {
    if (item && typeof item === 'object' && 'url' in item && typeof item.url === 'string') return item.url;
  }
  throw new StepError('no_media_generated', true);
}

function hasSky(output: Json | null | undefined): boolean {
  return Array.isArray(output?.scores) && output.scores.some((s) => typeof s === 'number' && s >= SKY_MIN_SCORE);
}

// ---------------------------------------------------------------------
// Adımlar
// ---------------------------------------------------------------------

async function submitHelper(ctx: Context, step: Step): Promise<string> {
  const { data, error } = await admin.from('helper_models').select('model, params').eq('key', step.step).single();
  if (error || !data) throw new StepError('helper_model_missing', false, step.step);
  return submitToFal(data.model, { ...data.params, image_url: await originalUrl(ctx) }, step.token);
}

async function submitEdit(ctx: Context, step: Step, done: Map<string, Step>): Promise<string> {
  const { secret } = ctx;
  const prompt = secret.prompt_no_sky && !hasSky(done.get(SKY)?.output) ? secret.prompt_no_sky : secret.prompt;
  return submitToFal(secret.model, { ...secret.params, prompt, image_urls: [await originalUrl(ctx)] }, step.token);
}

/** Sonucu depoya koyar ve üretimi bitirir. */
async function finish(ctx: Context, done: Map<string, Step>): Promise<void> {
  const { gen, secret } = ctx;
  const outputPath = `${gen.user_id}/${gen.id}.jpg`;
  const base = imageUrl(done.get(EDIT)?.output);

  if (secret.step) {
    const target = await admin.storage.from('results').createSignedUploadUrl(outputPath, { upsert: true });
    if (target.error || !target.data) throw new StepError('upload_url', true, target.error?.message);
    const body: RenderRequest = {
      step: secret.step,
      params: secret.step_params,
      base_url: base,
      original_url: await originalUrl(ctx),
      upload_url: target.data.signedUrl,
    };
    for (const key of ['depth', 'matte', 'bria'] as const) {
      const map = done.get(key);
      if (map) body[`${key}_url`] = imageUrl(map.output);
    }
    const faces = done.get(FACES)?.output?.faces;
    if (faces !== undefined) body.faces = faces;
    await render(body);
  } else {
    const res = await fetch(base, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new StepError('output_download', true, String(res.status));
    const upload = await admin.storage
      .from('results')
      .upload(outputPath, await res.arrayBuffer(), { contentType: 'image/jpeg', upsert: true });
    if (upload.error) throw new StepError('output_upload', true, upload.error.message);
  }

  const { error } = await admin.rpc('complete_generation', { p_generation_id: gen.id, p_output_path: outputPath });
  if (error) {
    // Bu sırada iade edilmiş ya da silinmiş: sahipsiz dosya kalmasın.
    await admin.storage.from('results').remove([outputPath]);
    console.warn('complete_generation', gen.id, dbErrorCode(error));
  }
}

async function runStep(ctx: Context, step: Step, done: Map<string, Step>): Promise<void> {
  try {
    if (step.step === RENDER) {
      await finish(ctx, done);
      // Üretim bitti; bu sadece kayıt. Yazılamazsa sonuç etkilenmez.
      await admin
        .from('generation_steps')
        .update({ status: 'done', finished_at: new Date().toISOString() })
        .eq('token', step.token);
      return;
    }
    if (step.step === FACES) {
      const output = await findFaces(await originalUrl(ctx));
      if (await markDone(step.token, null, output)) await advanceOrFail(ctx.gen.id);
      return;
    }
    const requestId = step.step === EDIT ? await submitEdit(ctx, step, done) : await submitHelper(ctx, step);
    await admin.from('generation_steps').update({ provider_request_id: requestId }).eq('token', step.token);
  } catch (err) {
    await stepFailed(ctx, step, toStepError(err), null, done);
  }
}

/** Adımı başlatır. Aynı anda iki istek gelirse satırı ekleyebilen başlatır, diğeri bir şey yapmaz. */
async function beginStep(ctx: Context, name: string, done: Map<string, Step>): Promise<void> {
  const { data, error } = await admin
    .from('generation_steps')
    .upsert({ generation_id: ctx.gen.id, step: name }, { onConflict: 'generation_id,step', ignoreDuplicates: true })
    .select(STEP_COLUMNS)
    .returns<Step[]>();
  if (error) throw new StepError('db', true, dbErrorCode(error));
  const step = data[0];
  if (step) await runStep(ctx, step, done);
}

async function markDone(token: string, requestId: string | null, output: Json): Promise<Step | null> {
  const { data, error } = await admin
    .from('generation_steps')
    .update({
      status: 'done',
      output,
      finished_at: new Date().toISOString(),
      ...(requestId ? { provider_request_id: requestId } : {}),
    })
    .eq('token', token)
    .eq('status', 'running')
    .select(STEP_COLUMNS)
    .maybeSingle<Step>();
  if (error) throw new StepError('db', true, dbErrorCode(error));
  return data;
}

async function stepFailed(
  ctx: Context,
  step: Step,
  err: StepError,
  requestId: string | null,
  done: Map<string, Step>,
): Promise<void> {
  console.error('step failed', ctx.gen.id, step.step, step.attempt, err.code);
  await admin.from('generation_errors').insert({
    generation_id: ctx.gen.id,
    effect_id: ctx.gen.effect_id,
    step: step.step,
    attempt: step.attempt,
    code: err.code.slice(0, 100),
    message: withoutUrls(err.message),
    provider_request_id: requestId,
  });

  if (err.retryable && step.attempt < MAX_ATTEMPTS) {
    // Yeni token: ilk denemenin geç gelen cevabı artık sayılmaz.
    const { data } = await admin
      .from('generation_steps')
      .update({ attempt: step.attempt + 1, token: crypto.randomUUID(), provider_request_id: null })
      .eq('token', step.token)
      .eq('status', 'running')
      .select(STEP_COLUMNS)
      .maybeSingle<Step>();
    if (data) await runStep(ctx, data, done);
    return;
  }
  await failGeneration(ctx.gen.id, err.code === 'content_policy_violation' ? 'content_filtered' : 'model_error');
}

export async function failGeneration(generationId: string, code: string): Promise<void> {
  const { error } = await admin.rpc('fail_generation', { p_generation_id: generationId, p_error_code: code });
  if (error) console.error('fail_generation', generationId, dbErrorCode(error));
}

// ---------------------------------------------------------------------
// Akış
// ---------------------------------------------------------------------

/** Biten adımlara bakar, sırası gelen adımı başlatır. */
async function advance(generationId: string): Promise<void> {
  const ctx = await loadContext(generationId);
  if (!ctx) return;
  const { data, error } = await admin
    .from('generation_steps')
    .select(STEP_COLUMNS)
    .eq('generation_id', generationId)
    .eq('status', 'done')
    .returns<Step[]>();
  if (error) throw new StepError('db', true, dbErrorCode(error));
  const done = new Map(data.map((s) => [s.step, s]));

  if (!helpersOf(ctx).every((h) => done.has(h))) return;
  await beginStep(ctx, done.has(EDIT) ? RENDER : EDIT, done);
}

/** Akışın kendisi hata verirse (ör. veritabanı) kullanıcı bekletilmez: başarısız + iade. */
async function advanceOrFail(generationId: string): Promise<void> {
  try {
    await advance(generationId);
  } catch (err) {
    console.error('advance failed', generationId, toStepError(err).code);
    await failGeneration(generationId, 'model_error');
  }
}

/** Kredi düştükten sonra çağrılır. Beklenmeyen hatada kredi iade edilir. */
export async function startPipeline(generationId: string): Promise<void> {
  try {
    const ctx = await loadContext(generationId);
    if (!ctx) return;
    const { error } = await admin.rpc('mark_generation_processing', {
      p_generation_id: generationId,
      p_provider_request_id: null,
      p_model: ctx.secret.model,
    });
    if (error) throw new StepError('mark_processing', false, dbErrorCode(error));

    const helpers = helpersOf(ctx);
    if (helpers.length === 0) return await advance(generationId);
    const none = new Map<string, Step>();
    await Promise.all([
      ...helpers.map((h) => beginStep(ctx, h, none)),
      ...(ctx.secret.step ? [wakeService()] : []),
    ]);
  } catch (err) {
    console.error('pipeline start failed', generationId, toStepError(err).code);
    await failGeneration(generationId, 'model_error');
  }
}

/** fal bir isteği bitirdi. Token'ı bilinmeyen (eski deneme, tekrar gelen) webhook yok sayılır. */
export async function handleFalWebhook(token: string, hook: FalWebhook): Promise<void> {
  if (hook.status === 'OK' && hook.payload) {
    const step = await markDone(token, hook.request_id, hook.payload);
    if (step) await advanceOrFail(step.generation_id);
    return;
  }

  const { data: step } = await admin
    .from('generation_steps')
    .select(STEP_COLUMNS)
    .eq('token', token)
    .eq('status', 'running')
    .maybeSingle<Step>();
  if (!step) return;
  const ctx = await loadContext(step.generation_id);
  if (!ctx) return;
  const { data } = await admin
    .from('generation_steps')
    .select(STEP_COLUMNS)
    .eq('generation_id', step.generation_id)
    .eq('status', 'done')
    .returns<Step[]>();
  await stepFailed(ctx, step, falError(hook), hook.request_id, new Map((data ?? []).map((s) => [s.step, s])));
}
