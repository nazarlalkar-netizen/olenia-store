import crypto from 'node:crypto';

const CLAIM_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getOrderClaimSecret(): string {
  const candidates = [
    process.env.ORDER_CLAIM_SECRET,
    process.env.ADMIN_SESSION_SECRET,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.ADMIN_PASSWORD,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return `olenia-order-claim-v1:${candidate.trim()}`;
    }
  }

  // Безпечний фолбек лише для локального демо без секретних змінних
  return 'olenia-local-demo-claim-secret-2026';
}

export function signOrderClaimToken(orderId: string, orderNumber: string): string {
  const exp = Date.now() + CLAIM_TOKEN_TTL_MS;
  const payload = `${orderId}.${orderNumber}.${exp}`;
  const signature = crypto
    .createHmac('sha256', getOrderClaimSecret())
    .update(payload)
    .digest('base64url');
  return `${exp}.${signature}`;
}

export function verifyOrderClaimToken(
  token: string,
  orderId: string,
  orderNumber: string
): boolean {
  if (!token || !orderId || !orderNumber) return false;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;

  const expStr = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp || !sig) {
    return false;
  }

  const payload = `${orderId}.${orderNumber}.${expStr}`;
  const expected = crypto
    .createHmac('sha256', getOrderClaimSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}
