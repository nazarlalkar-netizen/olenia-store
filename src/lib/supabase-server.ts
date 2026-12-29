import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function noStoreFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, {
    ...init,
    cache: 'no-store',
  });
}

export function sanitizeEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  let value = raw.trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")) ||
      (value.startsWith('`') && value.endsWith('`')))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function sanitizeSupabaseUrl(raw: string | undefined): string {
  return sanitizeEnvValue(raw).replace(/\/+$/, '');
}

export function getSupabasePublicConfig() {
  const url = sanitizeSupabaseUrl(
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  );

  const anonKey = sanitizeEnvValue(
    process.env.SUPABASE_ANON_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

export function getSupabaseAdminConfig() {
  const url = sanitizeSupabaseUrl(
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  );

  // Суворо серверні ключі (новий sb_secret_... або legacy service_role JWT); ніколи не падаємо на anon
  const rawSecretKey = sanitizeEnvValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  );
  const misconfiguredPublishableKey = rawSecretKey.startsWith('sb_publishable_');
  const serviceRoleKey = misconfiguredPublishableKey ? '' : rawSecretKey;

  return {
    url,
    serviceRoleKey,
    misconfiguredPublishableKey,
    isConfigured: Boolean(url && serviceRoleKey),
  };
}

export function createSupabasePublicClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) return null;

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: noStoreFetch,
    },
  });
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  const { url, serviceRoleKey, isConfigured } = getSupabaseAdminConfig();
  if (!isConfigured) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: noStoreFetch,
    },
  });
}

