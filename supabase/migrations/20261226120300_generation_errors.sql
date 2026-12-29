-- Üretim hata kaydı + takılı kalan üretimin iadesi.

-- Hangi adım, kaçıncı denemede, neden takıldı. Kullanıcı kimliği ve fotoğraf adresi YAZILMAZ.
create table public.generation_errors (
  id bigint generated always as identity primary key,
  generation_id uuid references public.generations (id) on delete set null,
  effect_id uuid references public.effects (id) on delete set null,
  step text not null check (step ~ '^[a-z0-9_]{1,40}$'),   -- ör. depth, matte, edit, render, timeout
  attempt smallint not null default 1 check (attempt > 0),
  code text not null check (char_length(code) between 1 and 100),
  message text check (char_length(message) <= 2000),
  provider_request_id text,
  created_at timestamptz not null default now()
);

create index generation_errors_generation_idx on public.generation_errors (generation_id);
create index generation_errors_effect_idx on public.generation_errors (effect_id);
create index generation_errors_created_idx on public.generation_errors (created_at desc);

-- Uygulamaya tamamen kapalı (politika yok = sadece sunucu).
alter table public.generation_errors enable row level security;
revoke all on table public.generation_errors from anon, authenticated;
grant all on table public.generation_errors to service_role;

-- Zamanlanmış işler (cron şeması API'ye kapalıdır).
create extension if not exists pg_cron with schema pg_catalog;

-- 15 dakikadır bitmeyen üretimi başarısız sayar; fail_generation krediyi iade eder.
create function private.fail_stuck_generations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gen record;
  v_count integer := 0;
begin
  for v_gen in
    select id, effect_id, status, provider_request_id
      from public.generations
     where status in ('pending', 'processing')
       and created_at < now() - interval '15 minutes'
     order by created_at
     limit 500
       for update skip locked
  loop
    -- Bir satırdaki hata diğerlerinin iadesini durdurmasın.
    begin
      perform public.fail_generation(v_gen.id, 'timeout');
      insert into public.generation_errors (generation_id, effect_id, step, code, message, provider_request_id)
      values (v_gen.id, v_gen.effect_id, 'timeout', 'timeout', 'status=' || v_gen.status, v_gen.provider_request_id);
      v_count := v_count + 1;
    exception when others then
      raise warning 'fail_stuck_generations %: %', v_gen.id, sqlerrm;
    end;
  end loop;
  return v_count;
end;
$$;

-- Eski kayıtlar: hatalar 90 gün, kod denemeleri 1 gün (sınır son 1 saate bakar), iş geçmişi 7 gün.
create function private.purge_old_logs()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.generation_errors where created_at < now() - interval '90 days';
  delete from public.code_attempts where created_at < now() - interval '1 day';
  delete from cron.job_run_details where end_time < now() - interval '7 days';
$$;

revoke all on function private.fail_stuck_generations() from public, anon, authenticated;
revoke all on function private.purge_old_logs() from public, anon, authenticated;

select cron.schedule('fail-stuck-generations', '*/5 * * * *', 'select private.fail_stuck_generations()');
select cron.schedule('purge-old-logs', '17 3 * * *', 'select private.purge_old_logs()');
