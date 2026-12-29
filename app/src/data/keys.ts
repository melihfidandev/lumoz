/** TanStack Query anahtarları. Kullanıcıya ait veriler kullanıcı kimliğiyle ayrışır. */
export const queryKeys = {
  balance: (userId: string | null) => ['credit_balance', userId] as const,
  /** Kredi geçmişi; bakiye önekiyle aynı: bakiye değişince (Realtime) o da tazelenir. */
  creditHistory: (userId: string | null) => ['credit_balance', userId, 'history'] as const,
  aiConsent: (userId: string | null) => ['ai_consent', userId] as const,
  effects: () => ['effects'] as const,
  effectUses: () => ['effect_weekly_uses'] as const,
  saved: (userId: string | null) => ['saved_effects', userId] as const,
  myShots: (userId: string | null) => ['my_shot_stats', userId] as const,
  generations: () => ['generation'] as const,
  generation: (id: string) => ['generation', id] as const,
  /** Galeri listesi; 'generation' önekiyle Realtime geçersiz kılmasına dahil. */
  gallery: (userId: string | null) => ['generation', 'list', userId] as const,
  signedUrl: (bucket: string, path: string) => ['signed_url', bucket, path] as const,
  /** Edit/önizleme için hazırlanmış Skia görselleri (Realtime önekinin dışında). */
  editSources: (id: string) => ['edit_sources', id] as const,
  localEditSources: (uri: string) => ['edit_sources', 'local', uri] as const,
};
