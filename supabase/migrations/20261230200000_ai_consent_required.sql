-- Yapay zekâ izni artık zorunlu: izin paneli uygulamada. İzni olmayan kullanıcı
-- fotoğraf yükleyemez ve üretim başlatamaz (uygulama atlasa bile).

create function private.has_ai_consent(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p, public.app_config c
     where p.id = p_user_id and p.ai_consent_version >= c.ai_consent_version
  );
$$;

revoke all on function private.has_ai_consent(uuid) from public, anon, authenticated;

-- Metin değişince sıra: yeni metinli uygulama yayınlanır (yeni sürüm numarasını şimdiden kabul
-- ederiz), herkes güncelleyince app_config.ai_consent_version artırılır ve eskiler yeniden onaylar.
create or replace function public.give_ai_consent(p_version integer)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.app_config where p_version between ai_consent_version and 1000) then
    raise exception 'invalid_consent_version' using errcode = '22023';
  end if;

  update public.profiles
     set ai_consent_at = now(), ai_consent_version = p_version
   where id = v_uid
  returning ai_consent_at into v_at;
  if not found then
    raise exception 'unknown_user' using errcode = 'P0002';
  end if;
  return v_at;
end;
$$;

-- Öncekiyle aynı + izin.
create or replace function private.can_upload_original()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_ai_consent(auth.uid())
    and exists (
      select 1 from public.credit_balances b where b.user_id = auth.uid() and b.total > 0
    )
    and (
      -- '<uid>/' ile başlayan dosyalar ('0', ASCII'de '/' karakterinden sonra gelir)
      select count(*) from storage.objects o
       where o.bucket_id = 'originals'
         and o.name collate "C" >= auth.uid()::text || '/'
         and o.name collate "C" < auth.uid()::text || '0'
         and o.created_at > now() - interval '1 hour'
    ) < 60;
$$;

-- Öncekiyle aynı + izin.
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
  if not private.has_ai_consent(p_user_id) then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;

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
