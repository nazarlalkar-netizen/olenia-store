/**
 * ============================================================================
 * КАТАЛОГ ТОВАРІВ БРЕНДУ OLENIA (created with soul)
 * ============================================================================
 * У цьому файлі зберігається весь асортимент інтернет-магазину.
 * Щоб оновити товар, змінити статус, додати ціну або замінити фото:
 * 1. Знайдіть потрібний об’єкт у масиві `products`.
 * 2. Для ціни вкажіть число у гривнях (наприклад: `price: 3800`)
 *    або `null`, щоб на сайті показувалося «Ціна за запитом».
 * 3. Фотографії зберігайте в папці `public/images/products/` — тоді в масиві
 *    `images` достатньо вказати шлях `/images/products/назва-файлу.jpg`.
 */

export type ProductCategoryId = 'macrame' | 'knitted' | 'accessories';

export type ProductAudience = 'women' | 'men' | 'unisex';

export type ProductStatus = 'in_stock' | 'made_to_order';

export interface ProductSpecs {
  /** Розмір або параметри посадки */
  size: string;
  /** Відтінок / поєднання кольорів */
  color: string;
  /** Матеріал (бавовняний шнур, Alize Puffy Fine, намистини тощо) */
  material: string;
  /** Техніка виконання */
  technique: string;
  /** Автор виробу */
  author: string;
}

export interface Product {
  /** Унікальний ідентифікатор товару (латиницею без пробілів) */
  id: string;
  /** Читабельний slug для посилань ?product=<slug> (опційно, за замовчуванням id) */
  slug?: string;
  /** Назва виробу */
  name: string;
  /** Основна категорія каталогу */
  category: ProductCategoryId;
  /** Підкатегорія всередині розділу */
  subcategory: string;
  /** Аудиторія (важливо для швидкого переходу «Для неї» / «Для нього» та розділу аксесуарів) */
  audience: ProductAudience;
  /** Статус наявності: 'in_stock' («В наявності») або 'made_to_order' («Під замовлення») */
  status: ProductStatus;
  /** Ціна в грн або null для відображення «Ціна за запитом» */
  price: number | null;
  /**
   * Масив фотографій (перше фото — головне в каталозі,
   * друге — з’являється при наведенні курсора на десктопі або свайпі на телефоні)
   */
  images: string[];
  /** Опційне посилання на коротке зациклене відео (.mp4 / .webm) для картки товару */
  video?: string;
  /** Структуровані характеристики виробу */
  specs: ProductSpecs;
  /** Авторський опис виробу */
  description: string;
  /** Делікатна порада зі стилізації (наприклад, для напівпрозорих макраме-суконь) */
  stylingNote?: string;
  /** Масив id товарів для блоку «Доповніть образ» */
  recommendedIds: string[];
  /** Прапорець для особливих позицій на перших позиціях */
  featured?: boolean;
}

export interface CategoryDefinition {
  id: ProductCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  subcategories: string[];
}

/**
 * Офіційна структура категорій і підкатегорій каталогу OLENIA.
 * Якщо в певній підкатегорії наразі 0 товарів — на сайті автоматично
 * відображається стильна картка-запрошення на індивідуальне замовлення.
 */
export const CATALOG_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'macrame',
    label: 'Одяг Macramé',
    shortLabel: 'Macramé',
    description: 'Авторські сукні, кардигани, жилетки та акценти, сплетені вручну з бавовняного шнура.',
    subcategories: [
      'Сукні та туніки',
      'Кардигани та накидки',
      'Топи та корсети',
      'Декоративні елементи одягу',
    ],
  },
  {
    id: 'knitted',
    label: 'В’язаний одяг (Alize Puffy Fine)',
    shortLabel: 'В’язаний одяг',
    description: 'Неймовірно м’які, об’ємні кардигани та головні убори з гіпоалергенної плюшевої пряжі.',
    subcategories: [
      'Жіночі кардигани',
      'Чоловічі кардигани',
      'Светри та гольфи',
      'Головні убори',
    ],
  },
  {
    id: 'accessories',
    label: 'Аксесуари',
    shortLabel: 'Аксесуари',
    description: 'Жіночі, чоловічі та унісекс браслети, пояси-спідниці, брелоки й тримачі ручної роботи.',
    subcategories: [
      'Браслети',
      'Чокери та прикраси',
      'Пояси та декоративні аксесуари',
      'Аксесуари для одягу',
      'Комплекти аксесуарів',
      'Брелоки та тримачі',
    ],
  },
];

