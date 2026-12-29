-- Efekt metinlerinde Türkçe de zorunlu (kullanıcı 2026-12-20).
-- İsim TEK ve İngilizce kalır (her dilde aynı), o yüzden name'e dokunulmaz.
-- tagline, description ve (doluysa) series hem "en" hem "tr" içermeli;
-- uygulama etkin dildeki metni gösterir (app/src/lib/localized.ts).

alter table public.effects
  drop constraint effects_tagline_check,
  add constraint effects_tagline_check
    check (jsonb_typeof(tagline) = 'object' and tagline ? 'en' and tagline ? 'tr'),
  drop constraint effects_description_check,
  add constraint effects_description_check
    check (jsonb_typeof(description) = 'object' and description ? 'en' and description ? 'tr'),
  drop constraint effects_series_check,
  add constraint effects_series_check
    check (series is null or (jsonb_typeof(series) = 'object' and series ? 'en' and series ? 'tr'));
