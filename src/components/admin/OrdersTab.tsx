'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  Phone,
  RefreshCw,
  Send,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  getDeliveryMethodLabel,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type AdminOrderRecord,
  type OrderStatus,
  type PaymentStatus,
} from '@/lib/order-types';

interface OrdersTabProps {
  orders: AdminOrderRecord[];
  loading: boolean;
  serviceKeyConfigured: boolean;
  onOrderUpdated: (updated: AdminOrderRecord) => void;
  onOrderDeleted: (deletedId: string) => void;
  onRefresh: () => void;
}

const ORDER_STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  new: 'bg-[#424D35] text-[#FCFBF8]',
  processing: 'bg-[#A67B51]/25 text-[#5C4329] border border-[#A67B51]/45',
  shipped: 'bg-[#2F3727]/12 text-[#2F3727] border border-[#424D35]/30',
  completed: 'bg-[#424D35]/15 text-[#2F3727] border border-[#424D35]/35',
  cancelled: 'bg-[#9E4747]/12 text-[#7B2828] border border-[#9E4747]/30',
};

const FILTER_OPTIONS: Array<{ id: 'all' | OrderStatus; label: string }> = [
  { id: 'all', label: 'Усі' },
  { id: 'new', label: 'Нові' },
  { id: 'processing', label: 'В роботі' },
  { id: 'shipped', label: 'Відправлено' },
  { id: 'completed', label: 'Виконано' },
  { id: 'cancelled', label: 'Скасовано' },
];

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Europe/Kyiv',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getClickableContact(raw: string): {
  href: string | null;
  kind: 'telegram' | 'phone' | 'text';
} {
  const trimmed = raw.trim();
  if (!trimmed) return { href: null, kind: 'text' };

  const tgMatch = trimmed.match(/^@([A-Za-z0-9_]{3,})$/) ||
    trimmed.match(/^(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]{3,})/i);
  if (tgMatch?.[1]) {
    return {
      href: `https://t.me/${tgMatch[1]}`,
      kind: 'telegram',
    };
  }

  const phoneDigits = trimmed.replace(/[^\d+]/g, '');
  if (phoneDigits.replace(/\D/g, '').length >= 9) {
    return {
      href: `tel:${phoneDigits}`,
      kind: 'phone',
    };
  }

  return { href: null, kind: 'text' };
}

