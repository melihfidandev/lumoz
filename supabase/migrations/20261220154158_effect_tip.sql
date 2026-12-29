-- Efekt detayında gösterilen, boş bırakılabilen ipucu.
-- Sadece ihtiyacı olan efektlerde dolu, ör. sunset:
-- {"en": "Works best with photos where the sky is visible", "tr": "Gökyüzünün göründüğü fotoğraflarda en iyi sonucu verir"}
-- Doluysa İngilizce ve Türkçe ikisi de zorunlu. Boşsa (null) uygulama hiçbir şey göstermez.

alter table public.effects
  add column tip jsonb check (tip is null or (jsonb_typeof(tip) = 'object' and tip ? 'en' and tip ? 'tr'));
