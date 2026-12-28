import { NextRequest, NextResponse } from 'next/server';
import { brandConfig } from '@/config/brand';

export interface OrderItemPayload {
  id: string;
  name: string;
  quantity: number;
  status: 'in_stock' | 'made_to_order';
  price: number | null;
  color?: string;
  size?: string;
}

export interface OrderRequestPayload {
  customer: {
    name: string;
    contact: string;
    deliveryMethod: 'nova_poshta' | 'ukrposhta';
    cityAndBranch: string;
    comment?: string;
  };
  items: OrderItemPayload[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatKyivDate(date: Date): string {
  return new Intl.DateTimeFormat('uk-UA', {
    timeZone: 'Europe/Kyiv',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export async function GET() {
  const configured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()
  );
  return NextResponse.json({
    ok: true,
    service: 'olenia-order-api',
    mode: configured ? 'telegram' : 'demo',
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<OrderRequestPayload>;

    if (!body || !body.customer || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Кошик порожній або відсутні контактні дані покупця.',
        },
        { status: 400 }
      );
    }

    const name = (body.customer.name ?? '').trim();
    const contact = (body.customer.contact ?? '').trim();
    const cityAndBranch = (body.customer.cityAndBranch ?? '').trim();
    const comment = (body.customer.comment ?? '').trim();
    const deliveryMethod = body.customer.deliveryMethod;

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: 'Будь ласка, вкажіть ваше ім’я (мінімум 2 символи).' },
        { status: 400 }
      );
    }

    if (contact.length < 3) {
      return NextResponse.json(
        { ok: false, error: 'Вкажіть телефон або Telegram @username для зв’язку.' },
        { status: 400 }
      );
    }

    if (cityAndBranch.length < 3) {
      return NextResponse.json(
        { ok: false, error: 'Вкажіть місто та номер відділення або поштомату.' },
        { status: 400 }
      );
    }

    const deliveryObj = brandConfig.deliveryOptions.find(
      (opt) => opt.id === deliveryMethod
    );
    const deliveryLabel = deliveryObj ? deliveryObj.label : 'Нова Пошта';

    const sanitizedItems = body.items
      .filter((item) => item && typeof item.name === 'string' && Number(item.quantity) > 0)
      .map((item) => ({
        id: String(item.id || ''),
        name: String(item.name).trim(),
        quantity: Math.min(99, Math.max(1, Math.round(Number(item.quantity)))),
        status: item.status === 'made_to_order' ? 'made_to_order' : 'in_stock',
        price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : null,
        color: item.color ? String(item.color).trim() : '',
        size: item.size ? String(item.size).trim() : '',
      }));

    if (sanitizedItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Немає коректних товарів у замовленні.' },
        { status: 400 }
      );
    }

    const orderId = `OL-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const nowFormatted = formatKyivDate(new Date());

    let fixedTotal = 0;
    let hasPriceOnRequest = false;

    const itemLinesPlain = sanitizedItems.map((item, index) => {
      const statusText = item.status === 'in_stock' ? 'В наявності' : 'Під замовлення';
      let priceText = brandConfig.currency.priceOnRequestText;
      if (item.price !== null) {
        const lineSum = item.price * item.quantity;
        fixedTotal += lineSum;
        priceText = `${lineSum.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`;
      } else {
        hasPriceOnRequest = true;
      }
      const meta = [item.size, item.color].filter(Boolean).join(' • ');
      return `${index + 1}. ${item.name} × ${item.quantity} (${statusText}) — ${priceText}${meta ? `\n   [${meta}]` : ''}`;
    });

    const itemLinesHtml = sanitizedItems.map((item, index) => {
      const statusBadge =
        item.status === 'in_stock' ? '🟢 В наявності' : '🟡 Під замовлення';
      let priceText = brandConfig.currency.priceOnRequestText;
      if (item.price !== null) {
        const lineSum = item.price * item.quantity;
        priceText = `${lineSum.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`;
      }
      const meta = [item.size, item.color].filter(Boolean).map(escapeHtml).join(' • ');
      return `<b>${index + 1}. ${escapeHtml(item.name)}</b> × ${item.quantity}\n   ${statusBadge} • ${escapeHtml(priceText)}${meta ? `\n   <i>${meta}</i>` : ''}`;
    });

    const totalLinePlain =
      fixedTotal > 0 && hasPriceOnRequest
        ? `${fixedTotal.toLocaleString('uk-UA')} ${brandConfig.currency.symbol} + позиції за запитом`
        : fixedTotal > 0
          ? `${fixedTotal.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`
          : 'Узгоджується з майстринею';

    const previewMessage = [
      `🌸 Нове замовлення OLENIA #${orderId}`,
      `🕒 ${nowFormatted}`,
      '',
      `👤 Ім’я: ${name}`,
      `📱 Контакт: ${contact}`,
      `📦 Доставка: ${deliveryLabel}`,
      `📍 Відділення: ${cityAndBranch}`,
      comment ? `💬 Коментар: ${comment}` : null,
      '',
      '🧶 Обрані вироби:',
      ...itemLinesPlain,
      '',
      `✨ Попередній підсумок: ${totalLinePlain}`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const telegramHtml = [
      `🌸 <b>Нове замовлення ${escapeHtml(brandConfig.name)} #${escapeHtml(orderId)}</b>`,
      `🕒 ${escapeHtml(nowFormatted)}`,
      '',
      `👤 <b>Ім’я:</b> ${escapeHtml(name)}`,
      `📱 <b>Контакт:</b> ${escapeHtml(contact)}`,
      `📦 <b>Доставка:</b> ${escapeHtml(deliveryLabel)}`,
      `📍 <b>Адреса / відділення:</b> ${escapeHtml(cityAndBranch)}`,
      comment ? `💬 <b>Коментар:</b> ${escapeHtml(comment)}` : null,
      '',
      '🧶 <b>Обрані вироби:</b>',
      ...itemLinesHtml,
      '',
      `✨ <b>Підсумок:</b> ${escapeHtml(totalLinePlain)}`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      // Demo-режим: змінні середовища ще не задані, повертаємо сформоване повідомлення для тестування
      return NextResponse.json({
        ok: true,
        mode: 'demo',
        orderId,
        previewMessage,
      });
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          chat_id: chatId,
          text: telegramHtml,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      }
    );

    if (!telegramResponse.ok) {
      const errBody = await telegramResponse.text().catch(() => '');
      console.error('Telegram API error status:', telegramResponse.status, errBody);
      return NextResponse.json(
        {
          ok: false,
          error:
            'Не вдалося надіслати замовлення до Telegram-бота. Перевірте TELEGRAM_BOT_TOKEN та TELEGRAM_CHAT_ID або напишіть майстрині напряму.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: 'telegram',
      orderId,
      previewMessage,
    });
  } catch (error) {
    console.error('Order endpoint error:', error);
    return NextResponse.json(
      {
        ok: false,
        error: 'Сталася помилка під час обробки замовлення. Спробуйте ще раз або напишіть у Telegram.',
      },
      { status: 500 }
    );
  }
}
