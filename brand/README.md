# Lumoz — Marka ve logo dosyaları

Renkler: lime `#D4FF3A` · siyah `#0B0B0C` · krem `#F5F5F0`
Fontlar: DynaPuff 700 (logo), Tektur (başlık), Parkinsans (metin), Tiny5 (etiket)

## assets/ — Expo projesine direkt kopyalanacaklar
| Dosya | Boyut | Nerede |
|---|---|---|
| icon.png | 1024, şeffaflık YOK | iOS ana ikon (App Store şeffaf ikon kabul etmez) |
| icon-dark.png | 1024, şeffaf | iOS 18 karanlık mod ikonu |
| icon-tinted.png | 1024, şeffaf | iOS 18 renklendirilmiş (tinted) ikon |
| adaptive-icon.png | 1024, şeffaf | Android adaptive ikon ön katmanı (güvenli alan içinde) |
| adaptive-icon-monochrome.png | 1024, beyaz | Android 13+ temalı (monochrome) ikon |
| notification-icon.png | 96, beyaz | Android bildirim ikonu |
| splash-icon.png | 1024, şeffaf | Açılış ekranı logosu (zemin lime) |
| favicon.png | 48 | Expo web |

### app.json örneği
```json
{
  "expo": {
    "name": "Lumoz",
    "icon": "./assets/icon.png",
    "ios": {
      "icon": { "light": "./assets/icon.png", "dark": "./assets/icon-dark.png", "tinted": "./assets/icon-tinted.png" }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "monochromeImage": "./assets/adaptive-icon-monochrome.png",
        "backgroundColor": "#D4FF3A"
      }
    },
    "web": { "favicon": "./assets/favicon.png" },
    "plugins": [
      ["expo-splash-screen", { "image": "./assets/splash-icon.png", "imageWidth": 220, "backgroundColor": "#D4FF3A" }],
      ["expo-notifications", { "icon": "./assets/notification-icon.png", "color": "#D4FF3A" }]
    ]
  }
}
```

## brand/
- **app-icon/** — 2048px ana ikon (opak) + karanlık ve tinted versiyonlar.
- **store/** — App Store 1024, Google Play 512 ikon.
- **logo/** — "Lumoz" yazı logosu (SVG + 2000px PNG): siyah / beyaz / lime, kıvılcımlı ve kıvılcımsız (`nospark` = uygulama içi başlık). `lumoz-mark-L-*` düz L işareti. `lumoz-symbol-3d-*` şeffaf zeminli 3D L (sunum, sosyal medya).
- **web/** — favicon 16/32/48, apple-touch-icon 180, android-chrome 192/512, og-image 1200×630 (link paylaşım görseli).
- **source/** — 3D ikonu yeniden render etmek için kaynak: three.js şablonu, ayarlar (`variants.json`), DynaPuff fontu (OFL lisanslı).
  Kullanım: `python3 build.py render-template.html` → `./render.sh f1` (Google Chrome gerekir, 2048px PNG üretir).
