import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key && !url.includes('你的專案'));

export const supabase = supabaseConfigured
  ? createClient(url, key, {
      auth: {
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;
