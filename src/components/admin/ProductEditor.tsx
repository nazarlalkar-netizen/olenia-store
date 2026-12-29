'use client';

import React, { useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpLeft,
  CheckCircle2,
  ChevronDown,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  type ProductAudience,
  type ProductCategoryId,
  type ProductStatus,
} from '@/data/products';
import { compressImageForUpload } from '@/lib/client-image-compress';
import { uploadProductVideoDirect } from '@/lib/client-video-upload';
import {
  DEFAULT_PRODUCT_AUTHOR,
  getSubcategoriesForCategory,
  type AdminProductPayload,
} from '@/lib/product-utils';
import { OleniaFlower } from '@/components/OleniaFlower';

interface ProductEditorProps {
  initialProduct: AdminProductPayload | null; // null = створення нового виробу
  serviceKeyConfigured: boolean;
  onCancel: () => void;
  onSaved: (saved: AdminProductPayload, isNew: boolean) => void;
  onDeleted: (deletedId: string) => void;
}

export function ProductEditor({
  initialProduct,
  serviceKeyConfigured,
  onCancel,
  onSaved,
  onDeleted,
}: ProductEditorProps) {
  const isNew = !initialProduct;
  const headingId = useId();
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const sessionUploadedUrlsRef = useRef<Set<string>>(new Set());

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [priceInput, setPriceInput] = useState(
    initialProduct?.price !== null && initialProduct?.price !== undefined
      ? String(initialProduct.price)
      : ''
  );
  const [status, setStatus] = useState<ProductStatus>(
    initialProduct?.status ?? 'in_stock'
  );
  const [category, setCategory] = useState<ProductCategoryId>(
    initialProduct?.category ?? 'macrame'
  );
  const [subcategory, setSubcategory] = useState<string>(
    initialProduct?.subcategory ?? getSubcategoriesForCategory('macrame')[0] ?? ''
  );
  const [audience, setAudience] = useState<ProductAudience>(
    initialProduct?.audience ?? 'women'
  );
  const [isVisible, setIsVisible] = useState<boolean>(
    initialProduct?.isVisible ?? true
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [videoUrl, setVideoUrl] = useState<string>(initialProduct?.video ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [stylingNote, setStylingNote] = useState(initialProduct?.stylingNote ?? '');
  const [size, setSize] = useState(initialProduct?.specs.size ?? '');
  const [color, setColor] = useState(initialProduct?.specs.color ?? '');
  const [material, setMaterial] = useState(initialProduct?.specs.material ?? '');
  const [technique, setTechnique] = useState(initialProduct?.specs.technique ?? '');
  const [author, setAuthor] = useState(
    initialProduct?.specs.author ?? DEFAULT_PRODUCT_AUTHOR
  );

  const [specsOpen, setSpecsOpen] = useState(isNew);
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null);
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const currentSubcategories = getSubcategoriesForCategory(category);

  const handleCategoryChange = (nextCategory: ProductCategoryId) => {
    setCategory(nextCategory);
    const nextSubs = getSubcategoriesForCategory(nextCategory);
    if (!nextSubs.includes(subcategory)) {
      setSubcategory(nextSubs[0] ?? '');
    }
  };

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    event.target.value = '';
    setErrorMsg(null);
    setSavedSuccess(false);

    if (!serviceKeyConfigured) {
      setErrorMsg(
        'Щоб завантажувати нові фото з телефону, додайте SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.'
      );
      return;
    }

    const uploaded: string[] = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const rawFile = files[i];
        setUploadingStatus(
          files.length > 1
            ? `Стискаємо та завантажуємо фото ${i + 1} з ${files.length}...`
            : 'Стискаємо та завантажуємо фото...'
        );

        const compressed = await compressImageForUpload(rawFile, {
          maxSide: 1400,
          quality: 0.85,
        });

        const formData = new FormData();
        formData.append('file', compressed);

        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          body: formData,
        });

        const payload = (await res.json().catch(() => null)) as {
          ok?: boolean;
          url?: string;
          error?: string;
        } | null;

        if (!res.ok || !payload?.ok || !payload.url) {
          throw new Error(
            payload?.error || `Помилка завантаження фото №${i + 1}.`
          );
        }

        sessionUploadedUrlsRef.current.add(payload.url);
        uploaded.push(payload.url);
      }

      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
      }
    } catch (err) {
      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Не вдалося завантажити фотографію.'
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  const handleMakePrimary = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    setSavedSuccess(false);
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(idx, 1);
      return [picked, ...copy];
    });
  };

  const handleRemoveImage = async (idx: number) => {
    const targetUrl = images[idx];
    if (!targetUrl) return;
    setSavedSuccess(false);
    setImages((prev) => prev.filter((_, i) => i !== idx));

    // Якщо це фото щойно завантажили в поточній незбереженій формі — одразу чистимо зі Storage
    if (sessionUploadedUrlsRef.current.has(targetUrl)) {
      sessionUploadedUrlsRef.current.delete(targetUrl);
      try {
        await fetch('/api/admin/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl }),
        });
      } catch {
        // Не блокуємо інтерфейс при тимчасовій помилці очищення
      }
    }
  };

  const handleVideoSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;

    setErrorMsg(null);
    setSavedSuccess(false);

    if (!serviceKeyConfigured) {
      setErrorMsg(
        'Щоб завантажувати відео з телефону, додайте SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.'
      );
      return;
    }

    const previousSessionVideo =
      videoUrl && sessionUploadedUrlsRef.current.has(videoUrl) ? videoUrl : null;

    setVideoUploadProgress(2);
    try {
      const uploaded = await uploadProductVideoDirect(selected, (pct) => {
        setVideoUploadProgress(pct);
      });

      sessionUploadedUrlsRef.current.add(uploaded.publicUrl);
      setVideoUrl(uploaded.publicUrl);

      if (previousSessionVideo && previousSessionVideo !== uploaded.publicUrl) {
        sessionUploadedUrlsRef.current.delete(previousSessionVideo);
        void fetch('/api/admin/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: previousSessionVideo }),
        }).catch(() => {});
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Не вдалося завантажити відео.'
      );
    } finally {
      setVideoUploadProgress(null);
    }
  };

  const handleRemoveVideo = async () => {
    const currentVideo = videoUrl.trim();
    if (!currentVideo) return;

    setSavedSuccess(false);
    setVideoUrl('');

    // Якщо це щойно завантажене відео в межах незбереженої форми — чистимо зі сховища одразу
    if (sessionUploadedUrlsRef.current.has(currentVideo)) {
      sessionUploadedUrlsRef.current.delete(currentVideo);
      try {
        await fetch('/api/admin/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: currentVideo }),
        });
      } catch {
        // Не блокуємо інтерфейс; старе збережене відео видалиться при натисканні «Зберегти зміни»
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploadingStatus || videoUploadProgress !== null) return;

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Вкажіть назву виробу (мінімум 2 символи).');
      return;
    }

    const cleanPriceText = priceInput.trim().replace(/\s+/g, '');
    let normalizedPrice: number | null = null;
    if (cleanPriceText !== '') {
      const parsed = Number(cleanPriceText);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setErrorMsg('Введіть коректну ціну в гривнях або залиште поле порожнім.');
        return;
      }
      normalizedPrice = Math.round(parsed);
    }

    setErrorMsg(null);
    setSavedSuccess(false);
    setSaving(true);

    try {
      const bodyPayload = {
        ...(initialProduct ? { id: initialProduct.id } : {}),
        name: cleanName,
        price: normalizedPrice,
        status,
        category,
        subcategory,
        audience,
        isVisible,
        images,
        video: videoUrl.trim() || null,
        description: description.trim(),
        stylingNote: stylingNote.trim(),
        specs: {
          size: size.trim() || 'За запитом',
          color: color.trim() || 'Узгоджується',
          material: material.trim() || 'Авторські матеріали',
          technique: technique.trim() || 'Ручна робота',
          author: author.trim() || DEFAULT_PRODUCT_AUTHOR,
        },
        recommendedIds: initialProduct?.recommendedIds ?? [],
      };

      const res = await fetch('/api/admin/products', {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        product?: AdminProductPayload;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.product) {
        throw new Error(data?.error || 'Не вдалося зберегти виріб.');
      }

      // Після успішного збереження ці фото вже прив'язані до товару
      sessionUploadedUrlsRef.current.clear();
      setSavedSuccess(true);
      onSaved(data.product, isNew);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Помилка збереження змін.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!initialProduct || deleting) return;
    setDeleting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/admin/products', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: initialProduct.id }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Не вдалося видалити виріб.');
      }

      deleteDialogRef.current?.close();
      onDeleted(initialProduct.id);
    } catch (err) {
      deleteDialogRef.current?.close();
      setErrorMsg(
        err instanceof Error ? err.message : 'Помилка під час видалення.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Верхній рядок повернення */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-sm text-[#2A2623] hover:border-[#424D35] transition-colors cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>До списку</span>
        </button>

        <h2 className="font-serif text-xl sm:text-2xl text-[#2A2623] truncate">
          {isNew ? 'Новий виріб' : 'Редагування виробу'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" aria-labelledby={headingId}>
        <span id={headingId} className="sr-only">
          {isNew ? 'Форма додавання нового виробу' : 'Форма редагування виробу'}
        </span>

        {/* 1. БЛОК «ФОТОГРАФІЇ» */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl text-[#2A2623]">
                Фотографії
              </h3>
              <p className="text-xs sm:text-sm text-[#5A514A] mt-0.5">
                Перше фото показується головним у каталозі. Фото з телефону автоматично стискаються.
              </p>
            </div>

            <div>
              <input
                ref={fileInputRef}
                id="admin-photo-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="visually-hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={Boolean(uploadingStatus)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium hover:bg-[#2F3727] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
              >
                {uploadingStatus ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" strokeWidth={1.7} />
                )}
                <span>+ Додати фото з телефону</span>
              </button>
            </div>
          </div>

          {uploadingStatus && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 rounded-xl border border-[#424D35]/30 bg-[#424D35]/8 px-4 py-3 text-xs sm:text-sm text-[#2F3727]"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{uploadingStatus}</span>
            </div>
          )}

          {images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="flex flex-col rounded-xl border border-[#A67B51]/35 bg-[#F6F1EA] overflow-hidden"
                >
                  <div className="relative aspect-[4/5] w-full bg-[#EDE5D9]">
                    <img
                      src={url}
                      alt={`Фото виробу №${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#424D35] text-[#FCFBF8] text-[10px] uppercase tracking-[0.12em] font-semibold shadow-xs">
                        <Star className="w-3 h-3 fill-current" />
                        Головне
                      </span>
                    )}
                  </div>

                  <div className="p-2 flex flex-col gap-1.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMakePrimary(idx)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#A67B51]/55 bg-[#FCFBF8] text-xs font-medium text-[#2A2623] hover:border-[#424D35] cursor-pointer min-h-[40px]"
                      >
                        <ArrowUpLeft className="w-3.5 h-3.5 text-[#6D5034]" />
                        <span>Зробити головним</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(idx)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#9E4747]/30 bg-[#FCFBF8] text-xs font-medium text-[#8C3333] hover:bg-[#9E4747]/10 cursor-pointer min-h-[40px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Видалити</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl border border-dashed border-[#A67B51]/60 bg-[#F6F1EA]/70 py-10 px-4 flex flex-col items-center justify-center gap-2 text-center hover:border-[#424D35] transition-colors cursor-pointer"
            >
              <OleniaFlower className="w-11 h-10 text-[#A67B51]" />
              <span className="font-serif text-lg text-[#2A2623]">
                Поки що немає фотографій
              </span>
              <span className="text-xs text-[#5A514A]">
                Натисніть, щоб обрати одне або кілька фото з галереї телефону
              </span>
            </button>
          )}
        </section>

        {/* 1.5 ВІДЕО ВИРОБУ */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl text-[#2A2623]">
                Відео виробу (необов’язково)
              </h3>
              <p className="text-xs sm:text-sm text-[#5A514A] mt-0.5">
                Найкраще підходять вертикальні відео 10–30 сек (MP4, WebM або MOV до 50 МБ).
              </p>
            </div>

            <div>
              <input
                ref={videoInputRef}
                id="admin-video-upload"
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={handleVideoSelected}
                className="visually-hidden"
              />
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                disabled={videoUploadProgress !== null}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#424D35] bg-[#FCFBF8] text-[#2F3727] text-sm font-medium hover:bg-[#424D35] hover:text-[#FCFBF8] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
              >
                {videoUploadProgress !== null ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Video className="w-4 h-4" strokeWidth={1.7} />
                )}
                <span>
                  {videoUrl.trim() ? 'Замінити відео' : '+ Додати відео з телефону'}
                </span>
              </button>
            </div>
          </div>

          {videoUploadProgress !== null && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#424D35]/30 bg-[#424D35]/8 px-4 py-3 space-y-2"
            >
              <div className="flex items-center justify-between text-xs sm:text-sm text-[#2F3727] font-medium">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  Завантаження відео у сховище…
                </span>
                <span className="tabular-nums">{videoUploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#A67B51]/25 overflow-hidden">
                <div
                  className="h-full bg-[#424D35] transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.max(4, videoUploadProgress))}%` }}
                />
              </div>
            </div>
          )}

          {videoUrl.trim() ? (
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 rounded-xl border border-[#A67B51]/35 bg-[#F6F1EA] p-3.5">
              <div className="relative w-full max-w-[240px] aspect-[4/5] rounded-lg overflow-hidden bg-[#2A2623] border border-[#A67B51]/30 shrink-0">
                <video
                  src={videoUrl.trim()}
                  poster={images[0] || undefined}
                  width={480}
                  height={600}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-[#5A514A] leading-relaxed">
                  На вітрині з’явиться акуратна позначка «Відео», а у картці товару покупець зможе переглянути ролик зі звуком чи без.
                </p>

                <button
                  type="button"
                  onClick={() => void handleRemoveVideo()}
                  disabled={videoUploadProgress !== null}
                  className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#9E4747]/35 bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#8C3333] hover:bg-[#9E4747]/10 disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Видалити відео</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6B615A] italic">
              Якщо відео не додано, у картці показуватимуться лише фотографії.
            </p>
          )}
        </section>

        {/* 2. ОСНОВНІ ПОЛЯ */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-5 shadow-xs">
          <h3 className="font-serif text-xl sm:text-2xl text-[#2A2623]">
            Основна інформація
          </h3>

          <div className="space-y-1.5">
            <label htmlFor="product-name" className="block text-sm font-medium text-[#2A2623]">
              Назва виробу <span className="text-[#9E4747]" aria-hidden="true">*</span>
            </label>
            <input
              id="product-name"
              name="name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSavedSuccess(false);
              }}
              placeholder="Наприклад: Кардиган макраме «Сонячний льон»"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623] placeholder:text-[#8E8277]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="product-price" className="block text-sm font-medium text-[#2A2623]">
                Ціна в грн
              </label>
              <input
                id="product-price"
                name="price"
                type="text"
                inputMode="numeric"
                value={priceInput}
                onChange={(e) => {
                  setPriceInput(e.target.value);
                  setSavedSuccess(false);
                }}
                aria-describedby="price-hint"
                placeholder="Наприклад: 3800"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623] placeholder:text-[#8E8277]"
              />
              <p id="price-hint" className="text-xs text-[#5A514A]">
                Залиште порожнім, щоб на сайті писало «Ціна за запитом»
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#2A2623]">Статус</span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Статус наявності">
                <button
                  type="button"
                  role="radio"
                  aria-checked={status === 'in_stock'}
                  onClick={() => {
                    setStatus('in_stock');
                    setSavedSuccess(false);
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    status === 'in_stock'
                      ? 'bg-[#424D35] text-[#FCFBF8] border-[#424D35]'
                      : 'bg-[#F6F1EA]/60 text-[#2A2623] border-[#A67B51]/45'
                  }`}
                >
                  В наявності
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={status === 'made_to_order'}
                  onClick={() => {
                    setStatus('made_to_order');
                    setSavedSuccess(false);
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    status === 'made_to_order'
                      ? 'bg-[#7A5734] text-[#FCFBF8] border-[#7A5734]'
                      : 'bg-[#F6F1EA]/60 text-[#2A2623] border-[#A67B51]/45'
                  }`}
                >
                  Під замовлення
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="product-category" className="block text-sm font-medium text-[#2A2623]">
                Категорія
              </label>
              <select
                id="product-category"
                name="category"
                value={category}
                onChange={(e) => {
                  handleCategoryChange(e.target.value as ProductCategoryId);
                  setSavedSuccess(false);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623]"
              >
                {CATALOG_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="product-subcategory" className="block text-sm font-medium text-[#2A2623]">
                Підкатегорія
              </label>
              <select
                id="product-subcategory"
                name="subcategory"
                value={subcategory}
                onChange={(e) => {
                  setSubcategory(e.target.value);
                  setSavedSuccess(false);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623]"
              >
                {currentSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#2A2623]">Для кого</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Для кого виріб">
              {(
                [
                  { id: 'women', label: 'Для неї' },
                  { id: 'men', label: 'Для нього' },
                  { id: 'unisex', label: 'Унісекс' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={audience === opt.id}
                  onClick={() => {
                    setAudience(opt.id);
                    setSavedSuccess(false);
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    audience === opt.id
                      ? 'bg-[#2A2623] text-[#FCFBF8] border-[#2A2623]'
                      : 'bg-[#F6F1EA]/60 text-[#2A2623] border-[#A67B51]/45'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-3 pt-1 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => {
                setIsVisible(e.target.checked);
                setSavedSuccess(false);
              }}
              className="w-5 h-5 accent-[#424D35] rounded cursor-pointer"
            />
            <span className="text-sm text-[#2A2623]">
              Показувати виріб на вітрині сайту
            </span>
          </label>
        </section>

        {/* 3. ОПИС ТА ЗГОРТАНИЙ БЛОК ХАРАКТЕРИСТИК */}
        <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-5 shadow-xs">
          <h3 className="font-serif text-xl sm:text-2xl text-[#2A2623]">
            Опис та деталі
          </h3>

          <div className="space-y-1.5">
            <label htmlFor="product-description" className="block text-sm font-medium text-[#2A2623]">
              Опис виробу
            </label>
            <textarea
              id="product-description"
              name="description"
              rows={5}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setSavedSuccess(false);
              }}
              placeholder="Розкажіть про настрій виробу, матеріали, відчуття та як він сидить..."
              className="w-full px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623] placeholder:text-[#8E8277]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="product-styling" className="block text-sm font-medium text-[#2A2623]">
              Порада зі стилізації <span className="text-xs font-normal text-[#5A514A]">(необов’язково)</span>
            </label>
            <textarea
              id="product-styling"
              name="stylingNote"
              rows={3}
              value={stylingNote}
              onChange={(e) => {
                setStylingNote(e.target.value);
                setSavedSuccess(false);
              }}
              placeholder="З чим найкраще поєднувати виріб (наприклад, з базовою комбінацією або джинсами)"
              className="w-full px-4 py-3 rounded-xl border border-[#A67B51]/45 bg-[#F6F1EA]/45 text-[#2A2623] placeholder:text-[#8E8277]"
            />
          </div>

          <details
            open={specsOpen}
            onToggle={(e) => setSpecsOpen((e.currentTarget as HTMLDetailsElement).open)}
            className="rounded-xl border border-[#A67B51]/35 bg-[#F6F1EA]/65 p-4"
          >
            <summary className="flex items-center justify-between gap-2 cursor-pointer font-serif text-lg text-[#2A2623] list-none select-none min-h-[36px]">
              <span>Характеристики (розмір, колір, матеріал, техніка)</span>
              <ChevronDown
                className={`w-5 h-5 text-[#6D5034] transition-transform ${
                  specsOpen ? 'rotate-180' : ''
                }`}
              />
            </summary>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="spec-size" className="block text-xs uppercase tracking-[0.14em] text-[#5A514A]">
                  Розмір
                </label>
                <input
                  id="spec-size"
                  type="text"
                  value={size}
                  onChange={(e) => {
                    setSize(e.target.value);
                    setSavedSuccess(false);
                  }}
                  placeholder="Наприклад: S–M або за замірами"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#A67B51]/40 bg-[#FCFBF8] text-sm text-[#2A2623]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="spec-color" className="block text-xs uppercase tracking-[0.14em] text-[#5A514A]">
                  Колір
                </label>
                <input
                  id="spec-color"
                  type="text"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    setSavedSuccess(false);
                  }}
                  placeholder="Наприклад: Молочний, олива"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#A67B51]/40 bg-[#FCFBF8] text-sm text-[#2A2623]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="spec-material" className="block text-xs uppercase tracking-[0.14em] text-[#5A514A]">
                  Матеріал
                </label>
                <input
                  id="spec-material"
                  type="text"
                  value={material}
                  onChange={(e) => {
                    setMaterial(e.target.value);
                    setSavedSuccess(false);
                  }}
                  placeholder="Наприклад: Бавовняний шнур / Alize Puffy Fine"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#A67B51]/40 bg-[#FCFBF8] text-sm text-[#2A2623]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="spec-technique" className="block text-xs uppercase tracking-[0.14em] text-[#5A514A]">
                  Техніка
                </label>
                <input
                  id="spec-technique"
                  type="text"
                  value={technique}
                  onChange={(e) => {
                    setTechnique(e.target.value);
                    setSavedSuccess(false);
                  }}
                  placeholder="Наприклад: Авторське макраме"
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#A67B51]/40 bg-[#FCFBF8] text-sm text-[#2A2623]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="spec-author" className="block text-xs uppercase tracking-[0.14em] text-[#5A514A]">
                  Авторство
                </label>
                <input
                  id="spec-author"
                  type="text"
                  value={author}
                  onChange={(e) => {
                    setAuthor(e.target.value);
                    setSavedSuccess(false);
                  }}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#A67B51]/40 bg-[#FCFBF8] text-sm text-[#2A2623]"
                />
              </div>
            </div>
          </details>
        </section>

        {/* Зона видалення виробу */}
        {!isNew && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => deleteDialogRef.current?.showModal()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#9E4747]/45 bg-[#FCFBF8] text-sm font-medium text-[#8C3333] hover:bg-[#9E4747]/10 transition-colors cursor-pointer min-h-[48px]"
            >
              <Trash2 className="w-4 h-4" />
              <span>Видалити виріб</span>
            </button>
          </div>
        )}

        {/* Закріплена нижня панель збереження */}
        <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 px-4 sm:px-5 py-3.5 bg-[#FCFBF8]/95 backdrop-blur-md border-t sm:border border-[#A67B51]/45 sm:rounded-2xl shadow-[0_-10px_28px_-14px_rgba(42,38,35,0.28)] space-y-2">
          {errorMsg && (
            <p
              role="alert"
              className="text-xs sm:text-sm text-[#8C3333] bg-[#9E4747]/10 border border-[#9E4747]/30 rounded-xl px-3.5 py-2"
            >
              {errorMsg}
            </p>
          )}

          {savedSuccess && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[#2F3727] bg-[#424D35]/12 border border-[#424D35]/30 rounded-xl px-3.5 py-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#424D35] shrink-0" />
              <span>Збережено! Зміни вже на сайті</span>
            </p>
          )}

          <button
            type="submit"
            disabled={saving || Boolean(uploadingStatus) || videoUploadProgress !== null}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm sm:text-base font-medium hover:bg-[#2F3727] disabled:opacity-60 transition-colors cursor-pointer min-h-[52px]"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {saving
                ? 'Зберігаємо...'
                : isNew
                  ? 'Опублікувати виріб на сайт'
                  : 'Зберегти зміни'}
            </span>
          </button>
        </div>
      </form>

      {/* Нативний <dialog> підтвердження видалення (без role="dialog" / aria-modal, autofocus на безпечній дії) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="confirm-delete-product-title"
        onCancel={(e) => {
          if (deleting) e.preventDefault();
        }}
        onClick={(e) => {
          if (e.target === deleteDialogRef.current && !deleting) {
            deleteDialogRef.current.close();
          }
        }}
        className="m-auto w-[min(92vw,420px)] rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] p-6 text-[#2A2623] shadow-2xl backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs"
      >
        <div className="space-y-4">
          <h1 id="confirm-delete-product-title" className="font-serif text-2xl text-[#2A2623]">
            Видалити цей виріб?
          </h1>
          <p className="text-sm text-[#5A514A] leading-relaxed">
            Виріб «{initialProduct?.name}» буде видалено з каталогу. Якщо ви хочете просто тимчасово прибрати його з вітрини — краще скористайтеся кнопкою «Приховати» (око).
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              disabled={deleting}
              onClick={() => deleteDialogRef.current?.close()}
              className="w-full sm:w-auto px-5 py-3 rounded-full border border-[#A67B51]/60 bg-[#F6F1EA] text-sm font-medium text-[#2A2623] cursor-pointer min-h-[48px]"
            >
              Скасувати
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#8C3333] text-[#FCFBF8] text-sm font-medium hover:bg-[#722626] disabled:opacity-60 cursor-pointer min-h-[48px]"
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Так, видалити</span>
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
