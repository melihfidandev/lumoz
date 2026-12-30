-- Uygulama dört dilde: İngilizce, Türkçe, İspanyolca, Almanca.
-- tagline, description ve (doluysa) series ile tip dört dili de içermeli.
-- İsim marka adıdır, her dilde aynı: sadece "en".
alter table public.effects
  drop constraint effects_tagline_check,
  add constraint effects_tagline_check
    check (jsonb_typeof(tagline) = 'object' and tagline ?& array['en', 'tr', 'es', 'de']),
  drop constraint effects_description_check,
  add constraint effects_description_check
    check (jsonb_typeof(description) = 'object' and description ?& array['en', 'tr', 'es', 'de']),
  drop constraint effects_series_check,
  add constraint effects_series_check
    check (series is null or (jsonb_typeof(series) = 'object' and series ?& array['en', 'tr', 'es', 'de'])),
  drop constraint effects_tip_check,
  add constraint effects_tip_check
    check (tip is null or (jsonb_typeof(tip) = 'object' and tip ?& array['en', 'tr', 'es', 'de']));
