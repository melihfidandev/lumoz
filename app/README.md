# Lumoz — mobil uygulama

Expo (SDK 58) + Expo Router + TypeScript. Kararlar: `../KARARLAR.md`.

## Komutlar
```bash
npx expo install <paket>   # paket eklerken HER ZAMAN bunu kullan (SDK uyumlu sürüm)
npx expo start             # geliştirme sunucusu (development build ile)
npx expo run:ios           # yerel development build (Xcode gerekir)
npx tsc --noEmit           # tip kontrolü
npx expo lint              # lint (any yasak, kullanılmayan kod yasak)
npx expo-doctor            # sürüm/uyum kontrolü
```

## Yapı
```
src/
  app/            Expo Router ekranları (her dosya bir route)
    (tabs)/       Keşfet · Galerim · Krediler · Profil
    new-shot.tsx  "+" paneli
    language.tsx  Profil › Language
  components/     TabBar ve ui/ (Text, Icon, Screen, ListRow)
  theme/          renkler, fontlar, boşluk/köşe ölçüleri — ekranda hex/px uydurma, buradan al
  i18n/           i18next; locales/en.json ana kaynak, tr.json aynı anahtarlar
  lib/            storage (MMKV)
```

## Kurallar
- Metinler asla ekrana gömülmez: `t('...')` (anahtarlar tip-güvenli).
- Büyük harf etiket = `<Text variant="label">` (Türkçe İ/ı doğru çevrilir).
- `any`, boş/kullanılmayan tip, gereksiz `as` yok. İş bitmeden `tsc` + `lint` temiz olmalı.