const DEFAULT_AUTHOR = 'Natali — створено вручну в одному екземплярі';

export const products: Product[] = [
  // =========================================================================
  // 1. ОДЯГ MACRAMÉ — Кардигани та накидки
  // =========================================================================
  {
    id: 'cardigan-jeans',
    name: 'Кардиган макраме «Джинс»',
    category: 'macrame',
    subcategory: 'Кардигани та накидки',
    audience: 'women',
    status: 'in_stock',
    price: null,
    featured: true,
    images: [
      '/images/products/cardigan-jeans-1.jpg',
      '/images/products/cardigan-jeans-2.jpg',
    ],
    specs: {
      size: 'S–M',
      color: 'Джинс',
      material: 'Якісний бавовняний шнур',
      technique: 'Макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Авторський кардиган ручної роботи, виконаний у техніці макраме. Виготовлений із якісного бавовняного шнура у красивому відтінку джинс. Кардиган легкий, оригінальний та добре доповнює як повсякденні, так і більш жіночні образи. Його можна носити поверх сукні, топа, футболки або комбінувати з джинсами чи брюками. Це не масмаркет — кожен виріб створений вручну та в одному екземплярі.',
    stylingNote:
      'Ідеально поєднується з базовими лляними сукнями молочного відтінку, білими топами або синім денімом.',
    recommendedIds: ['hip-scarf-blue-mesh', 'collar-white-blue', 'bracelet-olive-wood-beads'],
  },
  {
    id: 'cardigan-long-red-fringe',
    name: 'Довгий червоний макраме-кардиган із бахромою',
    category: 'macrame',
    subcategory: 'Кардигани та накидки',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    images: [
      '/images/products/cardigan-long-red-fringe-1.jpg',
      '/images/products/cardigan-long-red-fringe-2.jpg',
    ],
    specs: {
      size: 'XS–L (за вашими замірами)',
      color: 'Глибокий червоний',
      material: 'Бавовняний шнур преміум-якості',
      technique: 'Макраме, ручне зав’язування бахроми',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Виразний подовжений кардиган у техніці макраме, що створює ефектний силует у русі завдяки довгій пластичній бахромі. Кожен вузлик формує витончений геометричний візерунок, який привертає погляди та перетворює навіть найлаконічніший базовий образ на подіумний.',
    stylingNote:
      'Носіть поверх чорної або молочної сукні-комбінації чи поєднуйте з червоним поясом-спідницею для цілісного арт-образу.',
    recommendedIds: ['belt-skirt-red-fringe', 'tunic-black-openwork', 'bracelet-black-silver-beads'],
  },

  // =========================================================================
  // 1. ОДЯГ MACRAMÉ — Сукні та туніки
  // =========================================================================
  {
    id: 'tunic-blue-beads',
    name: 'Синя сукня-туніка з намистинами',
    category: 'macrame',
    subcategory: 'Сукні та туніки',
    audience: 'women',
    status: 'in_stock',
    price: null,
    featured: true,
    images: [
      '/images/products/tunic-blue-beads-1.jpg',
      '/images/products/tunic-blue-beads-2.jpg',
    ],
    specs: {
      size: 'S–M (регулюється зав’язками)',
      color: 'Насичений синій, сріблясті намистини',
      material: 'Шовковистий шнур, металізовані намистини',
      technique: 'Ажурне макраме, ручна інкрустація намистинами',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Ефектна авторська сукня-туніка ручної роботи з акцентованим ліфом, розшитим десятками сріблястих намистин, та повітряною сітчастою спідницею з бахромою. Виріб делікатно підкреслює талію й додає образу витонченої чуттєвості.',
    stylingNote:
      'Для пляжних чи курортних образів туніку можна одягати поверх купальника, а для вечірніх або міських виходів — комбінувати з тонкою базовою сукнею-підкладкою або боді.',
    recommendedIds: ['hip-scarf-blue-mesh', 'bracelet-white-silver-rhinestones', 'collar-white-blue'],
  },
  {
    id: 'tunic-black-emerald-gold',
    name: 'Чорно-смарагдова сукня-туніка із золотими нитками та бахромою',
    category: 'macrame',
    subcategory: 'Сукні та туніки',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    images: [
      '/images/products/tunic-black-emerald-gold-1.jpg',
      '/images/products/tunic-black-emerald-gold-2.jpg',
    ],
    specs: {
      size: 'Індивідуально за замірами',
      color: 'Чорний, смарагдовий, делікатне золото',
      material: 'Плетений шнур з вкрапленням золотої люрексової нитки',
      technique: 'Авторське макраме з бахромою',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Розкішне поєднання глибокого чорного, благородного смарагдового відтінку та тонких золотих ниток, що м’яко мерехтять при вечірньому світлі. Довга бахрома створює грайливий ритм під час кожного кроку.',
    stylingNote:
      'Оскільки плетіння має делікатну ажурну фактуру, радимо поєднувати туніку з лаконічною чорною підкладкою, шовковою комбінацією або купальником.',
    recommendedIds: ['belt-skirt-black-fringe', 'cape-choker-black-fringe', 'bracelet-amber-beads'],
  },
  {
    id: 'tunic-black-openwork',
    name: 'Чорна ажурна туніка з відкритими плечима',
    category: 'macrame',
    subcategory: 'Сукні та туніки',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    images: [
      '/images/products/tunic-black-openwork-1.jpg',
      '/images/products/tunic-black-openwork-2.jpg',
    ],
    specs: {
      size: 'S–M або під замовлення',
      color: 'Глибокий чорний',
      material: 'М’який матовий бавовняний шнур',
      technique: 'Ажурне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Витончена чорна туніка з відкритою лінією плечей, що підкреслює ключиці й створює легкий бохо-шик силует. Ажурне плетіння дозволяє почуватися комфортно в теплу пору року та формує багатошарові вечірні образи.',
    stylingNote:
      'Чудово виглядає поверх мінімалістичного топа на тонких бретелях, чорного купальника або шовкової сукні-футляра.',
    recommendedIds: ['belt-skirt-black-fringe', 'bracelet-black-silver-beads', 'cape-choker-black-fringe'],
  },

  // =========================================================================
  // 1. ОДЯГ MACRAMÉ — Топи та корсети
  // =========================================================================
  {
    id: 'vest-sweet-caramel',
    name: 'Жилетка «Солодка карамель» (яскраво-рожева)',
    category: 'macrame',
    subcategory: 'Топи та корсети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/vest-sweet-caramel-1.jpg',
      '/images/products/vest-sweet-caramel-2.jpg',
    ],
    specs: {
      size: 'S–M',
      color: 'Яскраво-рожевий («Солодка карамель»)',
      material: 'Бавовняний шнур',
      technique: 'Щільне структурне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Смілива, життєрадісна жилетка-топ насиченого рожевого кольору, сплетена вручну. Структурний візерунок красиво тримає форму і робить цю річ центральним акцентом гардероба.',
    stylingNote:
      'Стилізуйте поверх білої бавовняної сорочки оверсайз, базової футболки або на оголене тіло влітку зі світлими брюками палаццо.',
    recommendedIds: ['belt-skirt-milk-fringe', 'bracelet-white-multicolor-rhinestones', 'puffy-beret-white'],
  },
  {
    id: 'vest-grey-blue-beads',
    name: 'Сіро-блакитна жилетка з намистинами',
    category: 'macrame',
    subcategory: 'Топи та корсети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/vest-grey-blue-beads-1.jpg',
      '/images/products/vest-grey-blue-beads-2.jpg',
    ],
    specs: {
      size: 'S–M',
      color: 'Спокійний сіро-блакитний, перлинні намистини',
      material: 'Бавовняний шнур, декоративні намистини',
      technique: 'Макраме з вплетенням намистин',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Делікатна жилетка припиленого сіро-блакитного відтінку, прикрашена акуратними намистинами. Спокійний природний колір легко вписується в капсульний гардероб та додає образу авторської глибини.',
    recommendedIds: ['cardigan-jeans', 'collar-white-blue', 'bracelet-white-silver-rhinestones'],
  },

  // =========================================================================
  // 1. ОДЯГ MACRAMÉ — Декоративні елементи одягу
  // =========================================================================
  {
    id: 'cape-choker-black-fringe',
    name: 'Чорна накидка-чокер на плечі з довгою бахромою',
    category: 'macrame',
    subcategory: 'Декоративні елементи одягу',
    audience: 'women',
    status: 'in_stock',
    price: null,
    featured: true,
    images: [
      '/images/products/cape-choker-black-fringe-1.jpg',
      '/images/products/cape-choker-black-fringe-2.jpg',
    ],
    specs: {
      size: 'Універсальний (XS–L)',
      color: 'Чорний',
      material: 'Пластичний шнур преміум-якості',
      technique: 'Скульптурне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Драматичний та водночас неймовірно витончений акцент для плечей: поєднує фактурний плетений чокер на шиї та довгі нитки-рукави з бахромою, які м’яко огортають руки під час руху. Миттєво перетворює лаконічну сукню, корсет чи боді на арт-образ.',
    recommendedIds: ['belt-skirt-black-fringe', 'tunic-black-openwork', 'bracelet-black-silver-beads'],
  },
  {
    id: 'collar-white-blue',
    name: 'Біло-синій макраме-комірець',
    category: 'macrame',
    subcategory: 'Декоративні елементи одягу',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/collar-white-blue-1.jpg',
      '/images/products/collar-white-blue-2.jpg',
    ],
    specs: {
      size: 'Універсальний (зав’язується стрічками)',
      color: 'Молочно-білий із синім акцентом',
      material: 'Тонка мерсеризована бавовна',
      technique: 'Мікро-макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Ніжний знімний комірець ручної роботи, що нагадує тендітне старовинне мереживо в сучасному прочитанні. Додає вишуканості базовому светру, сорочці, сукні або жакету.',
    recommendedIds: ['cardigan-jeans', 'puffy-cardigan-navy-oversize', 'bracelet-white-silver-rhinestones'],
  },

  // =========================================================================
  // 2. В’ЯЗАНИЙ ОДЯГ (ALIZE PUFFY FINE)
  // =========================================================================
  {
    id: 'puffy-cardigan-white-cables',
    name: 'Білий в’язаний кардиган із косами та поясом',
    category: 'knitted',
    subcategory: 'Жіночі кардигани',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    featured: true,
    images: [
      '/images/products/puffy-cardigan-white-cables-1.jpg',
      '/images/products/puffy-cardigan-white-cables-2.jpg',
    ],
    specs: {
      size: 'XS–L (за вашими замірами)',
      color: 'Чистий молочно-білий',
      material: 'Гіпоалергенна плюшева пряжа Alize Puffy Fine',
      technique: 'Ручне безспицеве в’язання (фактурні коси)',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Хмаринковий кардиган, у який хочеться загорнутися. Об’ємні рельєфні коси створюються руками петля за петлею з ніжної пряжі Alize Puffy Fine, а в’язаний пояс дозволяє м’яко підкреслити талію або носити кардиган вільно.',
    recommendedIds: ['puffy-beret-white', 'belt-skirt-milk-fringe', 'bracelet-white-silver-rhinestones'],
  },
  {
    id: 'puffy-cardigan-navy-oversize',
    name: 'Темно-синій об’ємний в’язаний кардиган',
    category: 'knitted',
    subcategory: 'Жіночі кардигани',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    images: [
      '/images/products/puffy-cardigan-navy-oversize-1.jpg',
      '/images/products/puffy-cardigan-navy-oversize-2.jpg',
    ],
    specs: {
      size: 'S–XL (оверсайз посадка)',
      color: 'Глибокий темно-синій',
      material: 'Alize Puffy Fine',
      technique: 'Ручне плюшеве в’язання',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Стильний об’ємний кардиган насиченого темно-синього відтінку, що зігріває, мов легке улюблене покривало, але виглядає зібрано та благородно. Не колеться, неймовірно м’який на дотик і чудово тримає форму.',
    recommendedIds: ['collar-white-blue', 'puffy-beret-white', 'bracelet-black-silver-beads'],
  },
  {
    id: 'puffy-beret-white',
    name: 'Білий в’язаний берет',
    category: 'knitted',
    subcategory: 'Головні убори',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/puffy-beret-white-1.jpg',
      '/images/products/puffy-beret-white-2.jpg',
    ],
    specs: {
      size: '55–58 см (або під обхват голови)',
      color: 'Молочно-білий',
      material: 'Alize Puffy Fine',
      technique: 'Ручне в’язання',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Ніжний пухнастий берет, що створює паризький затишний настрій у прохолодні дні. Не електризує волосся, м’яко сідає по формі голови та ідеально доповнює білий в’язаний кардиган із косами.',
    recommendedIds: ['puffy-cardigan-white-cables', 'puffy-cardigan-navy-oversize', 'bracelet-white-silver-rhinestones'],
  },

  // =========================================================================
  // 3. АКСЕСУАРИ — Жіночі: Браслети
  // =========================================================================
  {
    id: 'bracelet-white-silver-rhinestones',
    name: 'Білий браслет зі сріблястими стразами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-white-silver-rhinestones-1.jpg',
      '/images/products/bracelet-white-silver-rhinestones-2.jpg',
    ],
    specs: {
      size: 'Регульована застібка (15–19 см)',
      color: 'Білий, сріблясте сяйво',
      material: 'Вощений / шовковий шнур, скляні стрази',
      technique: 'Ручне плетіння макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Світлий делікатний браслет із легким кришталевим блиском. Акуратно лягає на зап’ястя, підкреслюючи витонченість рук як у будні, так і на особливих подіях.',
    recommendedIds: ['puffy-cardigan-white-cables', 'tunic-blue-beads', 'bracelet-white-multicolor-rhinestones'],
  },
  {
    id: 'bracelet-white-multicolor-rhinestones',
    name: 'Білий браслет із різнокольоровими стразами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-white-multicolor-rhinestones-1.jpg',
      '/images/products/bracelet-white-multicolor-rhinestones-2.jpg',
    ],
    specs: {
      size: 'Регульована застібка (15–19 см)',
      color: 'Білий, пастельно-райдужні стрази',
      material: 'Міцний плетений шнур, кольорові стрази',
      technique: 'Ручне плетіння макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Свіжий літній акцент із делікатними переливами різнобарвних камінців на білосніжному плетінні. Легко комбінується в сетах із кількох браслетів.',
    recommendedIds: ['vest-sweet-caramel', 'bracelet-white-silver-rhinestones', 'belt-skirt-milk-fringe'],
  },
  {
    id: 'bracelet-amber-beads',
    name: 'Браслет із бурштиновими намистинами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-amber-beads-1.jpg',
      '/images/products/bracelet-amber-beads-2.jpg',
    ],
    specs: {
      size: 'Регульований розмір (15–20 см)',
      color: 'Теплий медово-бурштиновий, бежевий шнур',
      material: 'Плетений шнур, намистини під бурштин',
      technique: 'Макраме з інкрустацією',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Сонячний теплий браслет із прозорими бурштиновими намистинами, які нагадують краплі вечірнього світла. Гармонійно доповнює лляний та в’язаний одяг.',
    recommendedIds: ['tunic-black-emerald-gold', 'bracelet-brown-glossy-beads', 'bracelet-olive-wood-beads'],
  },
  {
    id: 'bracelet-black-silver-beads',
    name: 'Чорний браслет зі сріблястими намистинами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-black-silver-beads-1.jpg',
      '/images/products/bracelet-black-silver-beads-2.jpg',
    ],
    specs: {
      size: 'Регульована застібка (15–19 см)',
      color: 'Глибокий чорний, срібло',
      material: 'Чорний шнур, металізовані намистини',
      technique: 'Ручне плетіння макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Лаконічний та елегантний контраст чорного плетіння і холодних сріблястих акцентів. Універсальна прикраса для монохромних і вечірніх образів.',
    recommendedIds: ['cape-choker-black-fringe', 'belt-skirt-black-fringe', 'tunic-black-openwork'],
  },
  {
    id: 'bracelet-olive-wood-beads',
    name: 'Оливковий браслет із дерев’яними намистинами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-olive-wood-beads-1.jpg',
      '/images/products/bracelet-olive-wood-beads-2.jpg',
    ],
    specs: {
      size: 'Регульований (15,5–19,5 см)',
      color: 'Природна олива, натуральне дерево',
      material: 'Бавовняний шнур, дерев’яні намистини',
      technique: 'Природне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Браслет у фірмовому відтінку «Гармонія» з живими дерев’яними намистинами. Створений для поціновувачів природних фактур та спокійного slow-fashion стилю.',
    recommendedIds: ['cardigan-jeans', 'holder-black-wood-beads', 'bracelet-amber-beads'],
  },
  {
    id: 'bracelet-brown-glossy-beads',
    name: 'Коричневий браслет із глянцевими намистинами',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-brown-glossy-beads-1.jpg',
      '/images/products/bracelet-brown-glossy-beads-2.jpg',
    ],
    specs: {
      size: 'Регульована застібка (15–19,5 см)',
      color: 'Шоколадно-коричневий, каштановий глянець',
      material: 'Вощений шнур, глянцеві намистини',
      technique: 'Ручне плетіння',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Теплий каштановий браслет із делікатним дзеркальним блиском намистин. Ідеально доповнює бежеві, молочні та оливкові відтінки одягу.',
    recommendedIds: ['bracelet-amber-beads', 'belt-skirt-milk-fringe', 'bracelet-olive-wood-beads'],
  },

  // =========================================================================
  // 3. АКСЕСУАРИ — Жіночі: Пояси та декоративні аксесуари
  // =========================================================================
  {
    id: 'belt-skirt-milk-fringe',
    name: 'Молочний пояс-спідниця з бахромою',
    category: 'accessories',
    subcategory: 'Пояси та декоративні аксесуари',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/belt-skirt-milk-fringe-1.jpg',
      '/images/products/belt-skirt-milk-fringe-2.jpg',
    ],
    specs: {
      size: 'Регулюється зав’язками (талія/стегна 62–98 см)',
      color: 'Теплий молочний',
      material: 'Натуральний бавовняний шнур',
      technique: 'Макраме, пластична бахрома',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Ніжний пояс-баска у світлому молочному кольорі, який можна пов’язати на талію або стегна поверх сукні, брюк, спідниці чи пляжного образу. Додає руху та авторського шарму.',
    recommendedIds: ['vest-sweet-caramel', 'puffy-cardigan-white-cables', 'bracelet-brown-glossy-beads'],
  },
  {
    id: 'belt-skirt-black-fringe',
    name: 'Чорний пояс-спідниця з бахромою',
    category: 'accessories',
    subcategory: 'Пояси та декоративні аксесуари',
    audience: 'women',
    status: 'in_stock',
    price: null,
    featured: true,
    images: [
      '/images/products/belt-skirt-black-fringe-1.jpg',
      '/images/products/belt-skirt-black-fringe-2.jpg',
    ],
    specs: {
      size: 'Регулюється (62–100 см)',
      color: 'Чорний',
      material: 'Щільний шнур, довга бахрома',
      technique: 'Фігурне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Ажурний пояс-спідниця з об’ємними плетеними ромбами на талії та довгою струмливою бахромою. Бездоганно поєднується з чорною накидкою-чокером на плечі або базовими сукнями й штанами.',
    recommendedIds: ['cape-choker-black-fringe', 'tunic-black-openwork', 'bracelet-black-silver-beads'],
  },
  {
    id: 'belt-skirt-red-fringe',
    name: 'Червоний пояс-спідниця з бахромою',
    category: 'accessories',
    subcategory: 'Пояси та декоративні аксесуари',
    audience: 'women',
    status: 'made_to_order',
    price: null,
    images: [
      '/images/products/belt-skirt-red-fringe-1.jpg',
      '/images/products/belt-skirt-red-fringe-2.jpg',
    ],
    specs: {
      size: 'Регулюється під ваші мірки',
      color: 'Насичений червоний',
      material: 'Бавовняний шнур',
      technique: 'Макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Сміливий акцентний пояс-спідниця, що створює ефектний рух під час ходьби чи танцю. Ідеальна пара до лаконічного чорного чи білого одягу.',
    recommendedIds: ['cardigan-long-red-fringe', 'tunic-black-openwork', 'bracelet-black-silver-beads'],
  },
  {
    id: 'hip-scarf-blue-mesh',
    name: 'Синя сітчаста спідниця-накидка на стегна',
    category: 'accessories',
    subcategory: 'Пояси та декоративні аксесуари',
    audience: 'women',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/hip-scarf-blue-mesh-1.jpg',
      '/images/products/hip-scarf-blue-mesh-2.jpg',
    ],
    specs: {
      size: 'Регулюється зав’язками (XS–XL)',
      color: 'Глибокий синій',
      material: 'Шовковистий плетений шнур',
      technique: 'Сітчасте макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Легка сітчаста накидка на стегна, яка красиво струмує під час ходьби. Чудовий варіант для відпочинку біля моря поверх купальника або як стильний багатошаровий акцент поверх джинсів чи шортів.',
    recommendedIds: ['tunic-blue-beads', 'cardigan-jeans', 'collar-white-blue'],
  },

  // =========================================================================
  // 3. АКСЕСУАРИ — Чоловічі та Унісекс
  // =========================================================================
  {
    id: 'bracelet-men-black-blue',
    name: 'Чоловічий плетений браслет (чорно-синій)',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'men',
    status: 'in_stock',
    price: null,
    featured: true,
    images: [
      '/images/products/bracelet-men-black-blue-1.jpg',
      '/images/products/bracelet-men-black-blue-2.jpg',
    ],
    specs: {
      size: 'Регулюється (17,5–22 см або під ваш обхват)',
      color: 'Чорний, глибокий синій',
      material: 'Зносостійкий плетений шнур / паракорд',
      technique: 'Щільне чоловіче плетіння',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Стриманий, міцний чоловічий браслет зі щільним фактурним плетінням у чорно-синій гамі. Комфортно тримається на руці, не боїться щоденного носіння та доповнює як casual-образи, так і годинник.',
    recommendedIds: ['bracelet-men-black-orange', 'holder-black-wood-beads', 'bracelet-men-khaki'],
  },
  {
    id: 'bracelet-men-black-orange',
    name: 'Чоловічий плетений браслет (чорно-помаранчевий)',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'men',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-men-black-orange-1.jpg',
      '/images/products/bracelet-men-black-orange-2.jpg',
    ],
    specs: {
      size: 'Регулюється (17,5–22 см)',
      color: 'Чорний, мідно-помаранчевий акцент',
      material: 'Зносостійкий плетений шнур',
      technique: 'Щільне плетіння',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Динамічне поєднання графітово-чорного та теплого помаранчевого кольорів. Акуратний чоловічий аксесуар ручної роботи з характером.',
    recommendedIds: ['bracelet-men-black-blue', 'bracelet-men-olive-yellow', 'holder-black-wood-beads'],
  },
  {
    id: 'bracelet-men-olive-yellow',
    name: 'Чоловічий плетений браслет (олива-жовтий)',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'men',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-men-olive-yellow-1.jpg',
      '/images/products/bracelet-men-olive-yellow-2.jpg',
    ],
    specs: {
      size: 'Регулюється (17,5–22 см)',
      color: 'Благородна олива, жовтий акцент',
      material: 'Міцний плетений шнур',
      technique: 'Ручне плетіння',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Символічне поєднання кольору оливи та теплого жовтого акценту. Надійне плетіння, приємне до шкіри, створене з турботою та увагою до кожної деталі.',
    recommendedIds: ['bracelet-men-khaki', 'keychain-black-yellow-flowers', 'holder-black-wood-beads'],
  },
  {
    id: 'bracelet-men-khaki',
    name: 'Чоловічий плетений браслет (хакі)',
    category: 'accessories',
    subcategory: 'Браслети',
    audience: 'men',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/bracelet-men-khaki-1.jpg',
      '/images/products/bracelet-men-khaki-2.jpg',
    ],
    specs: {
      size: 'Регулюється (17,5–22 см)',
      color: 'Хакі',
      material: 'Міцний матовий шнур',
      technique: 'Класичне чоловіче плетіння',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Монохромний браслет у відтінку хакі для тих, хто цінує мінімалізм, природну палітру та практичність ручної роботи на кожен день.',
    recommendedIds: ['bracelet-men-olive-yellow', 'bracelet-men-black-blue', 'holder-black-wood-beads'],
  },
  {
    id: 'holder-black-wood-beads',
    name: 'Чорний хендмейд-тримач із дерев’яними намистинами',
    category: 'accessories',
    subcategory: 'Брелоки та тримачі',
    audience: 'unisex',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/holder-black-wood-beads-1.jpg',
      '/images/products/holder-black-wood-beads-2.jpg',
    ],
    specs: {
      size: 'Універсальна фіксація (для пляшки / рушника / рюкзака)',
      color: 'Чорний, натуральне дерево',
      material: 'Щільний бавовняний шнур, дерев’яні намистини, карабін',
      technique: 'Функціональне макраме',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Практичний і водночас стильний унісекс-аксесуар для прогулянок, подорожей, йоги чи рюкзака. Надійно фіксує пляшку води, рушник або спорядження та виглядає як авторська деталь стилю.',
    recommendedIds: ['keychain-black-yellow-flowers', 'bracelet-men-khaki', 'bracelet-olive-wood-beads'],
  },
  {
    id: 'keychain-black-yellow-flowers',
    name: 'Чорно-жовтий брелок-ремінець із квіточками (21 см)',
    category: 'accessories',
    subcategory: 'Брелоки та тримачі',
    audience: 'unisex',
    status: 'in_stock',
    price: null,
    images: [
      '/images/products/keychain-black-yellow-flowers-1.jpg',
      '/images/products/keychain-black-yellow-flowers-2.jpg',
    ],
    specs: {
      size: 'Довжина 21 см',
      color: 'Чорний, сонячно-жовті та молочні квіточки',
      material: 'Міцний плетений шнур, металева фурнітура',
      technique: 'Фігурне плетіння з квітковим візерунком',
      author: DEFAULT_AUTHOR,
    },
    description:
      'Зручний ремінець-брелок на зап’ястя для ключів, чохла або сумочки, сплетений із ніжними сонячними квіточками на контрастному чорному фоні.',
    recommendedIds: ['holder-black-wood-beads', 'bracelet-men-olive-yellow', 'bracelet-amber-beads'],
  },
];

/**
 * Допоміжний пошук товарів за масивом id (для блоку «Доповніть образ»)
 */
export function getRecommendedProducts(ids: string[]): Product[] {
  return ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
}
