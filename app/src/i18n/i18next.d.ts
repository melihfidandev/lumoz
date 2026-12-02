import 'i18next';

import type en from './locales/en.json';

/** t('...') anahtarlarını en.json'dan tip-güvenli yapar (yanlış anahtar = derleme hatası). */
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}
