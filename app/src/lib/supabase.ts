import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { type Database } from './database.types';
import { secureSessionStorage } from './secureSessionStorage';

// app/.env.local içinde. Publishable key uygulamaya gömülmek için tasarlandı;
// secret / service_role anahtarı ASLA uygulamaya girmez.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL veya EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY eksik (app/.env.local).',
  );
}

export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    storage: secureSessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // mobilde oturumun okunacağı bir URL yok
  },
});

// Token yenileme döngüsü sadece uygulama ön plandayken çalışsın.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
