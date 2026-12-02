-- =====================================================================
-- Lumoz — ilk şema
--
-- Kredi kuralları (KARARLAR.md §7):
--   * Bakiye iki kovada tutulur:
--       sub  = abonelik kredisi (her yenilemede sıfırlanır ve yeniden dolar)
--       pack = paket / kod kredisi (asla yanmaz)
--   * Harcama önce sub kovasından yapılır (yanacak olan önce harcanır).
--   * Başarısız üretimde kredi, düştüğü kovalara iade edilir.
--   * Her değişiklik credit_ledger'a (defter) yazılır; credit_balances anlık bakiyedir.
--   * Kredi değiştiren fonksiyonları sadece sunucu (service_role) çağırabilir.
--     Uygulamanın çağırabildiği tek istisnalar: redeem_code, report_generation.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Tipler
-- ---------------------------------------------------------------------

create type public.credit_reason as enum (
  'pack_purchase',        -- kredi paketi satın alındı
  'subscription_grant',   -- Gold / Gold Max haftalık kredisi yüklendi
  'subscription_expire',  -- dönem bitti, kalan abonelik kredisi sıfırlandı
  'generation_charge',    -- fotoğraf üretimi için düşüldü
  'generation_refund',    -- başarısız üretim iadesi
  'code_redeem',          -- kod kullanıldı
  'store_refund',         -- Apple/Google para iadesi yaptı, kredi geri alındı
  'admin_adjust'          -- elle düzeltme (destek)
);

create type public.generation_status as enum (
  'pending',      -- kredi düşüldü, modele henüz gönderilmedi
  'processing',   -- modele gönderildi, sonuç bekleniyor
  'succeeded',
  'failed'        -- başarısız; kredi iade edildi
);


-- ---------------------------------------------------------------------
-- Yardımcı: updated_at
-- ---------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- Uygulama ayarları (11a güncelleme gerekli, 11b bakım)
-- ---------------------------------------------------------------------

create table public.app_config (
  id boolean primary key default true check (id),  -- tek satırlık tablo
  min_app_version_ios text not null default '1.0.0',
  min_app_version_android text not null default '1.0.0',
  maintenance_mode boolean not null default false,
  maintenance_message jsonb check (maintenance_message is null or jsonb_typeof(maintenance_message) = 'object'),
  updated_at timestamptz not null default now()
);

insert into public.app_config default values;

create trigger app_config_updated_at before update on public.app_config
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- Kodlar (09b "Use a code")
-- ---------------------------------------------------------------------

create table public.codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{4,32}$'),
  credits integer not null default 0 check (credits >= 0),   -- 0 = sadece kaynak etiketi
  source_tag text,                                           -- influencer / kampanya etiketi
  max_redemptions integer check (max_redemptions > 0),       -- toplam limit, null = sınırsız
  max_per_user integer not null default 1 check (max_per_user > 0),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);

