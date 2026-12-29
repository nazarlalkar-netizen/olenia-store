import { NextRequest, NextResponse } from 'next/server';
import { getPublicCatalogProducts } from '@/lib/catalog';
import { signOrderClaimToken } from '@/lib/order-claim-token';
import {
  isValidPaymentMethod,
  PAYMENT_METHOD_LABELS,
  type OrderLineItem,
  type PaymentMethod,
} from '@/lib/order-types';
import {
  getCardPaymentAvailabilityServer,
  getPaymentSettingsServer,
  getPublicPaymentDetailsFromSettings,
  isCardPaymentAvailable,
} from '@/lib/payment-settings';
import { createSupabaseAdminClient } from '@/lib/supabase-server';
import {
  escapeHtml,
  normalizeTelegramChatId,
  normalizeTelegramMessageHtml,
  normalizeTelegramToken,
} from '@/lib/telegram';

export const dynamic = 'force-dynamic';

interface OrderRequestBody {
  customerName?: unknown;
  name?: unknown;
  customerContact?: unknown;
  contact?: unknown;
  phone?: unknown;
  deliveryMethod?: unknown;
  deliveryAddress?: unknown;
  city?: unknown;
  warehouse?: unknown;
  branch?: unknown;
  comment?: unknown;
  paymentMethod?: unknown;
  items?: unknown;
}

function asTrimmedString(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function normalizeDeliveryLabel(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'nova_poshta' || normalized.includes('нова')) {
    return 'Нова Пошта';
  }
  if (normalized === 'ukrposhta' || normalized.includes('укрпошт')) {
    return 'Укрпошта';
  }
  return raw.trim() || 'Нова Пошта';
}

function formatKyivTimestamp(): string {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Kyiv',
  }).format(new Date());
}

