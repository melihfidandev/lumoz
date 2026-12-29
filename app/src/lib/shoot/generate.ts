import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

import type { Tables } from '../database.types';
import { clearNextShotFailure, nextShotFailure } from '../devTools';
import { supabase } from '../supabase';

export type Generation = Tables<'generations'>;

export type StartResult =
  | { ok: true; generation: Generation }
  | { ok: false; reason: 'insufficient_credits' | 'consent_required' | 'offline' | 'input_not_found' | 'failed' };

async function errorCode(error: FunctionsHttpError): Promise<string | null> {
  try {
    const body: unknown = await error.context.json();
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') return body.error;
  } catch {
    // gövde JSON değil
  }
  return null;
}

/**
 * Sunucuda üretimi başlatır: kredi orada düşer, sonuç Realtime ile gelir.
 * Geliştirici menüsündeki "Next shot fails" seçiliyse bu çekim o hatayla biter (05b / 05c).
 */
export async function startGeneration(effectId: string, inputPath: string): Promise<StartResult> {
  const fail = __DEV__ ? nextShotFailure() : null;
  const { data, error } = await supabase.functions.invoke<{ generation: Generation }>('generate', {
    body: { effectId, inputPath, ...(fail ? { simulate: fail } : {}) },
  });

  if (error instanceof FunctionsHttpError) {
    const code = await errorCode(error);
    if (code === 'insufficient_credits') return { ok: false, reason: 'insufficient_credits' };
    if (code === 'consent_required') return { ok: false, reason: 'consent_required' };
    if (code === 'input_not_found') return { ok: false, reason: 'input_not_found' };
    console.warn('[generate]', code);
    return { ok: false, reason: 'failed' };
  }
  if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) {
    return { ok: false, reason: 'offline' };
  }
  if (error || !data) return { ok: false, reason: 'failed' };

  if (fail) clearNextShotFailure();
  return { ok: true, generation: data.generation };
}
