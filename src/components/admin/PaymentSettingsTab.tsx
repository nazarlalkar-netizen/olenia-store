'use client';

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Loader2 } from 'lucide-react';
import {
  formatCardNumber,
  normalizeCardDigits,
  type PaymentSettings,
} from '@/lib/order-types';

interface PaymentSettingsTabProps {
  initialSettings: PaymentSettings;
  serviceKeyConfigured: boolean;
  onSaved: (settings: PaymentSettings) => void;
}

export function PaymentSettingsTab({
  initialSettings,
  serviceKeyConfigured,
  onSaved,
}: PaymentSettingsTabProps) {
  const [isCardPaymentEnabled, setIsCardPaymentEnabled] = useState(
    initialSettings.isCardPaymentEnabled
  );
  const [recipientName, setRecipientName] = useState(
    initialSettings.recipientName
  );
  const [privatEnabled, setPrivatEnabled] = useState(
    initialSettings.privatEnabled
  );
  const [privatCard, setPrivatCard] = useState(initialSettings.privatCard);
  const [monoEnabled, setMonoEnabled] = useState(initialSettings.monoEnabled);
  const [monoCard, setMonoCard] = useState(initialSettings.monoCard);
  const [paymentNote, setPaymentNote] = useState(initialSettings.paymentNote);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCardInputChange = (
    raw: string,
    setter: (formatted: string) => void
  ) => {
    const digits = normalizeCardDigits(raw).slice(0, 19);
    setter(formatCardNumber(digits));
    setSavedSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !serviceKeyConfigured) return;

    setErrorMsg(null);
    setSavedSuccess(false);
    setSaving(true);

    try {
      const response = await fetch('/api/admin/payment-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isCardPaymentEnabled,
          recipientName: recipientName.trim(),
          privatEnabled,
          privatCard: privatCard.trim(),
          monoEnabled,
          monoCard: monoCard.trim(),
          paymentNote: paymentNote.trim(),
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        settings?: PaymentSettings;
      } | null;

      if (!response.ok || !data?.ok || !data.settings) {
        setErrorMsg(
          data?.error ?? 'Не вдалося зберегти налаштування оплати.'
        );
        return;
      }

      setIsCardPaymentEnabled(data.settings.isCardPaymentEnabled);
      setRecipientName(data.settings.recipientName);
      setPrivatEnabled(data.settings.privatEnabled);
      setPrivatCard(data.settings.privatCard);
      setMonoEnabled(data.settings.monoEnabled);
      setMonoCard(data.settings.monoCard);
      setPaymentNote(data.settings.paymentNote);

      setSavedSuccess(true);
      onSaved(data.settings);
    } catch {
      setErrorMsg('Мережева помилка при збереженні реквізитів.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
          Оплата на картку та реквізити
        </h2>
        <p className="text-xs sm:text-sm text-[#5A514A] mt-0.5">
          Номери карток не публікуються на вітрині — покупець бачить їх лише після оформлення замовлення з оплатою на картку.
        </p>
      </div>

      {!serviceKeyConfigured && (
        <div className="rounded-xl border border-[#A67B51]/50 bg-[#A67B51]/12 p-4 text-xs sm:text-sm text-[#5C4329]">
          Додайте змінну{' '}
          <code className="font-mono font-semibold">SUPABASE_SERVICE_ROLE_KEY</code>{' '}
          у Vercel, щоб редагувати реквізити.
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        {/* Головний перемикач */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-4 shadow-xs">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#424D35]" strokeWidth={1.6} />
                <span className="font-serif text-xl text-[#2A2623]">
                  Увімкнути оплату на картку зараз
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#5A514A] leading-relaxed">
                Якщо вимкнено, у кошику залишаються тільки оплата після підтвердження та накладений платіж.
              </p>
            </div>

            <input
              type="checkbox"
              checked={isCardPaymentEnabled}
              onChange={(e) => {
                setIsCardPaymentEnabled(e.target.checked);
                setSavedSuccess(false);
              }}
              className="mt-1.5 w-5 h-5 accent-[#424D35] cursor-pointer shrink-0"
            />
          </label>

          <div className="pt-2 border-t border-[#A67B51]/25 space-y-1.5">
            <label
              htmlFor="payment-recipient-name"
              className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
            >
              ПІБ отримувача платежу
            </label>
            <input
              id="payment-recipient-name"
              type="text"
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                setSavedSuccess(false);
              }}
              placeholder="Болеста Наталія Ігорівна"
              className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/70 px-4 py-3 text-base text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[48px]"
            />
          </div>
        </section>

        {/* Картки банків */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* ПриватБанк */}
          <div className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="font-serif text-xl text-[#2A2623]">
                ПриватБанк
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2F3727] cursor-pointer">
                <input
                  type="checkbox"
                  checked={privatEnabled}
                  onChange={(e) => {
                    setPrivatEnabled(e.target.checked);
                    setSavedSuccess(false);
                  }}
                  className="w-4 h-4 accent-[#424D35] cursor-pointer"
                />
                <span>Показувати</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="payment-privat-card"
                className="block text-xs uppercase tracking-[0.12em] text-[#5A514A]"
              >
                Номер картки (16 цифр)
              </label>
              <input
                id="payment-privat-card"
                type="text"
                inputMode="numeric"
                value={privatCard}
                onChange={(e) =>
                  handleCardInputChange(e.target.value, setPrivatCard)
                }
                placeholder="0000 0000 0000 0000"
                className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/70 px-4 py-3 font-mono text-base tracking-wider text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[48px]"
              />
            </div>
          </div>

          {/* Монобанк */}
          <div className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="font-serif text-xl text-[#2A2623]">
                Монобанк
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2F3727] cursor-pointer">
                <input
                  type="checkbox"
                  checked={monoEnabled}
                  onChange={(e) => {
                    setMonoEnabled(e.target.checked);
                    setSavedSuccess(false);
                  }}
                  className="w-4 h-4 accent-[#424D35] cursor-pointer"
                />
                <span>Показувати</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="payment-mono-card"
                className="block text-xs uppercase tracking-[0.12em] text-[#5A514A]"
              >
                Номер картки (16 цифр)
              </label>
              <input
                id="payment-mono-card"
                type="text"
                inputMode="numeric"
                value={monoCard}
                onChange={(e) =>
                  handleCardInputChange(e.target.value, setMonoCard)
                }
                placeholder="0000 0000 0000 0000"
                className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/70 px-4 py-3 font-mono text-base tracking-wider text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[48px]"
              />
            </div>
          </div>
        </section>

        {/* Підказка під реквізитами */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-2 shadow-xs">
          <label
            htmlFor="payment-note"
            className="block text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium"
          >
            Примітка для покупця під реквізитами
          </label>
          <textarea
            id="payment-note"
            rows={3}
            value={paymentNote}
            onChange={(e) => {
              setPaymentNote(e.target.value);
              setSavedSuccess(false);
            }}
            placeholder="У коментарі до переказу нічого не пишіть…"
            className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/70 px-4 py-3 text-base text-[#2A2623] focus:outline-none focus:border-[#424D35]"
          />
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[#9E4747]/40 bg-[#9E4747]/10 px-4 py-3 text-xs sm:text-sm text-[#7B2828]"
          >
            {errorMsg}
          </div>
        )}

        {savedSuccess && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-[#424D35]/35 bg-[#424D35]/10 px-4 py-3 text-xs sm:text-sm text-[#2F3727] font-medium"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Збережено! Налаштування оплати оновлено на сайті.</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !serviceKeyConfigured}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm sm:text-base font-medium hover:bg-[#2F3727] disabled:opacity-60 transition-colors cursor-pointer min-h-[52px]"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{saving ? 'Зберігаємо…' : 'Зберегти реквізити'}</span>
        </button>
      </form>
    </div>
  );
}
