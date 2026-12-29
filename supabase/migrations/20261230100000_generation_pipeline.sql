-- Gerçek üretim akışı: adımların durumu + günlük üretim tavanı.

-- Bir üretimin adımları: haritalar (paralel) → ana model → kod adımı/kayıt.
-- (generation_id, step) birincil anahtarı "bu adımı kim başlatır" yarışını çözer: satırı ekleyen başlatır.
-- token: sağlayıcının webhook adresindeki tahmin edilemez parça; yeniden denemede değişir (eski cevap yok sayılır).
create table public.generation_steps (
  generation_id uuid not null references public.generations (id) on delete cascade,
  step text not null check (step ~ '^[a-z0-9_]{1,20}$'),
  attempt smallint not null default 1 check (attempt > 0),
  status text not null default 'running' check (status in ('running', 'done')),
  token uuid not null default gen_random_uuid() unique,
  provider_request_id text,
  output jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  primary key (generation_id, step)
);

create index generation_steps_created_idx on public.generation_steps (created_at);

-- Sunucu ayarları (tek satır).
create table public.server_settings (
  id boolean primary key default true check (id),
  -- Son 24 saatte en fazla bu kadar üretim başlar (bütün kullanıcılar); null = sınırsız.
  -- Bir hata ya da saldırı yapay zekâ bakiyesini bitiremesin.
  daily_generation_limit integer check (daily_generation_limit >= 0),
  updated_at timestamptz not null default now()
);

insert into public.server_settings default values;

create trigger server_settings_updated_at before update on public.server_settings
  for each row execute function public.set_updated_at();

create index generations_created_idx on public.generations (created_at);

-- İkisi de uygulamaya tamamen kapalı (politika yok = sadece sunucu).
alter table public.generation_steps enable row level security;
alter table public.server_settings enable row level security;
revoke all on table public.generation_steps, public.server_settings from anon, authenticated;
grant all on table public.generation_steps, public.server_settings to service_role;

-- start_generation: öncekiyle aynı + günlük tavan.
create or replace function public.start_generation(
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
  v_limit integer;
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

  select daily_generation_limit into v_limit from public.server_settings;
  if v_limit is not null and (
    select count(*) from public.generations where created_at > now() - interval '24 hours'
  ) >= v_limit then
    raise exception 'daily_limit' using errcode = 'P0001';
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

revoke all on function public.start_generation(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_generation(uuid, uuid, text) to service_role;

-- Yüzün yeri sadece üretim sürerken durur; üretim bitince hemen silinir.
create function private.forget_faces()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.generation_steps where generation_id = new.id and step = 'faces';
  return null;
end;
$$;

revoke all on function private.forget_faces() from public, anon, authenticated;

create trigger generations_forget_faces after update of status on public.generations
  for each row when (new.status in ('succeeded', 'failed') and old.status is distinct from new.status)
  execute function private.forget_faces();

-- Gece temizliği: adım çıktıları (süreli dosya adresleri) 1 gün, adım kayıtları 30 gün.
create or replace function private.purge_old_logs()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.generation_errors where created_at < now() - interval '90 days';
  update public.generation_steps set output = null where output is not null and created_at < now() - interval '1 day';
  delete from public.generation_steps where created_at < now() - interval '30 days';
  delete from public.code_attempts where created_at < now() - interval '1 day';
  delete from cron.job_run_details where end_time < now() - interval '7 days';
$$;
