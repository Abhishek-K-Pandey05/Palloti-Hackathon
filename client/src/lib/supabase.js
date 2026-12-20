import { createClient } from '@supabase/supabase-js';

// Public Supabase project URL & publishable key (safe in client bundles — protected by RLS).
// Never place a service_role or secret key in frontend code.
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://xqtdvohamsjevrqjcqes.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_0wM7Aa8F7rNx0yczLyTWjQ_ae6vrUK3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Subscribe to live Postgres changes on a Supabase Realtime-enabled table.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToTable(table, onChange, filter) {
  const channelName = `sankalpev:${table}:${filter || 'all'}:${Math.random().toString(36).slice(2, 7)}`;
  const config = { event: '*', schema: 'public', table };
  if (filter) config.filter = filter;

  const channel = supabase
    .channel(channelName)
    .on('postgres_changes', config, (payload) => {
      onChange?.(payload);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
