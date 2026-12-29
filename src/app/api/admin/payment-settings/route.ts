import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import {
  formatCardNumber,
  isValidCardNumber,
  normalizeCardDigits,
  type PaymentSettings,
} from '@/lib/order-types';
import {
  getPaymentSettingsServer,
  mapRowToPaymentSettings,
  type SupabasePaymentSettingsRow,
} from '@/lib/payment-settings';
import {
  createSupabaseAdminClient,
  getSupabaseAdminConfig,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const EMPTY_SETTINGS: PaymentSettings = {
  isCardPaymentEnabled: true,
  recipientName: '',
  privatCard: '',
  privatEnabled: true,
  monoCard: '',
  monoEnabled: true,
  paymentNote:
    'У коментарі до переказу нічого не пишіть. Після оплати надішліть, будь ласка, скріншот квитанції Наталії у Telegram.',
};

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
          'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ у налаштуваннях Vercel.',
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
        settings: EMPTY_SETTINGS,
      },
      { status: 200 }
    );
  }

  const settings = await getPaymentSettingsServer();
  return NextResponse.json(
    {
      ok: true,
      serviceKeyConfigured: true,
      settings: settings ?? EMPTY_SETTINGS,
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
      {
        ok: false,
        serviceKeyMissing: true,
        error: 'Не налаштовано SUPABASE_SERVICE_ROLE_KEY.',
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат даних.' },
      { status: 400 }
    );
  }

  const isCardPaymentEnabled = Boolean(body.isCardPaymentEnabled);
  const recipientName =
    typeof body.recipientName === 'string' ? body.recipientName.trim().slice(0, 120) : '';
  const privatEnabled = Boolean(body.privatEnabled);
  const privatCardRaw =
    typeof body.privatCard === 'string' ? body.privatCard.trim() : '';
  const monoEnabled = Boolean(body.monoEnabled);
  const monoCardRaw =
    typeof body.monoCard === 'string' ? body.monoCard.trim() : '';
  const paymentNote =
    typeof body.paymentNote === 'string' ? body.paymentNote.trim().slice(0, 600) : '';

  if (isCardPaymentEnabled && recipientName.length < 3) {
    return NextResponse.json(
      { ok: false, error: 'Вкажіть ПІБ отримувача платежу.' },
      { status: 400 }
    );
  }

  const privatDigits = normalizeCardDigits(privatCardRaw);
  const monoDigits = normalizeCardDigits(monoCardRaw);

  if (privatDigits.length > 0 && !isValidCardNumber(privatCardRaw)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Номер картки ПриватБанку має містити 16 цифр.',
      },
      { status: 400 }
    );
  }

  if (monoDigits.length > 0 && !isValidCardNumber(monoCardRaw)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Номер картки Монобанку має містити 16 цифр.',
      },
      { status: 400 }
    );
  }

  if (isCardPaymentEnabled) {
    if (privatEnabled && !isValidCardNumber(privatCardRaw)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Для активної картки ПриватБанку вкажіть коректний 16-значний номер.',
        },
        { status: 400 }
      );
    }
    if (monoEnabled && !isValidCardNumber(monoCardRaw)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Для активної картки Монобанку вкажіть коректний 16-значний номер.',
        },
        { status: 400 }
      );
    }
  }

  const formattedPrivat = formatCardNumber(privatDigits);
  const formattedMono = formatCardNumber(monoDigits);

  const { data, error } = await adminClient
    .from('olenia_payment_settings')
    .upsert(
      {
        id: 1,
        is_card_payment_enabled: isCardPaymentEnabled,
        recipient_name: recipientName,
        privat_card: formattedPrivat,
        privat_enabled: privatEnabled,
        mono_card: formattedMono,
        mono_enabled: monoEnabled,
        payment_note: paymentNote,
      },
      { onConflict: 'id' }
    )
    .select(
      'id, is_card_payment_enabled, recipient_name, privat_card, privat_enabled, mono_card, mono_enabled, payment_note, updated_at'
    )
    .single();

  if (error || !data) {
    console.error('[OLENIA /api/admin/payment-settings PATCH]', error?.message ?? 'No row');
    return NextResponse.json(
      {
        ok: false,
        error: `Не вдалося зберегти реквізити: ${error?.message ?? 'помилка бази даних'}`,
      },
      { status: 500 }
    );
  }

  revalidatePath('/');

  return NextResponse.json(
    {
      ok: true,
      settings: mapRowToPaymentSettings(data as SupabasePaymentSettingsRow),
    },
    { status: 200 }
  );
}
