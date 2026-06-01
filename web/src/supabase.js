import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key && !url.includes('你的專案'));

export const supabase = supabaseConfigured
  ? createClient(url, key, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        // implicit：登入資訊放在跳轉網址，跨瀏覽器/裝置/App 內建瀏覽器點信連結都可登入
        flowType: 'implicit',
      },
    })
  : null;
