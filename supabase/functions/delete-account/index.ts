// POST /functions/v1/delete-account
//
// 10c "Delete account" (Apple zorunlu): kullanıcının fotoğraf dosyaları ve hesabı kalıcı
// olarak silinir. Veritabanı satırları (çekimler, kredi defteri, kodlar, bildirimler)
// auth.users'a "on delete cascade" ile bağlı olduğu için hesapla birlikte gider.
// Abonelik mağazada kalır: kullanıcıya önce iptal etmesi söylenir (panelde not).
import { admin, errorResponse, getUser, json } from '../_shared/server.ts';

const BUCKETS = ['originals', 'results'] as const;
const PAGE = 1000;

/** Kullanıcının klasöründeki tüm dosyaları siler (`<userId>/<dosya>`). */
async function removeUserFiles(bucket: string, userId: string): Promise<void> {
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(userId, { limit: PAGE });
    if (error) throw new Error(`list_failed:${bucket}`);
    if (data.length === 0) return;
    const { error: removeError } = await admin.storage
      .from(bucket)
      .remove(data.map((file) => `${userId}/${file.name}`));
    if (removeError) throw new Error(`remove_failed:${bucket}`);
    if (data.length < PAGE) return;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return errorResponse(405, 'method_not_allowed');

  const user = await getUser(req);
  if (!user) return errorResponse(401, 'not_authenticated');

  try {
    for (const bucket of BUCKETS) await removeUserFiles(bucket, user.id);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new Error('delete_user_failed');
    return json(200, { deleted: true });
  } catch (err) {
    return errorResponse(500, err instanceof Error ? err.message : 'unknown_error');
  }
});