create table public.code_redemptions (
  id bigint generated always as identity primary key,
  code_id uuid not null references public.codes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index code_redemptions_code_user_idx on public.code_redemptions (code_id, user_id);
create index code_redemptions_user_idx on public.code_redemptions (user_id);


-- ---------------------------------------------------------------------
-- Profil ve bakiye (yeni kullanıcıda otomatik açılır)
-- ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  attribution_code_id uuid references public.codes (id) on delete set null,  -- ilk kullanılan kod (influencer ölçümü)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_attribution_code_idx on public.profiles (attribution_code_id);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.credit_balances (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sub_credits integer not null default 0 check (sub_credits >= 0),
  pack_credits integer not null default 0 check (pack_credits >= 0),
  total integer generated always as (sub_credits + pack_credits) stored,
  updated_at timestamptz not null default now()
);

-- Bedava / hoş geldin kredisi YOK: bakiye 0 ile açılır.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.credit_balances (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- Efektler
-- ---------------------------------------------------------------------

create table public.effects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name jsonb not null check (jsonb_typeof(name) = 'object' and name ? 'en'),               -- {"en": "...", "tr": "..."}
  tagline jsonb not null check (jsonb_typeof(tagline) = 'object' and tagline ? 'en'),      -- kısa: ana sayfa, bildirim
  description jsonb not null check (jsonb_typeof(description) = 'object' and description ? 'en'),  -- uzun: detay
  cost integer not null default 10 check (cost > 0),
  cover_path text,   -- effect-media bucket içindeki yol
  before_path text,  -- hazır önce/sonra örneği
  after_path text,
  sort_order integer not null default 0,
  is_active boolean not null default false,
  published_at timestamptz not null default now(),  -- ileri tarih = zamanlanmış yayın; "New" kuralı da buna bakacak
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index effects_listing_idx on public.effects (sort_order, published_at desc) where is_active;

create trigger effects_updated_at before update on public.effects
  for each row execute function public.set_updated_at();

-- Gizli kısım: model + prompt. Uygulama bu tabloyu asla göremez.
create table public.effect_secrets (
  effect_id uuid primary key references public.effects (id) on delete cascade,
  model text not null,                                        -- ör. fal endpoint adı
  prompt jsonb not null,
  params jsonb not null default '{}' check (jsonb_typeof(params) = 'object'),
  updated_at timestamptz not null default now()
);

create trigger effect_secrets_updated_at before update on public.effect_secrets
  for each row execute function public.set_updated_at();

-- Kaydedilen efektler (Saved)
create table public.saved_effects (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  effect_id uuid not null references public.effects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, effect_id)
);

create index saved_effects_effect_idx on public.saved_effects (effect_id);


-- ---------------------------------------------------------------------
-- Üretimler (galeri)
-- ---------------------------------------------------------------------

create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  effect_id uuid not null references public.effects (id) on delete restrict,
  status public.generation_status not null default 'pending',
  input_path text not null,   -- originals/{user_id}/...
  output_path text,           -- results/{user_id}/...
  cost integer not null check (cost > 0),
  charged_sub integer not null default 0 check (charged_sub >= 0),
  charged_pack integer not null default 0 check (charged_pack >= 0),
  model text,
  provider_request_id text unique,
  error_code text,            -- ör. content_filtered, model_error, timeout
  refunded_at timestamptz,
  -- Non-destructive düzenleme "tarifi" (06e Edit)
  effect_strength smallint not null default 100 check (effect_strength between 0 and 100),
  adjustments jsonb not null default '{}' check (jsonb_typeof(adjustments) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (charged_sub + charged_pack = cost)
);

create index generations_user_created_idx on public.generations (user_id, created_at desc);
create index generations_effect_idx on public.generations (effect_id);
-- takılı kalan üretimleri bulmak için
create index generations_in_flight_idx on public.generations (created_at) where status in ('pending', 'processing');

create trigger generations_updated_at before update on public.generations
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- Kredi defteri
-- ---------------------------------------------------------------------

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason public.credit_reason not null,
  sub_delta integer not null default 0,
  pack_delta integer not null default 0,
  amount integer generated always as (sub_delta + pack_delta) stored,  -- HISTORY'de gösterilen sayı
  sub_after integer not null,
  pack_after integer not null,
  generation_id uuid references public.generations (id) on delete set null,
  effect_id uuid references public.effects (id) on delete set null,   -- fotoğraf silinse de geçmişte efekt adı kalsın
  code_id uuid references public.codes (id) on delete set null,
  idempotency_key text unique,  -- webhook tekrarlarında çift kredi olmasın
  metadata jsonb not null default '{}' check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  check (sub_delta <> 0 or pack_delta <> 0)
);

create index credit_ledger_user_created_idx on public.credit_ledger (user_id, created_at desc);
create index credit_ledger_generation_idx on public.credit_ledger (generation_id);
create index credit_ledger_effect_idx on public.credit_ledger (effect_id);
create index credit_ledger_code_idx on public.credit_ledger (code_id);


-- ---------------------------------------------------------------------
-- Bildirimler (07d Report)
-- ---------------------------------------------------------------------

create table public.reports (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  generation_id uuid references public.generations (id) on delete set null,
  effect_id uuid references public.effects (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 40),
  created_at timestamptz not null default now()
);

create index reports_user_idx on public.reports (user_id);
create index reports_generation_idx on public.reports (generation_id);
create index reports_effect_idx on public.reports (effect_id);


-- =====================================================================
-- Kredi fonksiyonları
-- =====================================================================

-- Tüm kredi değişikliklerinin geçtiği tek kapı.
-- Bakiye satırı kilitlenir, böylece aynı anda gelen iki istek çift harcama yapamaz.
create function public.apply_credits(
  p_user_id uuid,
  p_reason public.credit_reason,
  p_sub_delta integer default 0,
  p_pack_delta integer default 0,
  p_idempotency_key text default null,
  p_generation_id uuid default null,
  p_effect_id uuid default null,
  p_code_id uuid default null,
  p_metadata jsonb default '{}'
)
returns public.credit_ledger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bal public.credit_balances;
  v_row public.credit_ledger;
