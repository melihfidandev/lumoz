-- Gerçek üretim için gizli efekt ayarları.
-- Prompt'lar ve ayarların KENDİSİ buraya yazılmaz (repo herkese açık); sadece tabloda durur.

-- Modele giden metin, test edilenle harfi harfine aynı olmalı. jsonb anahtarların sırasını
-- değiştirir; bu yüzden düz metin.
alter table public.effect_secrets
  alter column prompt type text using prompt::text,
  add constraint effect_secrets_prompt_check check (prompt <> ''),
  -- Doluysa üretimden önce gökyüzü aranır; gökyüzü yoksa bu prompt kullanılır.
  add column prompt_no_sky text check (prompt_no_sky <> ''),
  -- helper_models.key listesi: ana modelden ÖNCE, orijinal fotoğrafta paralel çalışır.
  add column helpers text[] not null default '{}',
  -- Ana modelden sonraki kod adımı (Cloud Run); null = kod adımı yok.
  add column step text check (step ~ '^[a-z]{1,20}$'),
  add column step_params jsonb not null default '{}' check (jsonb_typeof(step_params) = 'object');

comment on column public.effect_secrets.params is 'Ana modele prompt ve fotoğraf dışında gönderilen ayarlar';

-- Yardımcı modeller (derinlik, maske, gökyüzü): birden çok efekt aynısını kullanır.
create table public.helper_models (
  key text primary key check (key ~ '^[a-z0-9_]{1,20}$'),
  model text not null,
  params jsonb not null default '{}' check (jsonb_typeof(params) = 'object'),
  updated_at timestamptz not null default now()
);

create trigger helper_models_updated_at before update on public.helper_models
  for each row execute function public.set_updated_at();

-- Uygulamaya tamamen kapalı (politika yok = sadece sunucu).
alter table public.helper_models enable row level security;
revoke all on table public.helper_models from anon, authenticated;
grant all on table public.helper_models to service_role;
