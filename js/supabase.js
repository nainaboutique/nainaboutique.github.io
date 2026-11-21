/**
 * Naina Boutique — Supabase Client Loader & Config Management
 */

import { DEFAULT_SUPABASE_CONFIG } from './supabase-config.js';

let _sbClient = null;

export function getConfig() {
  const localUrl = localStorage.getItem('naina_supabase_url');
  const localKey = localStorage.getItem('naina_supabase_anon');

  const url = localUrl || window.__NB_SUPABASE_URL || DEFAULT_SUPABASE_CONFIG.url || '';
  const anonKey = localKey || window.__NB_SUPABASE_ANON || DEFAULT_SUPABASE_CONFIG.anonKey || '';

  return { url: url.trim(), anonKey: anonKey.trim() };
}

export function saveConfig(url, anonKey) {
  if (url) localStorage.setItem('naina_supabase_url', url.trim());
  else localStorage.removeItem('naina_supabase_url');

  if (anonKey) localStorage.setItem('naina_supabase_anon', anonKey.trim());
  else localStorage.removeItem('naina_supabase_anon');

  _sbClient = null; // Reset cached client
}

export function isConfigured() {
  const { url, anonKey } = getConfig();
  return Boolean(
    url &&
    anonKey &&
    url.startsWith('https://') &&
    url.includes('.supabase.co') &&
    anonKey.length > 20
  );
}

export async function getClient() {
  if (_sbClient) return _sbClient;

  const { url, anonKey } = getConfig();
  if (!isConfigured()) {
    throw new Error('Supabase is not configured yet. Please configure credentials in Admin Settings.');
  }

  // Load official supabase-js from CDN
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  _sbClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  return _sbClient;
}

export async function testConnection() {
  try {
    const sb = await getClient();
    const { data, error } = await sb.from('categories').select('count', { count: 'exact', head: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, message: 'Connected successfully to Supabase database.' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
