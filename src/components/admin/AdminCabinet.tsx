'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { brandConfig } from '@/config/brand';
import { CATALOG_CATEGORIES, type ProductCategoryId } from '@/data/products';
import type { AdminOrderRecord, PaymentSettings } from '@/lib/order-types';
import type { AdminProductPayload } from '@/lib/product-utils';
import { OleniaFlower } from '@/components/OleniaFlower';
import { OrdersTab } from './OrdersTab';
import { PaymentSettingsTab } from './PaymentSettingsTab';
import { ProductEditor } from './ProductEditor';
import { QrCodeTab } from './QrCodeTab';

interface AdminReviewItem {
  id: string;
  authorName: string;
  productTitle: string | null;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt: string;
}

interface AdminCabinetProps {
  initialAuthenticated: boolean;
  initialAdminConfigured: boolean;
  initialServiceKeyConfigured: boolean;
}

function formatDateUk(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AdminCabinet({
  initialAuthenticated,
  initialAdminConfigured,
  initialServiceKeyConfigured,
}: AdminCabinetProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [adminConfigured, setAdminConfigured] = useState(initialAdminConfigured);
  const [serviceKeyConfigured, setServiceKeyConfigured] = useState(
    initialServiceKeyConfigured
  );

  // Стан форми входу
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Основний інтерфейс кабінету
  const [activeTab, setActiveTab] = useState<
    'orders' | 'products' | 'reviews' | 'payment' | 'qr'
  >('products');
  const [products, setProducts] = useState<AdminProductPayload[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>({
    isCardPaymentEnabled: true,
    recipientName: '',
    privatCard: '',
    privatEnabled: true,
    monoCard: '',
    monoEnabled: true,
    paymentNote: '',
  });
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'new').length,
    [orders]
  );

  // Пошук та фільтрація у вкладці «Товари»
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategoryId>('all');

  // Стан швидких дій у картках та редакторі
  const [editingMode, setEditingMode] = useState<
    { open: false } | { open: true; product: AdminProductPayload | null }
  >({ open: false });
  const [busyProductIds, setBusyProductIds] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Підтвердження видалення відгуку через нативний <dialog>
  const [reviewToDelete, setReviewToDelete] = useState<AdminReviewItem | null>(null);
  const [deletingReview, setDeletingReview] = useState(false);
  const reviewDialogRef = useRef<HTMLDialogElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const dialog = reviewDialogRef.current;
    if (!dialog) return;
    if (reviewToDelete) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [reviewToDelete]);

  const fetchDashboardPayload = useCallback(async () => {
    const [prodRes, revRes, ordRes, payRes] = await Promise.all([
      fetch('/api/admin/products', { cache: 'no-store' }),
      fetch('/api/admin/reviews', { cache: 'no-store' }),
      fetch('/api/admin/orders', { cache: 'no-store' }),
      fetch('/api/admin/payment-settings', { cache: 'no-store' }),
    ]);

    if (
      prodRes.status === 401 ||
      revRes.status === 401 ||
      ordRes.status === 401 ||
      payRes.status === 401
    ) {
      return { unauthorized: true as const };
    }

    const prodData = (await prodRes.json().catch(() => null)) as {
      ok?: boolean;
      serviceKeyConfigured?: boolean;
      products?: AdminProductPayload[];
      error?: string;
    } | null;

    const revData = (await revRes.json().catch(() => null)) as {
      ok?: boolean;
      serviceKeyConfigured?: boolean;
      reviews?: AdminReviewItem[];
      error?: string;
    } | null;

    const ordData = (await ordRes.json().catch(() => null)) as {
      ok?: boolean;
      serviceKeyConfigured?: boolean;
      orders?: AdminOrderRecord[];
      error?: string;
    } | null;

    const payData = (await payRes.json().catch(() => null)) as {
      ok?: boolean;
      serviceKeyConfigured?: boolean;
      settings?: PaymentSettings;
      error?: string;
    } | null;

    return {
      unauthorized: false as const,
      prodOk: prodRes.ok && Boolean(prodData?.ok),
      revOk: revRes.ok && Boolean(revData?.ok),
      ordOk: ordRes.ok && Boolean(ordData?.ok),
      payOk: payRes.ok && Boolean(payData?.ok),
      serviceKeyConfigured: prodData?.serviceKeyConfigured,
      products: Array.isArray(prodData?.products) ? prodData.products : null,
      reviews: Array.isArray(revData?.reviews) ? revData.reviews : null,
      orders: Array.isArray(ordData?.orders) ? ordData.orders : null,
      paymentSettings: payData?.settings ?? null,
      error:
        prodData?.error ??
        revData?.error ??
        ordData?.error ??
        payData?.error ??
        null,
    };
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const result = await fetchDashboardPayload();
      if (result.unauthorized) {
        setAuthenticated(false);
        return;
      }
      if (result.serviceKeyConfigured !== undefined) {
        setServiceKeyConfigured(Boolean(result.serviceKeyConfigured));
      }
      if (result.prodOk && result.products) {
        setProducts(result.products);
      } else if (result.error) {
        setDataError(result.error);
      }
      if (result.revOk && result.reviews) {
        setReviews(result.reviews);
      }
      if (result.ordOk && result.orders) {
        setOrders(result.orders);
      }
      if (result.payOk && result.paymentSettings) {
        setPaymentSettings(result.paymentSettings);
      }
    } catch {
      setDataError('Не вдалося з’єднатися із сервером. Спробуйте оновити сторінку.');
    } finally {
      setLoadingData(false);
    }
  }, [fetchDashboardPayload]);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;

    async function syncOnAuth() {
      try {
        const result = await fetchDashboardPayload();
        if (cancelled) return;
        if (result.unauthorized) {
          setAuthenticated(false);
          return;
        }
        if (result.serviceKeyConfigured !== undefined) {
          setServiceKeyConfigured(Boolean(result.serviceKeyConfigured));
        }
        if (result.prodOk && result.products) {
          setProducts(result.products);
        } else if (result.error) {
          setDataError(result.error);
        }
        if (result.revOk && result.reviews) {
          setReviews(result.reviews);
        }
        if (result.ordOk && result.orders) {
          setOrders(result.orders);
        }
        if (result.payOk && result.paymentSettings) {
          setPaymentSettings(result.paymentSettings);
        }
      } catch {
        if (!cancelled) {
          setDataError('Не вдалося з’єднатися із сервером. Спробуйте оновити сторінку.');
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    }

    void syncOnAuth();
    return () => {
      cancelled = true;
    };
  }, [authenticated, fetchDashboardPayload]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthError(null);
    setAuthLoading(true);

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        adminConfigured?: boolean;
        error?: string;
      } | null;

      if (data?.adminConfigured === false) {
        setAdminConfigured(false);
      }

      if (!res.ok || !data?.ok) {
        setAuthError(data?.error || 'Не вдалося увійти. Перевірте пароль.');
        return;
      }

      setPassword('');
      setAuthenticated(true);
    } catch {
      setAuthError('Помилка з’єднання. Перевірте інтернет і спробуйте ще раз.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } finally {
      setAuthenticated(false);
      setEditingMode({ open: false });
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.subcategory} ${item.specs.color}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, categoryFilter, searchQuery]);

  const quickPatchProduct = async (
    product: AdminProductPayload,
    patch: { status?: 'in_stock' | 'made_to_order'; isVisible?: boolean },
    successText: string
  ) => {
    if (busyProductIds[product.id]) return;
    setBusyProductIds((prev) => ({ ...prev, [product.id]: true }));
    setDataError(null);

    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: product.id, ...patch }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        product?: AdminProductPayload;
        error?: string;
      } | null;

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (!res.ok || !data?.ok || !data.product) {
        throw new Error(data?.error || 'Не вдалося оновити виріб.');
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? data.product! : item))
      );
      showToast(successText);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Помилка оновлення товару.'
      );
    } finally {
      setBusyProductIds((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
    }
  };

  const handleConfirmDeleteReview = async () => {
    if (!reviewToDelete || deletingReview) return;
    setDeletingReview(true);
    setDataError(null);

    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reviewToDelete.id }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (res.status === 401) {
        setAuthenticated(false);
        setReviewToDelete(null);
        return;
      }

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Не вдалося видалити відгук.');
      }

      setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id));
      setReviewToDelete(null);
      showToast('Відгук видалено');
    } catch (err) {
      setReviewToDelete(null);
      setDataError(
        err instanceof Error ? err.message : 'Помилка видалення відгуку.'
      );
    } finally {
      setDeletingReview(false);
    }
  };

  // =========================================================================
  // ЕКРАН ВХОДУ
  // =========================================================================
  if (!authenticated) {
    return (
      <div className="min-h-dvh linen-backdrop silk-grain flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-[#A67B51]/45 bg-[#FCFBF8] p-6 sm:p-8 shadow-[0_24px_60px_-24px_rgba(42,38,35,0.28)] space-y-6">
          <div className="flex flex-col items-center text-center">
            <OleniaFlower className="w-[64px] h-[60px] text-[#2A2623] -mb-0.5" />
            <p className="font-serif text-3xl tracking-[0.22em] pl-[0.22em] text-[#2A2623] leading-none">
              {brandConfig.name}
            </p>
            <p className="font-serif italic text-xs tracking-[0.12em] text-[#6D5034] mt-1.5">
              {brandConfig.tagline}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#2A2623] mt-5">
              Кабінет майстрині
            </h1>
            <p className="text-xs sm:text-sm text-[#5A514A] mt-1">
              Зручне керування каталогом і відгуками зі смартфона
            </p>
          </div>

          {!adminConfigured && (
            <div className="rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA] p-3.5 flex items-start gap-2.5 text-xs text-[#6D5034] leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#A67B51]" />
              <span>
                Змінна середовища <code className="font-mono font-semibold">ADMIN_PASSWORD</code> ще не задана у налаштуваннях Vercel. Додайте її, щоб відкрити вхід.
              </span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password-input"
                className="block text-sm font-medium text-[#2A2623]"
              >
                Пароль майстрині
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder="Введіть пароль..."
                  className="w-full min-h-[52px] pl-4 pr-12 py-3 rounded-xl border border-[#A67B51]/50 bg-[#F6F1EA]/55 text-[#2A2623] placeholder:text-[#8E8277]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#5A514A] hover:text-[#2A2623] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p
                role="alert"
                className="text-xs sm:text-sm text-[#8C3333] bg-[#9E4747]/10 border border-[#9E4747]/30 rounded-xl px-3.5 py-2.5"
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium hover:bg-[#2F3727] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{authLoading ? 'Перевіряємо...' : 'Увійти в кабінет'}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-[#A67B51]/25 text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 text-xs text-[#6D5034] hover:text-[#2A2623] py-2"
            >
              <span>← Переглянути вітрину OLENIA</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // КАБІНЕТ ПІСЛЯ ВХОДУ
  // =========================================================================
  return (
    <div className="min-h-dvh linen-backdrop silk-grain flex flex-col">
      {/* Закріплена верхня шапка */}
      <header className="sticky top-0 z-30 bg-[#F6F1EA]/95 backdrop-blur-md border-b border-[#A67B51]/35">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <OleniaFlower className="w-8 h-8 text-[#2A2623] shrink-0" />
            <div className="min-w-0">
              <p className="font-serif text-lg sm:text-xl tracking-[0.16em] text-[#2A2623] leading-none truncate">
                OLENIA
              </p>
              <p className="text-[11px] text-[#6D5034] leading-none mt-0.5 truncate">
                Кабінет майстрині
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full border border-[#A67B51]/55 bg-[#FCFBF8] text-xs font-medium text-[#2A2623] hover:border-[#424D35] min-h-[40px]"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#424D35]" />
              <span className="hidden sm:inline">Переглянути сайт</span>
              <span className="sm:hidden">Сайт</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full border border-[#A67B51]/40 bg-[#F6F1EA] text-xs font-medium text-[#5A514A] hover:text-[#2A2623] cursor-pointer min-h-[40px]"
              aria-label="Вийти з кабінету"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Вийти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {!serviceKeyConfigured && (
          <div className="rounded-2xl border border-[#A67B51]/60 bg-[#FCFBF8] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#6D5034]">
            <AlertTriangle className="w-5 h-5 shrink-0 text-[#A67B51] mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium text-[#2A2623]">
                Режим перегляду: додайте ключ запису Supabase на сервері
              </p>
              <p>
                Щоб редагувати товари, видаляти відгуки та завантажувати фото з телефону, додайте змінну{' '}
                <code className="font-mono font-semibold text-[#2A2623]">
                  SUPABASE_SERVICE_ROLE_KEY
                </code>{' '}
                у Vercel Environment Variables і перезапустіть деплой.
              </p>
            </div>
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="rounded-2xl border border-[#9E4747]/35 bg-[#9E4747]/10 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#8C3333]"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => setDataError(null)}
              className="p-1 cursor-pointer shrink-0"
              aria-label="Приховати помилку"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Вкладки Замовлення / Товари / Відгуки / Оплата / QR-код (ховати коли відкритий редактор) */}
        {!editingMode.open && (
          <div
            role="tablist"
            aria-label="Розділи кабінету майстрині"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-[#FCFBF8] border border-[#A67B51]/40 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`shrink-0 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[48px] ${
                activeTab === 'orders'
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'text-[#2A2623] hover:bg-[#F6F1EA]'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Замовлення ({orders.length})</span>
              {newOrdersCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                    activeTab === 'orders'
                      ? 'bg-[#FCFBF8] text-[#2F3727]'
                      : 'bg-[#A67B51] text-[#FCFBF8]'
                  }`}
                >
                  {newOrdersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              onClick={() => setActiveTab('products')}
              className={`shrink-0 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[48px] ${
                activeTab === 'products'
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'text-[#2A2623] hover:bg-[#F6F1EA]'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>Товари ({products.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              onClick={() => setActiveTab('reviews')}
              className={`shrink-0 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[48px] ${
                activeTab === 'reviews'
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'text-[#2A2623] hover:bg-[#F6F1EA]'
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Відгуки ({reviews.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'payment'}
              onClick={() => setActiveTab('payment')}
              className={`shrink-0 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[48px] ${
                activeTab === 'payment'
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'text-[#2A2623] hover:bg-[#F6F1EA]'
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Оплата</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'qr'}
              onClick={() => setActiveTab('qr')}
              className={`shrink-0 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[48px] ${
                activeTab === 'qr'
                  ? 'bg-[#424D35] text-[#FCFBF8]'
                  : 'text-[#2A2623] hover:bg-[#F6F1EA]'
              }`}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span>QR-код</span>
            </button>
          </div>
        )}

        {/* РЕЖИМ РЕДАГУВАННЯ / СТВОРЕННЯ ТОВАРУ */}
        {editingMode.open ? (
          <ProductEditor
            key={editingMode.product?.id ?? 'new-product'}
            initialProduct={editingMode.product}
            serviceKeyConfigured={serviceKeyConfigured}
            onCancel={() => {
              setEditingMode({ open: false });
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onSaved={(saved, isNew) => {
              setProducts((prev) =>
                isNew
                  ? [saved, ...prev]
                  : prev.map((item) => (item.id === saved.id ? saved : item))
              );
              showToast(
                isNew
                  ? 'Новий виріб додано на сайт!'
                  : 'Збережено! Зміни вже на сайті'
              );
              if (isNew) {
                setEditingMode({ open: true, product: saved });
              } else {
                setEditingMode({ open: true, product: saved });
              }
            }}
            onDeleted={(deletedId) => {
              setProducts((prev) => prev.filter((item) => item.id !== deletedId));
              setEditingMode({ open: false });
              showToast('Виріб видалено з каталогу');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
        ) : activeTab === 'products' ? (
          /* =================================================================
           * ВКЛАДКА «ТОВАРИ»
           * ================================================================= */
          <div className="space-y-4">
            {/* Панель дій: + Додати + Пошук + Категорії */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMode({ open: true, product: null });
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium shadow-sm hover:bg-[#2F3727] transition-colors cursor-pointer min-h-[52px]"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>Додати новий виріб</span>
                </button>

                <search className="flex-1">
                  <form
                    onSubmit={(e) => e.preventDefault()}
                    className="relative flex items-center"
                  >
                    <Search className="w-4 h-4 text-[#6D5034] absolute left-4 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Пошук за назвою або кольором..."
                      aria-label="Пошук товарів"
                      className="w-full min-h-[48px] pl-10 pr-10 py-2.5 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-sm text-[#2A2623] placeholder:text-[#8E8277]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Очистити пошук"
                        className="absolute right-2 p-2 text-[#5A514A] hover:text-[#2A2623] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </form>
                </search>
              </div>

              {/* Фільтр за категорією */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`shrink-0 px-4 py-2 rounded-full border text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                    categoryFilter === 'all'
                      ? 'bg-[#2A2623] text-[#FCFBF8] border-[#2A2623]'
                      : 'bg-[#FCFBF8] text-[#2A2623] border-[#A67B51]/40'
                  }`}
                >
                  Усі ({products.length})
                </button>
                {CATALOG_CATEGORIES.map((cat) => {
                  const count = products.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`shrink-0 px-4 py-2 rounded-full border text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                        categoryFilter === cat.id
                          ? 'bg-[#2A2623] text-[#FCFBF8] border-[#2A2623]'
                          : 'bg-[#FCFBF8] text-[#2A2623] border-[#A67B51]/40'
                      }`}
                    >
                      {cat.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {loadingData && products.length === 0 ? (
              <div className="rounded-2xl border border-[#A67B51]/35 bg-[#FCFBF8] py-14 flex flex-col items-center gap-3 text-sm text-[#5A514A]">
                <Loader2 className="w-6 h-6 animate-spin text-[#424D35]" />
                <span>Завантажуємо каталог...</span>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#A67B51]/35 bg-[#FCFBF8] py-12 px-4 text-center space-y-3">
                <p className="font-serif text-xl text-[#2A2623]">
                  За вашим запитом товарів не знайдено
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                  }}
                  className="px-5 py-2.5 rounded-full border border-[#A67B51]/60 text-xs sm:text-sm text-[#2A2623] cursor-pointer min-h-[44px]"
                >
                  Скинути фільтри
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => {
                  const isBusy = Boolean(busyProductIds[product.id]);
                  const thumb = product.images[0];
                  return (
                    <article
                      key={product.id}
                      className={`rounded-2xl border border-[#A67B51]/40 bg-[#FCFBF8] p-3.5 sm:p-4 shadow-xs transition-opacity ${
                        !product.isVisible ? 'opacity-75' : ''
                      }`}
                    >
                      <div className="flex gap-3.5">
                        {/* Мініатюра */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMode({ open: true, product });
                            window.scrollTo({ top: 0, behavior: 'instant' });
                          }}
                          className="relative w-20 sm:w-24 aspect-[4/5] shrink-0 overflow-hidden rounded-xl bg-[#EDE5D9] border border-[#A67B51]/30 cursor-pointer"
                          aria-label={`Редагувати ${product.name}`}
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <OleniaFlower className="w-8 h-8 text-[#A67B51]" />
                            </div>
                          )}
                          {!product.isVisible && (
                            <span className="absolute inset-x-1 bottom-1 py-0.5 rounded bg-[#2A2623]/85 text-[#FCFBF8] text-[9px] uppercase tracking-wider text-center">
                              Приховано
                            </span>
                          )}
                        </button>

                        {/* Дані картки */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-serif text-lg sm:text-xl text-[#2A2623] leading-snug line-clamp-2">
                                {product.name}
                              </h3>
                            </div>
                            <p className="text-xs text-[#5A514A] truncate">
                              {product.subcategory}
                            </p>
                            <p className="text-sm font-medium text-[#2A2623]">
                              {product.price !== null
                                ? `${product.price.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`
                                : brandConfig.currency.priceOnRequestText}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Панель швидких дій під великий палець */}
                      <div className="mt-3 pt-3 border-t border-[#A67B51]/20 flex flex-wrap items-center justify-between gap-2">
                        {/* Швидкий перемикач статусу */}
                        <div className="inline-flex rounded-full border border-[#A67B51]/45 bg-[#F6F1EA] p-0.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              product.status !== 'in_stock' &&
                              void quickPatchProduct(
                                product,
                                { status: 'in_stock' },
                                'Статус: В наявності'
                              )
                            }
                            className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                              product.status === 'in_stock'
                                ? 'bg-[#424D35] text-[#FCFBF8]'
                                : 'text-[#5A514A]'
                            }`}
                          >
                            В наявності
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              product.status !== 'made_to_order' &&
                              void quickPatchProduct(
                                product,
                                { status: 'made_to_order' },
                                'Статус: Під замовлення'
                              )
                            }
                            className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                              product.status === 'made_to_order'
                                ? 'bg-[#7A5734] text-[#FCFBF8]'
                                : 'text-[#5A514A]'
                            }`}
                          >
                            Під замовлення
                          </button>
                        </div>

                        <div className="flex items-center gap-2 ml-auto">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void quickPatchProduct(
                                product,
                                { isVisible: !product.isVisible },
                                product.isVisible
                                  ? 'Виріб приховано з вітрини'
                                  : 'Виріб знову на вітрині'
                              )
                            }
                            aria-label={
                              product.isVisible
                                ? `Приховати ${product.name}`
                                : `Показати ${product.name}`
                            }
                            title={product.isVisible ? 'Приховати' : 'Показати'}
                            className={`inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors cursor-pointer ${
                              product.isVisible
                                ? 'border-[#A67B51]/45 bg-[#FCFBF8] text-[#2A2623] hover:border-[#424D35]'
                                : 'border-[#2A2623] bg-[#2A2623] text-[#FCFBF8]'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : product.isVisible ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingMode({ open: true, product });
                              window.scrollTo({ top: 0, behavior: 'instant' });
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#A67B51]/60 bg-[#F6F1EA] text-xs sm:text-sm font-medium text-[#2A2623] hover:border-[#424D35] cursor-pointer min-h-[44px]"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#424D35]" />
                            <span>Редагувати</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'reviews' ? (
          /* =================================================================
           * ВКЛАДКА «ВІДГУКИ»
           * ================================================================= */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#5A514A]">
                Усього відгуків у базі: <strong className="text-[#2A2623]">{reviews.length}</strong>
              </p>
              <button
                type="button"
                onClick={() => void loadDashboardData()}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-xs font-medium text-[#2A2623] cursor-pointer min-h-[40px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>Оновити</span>
              </button>
            </div>

            {loadingData && reviews.length === 0 ? (
              <div className="rounded-2xl border border-[#A67B51]/35 bg-[#FCFBF8] py-14 flex flex-col items-center gap-3 text-sm text-[#5A514A]">
                <Loader2 className="w-6 h-6 animate-spin text-[#424D35]" />
                <span>Завантажуємо відгуки...</span>
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-[#A67B51]/35 bg-[#FCFBF8] py-12 px-4 text-center space-y-2">
                <OleniaFlower className="w-11 h-10 text-[#A67B51] mx-auto" />
                <p className="font-serif text-xl text-[#2A2623]">Поки що немає відгуків</p>
                <p className="text-xs sm:text-sm text-[#5A514A]">
                  Коли покупці залишатимуть відгуки на сайті, вони з’являться тут і в Telegram.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-2xl border border-[#A67B51]/40 bg-[#FCFBF8] p-4 sm:p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-lg sm:text-xl text-[#2A2623]">
                            {review.authorName}
                          </h3>
                          <span className="inline-flex items-center gap-0.5 text-[#A67B51]">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= review.rating
                                    ? 'fill-[#A67B51] text-[#A67B51]'
                                    : 'fill-transparent text-[#A67B51]/30'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                        {review.productTitle && (
                          <p className="text-xs font-medium text-[#424D35]">
                            Виріб: {review.productTitle}
                          </p>
                        )}
                      </div>

                      <span className="text-xs text-[#6D5034] shrink-0">
                        {formatDateUk(review.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-[#2A2623]/90 leading-relaxed whitespace-pre-line">
                      {review.comment}
                    </p>

                    <div className="pt-2 border-t border-[#A67B51]/20 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setReviewToDelete(review)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#9E4747]/40 bg-[#FCFBF8] text-xs font-medium text-[#8C3333] hover:bg-[#9E4747]/10 cursor-pointer min-h-[42px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Видалити</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'orders' ? (
          <OrdersTab
            orders={orders}
            loading={loadingData}
            serviceKeyConfigured={serviceKeyConfigured}
            onOrderUpdated={(updated) => {
              setOrders((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
              );
              showToast(`Замовлення #${updated.orderNumber} оновлено`);
            }}
            onOrderDeleted={(deletedId) => {
              setOrders((prev) => prev.filter((item) => item.id !== deletedId));
              showToast('Замовлення видалено');
            }}
            onRefresh={() => void loadDashboardData()}
          />
        ) : activeTab === 'payment' ? (
          <PaymentSettingsTab
            key={paymentSettings.updatedAt ?? 'default-payment-settings'}
            initialSettings={paymentSettings}
            serviceKeyConfigured={serviceKeyConfigured}
            onSaved={(saved) => {
              setPaymentSettings(saved);
              showToast('Реквізити оплати збережено');
            }}
          />
        ) : (
          <QrCodeTab products={products} />
        )}
      </main>

      {/* Нативний <dialog> підтвердження видалення відгуку */}
      <dialog
        ref={reviewDialogRef}
        aria-labelledby="confirm-delete-review-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!deletingReview) setReviewToDelete(null);
        }}
        onClick={(e) => {
          if (e.target === reviewDialogRef.current && !deletingReview) {
            setReviewToDelete(null);
          }
        }}
        className="m-auto w-[min(92vw,420px)] rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] p-6 text-[#2A2623] shadow-2xl backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs"
      >
        {reviewToDelete && (
          <div className="space-y-4">
            <h1 id="confirm-delete-review-title" className="font-serif text-2xl text-[#2A2623]">
              Видалити відгук?
            </h1>
            <p className="text-sm text-[#5A514A] leading-relaxed">
              Видалити відгук від <strong>{reviewToDelete.authorName}</strong> назавжди?
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                autoFocus
                disabled={deletingReview}
                onClick={() => setReviewToDelete(null)}
                className="w-full sm:w-auto px-5 py-3 rounded-full border border-[#A67B51]/60 bg-[#F6F1EA] text-sm font-medium text-[#2A2623] cursor-pointer min-h-[48px]"
              >
                Скасувати
              </button>
              <button
                type="button"
                disabled={deletingReview}
                onClick={() => void handleConfirmDeleteReview()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#8C3333] text-[#FCFBF8] text-sm font-medium hover:bg-[#722626] disabled:opacity-60 cursor-pointer min-h-[48px]"
              >
                {deletingReview && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Видалити</span>
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Сповіщення toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,380px)] rounded-full bg-[#2F3727] text-[#FCFBF8] px-5 py-3 text-center text-xs sm:text-sm font-medium shadow-xl border border-[#A67B51]/60"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
