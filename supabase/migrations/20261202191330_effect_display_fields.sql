-- Efekt kartı ve detay ekranının (02, 03) gösterdiği ek alanlar.

alter table public.effects
  -- Detay ekranı üst etiketi, ör. {"en": "Flash series", "tr": "Flaş serisi"}
  add column series jsonb check (series is null or (jsonb_typeof(series) = 'object' and series ? 'en')),
  -- Detay ekranı "TIME ~15s"
  add column est_seconds integer not null default 15 check (est_seconds > 0),
  -- Keşfet'teki lime "FEATURED LOOK" kartı
  add column is_featured boolean not null default false;

-- Aynı anda tek öne çıkan efekt olsun.
create unique index effects_single_featured_idx on public.effects (is_featured) where is_featured;
