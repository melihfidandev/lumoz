-- Güvenlik sıkılaştırması (2026-12-26 denetimi)

-- 1) Yeni tablo ve fonksiyonlar KAPALI doğar.
--    Supabase varsayılanı, public şemasındaki her yeni tabloyu uygulamaya (anon, authenticated)
--    açar. Artık izin unutulursa erişim açık değil kapalı kalır; gereken izin tek tek verilir.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
alter default privileges for role postgres
  revoke execute on functions from public;

-- 2) Kod denemeleri: satırları zaten RLS koruyordu, tablo izni de kapansın.
revoke all on table public.code_attempts from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- 3) Düzenleme tarifi küçük bir nesne; şişirilemesin.
alter table public.generations
  add constraint generations_adjustments_size_check check (octet_length(adjustments::text) <= 4096);

-- 4) Depoyu doldurma saldırısına karşı: fotoğrafı sadece kredisi olan hesap yükler, saatte en fazla 60.
--    Uygulama zaten kredi yetmiyorsa yüklemeden durur (04c); sahte hesaplar 0 krediyle açılır.
create schema if not exists private;  -- API'ye kapalı yardımcılar
grant usage on schema private to authenticated;

create function private.can_upload_original()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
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

revoke all on function private.can_upload_original() from public, anon;
grant execute on function private.can_upload_original() to authenticated;

drop policy "originals: kendi klasörüne yükler" on storage.objects;
create policy "originals: kendi klasörüne yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'originals'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.can_upload_original())
  );

-- Uygulama fotoğrafı yüklemeden önce 2048 px'e küçültür (~1 MB).
update storage.buckets set file_size_limit = 8388608 where id = 'originals';
