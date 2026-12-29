import { createSupabaseAdminClient } from '@/lib/supabase-server';
import {
  formatCardNumber,
  isValidCardNumber,
  type PaymentSettings,
  type PublicCardInfo,
  type PublicCardPaymentDetails,
} from '@/lib/order-types';

export interface SupabasePaymentSettingsRow {
  id: number;
  is_card_payment_enabled: boolean;
  recipient_name: string;
  privat_card: string;
  privat_enabled: boolean;
  mono_card: string;
  mono_enabled: boolean;
  payment_note: string;
  updated_at?: string;
}

export function mapRowToPaymentSettings(
  row: SupabasePaymentSettingsRow
): PaymentSettings {
  return {
    isCardPaymentEnabled: Boolean(row.is_card_payment_enabled),
    recipientName: (row.recipient_name || '').trim(),
    privatCard: formatCardNumber(row.privat_card || ''),
    privatEnabled: Boolean(row.privat_enabled),
    monoCard: formatCardNumber(row.mono_card || ''),
    monoEnabled: Boolean(row.mono_enabled),
    paymentNote: (row.payment_note || '').trim(),
    updatedAt: row.updated_at,
  };
}

export function isCardPaymentAvailable(
  settings: PaymentSettings | null
): boolean {
  if (!settings || !settings.isCardPaymentEnabled) {
    return false;
  }

  const hasValidPrivat =
    settings.privatEnabled && isValidCardNumber(settings.privatCard);
  const hasValidMono =
    settings.monoEnabled && isValidCardNumber(settings.monoCard);

  return hasValidPrivat || hasValidMono;
}

export function getPublicPaymentDetailsFromSettings(
  settings: PaymentSettings | null
): PublicCardPaymentDetails | null {
  if (!settings || !isCardPaymentAvailable(settings)) {
    return null;
  }

  const cards: PublicCardInfo[] = [];

  if (settings.privatEnabled && isValidCardNumber(settings.privatCard)) {
    cards.push({
      bank: 'privat',
      label: 'ПриватБанк',
      cardNumber: formatCardNumber(settings.privatCard),
    });
  }

  if (settings.monoEnabled && isValidCardNumber(settings.monoCard)) {
    cards.push({
      bank: 'mono',
      label: 'Монобанк',
      cardNumber: formatCardNumber(settings.monoCard),
    });
  }

  if (cards.length === 0) {
    return null;
  }

  return {
    recipientName: settings.recipientName,
    paymentNote: settings.paymentNote,
    cards,
  };
}

export async function getPaymentSettingsServer(): Promise<PaymentSettings | null> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('olenia_payment_settings')
      .select(
        'id, is_card_payment_enabled, recipient_name, privat_card, privat_enabled, mono_card, mono_enabled, payment_note, updated_at'
      )
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      if (error) {
        console.error(
          '[OLENIA] Помилка читання olenia_payment_settings:',
          error.message
        );
      }
      return null;
    }

    return mapRowToPaymentSettings(data as SupabasePaymentSettingsRow);
  } catch (err) {
    console.error('[OLENIA] Виняток читання olenia_payment_settings:', err);
    return null;
  }
}

export async function getCardPaymentAvailabilityServer(): Promise<boolean> {
  const settings = await getPaymentSettingsServer();
  return isCardPaymentAvailable(settings);
}
