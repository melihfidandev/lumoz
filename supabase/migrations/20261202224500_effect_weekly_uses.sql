-- Keşfet › TRENDING sırası, HOT rozeti ve "MOST POPULAR · THIS WEEK" kartı için
-- efekt başına son 7 gündeki başarılı üretim sayısı.
-- Kullanıcılar başkalarının üretimlerini göremez (RLS); bu fonksiyon yalnızca
-- efekt başına toplam sayıyı döndürür, kimin ürettiğini değil.
create function public.effect_weekly_uses()
returns table (effect_id uuid, uses integer)
language sql
stable
security definer
set search_path = ''
as $$
  select g.effect_id, count(*)::integer as uses
  from public.generations g
  join public.effects e on e.id = g.effect_id
  where g.status = 'succeeded'
    and g.created_at > now() - interval '7 days'
    and e.is_active
    and e.published_at <= now()
  group by g.effect_id;
$$;

revoke all on function public.effect_weekly_uses() from public, anon;
grant execute on function public.effect_weekly_uses() to authenticated;
