import { NextRequest, NextResponse } from 'next/server';
import { verifyOrderClaimToken } from '@/lib/order-claim-token';
import { createSupabaseAdminClient } from '@/lib/supabase-server';
import { escapeHtml, sendTelegramNotification } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

interface PaymentClaimBody {
  orderId?: unknown;
  orderNumber?: unknown;
  claimToken?: unknown;
}

export async function POST(request: NextRequest) {
  let body: PaymentClaimBody;
  try {
    body = (await request.json()) as PaymentClaimBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат запиту.' },
      { status: 400 }
    );
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const orderNumber =
    typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';
  const claimToken =
    typeof body.claimToken === 'string' ? body.claimToken.trim() : '';

  if (!orderId || !orderNumber || !claimToken) {
    return NextResponse.json(
      { ok: false, error: 'Неповні дані для підтвердження оплати.' },
      { status: 400 }
    );
  }

  if (!verifyOrderClaimToken(claimToken, orderId, orderNumber)) {
    return NextResponse.json(
      { ok: false, error: 'Недійсний токен підтвердження оплати.' },
      { status: 403 }
    );
  }

  let nextPaymentStatus: 'paid_claimed' | 'paid' = 'paid_claimed';
  const supabase = createSupabaseAdminClient();

  if (supabase && !orderId.startsWith('demo-')) {
    const { data: existing, error: fetchError } = await supabase
      .from('olenia_orders')
      .select('id, order_number, payment_method, payment_status')
      .eq('id', orderId)
      .maybeSingle();

    if (fetchError) {
      console.error(
        '[OLENIA /api/order/payment-claimed SELECT ERROR]',
        fetchError.message
      );
      return NextResponse.json(
        { ok: false, error: `Помилка пошуку замовлення: ${fetchError.message}` },
        { status: 500 }
      );
    }

    if (!existing || existing.order_number !== orderNumber) {
      return NextResponse.json(
        { ok: false, error: 'Замовлення не знайдено.' },
        { status: 404 }
      );
    }

    if (existing.payment_status === 'paid') {
      nextPaymentStatus = 'paid';
    } else if (existing.payment_method === 'card_now') {
      const { error: updateError } = await supabase
        .from('olenia_orders')
        .update({ payment_status: 'paid_claimed' })
        .eq('id', orderId);

      if (updateError) {
        console.error(
          '[OLENIA /api/order/payment-claimed UPDATE ERROR]',
          updateError.message
        );
        return NextResponse.json(
          { ok: false, error: `Не вдалося оновити статус: ${updateError.message}` },
          { status: 500 }
        );
      }
    }
  }

  const tgMessage = [
    `<b>💳 Клієнт по замовленню #${escapeHtml(orderNumber)} натиснув «Оплатив»</b>`,
    'Очікуйте квитанцію у приватному чаті Telegram.',
  ].join('\n');

  const tgResult = await sendTelegramNotification(tgMessage);

  return NextResponse.json(
    {
      ok: true,
      paymentStatus: nextPaymentStatus,
      telegramNotified: tgResult.sent,
    },
    { status: 200 }
  );
}
