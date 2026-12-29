import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminPasswordConfigured,
  isRequestAdminAuthenticated,
  verifyAdminPassword,
} from '@/lib/admin-auth';
import { getSupabaseAdminConfig, getSupabasePublicConfig } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const AUTH_RATE_WINDOW_MS = 10 * 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 12;
const authAttempts = new Map<string, number[]>();

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'local-admin';
}

function allowLoginAttempt(clientKey: string): boolean {
  const now = Date.now();
  if (authAttempts.size > 300) {
    authAttempts.clear();
  }
  const list = (authAttempts.get(clientKey) ?? []).filter(
    (ts) => now - ts < AUTH_RATE_WINDOW_MS
  );
  if (list.length >= AUTH_RATE_MAX_ATTEMPTS) {
    authAttempts.set(clientKey, list);
    return false;
  }
  list.push(now);
  authAttempts.set(clientKey, list);
  return true;
}

export async function GET(request: NextRequest) {
  const adminConfigured = isAdminPasswordConfigured();
  const authenticated = await isRequestAdminAuthenticated(request);
  const publicCfg = getSupabasePublicConfig();
  const adminCfg = getSupabaseAdminConfig();

  return NextResponse.json(
    {
      ok: true,
      authenticated,
      adminConfigured,
      publicSupabaseConfigured: publicCfg.isConfigured,
      serviceKeyConfigured: adminCfg.isConfigured,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        adminConfigured: false,
        error:
          'На сервері ще не додана змінна середовища ADMIN_PASSWORD. Додайте її в налаштуваннях Vercel і перезапустіть деплой.',
      },
      { status: 503 }
    );
  }

  const clientKey = getClientKey(request);
  if (!allowLoginAttempt(clientKey)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Забагато невдалих спроб входу. Зачекайте кілька хвилин і спробуйте знову.',
      },
      { status: 429 }
    );
  }

  let body: { password?: unknown } | null = null;
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат запиту.' },
      { status: 400 }
    );
  }

  const password = typeof body?.password === 'string' ? body.password : '';
  if (!password.trim()) {
    return NextResponse.json(
      { ok: false, error: 'Введіть пароль майстрині.' },
      { status: 400 }
    );
  }

  if (!verifyAdminPassword(password)) {
    return NextResponse.json(
      { ok: false, error: 'Невірний пароль. Перевірте розкладку та спробуйте ще раз.' },
      { status: 401 }
    );
  }

  // Скидаємо лічильник після успішного входу
  authAttempts.delete(clientKey);

  const token = createAdminSessionToken();
  const response = NextResponse.json({ ok: true, authenticated: true }, { status: 200 });
  response.cookies.set({
    ...getAdminCookieOptions(),
    value: token,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, authenticated: false }, { status: 200 });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
