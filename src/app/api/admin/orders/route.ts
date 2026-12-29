import { NextRequest, NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import {
  isValidOrderStatus,
  isValidPaymentMethod,
  isValidPaymentStatus,
  normalizeDeliveryMethod,
  type AdminOrderRecord,
  type OrderLineItem,
} from '@/lib/order-types';
import {
  createSupabaseAdminClient,
  getSupabaseAdminConfig,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

interface SupabaseOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_contact: string;
  delivery_method: string;
  delivery_address: string;
  comment: string | null;
  payment_method: string;
  payment_status: string;
  order_status: string;
  items: unknown;
  total_amount: number | null;
  has_price_on_request: boolean;
  created_at: string;
  updated_at: string;
}

function mapRowToAdminOrder(row: SupabaseOrderRow): AdminOrderRecord {
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const items: OrderLineItem[] = rawItems
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      id: typeof entry.id === 'string' ? entry.id : '',
      name: typeof entry.name === 'string' ? entry.name : 'Виріб OLENIA',
      quantity:
        typeof entry.quantity === 'number' && entry.quantity > 0
          ? Math.round(entry.quantity)
          : 1,
      price:
        typeof entry.price === 'number' && Number.isFinite(entry.price)
          ? Math.round(entry.price)
          : null,
      status: entry.status === 'made_to_order' ? 'made_to_order' : 'in_stock',
      image: typeof entry.image === 'string' ? entry.image : null,
    }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerContact: row.customer_contact,
    deliveryMethod: normalizeDeliveryMethod(row.delivery_method) ?? row.delivery_method,
    deliveryAddress: row.delivery_address,
    comment: row.comment ?? '',
    paymentMethod: isValidPaymentMethod(row.payment_method)
      ? row.payment_method
      : 'after_confirm',
    paymentStatus: isValidPaymentStatus(row.payment_status)
      ? row.payment_status
      : 'pending',
    orderStatus: isValidOrderStatus(row.order_status) ? row.order_status : 'new',
    items,
    totalAmount:
      typeof row.total_amount === 'number' ? Math.round(row.total_amount) : null,
    hasPriceOnRequest: Boolean(row.has_price_on_request),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminConfig = getSupabaseAdminConfig();
  if (adminConfig.misconfiguredPublishableKey) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyConfigured: false,
        error:
          'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ (sb_secret_... або service_role) у налаштуваннях Vercel.',
      },
      { status: 500 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        ok: true,
        serviceKeyConfigured: false,
        orders: [] as AdminOrderRecord[],
        newCount: 0,
      },
      { status: 200 }
    );
  }

  const { data, error } = await adminClient
    .from('olenia_orders')
    .select(
      'id, order_number, customer_name, customer_contact, delivery_method, delivery_address, comment, payment_method, payment_status, order_status, items, total_amount, has_price_on_request, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(250);

  if (error) {
    console.error('[OLENIA /api/admin/orders GET]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося завантажити замовлення: ${error.message}` },
      { status: 500 }
    );
  }

  const orders = ((data ?? []) as SupabaseOrderRow[]).map(mapRowToAdminOrder);
  const newCount = orders.filter((order) => order.orderStatus === 'new').length;

  return NextResponse.json(
    {
      ok: true,
      serviceKeyConfigured: true,
      orders,
      newCount,
    },
    { status: 200 }
  );
}

export async function PATCH(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminConfig = getSupabaseAdminConfig();
  if (adminConfig.misconfiguredPublishableKey) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyMissing: true,
        error:
          'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { ok: false, serviceKeyMissing: true, error: 'Не налаштовано SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат запиту.' },
      { status: 400 }
    );
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id) {
    return NextResponse.json(
      { ok: false, error: 'Не вказано ID замовлення.' },
      { status: 400 }
    );
  }

  const updateFields: Record<string, unknown> = {};

  if (body.orderStatus !== undefined) {
    if (!isValidOrderStatus(body.orderStatus)) {
      return NextResponse.json(
        { ok: false, error: 'Неприпустимий статус замовлення.' },
        { status: 400 }
      );
    }
    updateFields.order_status = body.orderStatus;
  }

  if (body.paymentStatus !== undefined) {
    if (!isValidPaymentStatus(body.paymentStatus)) {
      return NextResponse.json(
        { ok: false, error: 'Неприпустимий статус оплати.' },
        { status: 400 }
      );
    }
    updateFields.payment_status = body.paymentStatus;
  }

  if (Object.keys(updateFields).length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Не передано полів для оновлення.' },
      { status: 400 }
    );
  }

  const { data, error } = await adminClient
    .from('olenia_orders')
    .update(updateFields)
    .eq('id', id)
    .select(
      'id, order_number, customer_name, customer_contact, delivery_method, delivery_address, comment, payment_method, payment_status, order_status, items, total_amount, has_price_on_request, created_at, updated_at'
    )
    .single();

  if (error || !data) {
    console.error('[OLENIA /api/admin/orders PATCH]', error?.message ?? 'Not found');
    return NextResponse.json(
      {
        ok: false,
        error: `Не вдалося оновити замовлення: ${error?.message ?? 'не знайдено'}`,
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      order: mapRowToAdminOrder(data as SupabaseOrderRow),
    },
    { status: 200 }
  );
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminConfig = getSupabaseAdminConfig();
  if (adminConfig.misconfiguredPublishableKey) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyMissing: true,
        error:
          'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { ok: false, serviceKeyMissing: true, error: 'Не налаштовано SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 503 }
    );
  }

  let id = request.nextUrl.searchParams.get('id')?.trim() ?? '';
  if (!id) {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (typeof body.id === 'string') {
        id = body.id.trim();
      }
    } catch {
      // ignore empty body
    }
  }

  if (!id) {
    return NextResponse.json(
      { ok: false, error: 'Не вказано ID замовлення для видалення.' },
      { status: 400 }
    );
  }

  const { error } = await adminClient.from('olenia_orders').delete().eq('id', id);

  if (error) {
    console.error('[OLENIA /api/admin/orders DELETE]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося видалити замовлення: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, deletedId: id }, { status: 200 });
}
