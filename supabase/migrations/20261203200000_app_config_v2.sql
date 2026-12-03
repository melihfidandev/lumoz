-- 11a / 11b için ek alanlar
--
-- * latest_app_version_*: 11a'daki "NEW · 1.4.0" rozeti (mağazadaki son sürüm). Boşsa
--   uygulama en düşük sürümü gösterir.
-- * maintenance_until: 11b'deki "Back in about 15 MIN". Boşsa satır gösterilmez.

alter table public.app_config
  add column latest_app_version_ios text,
  add column latest_app_version_android text,
  add column maintenance_until timestamptz;
