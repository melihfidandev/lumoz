/** Bir üretim adımının hatası. `retryable` ise adım sessizce bir kez daha denenir. */
export class StepError extends Error {
  constructor(
    readonly code: string,
    readonly retryable: boolean,
    detail = '',
  ) {
    super(detail || code);
    this.name = 'StepError';
  }
}

export function toStepError(err: unknown): StepError {
  if (err instanceof StepError) return err;
  return new StepError('internal', true, err instanceof Error ? err.message : String(err));
}

/** Kayda düşen metinde imzalı link kalmasın (fotoğrafa erişim verir). */
export function withoutUrls(text: string): string {
  return text.replace(/https?:\/\/[^\s"'<>)]+/g, '<url>').slice(0, 1500);
}

/** Ağ isteği; süre aşımı ve bağlantı hatası yeniden denenebilir sayılır. */
export async function request(url: string, init: RequestInit, timeoutMs: number, name: string): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    throw new StepError(`${name}_unreachable`, true, err instanceof Error ? err.name : 'network');
  }
}
