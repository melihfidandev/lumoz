-- 09b / 09c "Use a code" v2
--
-- * Hata fırlatmak yerine sonuç döner: işlem geri alınmadığı için yanlış denemeler
--   kaydedilebilir (kaba kuvvetle kod tahminine karşı saatte 10 yanlış deneme sınırı).
-- * 09c bileti için kodun kendisi, önceki/sonraki bakiye ve bilet numarası döner.

create table public.code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index code_attempts_user_created_idx on public.code_attempts (user_id, created_at desc);

-- Uygulama bu tabloyu göremez (politika yok).
alter table public.code_attempts enable row level security;

drop function public.redeem_code(text);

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
  v_failed integer;
  v_before integer;
  v_after integer;
  v_number bigint;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  select count(*) into v_failed
    from public.code_attempts
   where user_id = v_uid and created_at > now() - interval '1 hour';
  if v_failed >= 10 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  -- Türkçe klavyede yazılan İ/ı da kabul edilsin; büyük/küçük harf fark etmez.
  select * into v_code
    from public.codes
   where code = upper(translate(trim(coalesce(p_code, '')), 'İı', 'II'))
   for update;

  if not found
     or not v_code.is_active
     or (v_code.expires_at is not null and v_code.expires_at <= now()) then
    insert into public.code_attempts (user_id) values (v_uid);
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  if v_code.max_redemptions is not null and v_code.redemption_count >= v_code.max_redemptions then
    return jsonb_build_object('ok', false, 'error', 'code_used_up');
  end if;

  select count(*) into v_used
    from public.code_redemptions
   where code_id = v_code.id and user_id = v_uid;
  if v_used >= v_code.max_per_user then
    return jsonb_build_object('ok', false, 'error', 'code_already_used');
  end if;

  insert into public.code_redemptions (code_id, user_id)
  values (v_code.id, v_uid)
  returning id into v_number;

  update public.codes set redemption_count = redemption_count + 1 where id = v_code.id;

  update public.profiles
     set attribution_code_id = v_code.id
   where id = v_uid and attribution_code_id is null;

  select sub_credits + pack_credits into v_before
    from public.credit_balances
   where user_id = v_uid;

  if v_code.credits > 0 then
    perform public.apply_credits(
      v_uid, 'code_redeem', 0, v_code.credits, null, null, null, v_code.id
    );
  end if;

  select sub_credits + pack_credits into v_after
    from public.credit_balances
   where user_id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'code', v_code.code,
    'credits', v_code.credits,
    'balance_before', v_before,
    'balance_after', v_after,
    'number', v_number
  );
end;
$$;

revoke all on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;
