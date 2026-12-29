-- Yapay zekâ izni (Apple 5.1.2(i)): fotoğraf üçüncü taraf yapay zekâya gitmeden önce alınır.
-- Profilde izin tarihi + kabul edilen metnin sürümü durur. Yeni bir sağlayıcı eklenip metin
-- değişirse app_config.ai_consent_version artırılır ve herkese yeniden sorulur.

alter table public.app_config
  add column ai_consent_version integer not null default 1 check (ai_consent_version > 0);

alter table public.profiles
  add column ai_consent_at timestamptz,
  add column ai_consent_version integer check (ai_consent_version > 0),
  add constraint profiles_ai_consent_check check ((ai_consent_at is null) = (ai_consent_version is null));

-- Uygulama ekranda gösterdiği metnin sürümünü gönderir; güncel sürüm değilse kabul edilmez.
create function public.give_ai_consent(p_version integer)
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
  if not exists (select 1 from public.app_config where ai_consent_version = p_version) then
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

-- Profil'deki "izni geri al".
create function public.withdraw_ai_consent()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  update public.profiles
     set ai_consent_at = null, ai_consent_version = null
   where id = auth.uid();
end;
$$;

revoke all on function public.give_ai_consent(integer) from public, anon;
revoke all on function public.withdraw_ai_consent() from public, anon;
grant execute on function public.give_ai_consent(integer) to authenticated;
grant execute on function public.withdraw_ai_consent() to authenticated;
