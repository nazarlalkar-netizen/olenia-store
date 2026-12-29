import { buildTelegramDirectUrl } from '@/config/brand';
import type { ProductStatus } from '@/data/products';

export type DeliveryMethod = 'nova_poshta' | 'ukrposhta';
export type PaymentMethod = 'card_now' | 'after_confirm' | 'cod';
export type PaymentStatus = 'pending' | 'paid_claimed' | 'paid' | 'cancelled';
export type OrderStatus =
  | 'new'
  | 'processing'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface OrderLineItem {
  id: string;
  name: string;
  quantity: number;
  price: number | null;
  status: ProductStatus;
  image?: string | null;
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerContact: string;
  deliveryMethod: string;
  deliveryAddress: string;
  comment: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  items: OrderLineItem[];
  totalAmount: number | null;
  hasPriceOnRequest: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSettings {
  isCardPaymentEnabled: boolean;
  recipientName: string;
  privatCard: string;
  privatEnabled: boolean;
  monoCard: string;
  monoEnabled: boolean;
  paymentNote: string;
  updatedAt?: string;
}

export interface PublicCardInfo {
  bank: 'privat' | 'mono';
  label: string;
  cardNumber: string;
}

export interface PublicCardPaymentDetails {
  recipientName: string;
  paymentNote: string;
  cards: PublicCardInfo[];
}

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  nova_poshta: 'Нова Пошта',
  ukrposhta: 'Укрпошта',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card_now: 'Оплата на картку зараз',
  after_confirm: 'Оплата після підтвердження майстринею',
  cod: 'Накладений платіж',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Очікує',
  paid_claimed: 'Клієнт повідомив про оплату',
  paid: 'Оплачено',
  cancelled: 'Скасовано',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Нове',
  processing: 'В роботі',
  shipped: 'Відправлено',
  completed: 'Виконано',
  cancelled: 'Скасовано',
};

export function normalizeDeliveryMethod(raw: unknown): DeliveryMethod | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!cleaned) return null;

  if (
    cleaned === 'nova poshta' ||
    cleaned === 'novaposhta' ||
    cleaned === 'np' ||
    cleaned === 'нп' ||
    cleaned === 'нова пошта' ||
    cleaned.includes('нова') ||
    cleaned.includes('nova')
  ) {
    return 'nova_poshta';
  }

  if (
    cleaned === 'ukrposhta' ||
    cleaned === 'ukr poshta' ||
    cleaned === 'up' ||
    cleaned === 'уп' ||
    cleaned === 'укрпошта' ||
    cleaned.includes('укрпошт') ||
    cleaned.includes('ukrposht')
  ) {
    return 'ukrposhta';
  }

  return null;
}

export function getDeliveryMethodLabel(raw: string): string {
  const normalized = normalizeDeliveryMethod(raw);
  if (normalized) {
    return DELIVERY_METHOD_LABELS[normalized];
  }
  return raw.trim() || DELIVERY_METHOD_LABELS.nova_poshta;
}

export function isValidPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'card_now' || value === 'after_confirm' || value === 'cod';
}

export function isValidPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    value === 'pending' ||
    value === 'paid_claimed' ||
    value === 'paid' ||
    value === 'cancelled'
  );
}

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === 'new' ||
    value === 'processing' ||
    value === 'shipped' ||
    value === 'completed' ||
    value === 'cancelled'
  );
}

export function normalizeCardDigits(raw: string): string {
  return raw.replace(/\D+/g, '');
}

export function formatCardNumber(raw: string): string {
  const digits = normalizeCardDigits(raw);
  if (!digits) return '';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function isValidCardNumber(raw: string): boolean {
  const digits = normalizeCardDigits(raw);
  return digits.length >= 16 && digits.length <= 19;
}

export function buildTelegramPaymentReceiptUrl(
  orderNumber: string,
  totalAmount: number | null,
  hasPriceOnRequest: boolean
): string {
  const cleanOrderNumber = orderNumber.replace(/^#/, '');
  const amountPart =
    typeof totalAmount === 'number' && totalAmount > 0
      ? ` на суму ${totalAmount.toLocaleString('uk-UA')} грн`
      : '';
  const extraPart = hasPriceOnRequest
    ? ' (позиції за запитом уточню з вами)'
    : '';
  const text = `Вітаю! Оплатив(ла) замовлення #${cleanOrderNumber}${amountPart}${extraPart}, надсилаю квитанцію.`;
  return buildTelegramDirectUrl(text);
}
