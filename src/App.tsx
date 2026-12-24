/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { ShieldCheck, ShoppingBag, Truck, RefreshCw, Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import {
  CATEGORY_LABELS,
  HERO_IMAGE,
  STORE_NAME,
} from './config/storeConfig';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './lib/firebase';
import type { CartItem, Category, Product } from './types/store';

type ViewMode = 'store' | 'admin';
type CategoryFilter = 'all' | Category;

const CART_STORAGE_KEY = 'mardon_cart_v1';

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        item &&
        typeof item.productId === 'string' &&
        typeof item.name === 'string' &&
        (item.category === 'koylak' || item.category === 'kurtka') &&
        typeof item.size === 'string' &&
        item.size.length > 0 &&
        typeof item.quantity === 'number' &&
        item.quantity >= 1 &&
        typeof item.unitPrice === 'number' &&
        item.unitPrice >= 1000,
    );
  } catch {
    return [];
  }
}

function StoreApp() {
  const [view, setView] = useState<ViewMode>('store');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(readInitialCart);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [toastText, setToastText] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const productsQuery = query(
      collection(db, 'products'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );

    const unsubscribe = onSnapshot(
      productsQuery,
      (snapshot) => {
        const list: Product[] = snapshot.docs.map((snap) => ({
          id: snap.id,
          ...(snap.data() as Omit<Product, 'id'>),
        }));
        setProducts(list);
        setProductsLoading(false);
        setProductsError('');
      },
      (err) => {
        setProductsLoading(false);
        setProductsError("Mahsulotlarni yuklashda xatolik yuz berdi.");
        try {
          handleFirestoreError(err, OperationType.LIST, 'products');
        } catch {
          // Structured error logged
        }
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage quota or privacy mode fallback
    }
  }, [cart]);

  useEffect(() => {
    if (!toastText) return;
    const timer = window.setTimeout(() => setToastText(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toastText]);

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'all') return products;
    return products.filter((p) => p.category === categoryFilter);
  }, [products, categoryFilter]);

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const navigateToCategory = (cat: CategoryFilter) => {
    setView('store');
    setCategoryFilter(cat);
    window.setTimeout(() => {
      document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  };

  const handleAddToCart = (product: Product, size: string, quantity: number) => {
    if (!size) return;
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.size === size,
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: Math.min(20, updated[existingIdx].quantity + quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          size,
          quantity,
          unitPrice: product.price,
          imageData: product.imageData,
        },
      ];
    });
    setToastText(`"${product.name}" (${size}) savatga qo'shildi`);
  };

  const handleUpdateQty = (productId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, size: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size)),
    );
  };

  const handleClearCart = () => setCart([]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111315]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('store');
              setCategoryFilter('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-[0.06em] text-[#111315] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {STORE_NAME}
          </button>

          {/* Zone 2: Clean single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
            <button
              type="button"
              onClick={() => navigateToCategory('all')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
                view === 'store' && categoryFilter === 'all' ? 'text-[#111315]' : ''
              }`}
            >
              Hammasi
            </button>
            <button
              type="button"
              onClick={() => navigateToCategory('koylak')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
                view === 'store' && categoryFilter === 'koylak' ? 'text-[#111315]' : ''
              }`}
            >
              Ko&apos;ylaklar
            </button>
            <button
              type="button"
              onClick={() => navigateToCategory('kurtka')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
                view === 'store' && categoryFilter === 'kurtka' ? 'text-[#111315]' : ''
              }`}
            >
              Kurtkalar
            </button>
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#111315] ${
                view === 'admin' ? 'text-[#111315]' : ''
              }`}
            >
              Boshqaruv
            </button>
          </nav>

          {/* Zone 3: Primary Cart action (+ compact mobile admin link) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="Boshqaruvchi paneli"
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-700 hover:text-[#111315] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="min-h-[40px] px-4 bg-[#111315] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">Savat ({totalCartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'admin' ? (
          <AdminPanel
            user={user}
            authReady={authReady}
            products={products}
            onBackToStore={() => {
              setView('store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            {/* Section 1: Storefront Hero */}
            <section className="bg-white border-b border-neutral-200">
              <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20 flex flex-col justify-center order-2 lg:order-1">
                  <p className="text-xs text-neutral-500">
                    Erkaklar kiyimi kolleksiyasi
                  </p>
                  <h1 className="font-display mt-3 text-[clamp(2rem,4vw,3.25rem)] font-semibold tracking-tight leading-[1.08] text-[#111315] text-balance max-w-[14ch]">
                    Sifatli ko&apos;ylak va kurtkalar
                  </h1>
                  <p className="mt-4 text-[15px] text-neutral-600 leading-relaxed max-w-[38ch]">
                    Ortiqcha bezaksiz, qulay bichimli erkaklar kiyimlari. Ro&apos;yxatdan
                    o&apos;tmasdan buyurtma bering — to&apos;lov yetkazib berilganda naqd.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => navigateToCategory('all')}
                      className="min-h-[46px] px-7 bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Katalogni ko&apos;rish
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToCategory('kurtka')}
                      className="min-h-[46px] px-2 text-sm font-medium text-[#111315] underline underline-offset-4 hover:text-neutral-600 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Kurtkalar bo&apos;limi
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[#EAE8E4] order-1 lg:order-2 min-h-[240px] sm:min-h-[340px] lg:min-h-[480px] overflow-hidden">
                  {heroImgFailed ? (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EAE8E4] to-[#D6D3CD] text-neutral-600 text-sm">
                      MARDON — Erkaklar kiyimi
                    </div>
                  ) : (
                    <img
                      src={HERO_IMAGE}
                      alt="MARDON erkaklar ko'ylagi va kurtkasi kolleksiyasi"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Section 2: Catalog Grid (Only Shirts & Jackets) */}
            <section
              id="katalog"
              className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111315]">
                    {categoryFilter === 'all'
                      ? 'Katalog'
                      : CATEGORY_LABELS[categoryFilter]}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-neutral-500 tabular-nums">
                    {productsLoading
                      ? 'Yuklanmoqda...'
                      : `${filteredProducts.length} ta mahsulot`}
                  </p>
                </div>

                {/* Interactive Category Segmented Tabs */}
                <div className="flex items-center gap-1 p-1 bg-neutral-100 w-full sm:w-auto overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: 'Hammasi' },
                      { id: 'koylak', label: "Ko'ylaklar" },
                      { id: 'kurtka', label: 'Kurtkalar' },
                    ] as { id: CategoryFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryFilter(tab.id)}
                      className={`flex-1 sm:flex-none min-h-[38px] px-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        categoryFilter === tab.id
                          ? 'bg-white text-[#111315] shadow-sm'
                          : 'text-neutral-600 hover:text-[#111315]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {productsError && (
                <div className="bg-white border border-neutral-200 p-8 text-center">
                  <p className="text-sm text-[#991B1B] font-medium">{productsError}</p>
                </div>
              )}

              {productsLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="space-y-3">
                      <div className="aspect-[3/4] w-full bg-neutral-200/70" />
                      <div className="h-3 w-20 bg-neutral-200/70" />
                      <div className="h-4 w-3/4 bg-neutral-200/70" />
                      <div className="h-4 w-24 bg-neutral-200/70" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white border border-neutral-200 py-16 px-6 text-center space-y-2">
                  <p className="font-display text-lg font-medium text-[#111315]">
                    {categoryFilter === 'all'
                      ? "Hozircha mahsulotlar qo'shilmagan"
                      : "Bu bo'limda hozircha mahsulot yo'q"}
                  </p>
                  <p className="text-sm text-neutral-500 max-w-md mx-auto">
                    Do&apos;kon boshqaruvchisi tez orada yangi modellarni joylashtiradi.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6 lg:gap-x-8 lg:gap-y-10">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Section 3: Minimal Service Strip */}
            <section className="border-t border-b border-neutral-200 bg-white">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-[#111315] stroke-[1.5] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111315]">
                      Yetkazib berilganda naqd to&apos;lov
                    </h3>
                    <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                      Kiyimni qo&apos;lingizga olib, tekshirib ko&apos;rgandan so&apos;ng to&apos;laysiz.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Truck className="w-5 h-5 text-[#111315] stroke-[1.5] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111315]">
                      Tezkor yetkazib berish
                    </h3>
                    <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                      Buyurtma tasdiqlangach, manzilingizga qisqa muddatda yetkaziladi.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <RefreshCw className="w-5 h-5 text-[#111315] stroke-[1.5] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111315]">
                      Razmerni almashtirish
                    </h3>
                    <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                      Ko&apos;ylak (S–XXXL) va kurtka (46–56) razmerlarini oson almashtirish mumkin.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#FAFAFA] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} {STORE_NAME}. Barcha huquqlar himoyalangan.</p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => navigateToCategory('koylak')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Erkaklar ko&apos;ylaklari
            </button>
            <button
              type="button"
              onClick={() => navigateToCategory('kurtka')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Erkaklar kurtkalari
            </button>
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Boshqaruvchi kirishi
            </button>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* Lightweight Add-to-Cart Toast */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#111315] text-white text-xs sm:text-sm px-5 py-3 shadow-lg flex items-center gap-4 max-w-[92vw]"
        >
          <span className="truncate">{toastText}</span>
          <button
            type="button"
            onClick={() => {
              setToastText('');
              setCartOpen(true);
            }}
            className="underline underline-offset-4 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Savat
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreApp />
    </ErrorBoundary>
  );
}
