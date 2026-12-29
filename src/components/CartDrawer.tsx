'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import {
  buildTelegramPaymentReceiptUrl,
  PAYMENT_METHOD_LABELS,
  type DeliveryMethod,
  type PaymentMethod,
  type PublicCardPaymentDetails,
} from '@/lib/order-types';
import { useCart } from './CartProvider';
import { OleniaFlower } from './OleniaFlower';

interface CartDrawerProps {
  cardPaymentAvailable?: boolean;
}

interface OrderSuccessState {
  orderId: string;
  orderNumber: string;
  totalAmount: number | null;
  hasPriceOnRequest: boolean;
  paymentMethod: PaymentMethod;
  claimToken: string;
  paymentDetails: PublicCardPaymentDetails | null;
  mode: 'telegram' | 'demo';
  previewMessage?: string;
}

function getDefaultPaymentMethod(
  cardPaymentAvailable: boolean,
  hasMadeToOrder: boolean,
  hasPriceOnRequest: boolean
): PaymentMethod {
  if (!cardPaymentAvailable || hasMadeToOrder || hasPriceOnRequest) {
    return 'after_confirm';
  }
  return 'card_now';
}

export function CartDrawer({ cardPaymentAvailable = false }: CartDrawerProps) {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    totalCount,
    fixedSubtotal,
    hasPriceOnRequest,
  } = useCart();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const headingId = useId();
  const [liveStatus, setLiveStatus] = useState('');

  // Дані форми оформлення
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
    brandConfig.deliveryOptions[0]?.id ?? 'nova_poshta'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [comment, setComment] = useState('');

  const hasMadeToOrder = useMemo(
    () => items.some((entry) => entry.product.status === 'made_to_order'),
    [items]
  );

  const recommendedDefaultPayment = useMemo(
    () =>
      getDefaultPaymentMethod(
        cardPaymentAvailable,
        hasMadeToOrder,
        hasPriceOnRequest
      ),
    [cardPaymentAvailable, hasMadeToOrder, hasPriceOnRequest]
  );

  const [manualPaymentMethod, setManualPaymentMethod] =
    useState<PaymentMethod | null>(null);

  const selectedPaymentMethod = useMemo<PaymentMethod>(() => {
    const candidate = manualPaymentMethod ?? recommendedDefaultPayment;
    if (candidate === 'card_now' && !cardPaymentAvailable) {
      return 'after_confirm';
    }
    return candidate;
  }, [manualPaymentMethod, recommendedDefaultPayment, cardPaymentAvailable]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<OrderSuccessState | null>(
    null
  );
  const [copiedCardKey, setCopiedCardKey] = useState<string | null>(null);
  const [paymentClaimed, setPaymentClaimed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isCartOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isCartOpen]);

  const handleCloseDrawer = () => {
    closeCart();
  };

  const handleCopyCard = async (bankKey: string, cardNumber: string) => {
    const digitsOnly = cardNumber.replace(/\s+/g, '');
    try {
      await navigator.clipboard.writeText(digitsOnly);
      setCopiedCardKey(bankKey);
      setLiveStatus(`Номер картки ${cardNumber} скопійовано`);
      window.setTimeout(() => {
        setCopiedCardKey((curr) => (curr === bankKey ? null : curr));
      }, 2200);
    } catch {
      setLiveStatus('Не вдалося скопіювати номер автоматично');
    }
  };

  const handlePaymentClaimedClick = () => {
    if (!orderSuccess) return;
    setPaymentClaimed(true);
    setLiveStatus('Ми повідомили майстриню, що ви оплатили замовлення');

    void fetch('/api/order/payment-claimed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        orderId: orderSuccess.orderId,
        orderNumber: orderSuccess.orderNumber,
        claimToken: orderSuccess.claimToken,
      }),
    }).catch(() => {
      // Не блокуємо перехід у Telegram
    });
  };

  const handleResetAfterSuccess = () => {
    setOrderSuccess(null);
    setPaymentClaimed(false);
    setErrorMessage(null);
    setManualPaymentMethod(null);
    closeCart();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          deliveryMethod,
          deliveryAddress: deliveryAddress.trim(),
          comment: comment.trim(),
          paymentMethod: selectedPaymentMethod,
          items: items.map((entry) => ({
            id: entry.product.id,
            name: entry.product.name,
            quantity: entry.quantity,
            price: entry.product.price,
            status: entry.product.status,
            image: entry.product.images[0] ?? null,
          })),
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        telegramError?: string;
        mode?: 'telegram' | 'demo';
        previewMessage?: string;
        claimToken?: string;
        paymentDetails?: PublicCardPaymentDetails | null;
        order?: {
          id: string;
          orderNumber: string;
          totalAmount: number | null;
          hasPriceOnRequest: boolean;
          paymentMethod: PaymentMethod;
        };
      } | null;

      if (!response.ok || !data?.ok || !data.order) {
        const detailedError =
          data?.telegramError &&
          data.error &&
          !data.error.includes(data.telegramError)
            ? `${data.error} (${data.telegramError})`
            : data?.error ||
              data?.telegramError ||
              'Не вдалося оформити замовлення. Спробуйте ще раз або напишіть у Telegram.';
        setErrorMessage(detailedError);
        return;
      }

      setOrderSuccess({
        orderId: data.order.id,
        orderNumber: data.order.orderNumber,
        totalAmount: data.order.totalAmount,
        hasPriceOnRequest: data.order.hasPriceOnRequest,
        paymentMethod: data.order.paymentMethod,
        claimToken: data.claimToken ?? '',
        paymentDetails: data.paymentDetails ?? null,
        mode: data.mode === 'demo' ? 'demo' : 'telegram',
        previewMessage: data.previewMessage,
      });
      setPaymentClaimed(false);
      setCustomerName('');
      setCustomerContact('');
      setDeliveryAddress('');
      setComment('');
      clearCart();
    } catch {
      setErrorMessage(
        'Мережева помилка при відправці замовлення. Перевірте інтернет або напишіть у Telegram.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const telegramCustomMeasurementsUrl = buildTelegramDirectUrl(
    'Доброго дня! Мені потрібна річ за моїми індивідуальними замірами.'
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault();
        handleCloseDrawer();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleCloseDrawer();
      }}
      className="m-0 ml-auto p-0 max-w-none max-h-none w-full sm:w-[min(94vw,490px)] h-dvh bg-[#FCFBF8] text-[#2A2623] border-l border-[#A67B51]/35 shadow-2xl backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs"
    >
      <div className="flex flex-col h-full">
        {/* Живий статус для скрінрідерів */}
        <p role="status" aria-live="polite" className="sr-only">
          {liveStatus}
        </p>

        {/* Верхня панель кошика */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#A67B51]/30 bg-[#F6F1EA]/90">
          <div className="flex items-center gap-2.5">
            <ShoppingBag
              className="w-5 h-5 text-[#424D35]"
              strokeWidth={1.6}
            />
            <h2
              id={headingId}
              className="font-serif text-2xl tracking-wide text-[#2A2623]"
            >
              {orderSuccess ? 'Замовлення прийнято' : `Кошик (${totalCount})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Закрити кошик"
            className="w-11 h-11 inline-flex items-center justify-center rounded-full border border-[#A67B51]/35 bg-[#FCFBF8] text-[#2A2623] hover:border-[#424D35] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Основний вміст */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {orderSuccess ? (
            /* ═══ ЕКРАН ПІДТВЕРДЖЕННЯ ЗАМОВЛЕННЯ ═══ */
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#424D35]/30 bg-[#F6F1EA] p-5 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-[#424D35] text-[#FCFBF8] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" strokeWidth={1.7} />
                </div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#6D5034] font-semibold">
                  Номер замовлення #{orderSuccess.orderNumber}
                </p>
                <h3 className="font-serif text-2xl text-[#2A2623]">
                  Дякуємо за довіру до OLENIA!
                </h3>
                <p className="text-sm text-[#4A423C] leading-relaxed">
                  Замовлення успішно передано майстрині Natali. Спосіб оплати:{' '}
                  <strong className="text-[#2A2623]">
                    {PAYMENT_METHOD_LABELS[orderSuccess.paymentMethod]}
                  </strong>
                  .
                </p>

                <div className="pt-2 border-t border-[#A67B51]/25 text-sm">
                  <span className="text-[#5A514A]">Сума: </span>
                  <span className="font-semibold text-[#2A2623]">
                    {orderSuccess.totalAmount !== null
                      ? orderSuccess.hasPriceOnRequest
                        ? `${orderSuccess.totalAmount.toLocaleString('uk-UA')} ${
                            brandConfig.currency.symbol
                          } + позиції за запитом`
                        : `${orderSuccess.totalAmount.toLocaleString('uk-UA')} ${
                            brandConfig.currency.symbol
                          }`
                      : 'Ціна за запитом'}
                  </span>
                </div>
              </div>

              {/* Блок реквізитів для «Оплата на картку зараз» */}
              {orderSuccess.paymentMethod === 'card_now' &&
                orderSuccess.paymentDetails &&
                orderSuccess.paymentDetails.cards.length > 0 && (
                  <div className="rounded-2xl border border-[#A67B51]/55 bg-[#FCFBF8] p-5 space-y-4 shadow-xs">
                    <div className="flex items-start gap-2.5">
                      <CreditCard
                        className="w-5 h-5 text-[#424D35] mt-0.5 shrink-0"
                        strokeWidth={1.6}
                      />
                      <div>
                        <h4 className="font-serif text-xl text-[#2A2623]">
                          Реквізити для оплати на картку
                        </h4>
                        <p className="text-xs text-[#5A514A] mt-0.5">
                          Отримувач:{' '}
                          <span className="font-medium text-[#2A2623]">
                            {orderSuccess.paymentDetails.recipientName}
                          </span>
                        </p>
                      </div>
                    </div>

                    {orderSuccess.hasPriceOnRequest && (
                      <p className="rounded-xl bg-[#A67B51]/12 border border-[#A67B51]/35 px-3.5 py-2.5 text-xs text-[#5C4329] leading-relaxed">
                        Для позицій зі статусом «Ціна за запитом» точну фінальну
                        суму майстриня додатково узгодить з вами в чаті Telegram.
                      </p>
                    )}

                    <div className="space-y-3">
                      {orderSuccess.paymentDetails.cards.map((card) => {
                        const isCopied = copiedCardKey === card.bank;
                        return (
                          <div
                            key={card.bank}
                            className="rounded-xl border border-[#A67B51]/40 bg-[#F6F1EA] p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs uppercase tracking-[0.16em] font-semibold text-[#424D35]">
                                {card.label}
                              </span>
                              <span className="text-[11px] text-[#6B615A]">
                                Натисніть, щоб скопіювати
                              </span>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <span className="font-mono text-base sm:text-lg font-semibold tracking-wider text-[#2A2623] tabular-nums select-all">
                                {card.cardNumber}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyCard(
                                    card.bank,
                                    card.cardNumber
                                  )
                                }
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[#424D35] bg-[#FCFBF8] text-xs font-medium text-[#2F3727] hover:bg-[#424D35] hover:text-[#FCFBF8] transition-colors cursor-pointer min-h-[40px] shrink-0"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Скопійовано!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Скопіювати номер</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {orderSuccess.paymentDetails.paymentNote && (
                      <div className="rounded-xl bg-[#2F3727]/6 border border-[#424D35]/20 px-3.5 py-3 text-xs text-[#3C352F] leading-relaxed">
                        {orderSuccess.paymentDetails.paymentNote}
                      </div>
                    )}

                    <div className="pt-1 space-y-2.5">
                      <a
                        href={buildTelegramPaymentReceiptUrl(
                          orderSuccess.orderNumber,
                          orderSuccess.totalAmount,
                          orderSuccess.hasPriceOnRequest
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handlePaymentClaimedClick}
                        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium hover:bg-[#2F3727] transition-colors min-h-[48px] text-center"
                      >
                        <Send className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                        <span>Я оплатив(ла) — надіслати квитанцію</span>
                      </a>

                      {paymentClaimed && (
                        <p className="text-center text-xs text-[#424D35] font-medium">
                          ✓ Ми передали майстрині сповіщення про вашу оплату.
                        </p>
                      )}
                    </div>
                  </div>
                )}

              {orderSuccess.mode === 'demo' &&
                orderSuccess.previewMessage && (
                  <details className="rounded-xl border border-[#A67B51]/35 bg-[#F6F1EA] p-3.5 text-xs text-[#4A423C]">
                    <summary className="font-medium text-[#2A2623] cursor-pointer">
                      Демо-прев’ю повідомлення для Telegram (змінні ще не задано)
                    </summary>
                    <pre className="mt-2.5 whitespace-pre-wrap font-sans leading-relaxed text-[11px] bg-[#FCFBF8] p-3 rounded-lg border border-[#A67B51]/25">
                      {orderSuccess.previewMessage.replace(/<[^>]+>/g, '')}
                    </pre>
                  </details>
                )}

              <button
                type="button"
                onClick={handleResetAfterSuccess}
                className="w-full py-3.5 px-5 rounded-full border border-[#A67B51] text-[#2A2623] text-sm font-medium hover:bg-[#F6F1EA] transition-colors cursor-pointer min-h-[48px]"
              >
                Повернутися до каталогу
              </button>
            </div>
          ) : items.length === 0 ? (
            /* ═══ ПОРОЖНІЙ КОШИК ═══ */
            <div className="py-16 px-4 text-center space-y-4">
              <OleniaFlower className="w-14 h-12 mx-auto text-[#A67B51]" />
              <h3 className="font-serif text-2xl text-[#2A2623]">
                Ваш кошик поки порожній
              </h3>
              <p className="text-sm text-[#5A514A] max-w-xs mx-auto leading-relaxed">
                Оберіть авторські вироби макраме, затишний в’язаний кардиган або
                аксесуар ручної роботи.
              </p>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="mt-2 inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium hover:bg-[#2F3727] transition-colors cursor-pointer min-h-[48px]"
              >
                Переглянути вироби
              </button>
            </div>
          ) : (
            /* ═══ СПИСОК ТОВАРІВ ТА ФОРМА ОФОРМЛЕННЯ ═══ */
            <div className="space-y-6">
              {/* Додані товари */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3.5 p-3 rounded-xl border border-[#A67B51]/35 bg-[#F6F1EA]/70"
                  >
                    <div className="w-16 aspect-[4/5] rounded-lg overflow-hidden bg-[#EDE5D9] shrink-0">
                      <img
                        src={
                          product.images[0] || '/images/products/tunic-black-emerald-gold-1.jpg'
                        }
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-base leading-snug text-[#2A2623] line-clamp-2">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(product.id)}
                            aria-label={`Видалити ${product.name} з кошика`}
                            className="p-1.5 -mr-1 text-[#7A7068] hover:text-[#8C3333] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] uppercase tracking-[0.12em] font-semibold px-2 py-0.5 rounded-full ${
                              product.status === 'in_stock'
                                ? 'bg-[#424D35] text-[#FCFBF8]'
                                : 'bg-[#A67B51]/25 text-[#5C4329]'
                            }`}
                          >
                            {product.status === 'in_stock'
                              ? 'В наявності'
                              : 'Під замовлення'}
                          </span>
                          <span className="text-xs font-medium text-[#2A2623]">
                            {product.price !== null
                              ? `${(product.price * quantity).toLocaleString(
                                  'uk-UA'
                                )} ${brandConfig.currency.symbol}`
                              : 'Ціна за запитом'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity - 1)
                          }
                          aria-label="Зменшити кількість"
                          className="w-9 h-9 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] flex items-center justify-center text-[#2A2623] hover:border-[#424D35] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-medium tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity + 1)
                          }
                          aria-label="Збільшити кількість"
                          className="w-9 h-9 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] flex items-center justify-center text-[#2A2623] hover:border-[#424D35] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Підсумок кошика */}
              <div className="rounded-xl border border-[#A67B51]/40 bg-[#F6F1EA] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5A514A]">Разом до сплати:</span>
                  <span className="font-serif text-xl text-[#2A2623] font-semibold">
                    {fixedSubtotal > 0
                      ? hasPriceOnRequest
                        ? `${fixedSubtotal.toLocaleString('uk-UA')} ${
                            brandConfig.currency.symbol
                          } + позиції за запитом`
                        : `${fixedSubtotal.toLocaleString('uk-UA')} ${
                            brandConfig.currency.symbol
                          }`
                      : 'Ціна за запитом'}
                  </span>
                </div>
                {hasPriceOnRequest && (
                  <p className="text-[11px] text-[#6B615A] leading-relaxed">
                    У кошику є вироби з індивідуальною вартістю — Natali
                    уточнить точну ціну після оформлення.
                  </p>
                )}
              </div>

              {/* Форма оформлення замовлення */}
              <form
                onSubmit={(e) => void handleSubmitOrder(e)}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="cart-customer-name"
                    className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
                  >
                    Ваше ім’я *
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Наприклад, Оксана"
                    className="w-full rounded-xl border border-[#A67B51]/50 bg-[#FCFBF8] px-4 py-3 text-base text-[#2A2623] placeholder:text-[#92887F] focus:outline-none focus:border-[#424D35] min-h-[48px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cart-customer-contact"
                    className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
                  >
                    Телефон або Telegram @username *
                  </label>
                  <input
                    id="cart-customer-contact"
                    type="text"
                    required
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    placeholder="+380... або @username"
                    className="w-full rounded-xl border border-[#A67B51]/50 bg-[#FCFBF8] px-4 py-3 text-base text-[#2A2623] placeholder:text-[#92887F] focus:outline-none focus:border-[#424D35] min-h-[48px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium">
                    Спосіб доставки
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {brandConfig.deliveryOptions.map((option) => {
                      const active = deliveryMethod === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setDeliveryMethod(option.id)}
                          className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer min-h-[48px] flex items-center justify-center gap-2 ${
                            active
                              ? 'border-[#424D35] bg-[#424D35] text-[#FCFBF8]'
                              : 'border-[#A67B51]/45 bg-[#FCFBF8] text-[#2A2623] hover:border-[#424D35]'
                          }`}
                        >
                          <Truck className="w-4 h-4 shrink-0" />
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cart-delivery-address"
                    className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
                  >
                    Місто та номер відділення *
                  </label>
                  <input
                    id="cart-delivery-address"
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={
                      brandConfig.deliveryOptions.find(
                        (option) => option.id === deliveryMethod
                      )?.placeholder ?? 'Наприклад, Київ, Нова Пошта №12'
                    }
                    className="w-full rounded-xl border border-[#A67B51]/50 bg-[#FCFBF8] px-4 py-3 text-base text-[#2A2623] placeholder:text-[#92887F] focus:outline-none focus:border-[#424D35] min-h-[48px]"
                  />
                </div>

                {/* Вибір способу оплати */}
                <fieldset className="space-y-2.5">
                  <legend className="text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium">
                    Спосіб оплати
                  </legend>

                  <div className="space-y-2">
                    {/* 1. Оплата на картку зараз */}
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                        !cardPaymentAvailable
                          ? 'opacity-55 cursor-not-allowed border-[#A67B51]/30 bg-[#F6F1EA]/40'
                          : selectedPaymentMethod === 'card_now'
                          ? 'border-[#424D35] bg-[#424D35]/8 cursor-pointer'
                          : 'border-[#A67B51]/45 bg-[#FCFBF8] hover:border-[#424D35] cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card_now"
                        disabled={!cardPaymentAvailable}
                        checked={selectedPaymentMethod === 'card_now'}
                        onChange={() => setManualPaymentMethod('card_now')}
                        className="mt-1 accent-[#424D35]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-[#424D35] shrink-0" />
                          <span className="text-sm font-medium text-[#2A2623]">
                            Оплата на картку зараз
                          </span>
                        </div>
                        <p className="text-xs text-[#5A514A] mt-0.5 leading-relaxed">
                          {!cardPaymentAvailable
                            ? 'Тимчасово недоступно — оберіть оплату після підтвердження або при отриманні.'
                            : hasPriceOnRequest
                            ? 'Точну суму для позицій за запитом майстриня уточнить у чаті.'
                            : 'Реквізити ПриватБанку та Монобанку з’являться одразу після підтвердження замовлення.'}
                        </p>
                      </div>
                    </label>

                    {/* 2. Оплата після підтвердження майстринею */}
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selectedPaymentMethod === 'after_confirm'
                          ? 'border-[#424D35] bg-[#424D35]/8'
                          : 'border-[#A67B51]/45 bg-[#FCFBF8] hover:border-[#424D35]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="after_confirm"
                        checked={selectedPaymentMethod === 'after_confirm'}
                        onChange={() => setManualPaymentMethod('after_confirm')}
                        className="mt-1 accent-[#424D35]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#6D5034] shrink-0" />
                          <span className="text-sm font-medium text-[#2A2623]">
                            Оплата після підтвердження майстринею
                          </span>
                        </div>
                        <p className="text-xs text-[#5A514A] mt-0.5 leading-relaxed">
                          Natali зв’яжеться з вами у Telegram, узгодить деталі чи
                          заміри й надішле реквізити.
                        </p>
                      </div>
                    </label>

                    {/* 3. Накладений платіж */}
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selectedPaymentMethod === 'cod'
                          ? 'border-[#424D35] bg-[#424D35]/8'
                          : 'border-[#A67B51]/45 bg-[#FCFBF8] hover:border-[#424D35]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={selectedPaymentMethod === 'cod'}
                        onChange={() => setManualPaymentMethod('cod')}
                        className="mt-1 accent-[#424D35]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-[#424D35] shrink-0" />
                          <span className="text-sm font-medium text-[#2A2623]">
                            Накладений платіж
                          </span>
                        </div>
                        <p className="text-xs text-[#5A514A] mt-0.5 leading-relaxed">
                          Оплата при отриманні у відділенні Нової Пошти чи
                          Укрпошти.
                        </p>
                      </div>
                    </label>
                  </div>
                </fieldset>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cart-comment"
                    className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
                  >
                    Коментар до замовлення (необов’язково)
                  </label>
                  <textarea
                    id="cart-comment"
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Бажаний відтінок, зріст або уточнення…"
                    className="w-full rounded-xl border border-[#A67B51]/50 bg-[#FCFBF8] px-4 py-2.5 text-base text-[#2A2623] placeholder:text-[#92887F] focus:outline-none focus:border-[#424D35] resize-none"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#9E4747]/40 bg-[#9E4747]/10 px-4 py-3 text-xs sm:text-sm text-[#7B2828] leading-relaxed"
                  >
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm sm:text-base font-medium hover:bg-[#2F3727] disabled:opacity-60 transition-colors cursor-pointer min-h-[52px]"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {submitting
                      ? 'Відправляємо замовлення…'
                      : selectedPaymentMethod === 'card_now'
                      ? 'Підтвердити і перейти до оплати'
                      : 'Оформити замовлення'}
                  </span>
                </button>

                <p className="text-center text-xs text-[#5A514A] leading-relaxed pt-1">
                  Потрібна річ за вашими замірами?{' '}
                  <a
                    href={telegramCustomMeasurementsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#424D35] underline underline-offset-4 hover:text-[#2F3727] font-medium"
                  >
                    Напишіть напряму майстрині в Telegram
                  </a>
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
