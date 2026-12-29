import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeEnvValue } from './supabase-server';

export const ADMIN_COOKIE_NAME = 'olenia_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 днів

function getAdminPassword(): string {
  return sanitizeEnvValue(process.env.ADMIN_PASSWORD);
}

export function isAdminPasswordConfigured(): boolean {
  return getAdminPassword().length > 0;
}

function getSigningSecret(): string {
  const explicitSecret = sanitizeEnvValue(process.env.ADMIN_SESSION_SECRET);
  if (explicitSecret.length >= 16) {
    return explicitSecret;
  }
  const password = getAdminPassword();
  const serviceKey = sanitizeEnvValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  );
  return crypto
    .createHash('sha256')
    .update(`olenia-admin-session-v1:${password}:${serviceKey}`)
    .digest('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return false;
  return safeEqualStrings(candidate.trim(), expected);
}

export function createAdminSessionToken(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE_SECONDS;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `${expiresAt}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token || !isAdminPasswordConfigured()) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [expRaw, nonce, sig] = parts;
  if (!expRaw || !nonce || !sig) return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${expRaw}.${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');

  return safeEqualStrings(sig, expectedSig);
}

export function getAdminCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  };
}

export async function isRequestAdminAuthenticated(
  request?: NextRequest
): Promise<boolean> {
  if (request) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function requireAdminAuth(
  request: NextRequest
): Promise<NextResponse | null> {
  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Пароль адмін-кабінету ще не налаштований на сервері (додайте змінну ADMIN_PASSWORD у налаштуваннях Vercel).',
      },
      { status: 503 }
    );
  }

  const authenticated = await isRequestAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Сесія майстрині недійсна або завершилась. Увійдіть повторно.',
      },
      { status: 401 }
    );
  }

  return null;
}
