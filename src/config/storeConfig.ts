import type { Category, JacketSize, OrderStatus, ShirtSize } from '../types/store';

// Boshqaruvchi Gmail manzili (firestore.rules dagi manzil bilan bir xil bo'lishi shart)
export const ADMIN_EMAIL = 'sidiqovismoil202@gmail.com';
export const STORE_NAME = 'MARDON';
export const HERO_IMAGE = '/src/assets/images/hero_menswear_editorial_1798093787592.jpg';

export const SHIRT_SIZES: readonly ShirtSize[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
export const JACKET_SIZES: readonly JacketSize[] = ['46', '48', '50', '52', '54', '56'];

export const CATEGORY_LABELS: Record<Category, string> = {
  koylak: "Erkaklar ko'ylaklari",
  kurtka: 'Erkaklar kurtkalari',
};

export const CATEGORY_SHORT_LABELS: Record<Category, string> = {
  koylak: "Ko'ylaklar",
  kurtka: 'Kurtkalar',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  yangi: 'Yangi',
  tasdiqlandi: 'Tasdiqlandi',
  yetkazildi: 'Yetkazildi',
};

export function getSizesForCategory(category: Category): readonly string[] {
  return category === 'koylak' ? SHIRT_SIZES : JACKET_SIZES;
}

export function formatPriceUZS(amount: number): string {
  const rounded = Math.round(amount || 0);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

export function formatOrderDate(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number' || typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function generateOrderNumber(): string {
  const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MRD-${code}`;
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now()}_${randomPart}`;
}

export interface StarterProductSeed {
  id: string;
  name: string;
  category: Category;
  price: number;
  sizes: string[];
  description: string;
  imageData: string;
  inStock: boolean;
}

// Admin paneldan bir marta bosish orqali yuklanadigan namuna mahsulotlar
export const STARTER_PRODUCTS: StarterProductSeed[] = [
  {
    id: 'mrd_koylak_oxford_oq',
    name: "Oq Oxford paxta ko'ylak",
    category: 'koylak',
    price: 285000,
    sizes: ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
    description:
      "100% tabiiy Oxford paxtadan tikilgan klassik uzun yengli ko'ylak. Kundalik ofis va rasmiy uchrashuvlar uchun qulay kesim, nafas oluvchi mato va mustahkam tikuvlar.",
    imageData: '/src/assets/images/shirt_white_oxford_1798093787411.jpg',
    inStock: true,
  },
  {
    id: 'mrd_koylak_zigir_kok',
    name: "To'q ko'k zig'ir ko'ylak",
    category: 'koylak',
    price: 320000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    description:
      "Zig'ir va paxta aralashmasidan tayyorlangan yengil va salqin ko'ylak. Sadaf rangli tugmalar, chiroyli yoqa shakli va yozgi-kuzgi mavsum uchun mos tuzilish.",
    imageData: '/src/assets/images/shirt_navy_linen_1798093787813.jpg',
    inStock: true,
  },
  {
    id: 'mrd_koylak_poplin_zaytun',
    name: "Zaytun rang poplin ko'ylak",
    category: 'koylak',
    price: 265000,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    description:
      "Mat tusdagi zich poplin paxta ko'ylak. Qomatga mos slim-fit bichim, g'ijimlanishi kam va dazmollashga oson. Jinsi hamda klassik shimlar bilan a'lo moslashadi.",
    imageData: '/src/assets/images/shirt_olive_poplin_1798093789522.jpg',
    inStock: true,
  },
  {
    id: 'mrd_kurtka_bomber_qora',
    name: 'Qora minimalist bomber kurtka',
    category: 'kurtka',
    price: 690000,
    sizes: ['46', '48', '50', '52', '54', '56'],
    description:
      "Shamoldan va yengil yomg'irdan himoya qiluvchi suv o'tkazmaydigan matodan tikilgan bahor-kuzgi bomber kurtka. Metall zamok, ko'krak cho'ntaklari va yumshoq astar.",
    imageData: '/src/assets/images/jacket_black_bomber_1798093789976.jpg',
    inStock: true,
  },
  {
    id: 'mrd_kurtka_jun_kulrang',
    name: 'Jun aralash kuzgi kurtka',
    category: 'kurtka',
    price: 840000,
    sizes: ['48', '50', '52', '54', '56'],
    description:
      "Issiq jun aralash matodan tayyorlangan tuzilmali klassik kurtka. Mustahkam tugmalar, qulay ichki cho'ntak va salqin ob-havo uchun ishonchli qoplama.",
    imageData: '/src/assets/images/jacket_stone_wool_1798093788650.jpg',
    inStock: true,
  },
];

// Blueprint validation constants synced with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  productNameMin: 2,
  productNameMax: 120,
  productPriceMin: 1000,
  productPriceMax: 100000000,
  productDescMax: 1500,
  imageDataMax: 450000,
  customerNameMin: 2,
  customerNameMax: 100,
  customerPhoneMin: 7,
  customerPhoneMax: 25,
  customerPhoneRegex: /^[+0-9 ()-]+$/,
  customerAddressMin: 5,
  customerAddressMax: 300,
  orderMaxItems: 20,
  orderMaxQtyPerItem: 50,
} as const;
