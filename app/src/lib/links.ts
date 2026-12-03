/** Dış bağlantılar. GEÇİCİ: alan adı alınınca kesinleşecek (KARARLAR.md › Açık işler). */
export const links = {
  contentGuidelines: 'https://lumoz.app/guidelines',
  terms: 'https://lumoz.app/terms',
  legal: 'https://lumoz.app/legal',
  help: 'https://lumoz.app/help',
  privacy: 'https://lumoz.app/privacy',
  /** 11a UPDATE NOW. GEÇİCİ: mağaza kimliği belli olunca app.json `ios.appStoreUrl` ile. */
  appStore: 'https://apps.apple.com/app/lumoz',
  playStore: 'https://play.google.com/store/apps/details?id=app.lumoz',
  /** Mağazanın abonelik yönetimi (sistem sayfası). */
  manageSubscriptions: 'https://apps.apple.com/account/subscriptions',
} as const;
