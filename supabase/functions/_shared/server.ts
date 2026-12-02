// Edge Function'ların ortak yardımcıları: yönetici istemci, kullanıcı doğrulama, JSON yanıt.
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Eksik ortam değişkeni: ${name}`);
  return value;
}

/** RLS'i aşan sunucu istemcisi. Sadece fonksiyon içinde kullanılır, asla dışarı verilmez. */
export const admin: SupabaseClient = createClient(
  requireEnv('SUPABASE_URL'),
  requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { persistSession: false, autoRefreshToken: false } },
);

/** Geliştirici araçları sadece lumoz-dev'de açık: `supabase secrets set LUMOZ_DEV_TOOLS=true`. */
export const devToolsEnabled = Deno.env.get('LUMOZ_DEV_TOOLS') === 'true';

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function errorResponse(status: number, code: string): Response {
  return json(status, { error: code });
}

/** Authorization başlığındaki kullanıcı token'ını doğrular. Geçersizse null. */
export async function getUser(req: Request): Promise<User | null> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** Postgres fonksiyonlarının `raise exception '<kod>'` mesajını okur. */
export function dbErrorCode(error: { message?: string } | null): string {
  return error?.message ?? 'unknown_error';
}
