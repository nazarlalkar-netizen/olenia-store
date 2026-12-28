/**
 * ============================================================================
 * КОНФІГУРАЦІЯ БРЕНДУ OLENIA (created with soul)
 * ============================================================================
 * У цьому файлі зібрані всі контакти, посилання на соцмережі, налаштування
 * Telegram майстрині, способи доставки та текстові акценти бренду.
 * Щоб оновити будь-які дані на сайті — достатньо змінити значення нижче.
 */

export interface DeliveryOption {
  id: 'nova_poshta' | 'ukrposhta';
  label: string;
  description: string;
  placeholder: string;
}

export interface BrandConfig {
  /** Назва бренду */
  name: string;
  /** Фірмовий підпис */
  tagline: string;
  /** Головний слоган бренду */
  slogan: string;
  /** Ім’я авторки та майстрині */
  authorName: string;
  /** Локація / походження */
  origin: string;
  /**
   * Telegram @username майстрині (вказуйте БЕЗ символу @).
   * Використовується для прямих кнопок узгодження замірів та індивідуальних замовлень.
   */
  telegramUsername: string;
  /** Номер телефону / месенджери (опційно, для відображення в контактах) */
  contactEmail?: string;
  /** Посилання на соціальні мережі бренду */
  socials: {
    instagram: string;
    tiktokMain: string;
    tiktokBrand: string;
    /** Підставте актуальне посилання на Facebook-сторінку бренду */
    facebook: string;
  };
  /** Налаштування валюти та відображення цін */
  currency: {
    symbol: string;
    code: string;
    priceOnRequestText: string;
  };
  /** Варіанти доставки для форми замовлення в кошику */
  deliveryOptions: DeliveryOption[];
  /** Історія бренду для журнальної секції */
  story: {
    title: string;
    leadQuote: string;
    paragraphs: string[];
    closingQuote: string;
    values: Array<{
      id: 'nature' | 'handmade' | 'style' | 'conscious';
      title: string;
      description: string;
    }>;
  };
  /** Тексти для секції індивідуальних замовлень */
  customOrder: {
    title: string;
    subtitle: string;
    steps: Array<{
      step: string;
      title: string;
      description: string;
    }>;
    defaultTelegramMessage: string;
  };
}

export const brandConfig: BrandConfig = {
  name: 'OLENIA',
  tagline: 'created with soul',
  slogan: 'Коли краса має сенс',
  authorName: 'Natali',
  origin: 'Україна',

  // Замініть на актуальний Telegram username майстрині (без @)
  telegramUsername: 'natali_olenia',

  socials: {
    instagram: 'https://www.instagram.com/natali.life45',
    tiktokMain: 'https://www.tiktok.com/@oleniaaa0',
    tiktokBrand: 'https://www.tiktok.com/@oleniaaa02',
    // Плейсхолдер для Facebook: підставте ваше точне посилання
    facebook: 'https://www.facebook.com/',
  },

  currency: {
    symbol: '₴',
    code: 'UAH',
    priceOnRequestText: 'Ціна за запитом',
  },

  deliveryOptions: [
    {
      id: 'nova_poshta',
      label: 'Нова Пошта',
      description: 'У відділення, поштомат або кур’єром по Україні та Європі',
      placeholder: 'Наприклад: м. Київ, відділення №24 або поштомат №1105',
    },
    {
      id: 'ukrposhta',
      label: 'Укрпошта',
      description: 'Доставка по всій Україні та міжнародні відправлення',
      placeholder: 'Наприклад: м. Львів, індекс 79000, відділення №5',
    },
  ],

  story: {
    title: 'Історія бренду Olenia',
    leadQuote: 'Olenia — це більше, ніж речі. Це історія, яка живе у кожному виробі.',
    paragraphs: [
      'Olenia — квітка, якої немає в жодному ботанічному довіднику. Вона народилася колись зі слів маленької дівчинки. Дві квітки — Лілія і Олена. Дві донечки. Дві любові. І одна мрія.',
      'Через 16 років ця назва стала моєю. А тепер під нею народжуються речі, створені руками й душею.',
    ],
    closingQuote: 'Olenia — це ти. Це твоя історія. Це твоя краса. Це твій стиль.',
    values: [
      {
        id: 'nature',
        title: 'Натхнення природою',
        description: 'Природні відтінки, органічні лінії, бавовна та тактильні фактури.',
      },
      {
        id: 'handmade',
        title: 'Ручна робота',
        description: 'Кожен вузлик макраме та кожна петля в’яжуться вручну без шаблонів.',
      },
      {
        id: 'style',
        title: 'Унікальний стиль',
        description: 'Вироби в єдиному екземплярі або за вашими індивідуальними мірками.',
      },
      {
        id: 'conscious',
        title: 'Свідоме споживання',
        description: 'Повільна мода (slow fashion): речі, що залишаються з вами на роки.',
      },
    ],
  },

  customOrder: {
    title: 'Індивідуальне замовлення',
    subtitle:
      'Якщо ви хочете виріб в іншому відтінку, довжині чи ідеально посаджений саме по вашій фігурі — Natali створить його спеціально для вас.',
    steps: [
      {
        step: '01',
        title: 'Обираєте ідею або модель',
        description:
          'Знайдіть натхнення у каталозі або розкажіть про своє бачення сукні, кардигану чи аксесуару.',
      },
      {
        step: '02',
        title: 'Узгоджуєте деталі в Telegram',
        description:
          'Пишете напряму майстрині, щоб підібрати відтінок нитки, фактуру, намистини та зняти комфортні заміри.',
      },
      {
        step: '03',
        title: 'Отримуєте свій унікальний виріб',
        description:
          'Виріб створюється вручну саме для вас і дбайливо пакується у фірмову естетику Olenia.',
      },
    ],
    defaultTelegramMessage:
      'Доброго дня, Natali! Хочу обговорити індивідуальне замовлення виробу Olenia.',
  },
};

/**
 * Допоміжна функція для формування прямого посилання в Telegram майстрині
 * з автоматично підставленим привітальним текстом.
 */
export function buildTelegramDirectUrl(message?: string): string {
  const username = brandConfig.telegramUsername.replace(/^@/, '').trim();
  const baseUrl = `https://t.me/${username}`;
  if (!message) return baseUrl;
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

/**
 * Готове повідомлення для узгодження замірів або іншого кольору конкретного виробу.
 */
export function buildTelegramProductInquiryUrl(productName: string): string {
  const message = `Доброго дня! Хочу узгодити заміри або індивідуальний колір для виробу: ${productName}`;
  return buildTelegramDirectUrl(message);
}

/**
 * Готове повідомлення для запиту порожньої підкатегорії або індивідуального пошиття.
 */
export function buildTelegramSubcategoryInquiryUrl(
  categoryLabel: string,
  subcategoryLabel?: string
): string {
  const target = subcategoryLabel
    ? `«${subcategoryLabel}» (${categoryLabel})`
    : `«${categoryLabel}»`;
  const message = `Доброго дня, Natali! Цікавить індивідуальне замовлення у напрямку ${target}. Підкажіть, будь ласка, щодо доступних кольорів та термінів.`;
  return buildTelegramDirectUrl(message);
}