export async function GET() {
  const token = normalizeTelegramToken(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = normalizeTelegramChatId(process.env.TELEGRAM_CHAT_ID);
  const cardPaymentAvailable = await getCardPaymentAvailabilityServer();

  return NextResponse.json(
    {
      ok: true,
      service: 'OLENIA Order API',
      mode: token && chatId ? 'telegram' : 'demo',
      cardPaymentAvailable,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  let body: OrderRequestBody;
  try {
    body = (await request.json()) as OrderRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат даних замовлення.' },
      { status: 400 }
    );
  }

  const customerName =
    asTrimmedString(body.customerName, 120) || asTrimmedString(body.name, 120);
  const customerContact =
    asTrimmedString(body.customerContact, 120) ||
    asTrimmedString(body.contact, 120) ||
    asTrimmedString(body.phone, 120);
  const deliveryMethodRaw = asTrimmedString(body.deliveryMethod, 60);
  const deliveryMethod = normalizeDeliveryLabel(deliveryMethodRaw);

  const explicitAddress = asTrimmedString(body.deliveryAddress, 300);
  const cityPart = asTrimmedString(body.city, 140);
  const branchPart =
    asTrimmedString(body.warehouse, 160) || asTrimmedString(body.branch, 160);
  const deliveryAddress =
    explicitAddress || [cityPart, branchPart].filter(Boolean).join(', ');

  const comment = asTrimmedString(body.comment, 1000);
  const rawPaymentMethod = body.paymentMethod ?? 'after_confirm';

  if (!isValidPaymentMethod(rawPaymentMethod)) {
    return NextResponse.json(
      { ok: false, error: 'Оберіть коректний спосіб оплати.' },
      { status: 400 }
    );
  }
  const paymentMethod: PaymentMethod = rawPaymentMethod;

  if (customerName.length < 2) {
    return NextResponse.json(
      { ok: false, error: 'Будь ласка, вкажіть ваше ім’я.' },
      { status: 400 }
    );
  }
  if (customerContact.length < 4) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Будь ласка, вкажіть номер телефону або @username у Telegram.',
      },
      { status: 400 }
    );
  }
  if (deliveryAddress.length < 3) {
    return NextResponse.json(
      { ok: false, error: 'Будь ласка, вкажіть місто та відділення доставки.' },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Кошик порожній. Додайте хоча б один виріб.' },
      { status: 400 }
    );
  }

  // Підтягуємо актуальний каталог для звірки цін і назв на сервері
  const { products: catalogProducts } = await getPublicCatalogProducts();
  const productById = new Map(catalogProducts.map((p) => [p.id, p]));

  const resolvedItems: OrderLineItem[] = [];
  for (const rawItem of body.items.slice(0, 50)) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;
    const id = asTrimmedString(item.id, 120);
    const catalogMatch = id ? productById.get(id) : undefined;

    const quantityRaw = Number(item.quantity);
    const quantity =
      Number.isFinite(quantityRaw) && quantityRaw >= 1
        ? Math.min(99, Math.round(quantityRaw))
        : 1;

    const name =
      catalogMatch?.name || asTrimmedString(item.name, 200) || 'Авторський виріб OLENIA';
    const price = catalogMatch
      ? catalogMatch.price
      : typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
      ? Math.round(item.price)
      : null;
    const status = catalogMatch
      ? catalogMatch.status
      : item.status === 'made_to_order'
      ? 'made_to_order'
      : 'in_stock';
    const image =
      catalogMatch?.images[0] || asTrimmedString(item.image, 500) || null;

    resolvedItems.push({
      id: id || name,
      name,
      quantity,
      price,
      status,
      image,
    });
  }

  if (resolvedItems.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Не вдалося розпізнати позиції у кошику.' },
      { status: 400 }
    );
  }

  const hasPriceOnRequest = resolvedItems.some((item) => item.price === null);
  const hasAnyFixedPrice = resolvedItems.some(
    (item) => typeof item.price === 'number'
  );
  const fixedSum = resolvedItems.reduce(
    (acc, item) =>
      acc + (typeof item.price === 'number' ? item.price * item.quantity : 0),
    0
  );
  const totalAmount = hasAnyFixedPrice ? fixedSum : null;

  const paymentSettings = await getPaymentSettingsServer();
  const cardAvailable = isCardPaymentAvailable(paymentSettings);

  if (paymentMethod === 'card_now' && !cardAvailable) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Оплата на картку зараз тимчасово недоступна. Оберіть оплату після підтвердження або накладений платіж.',
      },
      { status: 400 }
    );
  }

  // Зберігаємо замовлення в Supabase (olenia_orders)
  let orderId = `demo-${Date.now()}`;
  let orderNumber = `OL-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;

  const supabase = createSupabaseAdminClient();
  if (supabase) {
    const { data: insertedOrder, error: insertError } = await supabase
      .from('olenia_orders')
      .insert({
        customer_name: customerName,
        customer_contact: customerContact,
        delivery_method: deliveryMethod,
        delivery_address: deliveryAddress,
        comment,
        payment_method: paymentMethod,
        payment_status: 'pending',
        order_status: 'new',
        items: resolvedItems,
        total_amount: totalAmount,
        has_price_on_request: hasPriceOnRequest,
      })
      .select('id, order_number')
      .single();

    if (insertError || !insertedOrder) {
      console.error(
        '[OLENIA /api/order INSERT ERROR]',
        insertError?.message ?? 'No row returned'
      );
      return NextResponse.json(
        {
          ok: false,
          error: `Не вдалося зберегти замовлення в базі даних: ${
            insertError?.message ?? 'невідома помилка'
          }`,
        },
        { status: 500 }
      );
    }

    orderId = String(insertedOrder.id);
    orderNumber = String(insertedOrder.order_number);
  }

  // Формуємо HTML-повідомлення для Telegram
  const itemsLines = resolvedItems.map((item, index) => {
    const statusLabel = item.status === 'in_stock' ? 'В наявності' : 'Під замовлення';
    const priceLabel =
      typeof item.price === 'number'
        ? `${(item.price * item.quantity).toLocaleString('uk-UA')} грн`
        : 'Ціна за запитом';
    return `${index + 1}. <b>${escapeHtml(item.name)}</b> × ${item.quantity} — ${escapeHtml(
      priceLabel
    )} <i>(${escapeHtml(statusLabel)})</i>`;
  });

  const totalLine =
    totalAmount !== null
      ? hasPriceOnRequest
        ? `${totalAmount.toLocaleString('uk-UA')} грн + позиції за запитом`
        : `${totalAmount.toLocaleString('uk-UA')} грн`
      : 'Ціна за запитом (потрібне узгодження з майстринею)';

  const rawTelegramHtml = [
    `<b>🛍 Нове замовлення #${escapeHtml(orderNumber)} — OLENIA</b>`,
    '',
    `<b>Оплата:</b> ${escapeHtml(PAYMENT_METHOD_LABELS[paymentMethod])}`,
    `<b>Покупець:</b> ${escapeHtml(customerName)}`,
    `<b>Контакт:</b> ${escapeHtml(customerContact)}`,
    `<b>Доставка:</b> ${escapeHtml(deliveryMethod)}`,
    `<b>Місто та відділення:</b> ${escapeHtml(deliveryAddress)}`,
    comment ? `<b>Коментар:</b> ${escapeHtml(comment)}` : null,
    '',
    '<b>Склад замовлення:</b>',
    ...itemsLines,
    '',
    `<b>Підсумок:</b> ${escapeHtml(totalLine)}`,
    `<i>Оформлено (Київ): ${escapeHtml(formatKyivTimestamp())}</i>`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const safeTelegramHtml = normalizeTelegramMessageHtml(rawTelegramHtml);

  const claimToken = signOrderClaimToken(orderId, orderNumber);
  const paymentDetails =
    paymentMethod === 'card_now'
      ? getPublicPaymentDetailsFromSettings(paymentSettings)
      : null;

  const token = normalizeTelegramToken(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = normalizeTelegramChatId(process.env.TELEGRAM_CHAT_ID);

  if (!token || !chatId) {
    return NextResponse.json(
      {
        ok: true,
        mode: 'demo' as const,
        previewMessage: safeTelegramHtml,
        order: {
          id: orderId,
          orderNumber,
          totalAmount,
          hasPriceOnRequest,
          paymentMethod,
        },
        claimToken,
        paymentDetails,
      },
      { status: 200 }
    );
  }

  try {
    const tgResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: safeTelegramHtml,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        cache: 'no-store',
      }
    );

    const tgPayload = (await tgResponse.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!tgResponse.ok || !tgPayload?.ok) {
      const description =
        tgPayload?.description?.trim() ||
        `HTTP ${tgResponse.status} від Telegram API`;
      console.error('[OLENIA /api/order TELEGRAM ERROR]', description);
      return NextResponse.json(
        {
          ok: false,
          mode: 'error' as const,
          telegramError: description,
          error: `Не вдалося надіслати замовлення у Telegram: ${description}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        mode: 'telegram' as const,
        order: {
          id: orderId,
          orderNumber,
          totalAmount,
          hasPriceOnRequest,
          paymentMethod,
        },
        claimToken,
        paymentDetails,
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Мережева помилка з’єднання з Telegram';
    console.error('[OLENIA /api/order TELEGRAM FETCH ERROR]', message);
    return NextResponse.json(
      {
        ok: false,
        mode: 'error' as const,
        telegramError: message,
        error: `Не вдалося надіслати замовлення у Telegram: ${message}`,
      },
      { status: 502 }
    );
  }
}