export function OrdersTab({
  orders,
  loading,
  serviceKeyConfigured,
  onOrderUpdated,
  onOrderDeleted,
  onRefresh,
}: OrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [orderPendingDelete, setOrderPendingDelete] =
    useState<AdminOrderRecord | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((order) => order.orderStatus === statusFilter);
  }, [orders, statusFilter]);

  const handleStatusChange = async (
    order: AdminOrderRecord,
    patch: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    setActionError(null);
    setUpdatingOrderId(order.id);
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: order.id,
          ...patch,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: AdminOrderRecord;
      } | null;

      if (!response.ok || !data?.ok || !data.order) {
        setActionError(
          data?.error ?? 'Не вдалося оновити статус замовлення.'
        );
        return;
      }

      onOrderUpdated(data.order);
    } catch {
      setActionError('Мережева помилка при оновленні замовлення.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const openDeleteConfirm = (order: AdminOrderRecord) => {
    setOrderPendingDelete(order);
    deleteDialogRef.current?.showModal();
  };

  const closeDeleteConfirm = () => {
    deleteDialogRef.current?.close();
    setOrderPendingDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!orderPendingDelete) return;
    const targetId = orderPendingDelete.id;
    setActionError(null);
    setDeletingOrderId(targetId);
    try {
      const response = await fetch(
        `/api/admin/orders?id=${encodeURIComponent(targetId)}`,
        { method: 'DELETE' }
      );
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setActionError(data?.error ?? 'Не вдалося видалити замовлення.');
        closeDeleteConfirm();
        return;
      }

      onOrderDeleted(targetId);
      closeDeleteConfirm();
    } catch {
      setActionError('Мережева помилка при видаленні замовлення.');
    } finally {
      setDeletingOrderId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
            Замовлення клієнтів
          </h2>
          <p className="text-xs sm:text-sm text-[#5A514A] mt-0.5">
            Усі заявки з кошика, статуси оплати та контакти для відправки.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#A67B51]/60 bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#2A2623] hover:border-[#424D35] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Оновити</span>
        </button>
      </div>

      {/* Фільтри за статусом замовлення */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTER_OPTIONS.map((option) => {
          const active = statusFilter === option.id;
          const count =
            option.id === 'all'
              ? orders.length
              : orders.filter((o) => o.orderStatus === option.id).length;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setStatusFilter(option.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                active
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'bg-[#FCFBF8] border border-[#A67B51]/45 text-[#4A423C] hover:border-[#424D35]'
              }`}
            >
              <span>{option.label}</span>
              <span
                className={`text-[11px] tabular-nums ${
                  active ? 'text-[#F6F1EA]/85' : 'text-[#7A7068]'
                }`}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-[#9E4747]/40 bg-[#9E4747]/10 px-4 py-3 text-xs sm:text-sm text-[#7B2828]"
        >
          {actionError}
        </div>
      )}

      {!serviceKeyConfigured && (
        <div className="rounded-xl border border-[#A67B51]/50 bg-[#A67B51]/12 p-4 text-xs sm:text-sm text-[#5C4329]">
          Додайте змінну{' '}
          <code className="font-mono font-semibold">SUPABASE_SERVICE_ROLE_KEY</code>{' '}
          у налаштуваннях Vercel, щоб бачити і керувати замовленнями.
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="flex items-center justify-center py-12 text-[#5A514A] gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#424D35]" />
          <span className="text-sm">Завантаження замовлень…</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#A67B51]/40 bg-[#FCFBF8] p-8 text-center space-y-2">
          <ClipboardList className="w-8 h-8 text-[#A67B51] mx-auto" strokeWidth={1.5} />
          <p className="font-serif text-xl text-[#2A2623]">
            {orders.length === 0
              ? 'Замовлень поки немає'
              : 'У цьому статусі замовлень немає'}
          </p>
          <p className="text-xs text-[#6B615A]">
            Нові заявки з кошика автоматично з’являтимуться тут та у Telegram-групі.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const contact = getClickableContact(order.customerContact);
            const isUpdating = updatingOrderId === order.id;
            const totalLabel =
              order.totalAmount !== null
                ? order.hasPriceOnRequest
                  ? `${order.totalAmount.toLocaleString('uk-UA')} грн + за запитом`
                  : `${order.totalAmount.toLocaleString('uk-UA')} грн`
                : 'Ціна за запитом';

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-4 shadow-xs"
              >
                {/* Шапка картки замовлення */}
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-xl sm:text-2xl text-[#2A2623] font-semibold">
                        #{order.orderNumber}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          ORDER_STATUS_BADGE_CLASS[order.orderStatus]
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.orderStatus]}
                      </span>
                      {order.paymentStatus === 'paid_claimed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#A67B51] text-[#FCFBF8] text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Клієнт натиснув «Оплатив»
                        </span>
                      )}
                      {order.paymentStatus === 'paid' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#424D35]/15 text-[#2F3727] border border-[#424D35]/35 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Оплачено
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B615A] mt-1">
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-serif text-lg sm:text-xl text-[#2A2623] font-semibold">
                      {totalLabel}
                    </p>
                    <p className="text-xs text-[#5A514A]">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </p>
                  </div>
                </div>

                {/* Клієнт та доставка */}
                <div className="rounded-xl bg-[#F6F1EA] border border-[#A67B51]/30 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B615A]">
                      Покупець
                    </p>
                    <p className="font-medium text-[#2A2623]">
                      {order.customerName}
                    </p>
                    {contact.href ? (
                      <a
                        href={contact.href}
                        target={contact.kind === 'telegram' ? '_blank' : undefined}
                        rel={
                          contact.kind === 'telegram'
                            ? 'noopener noreferrer'
                            : undefined
                        }
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#424D35] underline underline-offset-4 hover:text-[#2F3727]"
                      >
                        {contact.kind === 'telegram' ? (
                          <Send className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{order.customerContact}</span>
                      </a>
                    ) : (
                      <p className="text-xs sm:text-sm text-[#4A423C] select-all">
                        {order.customerContact}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B615A]">
                      Доставка
                    </p>
                    <p className="inline-flex items-center gap-1.5 font-medium text-[#2A2623]">
                      <Truck className="w-3.5 h-3.5 text-[#424D35]" />
                      <span>{getDeliveryMethodLabel(order.deliveryMethod)}</span>
                    </p>
                    <p className="text-xs sm:text-sm text-[#4A423C]">
                      {order.deliveryAddress}
                    </p>
                  </div>

                  {order.comment && (
                    <div className="sm:col-span-2 pt-2 border-t border-[#A67B51]/25">
                      <p className="text-xs text-[#4A423C]">
                        <span className="font-medium text-[#2A2623]">
                          Коментар:{' '}
                        </span>
                        {order.comment}
                      </p>
                    </div>
                  )}
                </div>

                {/* Список товарів */}
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B615A]">
                    Позиції ({order.items.length})
                  </p>
                  <ul className="divide-y divide-[#A67B51]/20 rounded-xl border border-[#A67B51]/25 bg-[#FCFBF8]">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${order.id}-item-${idx}`}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-[#2A2623]">
                            {item.name}
                          </span>
                          <span className="text-[#6B615A]">
                            {' '}
                            × {item.quantity}
                          </span>
                        </div>
                        <span className="shrink-0 font-medium text-[#4A423C] tabular-nums">
                          {item.price !== null
                            ? `${(item.price * item.quantity).toLocaleString(
                                'uk-UA'
                              )} грн`
                            : 'За запитом'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Керування статусами та видалення */}
                <div className="pt-2 border-t border-[#A67B51]/25 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div className="space-y-1">
                    <label
                      htmlFor={`order-status-${order.id}`}
                      className="block text-[11px] uppercase tracking-[0.12em] text-[#5A514A] font-medium"
                    >
                      Статус замовлення
                    </label>
                    <select
                      id={`order-status-${order.id}`}
                      value={order.orderStatus}
                      disabled={isUpdating}
                      onChange={(e) =>
                        void handleStatusChange(order, {
                          orderStatus: e.target.value as OrderStatus,
                        })
                      }
                      className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA] px-3 py-2.5 text-sm text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[44px] cursor-pointer"
                    >
                      {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`payment-status-${order.id}`}
                      className="block text-[11px] uppercase tracking-[0.12em] text-[#5A514A] font-medium"
                    >
                      Статус оплати
                    </label>
                    <select
                      id={`payment-status-${order.id}`}
                      value={order.paymentStatus}
                      disabled={isUpdating}
                      onChange={(e) =>
                        void handleStatusChange(order, {
                          paymentStatus: e.target.value as PaymentStatus,
                        })
                      }
                      className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA] px-3 py-2.5 text-sm text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[44px] cursor-pointer"
                    >
                      {Object.entries(PAYMENT_STATUS_LABELS).map(
                        ([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isUpdating && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#424D35]" />
                    )}
                    <button
                      type="button"
                      onClick={() => openDeleteConfirm(order)}
                      disabled={deletingOrderId === order.id}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#9E4747]/35 bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#8C3333] hover:bg-[#9E4747]/10 transition-colors cursor-pointer min-h-[44px]"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Видалити</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Модальне підтвердження видалення */}
      <dialog
        ref={deleteDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeDeleteConfirm();
        }}
        onClick={(e) => {
          if (e.target === deleteDialogRef.current) closeDeleteConfirm();
        }}
        className="m-auto p-0 rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] text-[#2A2623] w-[min(92vw,420px)] shadow-2xl backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs"
      >
        {orderPendingDelete && (
          <div className="p-5 sm:p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#2A2623]">
              Видалити замовлення #{orderPendingDelete.orderNumber}?
            </h3>
            <p className="text-sm text-[#4A423C] leading-relaxed">
              Запис буде видалено без можливості відновлення. Це зручно для
              тестових або помилкових заявок.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={closeDeleteConfirm}
                className="flex-1 py-3 px-4 rounded-full border border-[#A67B51] text-sm font-medium text-[#2A2623] hover:bg-[#F6F1EA] cursor-pointer min-h-[46px]"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={Boolean(deletingOrderId)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#8C3333] text-[#FCFBF8] text-sm font-medium hover:bg-[#712626] disabled:opacity-60 cursor-pointer min-h-[46px]"
              >
                {deletingOrderId && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>Так, видалити</span>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
