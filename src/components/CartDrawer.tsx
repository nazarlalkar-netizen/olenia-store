'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import { useCart } from './CartProvider';
import { OleniaFlower } from './OleniaFlower';

interface OrderSuccessState {
  orderId: string;
  mode: 'telegram' | 'demo';
  previewMessage: string;
}

export function CartDrawer() {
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
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const errorBoxRef = useRef<HTMLDivElement | null>(null);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'nova_poshta' | 'ukrposhta'>(
    'nova_poshta'
  );
  const [cityAndBranch, setCityAndBranch] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState<OrderSuccessState | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const selectedDelivery =
    brandConfig.deliveryOptions.find((opt) => opt.id === deliveryMethod) ??
    brandConfig.deliveryOptions[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isCartOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isCartOpen]);

  const handleClose = () => {
    setErrorMsg(null);
    closeCart();
  };

  const handleResetAfterSuccess = () => {
    setSuccess(null);
    setErrorMsg(null);
    closeCart();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg('Додайте хоча б один виріб до кошика.');
      return;
    }

    if (name.trim().length < 2) {
      setErrorMsg('Будь ласка, вкажіть ваше ім’я.');
      nameInputRef.current?.focus();
      return;
    }

    if (contact.trim().length < 3) {
      setErrorMsg('Вкажіть номер телефону або Telegram @username.');
      return;
    }

    if (cityAndBranch.trim().length < 3) {
      setErrorMsg('Вкажіть місто та номер відділення або поштомату.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            contact: contact.trim(),
            deliveryMethod,
            cityAndBranch: cityAndBranch.trim(),
            comment: comment.trim(),
          },
          items: items.map((item) => ({
            id: item.product.id,
            name: item.product.name,
            quantity: item.quantity,
            status: item.product.status,
            price: item.product.price,
            color: item.product.specs.color,
            size: item.product.specs.size,
          })),
        }),
      });

      const rawText = await response.text();
      let data: {
        ok?: boolean;
        error?: string;
        telegramError?: string;
        telegramErrorCode?: number;
        orderId?: string;
        mode?: 'telegram' | 'demo';
        previewMessage?: string;
      } | null = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!response.ok || !data?.ok || !data.orderId || !data.mode || !data.previewMessage) {
        const reason = data?.telegramError
          ? `Не вдалося надіслати в Telegram: ${data.telegramError}`
          : data?.error ||
            `Не вдалося оформити замовлення (код ${response.status}). Спробуйте ще раз або напишіть майстрині у Telegram.`;
        setErrorMsg(reason);
        window.requestAnimationFrame(() => {
          errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        return;
      }

      setSuccess({
        orderId: data.orderId,
        mode: data.mode,
        previewMessage: data.previewMessage,
      });
      clearCart();
      setComment('');
    } catch {
      setErrorMsg(
        'Помилка мережі під час відправлення замовлення. Спробуйте ще раз.'
      );
      window.requestAnimationFrame(() => {
        errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPreview = async () => {
    if (!success?.previewMessage) return;
    try {
      await navigator.clipboard.writeText(success.previewMessage);
      setCopiedPreview(true);
      window.setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // Ігноруємо обмеження буфера обміну
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleClose();
      }}
      className="m-0 ml-auto p-0 max-w-none max-h-none w-full sm:w-[min(100vw,480px)] h-dvh bg-transparent backdrop:bg-[#2A2623]/50 backdrop:backdrop-blur-xs"
    >
      <div className="flex h-full w-full flex-col bg-[#F6F1EA] text-[#2A2623] border-l border-[#A67B51]/35 shadow-2xl">
        {/* Шапка панелі кошика */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#FCFBF8] border-b border-[#A67B51]/25">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#424D35]" strokeWidth={1.6} />
            <div>
              <h2
                id="cart-drawer-title"
                className="font-serif text-2xl text-[#2A2623] leading-none"
              >
                Ваш кошик
              </h2>
              {totalCount > 0 && !success && (
                <p className="text-[11px] text-[#635A53] mt-1">
                  Обраних виробів: {totalCount}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрити кошик"
            autoFocus
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#A67B51]/35 bg-[#F6F1EA] text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Тіло кошика */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-6">
          {success ? (
            /* Екран підтвердження замовлення */
            <div className="space-y-6 py-4">
              <div className="rounded-2xl border border-[#424D35]/35 bg-[#FCFBF8] p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#424D35]/12 text-[#424D35] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#424D35] font-medium">
                  Замовлення #{success.orderId}
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
                  Дякуємо за довіру!
                </h3>
                <p className="text-sm text-[#635A53] leading-relaxed">
                  {success.mode === 'telegram'
                    ? `Замовлення миттєво надіслано майстрині ${brandConfig.authorName} у Telegram. Найближчим часом вона зв’яжеться з вами для підтвердження деталей.`
                    : `Заявка сформована у demo-режимі (змінні TELEGRAM_BOT_TOKEN та TELEGRAM_CHAT_ID ще не задані в .env).`}
                </p>
              </div>

              {success.mode === 'demo' && (
                <div className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#6D5538] font-medium">
                      Прев’ю повідомлення для Telegram-бота
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPreview}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#A67B51]/40 text-[11px] text-[#2A2623] hover:bg-[#F6F1EA] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedPreview ? 'Скопійовано' : 'Копіювати'}</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-[#2A2623]/90 bg-[#F6F1EA] rounded-xl p-3.5 border border-[#A67B51]/20 leading-relaxed">
                    {success.previewMessage}
                  </pre>
                  <p className="text-[11px] text-[#635A53] leading-relaxed">
                    Щоб увімкнути реальну відправку в бот, додайте{' '}
                    <code className="px-1 py-0.5 bg-[#F6F1EA] rounded">
                      TELEGRAM_BOT_TOKEN
                    </code>{' '}
                    та{' '}
                    <code className="px-1 py-0.5 bg-[#F6F1EA] rounded">
                      TELEGRAM_CHAT_ID
                    </code>{' '}
                    у змінні середовища.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <a
                  href={buildTelegramDirectUrl(success.previewMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#2A2623] transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Надіслати це замовлення в Telegram вручну</span>
                </a>
                <button
                  type="button"
                  onClick={handleResetAfterSuccess}
                  className="w-full py-3.5 px-5 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-xs uppercase tracking-[0.14em] text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer"
                >
                  Повернутися до вітрини
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            /* Порожній кошик */
            <div className="flex flex-col items-center justify-center text-center py-14 space-y-5">
              <div className="w-20 h-20 rounded-full bg-[#FCFBF8] border border-[#A67B51]/45 flex items-center justify-center shadow-xs">
                <OleniaFlower className="w-11 h-11 text-[#2A2623]" />
              </div>
              <div className="space-y-2 max-w-xs">
                <h3 className="font-serif text-2xl text-[#2A2623]">
                  Кошик наразі порожній
                </h3>
                <p className="text-sm text-[#635A53]">
                  Оберіть авторський виріб із каталогу або напишіть майстрині для
                  індивідуального пошиття.
                </p>
              </div>
              <div className="flex flex-col w-full max-w-xs gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3.5 px-5 rounded-full bg-[#2A2623] text-[#FCFBF8] text-xs uppercase tracking-[0.16em] cursor-pointer"
                >
                  Перейти до каталогу
                </button>
                <a
                  href={buildTelegramDirectUrl(
                    brandConfig.customOrder.defaultTelegramMessage
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 py-3 px-5 rounded-full border border-[#A67B51]/55 bg-[#FCFBF8] text-xs text-[#2A2623]"
                >
                  <Send className="w-3.5 h-3.5 text-[#424D35]" />
                  <span>Написати в Telegram</span>
                </a>
              </div>
            </div>
          ) : (
            /* Список товарів + форма оформлення */
            <div className="space-y-6">
              {/* Товари */}
              <ul className="space-y-3.5" aria-label="Товари в кошику">
                {items.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex gap-3.5 rounded-xl bg-[#FCFBF8] border border-[#A67B51]/25 p-3"
                  >
                    <div className="w-20 aspect-[4/5] shrink-0 overflow-hidden rounded-lg bg-[#EDE5D9]">
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          width={160}
                          height={200}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center">
                          <OleniaFlower className="w-7 h-7 text-[#A67B51]" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-base sm:text-lg text-[#2A2623] leading-snug line-clamp-2">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(product.id)}
                            aria-label={`Видалити ${product.name} з кошика`}
                            className="p-1.5 -mr-1 text-[#635A53] hover:text-[#2A2623] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider ${
                              product.status === 'in_stock'
                                ? 'bg-[#424D35]/15 text-[#424D35] font-medium'
                                : 'bg-[#F4ECE1] text-[#6D5538] border border-[#A67B51]/45'
                            }`}
                          >
                            {product.status === 'in_stock'
                              ? 'В наявності'
                              : 'Під замовлення'}
                          </span>
                          <span className="text-[11px] text-[#635A53]">
                            {product.specs.size}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-full border border-[#A67B51]/35 bg-[#F6F1EA]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            aria-label={`Зменшити кількість ${product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#2A2623] hover:text-[#424D35] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-medium min-w-[24px] text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            aria-label={`Збільшити кількість ${product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#2A2623] hover:text-[#424D35] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          {product.price !== null ? (
                            <span className="text-sm font-medium text-[#2A2623]">
                              {(product.price * quantity).toLocaleString('uk-UA')}{' '}
                              {brandConfig.currency.symbol}
                            </span>
                          ) : (
                            <span className="font-serif italic text-sm text-[#6D5538]">
                              {brandConfig.currency.priceOnRequestText}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Підсумок */}
              <div className="rounded-xl bg-[#FCFBF8] border border-[#A67B51]/30 p-4 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#635A53]">
                    Попередній підсумок
                  </span>
                  <span className="font-serif text-xl text-[#2A2623]">
                    {fixedSubtotal > 0 && !hasPriceOnRequest
                      ? `${fixedSubtotal.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`
                      : fixedSubtotal > 0 && hasPriceOnRequest
                        ? `${fixedSubtotal.toLocaleString('uk-UA')} ${brandConfig.currency.symbol} + за запитом`
                        : 'Уточнюється майстринею'}
                  </span>
                </div>
                {hasPriceOnRequest && (
                  <p className="text-[11px] text-[#635A53]">
                    Для позицій зі статусом «Ціна за запитом» {brandConfig.authorName}{' '}
                    підтвердить вартість одразу після отримання заявки.
                  </p>
                )}
              </div>

              {/* Компактна форма оформлення замовлення */}
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl bg-[#FCFBF8] border border-[#A67B51]/35 p-4 sm:p-5 space-y-4"
                noValidate
              >
                <h3 className="font-serif text-2xl text-[#2A2623]">
                  Оформлення замовлення
                </h3>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-medium text-[#2A2623]"
                  >
                    Ім’я <span aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="checkout-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Як до вас звертатися?"
                    className="w-full min-h-[46px] rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-[#2A2623] placeholder:text-[#635A53]/65"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-contact"
                    className="block text-xs font-medium text-[#2A2623]"
                  >
                    Телефон або Telegram @username <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-contact"
                    name="contact"
                    type="text"
                    required
                    autoComplete="tel"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={contact}
                    onChange={(e) => {
                      setContact(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="+380... або @username"
                    className="w-full min-h-[46px] rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-[#2A2623] placeholder:text-[#635A53]/65"
                  />
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-[#2A2623]">
                    Спосіб доставки
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {brandConfig.deliveryOptions.map((opt) => {
                      const active = deliveryMethod === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${
                            active
                              ? 'border-[#424D35] bg-[#424D35]/10 text-[#2A2623]'
                              : 'border-[#A67B51]/35 bg-[#F6F1EA]/40 text-[#635A53]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value={opt.id}
                            checked={active}
                            onChange={() => setDeliveryMethod(opt.id)}
                            className="accent-[#424D35]"
                          />
                          <span className="text-xs sm:text-sm font-medium">
                            {opt.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-branch"
                    className="block text-xs font-medium text-[#2A2623]"
                  >
                    Місто та номер відділення <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-branch"
                    name="cityAndBranch"
                    type="text"
                    required
                    autoComplete="street-address"
                    value={cityAndBranch}
                    onChange={(e) => {
                      setCityAndBranch(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={selectedDelivery.placeholder}
                    className="w-full min-h-[46px] rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-[#2A2623] placeholder:text-[#635A53]/65"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-comment"
                    className="block text-xs font-medium text-[#2A2623]"
                  >
                    Коментар за бажанням
                  </label>
                  <textarea
                    id="checkout-comment"
                    name="comment"
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Побажання щодо кольору, термінів або подарункового пакування..."
                    className="w-full rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-[#2A2623] placeholder:text-[#635A53]/65"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-full bg-[#2A2623] text-[#FCFBF8] text-xs sm:text-sm uppercase tracking-[0.16em] font-medium hover:bg-[#424D35] disabled:opacity-70 transition-colors cursor-pointer min-h-[52px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Надсилаємо замовлення…</span>
                    </>
                  ) : (
                    <span>Підтвердити замовлення</span>
                  )}
                </button>

                {errorMsg && (
                  <div
                    ref={errorBoxRef}
                    role="alert"
                    aria-live="assertive"
                    className="rounded-xl bg-[#9e4747]/10 border border-[#9e4747]/40 px-3.5 py-3 text-xs text-[#7d2e2e] leading-relaxed break-words"
                  >
                    {errorMsg}
                  </div>
                )}

                <p className="text-center text-xs text-[#635A53] leading-relaxed pt-1">
                  Потрібна річ за вашими замірами?{' '}
                  <a
                    href={buildTelegramDirectUrl(
                      brandConfig.customOrder.defaultTelegramMessage
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#424D35] font-medium underline underline-offset-4 hover:text-[#2A2623]"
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