begin
  if coalesce(p_sub_delta, 0) = 0 and coalesce(p_pack_delta, 0) = 0 then
    raise exception 'zero_delta' using errcode = '22023';
  end if;

  select * into v_bal from public.credit_balances where user_id = p_user_id for update;
  if not found then
    raise exception 'unknown_user' using errcode = 'P0002';
  end if;

  -- Kilit alındıktan sonra bakılır: aynı olay ikinci kez gelirse ilk kaydı döndür.
  if p_idempotency_key is not null then
    select * into v_row from public.credit_ledger where idempotency_key = p_idempotency_key;
    if found then
      return v_row;
    end if;
  end if;

  if v_bal.sub_credits + p_sub_delta < 0 or v_bal.pack_credits + p_pack_delta < 0 then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  update public.credit_balances
     set sub_credits = sub_credits + p_sub_delta,
         pack_credits = pack_credits + p_pack_delta,
         updated_at = now()
   where user_id = p_user_id
  returning * into v_bal;

  insert into public.credit_ledger (
    user_id, reason, sub_delta, pack_delta, sub_after, pack_after,
    generation_id, effect_id, code_id, idempotency_key, metadata
  ) values (
    p_user_id, p_reason, p_sub_delta, p_pack_delta, v_bal.sub_credits, v_bal.pack_credits,
    p_generation_id, p_effect_id, p_code_id, p_idempotency_key, coalesce(p_metadata, '{}')
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- Paket satın alımı (RevenueCat webhook'u çağırır).
create function public.grant_pack_credits(
  p_user_id uuid,
  p_amount integer,
  p_idempotency_key text,
  p_metadata jsonb default '{}'
)
returns public.credit_ledger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;
  if p_idempotency_key is null then
    raise exception 'idempotency_key_required' using errcode = '22023';
  end if;
  return public.apply_credits(
    p_user_id, 'pack_purchase', 0, p_amount, p_idempotency_key,
    null, null, null, p_metadata
  );
end;
$$;

-- Abonelik kredisini belirli bir değere ayarlar: kalan sıfırlanır, yenisi yüklenir.
-- Yenileme: 150 / 350. Gold -> Gold Max yükseltme: 350. Abonelik bitti: 0.
create function public.set_subscription_credits(
  p_user_id uuid,
  p_amount integer,
  p_idempotency_key text,
  p_metadata jsonb default '{}'
)
returns public.credit_balances
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bal public.credit_balances;
begin
  if p_amount is null or p_amount < 0 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;
  if p_idempotency_key is null then
    raise exception 'idempotency_key_required' using errcode = '22023';
  end if;

  select * into v_bal from public.credit_balances where user_id = p_user_id for update;
  if not found then
    raise exception 'unknown_user' using errcode = 'P0002';
  end if;

  -- Bu olay daha önce işlendiyse dokunma.
  if exists (
    select 1 from public.credit_ledger
     where idempotency_key in (p_idempotency_key || ':expire', p_idempotency_key || ':grant')
  ) then
    return v_bal;
  end if;

  if v_bal.sub_credits > 0 then
    perform public.apply_credits(
      p_user_id, 'subscription_expire', -v_bal.sub_credits, 0, p_idempotency_key || ':expire',
      null, null, null, p_metadata
    );
  end if;

  if p_amount > 0 then
    perform public.apply_credits(
      p_user_id, 'subscription_grant', p_amount, 0, p_idempotency_key || ':grant',
      null, null, null, p_metadata
    );
  end if;

  select * into v_bal from public.credit_balances where user_id = p_user_id;
  return v_bal;
end;
$$;


-- =====================================================================
-- Üretim akışı (Edge Function çağırır)
--   1. Uygulama fotoğrafı originals/{user_id}/... yoluna yükler
--   2. start_generation    -> kredi düşer, satır 'pending'
--   3. mark_generation_processing -> modele gönderildi
--   4. complete_generation / fail_generation (fail = otomatik iade)
-- =====================================================================

create function public.start_generation(
  p_user_id uuid,
  p_effect_id uuid,
  p_input_path text
)
returns public.generations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effect public.effects;
  v_bal public.credit_balances;
  v_sub integer;
  v_gen public.generations;
begin
  select * into v_effect
    from public.effects
   where id = p_effect_id and is_active and published_at <= now();
  if not found then
    raise exception 'effect_not_found' using errcode = 'P0002';
  end if;

  if p_input_path is null
     or p_input_path !~ ('^' || p_user_id::text || '/[A-Za-z0-9_-]{1,100}\.(jpg|jpeg|png|webp|heic)$') then
    raise exception 'invalid_input_path' using errcode = '22023';
  end if;

  if not exists (
    select 1 from storage.objects where bucket_id = 'originals' and name = p_input_path
  ) then
    raise exception 'input_not_found' using errcode = 'P0002';
  end if;

  select * into v_bal from public.credit_balances where user_id = p_user_id for update;
  if not found then
    raise exception 'unknown_user' using errcode = 'P0002';
  end if;
  if v_bal.total < v_effect.cost then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  -- Önce yanacak olan abonelik kredisi harcanır.
  v_sub := least(v_bal.sub_credits, v_effect.cost);

  insert into public.generations (user_id, effect_id, input_path, cost, charged_sub, charged_pack)
  values (p_user_id, p_effect_id, p_input_path, v_effect.cost, v_sub, v_effect.cost - v_sub)
  returning * into v_gen;

  perform public.apply_credits(
    p_user_id, 'generation_charge', -v_gen.charged_sub, -v_gen.charged_pack,
    'generation:' || v_gen.id || ':charge', v_gen.id, p_effect_id
  );

  return v_gen;
end;
$$;

create function public.mark_generation_processing(
  p_generation_id uuid,
  p_provider_request_id text,
  p_model text
)
returns public.generations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gen public.generations;
begin
  update public.generations
     set status = 'processing',
         provider_request_id = p_provider_request_id,
         model = p_model
   where id = p_generation_id and status = 'pending'
  returning * into v_gen;

  if not found then
    raise exception 'invalid_generation_state' using errcode = 'P0001';
  end if;
  return v_gen;
end;
$$;

create function public.complete_generation(
  p_generation_id uuid,
  p_output_path text
)
returns public.generations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gen public.generations;
begin
  select * into v_gen from public.generations where id = p_generation_id for update;
  if not found then
    raise exception 'generation_not_found' using errcode = 'P0002';
  end if;

  if v_gen.status = 'succeeded' then
    return v_gen;  -- webhook tekrarı
  end if;
  if v_gen.status = 'failed' then
    raise exception 'invalid_generation_state' using errcode = 'P0001';
  end if;
  if p_output_path is null or split_part(p_output_path, '/', 1) <> v_gen.user_id::text then
    raise exception 'invalid_output_path' using errcode = '22023';
  end if;

  update public.generations
     set status = 'succeeded',
         output_path = p_output_path,
         error_code = null,
         completed_at = now()
   where id = p_generation_id
  returning * into v_gen;

  return v_gen;
end;
$$;

-- Başarısız üretim: kredi düştüğü kovalara iade edilir (05c içerik filtresi dahil).
create function public.fail_generation(
  p_generation_id uuid,
  p_error_code text
)
returns public.generations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gen public.generations;
begin
  select * into v_gen from public.generations where id = p_generation_id for update;
  if not found then
    raise exception 'generation_not_found' using errcode = 'P0002';
  end if;

  if v_gen.status = 'failed' then
    return v_gen;  -- zaten iade edildi
  end if;
  if v_gen.status = 'succeeded' then
    raise exception 'invalid_generation_state' using errcode = 'P0001';
  end if;

  perform public.apply_credits(
    v_gen.user_id, 'generation_refund', v_gen.charged_sub, v_gen.charged_pack,
    'generation:' || v_gen.id || ':refund', v_gen.id, v_gen.effect_id,
    null, jsonb_build_object('error_code', p_error_code)
  );

  update public.generations
     set status = 'failed',
         error_code = coalesce(p_error_code, 'unknown'),
         refunded_at = now(),
         completed_at = now()
   where id = p_generation_id
  returning * into v_gen;

  return v_gen;
end;
$$;


-- =====================================================================
-- Uygulamanın çağırabildiği fonksiyonlar
-- =====================================================================

-- 09b "Use a code"
create function public.redeem_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code public.codes;
  v_used integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  -- Türkçe klavyede yazılan İ/ı da kabul edilsin; büyük/küçük harf fark etmez.
  select * into v_code
    from public.codes
   where code = upper(translate(trim(coalesce(p_code, '')), 'İı', 'II'))
   for update;

  if not found
     or not v_code.is_active
     or (v_code.expires_at is not null and v_code.expires_at <= now()) then
    raise exception 'invalid_code' using errcode = 'P0001';
  end if;

  if v_code.max_redemptions is not null and v_code.redemption_count >= v_code.max_redemptions then
    raise exception 'code_used_up' using errcode = 'P0001';
  end if;

  select count(*) into v_used
    from public.code_redemptions
   where code_id = v_code.id and user_id = v_uid;
  if v_used >= v_code.max_per_user then
    raise exception 'code_already_used' using errcode = 'P0001';
  end if;

  insert into public.code_redemptions (code_id, user_id) values (v_code.id, v_uid);

  update public.codes set redemption_count = redemption_count + 1 where id = v_code.id;

  update public.profiles
     set attribution_code_id = v_code.id
   where id = v_uid and attribution_code_id is null;

  if v_code.credits > 0 then
    perform public.apply_credits(
      v_uid, 'code_redeem', 0, v_code.credits, null, null, null, v_code.id
    );
  end if;

  return jsonb_build_object('credits', v_code.credits);
end;
$$;

-- 07d Report: sadece kendi fotoğrafını bildirebilir.
create function public.report_generation(p_generation_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_effect_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  select effect_id into v_effect_id
    from public.generations
   where id = p_generation_id and user_id = v_uid;
  if not found then
    raise exception 'generation_not_found' using errcode = 'P0002';
  end if;

  insert into public.reports (user_id, generation_id, effect_id, reason)
  values (v_uid, p_generation_id, v_effect_id, p_reason);
end;
$$;


-- =====================================================================
-- Yetkiler
-- =====================================================================

-- Fonksiyonlar: varsayılan olarak herkese açık gelir; hepsini kapat, sonra seçerek aç.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.redeem_code(text) to authenticated;
grant execute on function public.report_generation(uuid, text) to authenticated;

-- Tablolar: uygulama hiçbir tabloya doğrudan yazamaz; aşağıda tek tek izin verilenler hariç.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.app_config to anon, authenticated;
grant select on public.effects to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.credit_balances to authenticated;
grant select on public.credit_ledger to authenticated;
grant select, insert, delete on public.saved_effects to authenticated;
grant select, delete on public.generations to authenticated;
grant update (effect_strength, adjustments) on public.generations to authenticated;
-- codes, code_redemptions, effect_secrets, reports: uygulamaya kapalı.


-- =====================================================================
-- Satır güvenliği (RLS)
-- =====================================================================

alter table public.app_config enable row level security;
alter table public.codes enable row level security;
alter table public.code_redemptions enable row level security;
alter table public.profiles enable row level security;
alter table public.credit_balances enable row level security;
alter table public.effects enable row level security;
alter table public.effect_secrets enable row level security;
alter table public.saved_effects enable row level security;
alter table public.generations enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.reports enable row level security;

create policy "app_config: herkes okur" on public.app_config
  for select to anon, authenticated using (true);

create policy "effects: yayındakiler okunur" on public.effects
  for select to anon, authenticated using (is_active and published_at <= now());

create policy "profiles: kendi profili" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "credit_balances: kendi bakiyesi" on public.credit_balances
  for select to authenticated using (user_id = (select auth.uid()));

create policy "credit_ledger: kendi geçmişi" on public.credit_ledger
  for select to authenticated using (user_id = (select auth.uid()));

create policy "saved_effects: kendi listesini okur" on public.saved_effects
  for select to authenticated using (user_id = (select auth.uid()));
create policy "saved_effects: kendine ekler" on public.saved_effects
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved_effects: kendinden siler" on public.saved_effects
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "generations: kendi fotoğrafları" on public.generations
  for select to authenticated using (user_id = (select auth.uid()));
create policy "generations: kendi düzenleme tarifini günceller" on public.generations
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "generations: kendi fotoğrafını siler" on public.generations
  for delete to authenticated using (user_id = (select auth.uid()));

-- codes, code_redemptions, effect_secrets, reports: politika yok = sadece service_role.


-- =====================================================================
-- Storage
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('originals',    'originals',    false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('results',      'results',      false, 52428800, array['image/jpeg', 'image/png', 'image/webp']),
  ('effect-media', 'effect-media', true,  10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- originals: kullanıcı sadece kendi klasörüne yükler ({user_id}/dosya)
create policy "originals: kendi klasörüne yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'originals'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- results'a sadece sunucu yazar; kullanıcı kendi dosyalarını okur ve siler
create policy "originals/results: kendi dosyalarını okur" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('originals', 'results')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "originals/results: kendi dosyalarını siler" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('originals', 'results')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );


-- =====================================================================
-- Realtime: galeri durumu ve kredi rozeti canlı güncellensin
-- =====================================================================

alter publication supabase_realtime add table public.generations, public.credit_balances;
