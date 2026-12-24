import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { ArrowLeft, LogOut, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  ADMIN_EMAIL,
  CATEGORY_SHORT_LABELS,
  STARTER_PRODUCTS,
  formatPriceUZS,
} from '../config/storeConfig';
import {
  OperationType,
  db,
  handleFirestoreError,
  isAdminUser,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import type { Product } from '../types/store';
import { AdminEmailTab } from './AdminEmailTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductForm } from './AdminProductForm';
import { ProductImage } from './ProductImage';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  products: Product[];
  onBackToStore: () => void;
}

type AdminTab = 'products' | 'orders' | 'email';

export function AdminPanel({
  user,
  authReady,
  products,
  onBackToStore,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAdmin = isAdminUser(user);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.includes('popup-closed')
          ? "Kirish oynasi yopildi. Qayta urinib ko'ring."
          : "Google orqali kirishda xatolik yuz berdi.",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    setShowForm(false);
    setEditingProduct(null);
  };

  const handleToggleStock = async (product: Product) => {
    if (!user) return;
    setErrorMsg('');
    try {
      await updateDoc(doc(db, 'products', product.id), {
        inStock: !product.inStock,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(
        !product.inStock
          ? `"${product.name}" sotuvga qaytarildi.`
          : `"${product.name}" tugadi deb belgilandi.`,
      );
    } catch (err) {
      setErrorMsg("Holatni o'zgartirishda xatolik yuz berdi.");
      try {
        handleFirestoreError(err, OperationType.UPDATE, `products/${product.id}`);
      } catch {
        // Logged
      }
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setErrorMsg('');
    try {
      await deleteDoc(doc(db, 'products', productId));
      setConfirmDeleteId(null);
      setStatusMsg("Mahsulot o'chirildi.");
    } catch (err) {
      setErrorMsg("Mahsulotni o'chirishda xatolik yuz berdi.");
      try {
        handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
      } catch {
        // Logged
      }
    }
  };

  const handleSeedStarterProducts = async () => {
    if (!user || products.length > 0) return;
    setSeeding(true);
    setErrorMsg('');
    try {
      const batch = writeBatch(db);
      for (const item of STARTER_PRODUCTS) {
        batch.set(doc(db, 'products', item.id), {
          name: item.name,
          category: item.category,
          price: item.price,
          sizes: item.sizes,
          description: item.description,
          imageData: item.imageData,
          inStock: item.inStock,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setStatusMsg("5 ta namuna mahsulot katalogga yuklandi.");
    } catch {
      // Fallback single doc writes if batch fails for debugging
      try {
        for (const item of STARTER_PRODUCTS) {
          await setDoc(doc(db, 'products', item.id), {
            name: item.name,
            category: item.category,
            price: item.price,
            sizes: item.sizes,
            description: item.description,
            imageData: item.imageData,
            inStock: item.inStock,
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setStatusMsg("5 ta namuna mahsulot katalogga yuklandi.");
      } catch (innerErr) {
        setErrorMsg("Namuna mahsulotlarni yuklashda xatolik yuz berdi.");
        try {
          handleFirestoreError(innerErr, OperationType.WRITE, 'products');
        } catch {
          // Logged
        }
      }
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-neutral-500">
        Tekshirilmoqda...
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-neutral-200 p-8 space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold text-[#111315]">
              Boshqaruvchi paneli
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Bu bo&apos;lim faqat do&apos;kon egasi uchun. Kirish uchun{' '}
              <span className="font-medium text-[#111315]">{ADMIN_EMAIL}</span> Google
              hisobidan foydalaning.
            </p>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#991B1B]">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleLogin}
            className="w-full min-h-[48px] px-5 bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {authLoading ? 'Kirilmoqda...' : 'Google orqali kirish'}
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-[#111315] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Do&apos;konga qaytish
          </button>
        </div>
      </section>
    );
  }

  // Unauthorized Google account gate
  if (!isAdmin) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-neutral-200 p-8 space-y-5 text-center">
          <ShieldAlert className="w-10 h-10 text-[#991B1B] mx-auto stroke-[1.5]" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold text-[#111315]">
              Kirish taqiqlangan
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Siz <strong>{user.email}</strong> hisobi bilan kirdingiz. Boshqaruvchi
              paneliga faqat tasdiqlangan <strong>{ADMIN_EMAIL}</strong> hisobi kira oladi.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[46px] bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Hisobdan chiqish
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full min-h-[46px] border border-neutral-300 bg-white text-sm font-medium text-[#111315] hover:border-[#111315] transition-colors cursor-pointer"
            >
              Do&apos;konga qaytish
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#111315] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Do&apos;kon ko&apos;rinishiga qaytish
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111315]">
            Boshqaruvchi paneli
          </h1>
          <p className="text-xs text-neutral-500 mt-1">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[42px] px-4 border border-neutral-300 bg-white text-sm font-medium text-[#111315] inline-flex items-center justify-center gap-2 hover:border-[#111315] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          Chiqish
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-neutral-100 w-fit overflow-x-auto max-w-full">
        {(
          [
            { id: 'products', label: `Mahsulotlar (${products.length})` },
            { id: 'orders', label: 'Buyurtmalar' },
            { id: 'email', label: 'Gmail (EmailJS)' },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setStatusMsg('');
              setErrorMsg('');
            }}
            className={`min-h-[40px] px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#111315] shadow-sm'
                : 'text-neutral-600 hover:text-[#111315]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <p role="status" className="text-sm font-medium text-[#166534]">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-sm font-medium text-[#991B1B]">
          {errorMsg}
        </p>
      )}

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {showForm ? (
            <AdminProductForm
              adminUid={user.uid}
              editingProduct={editingProduct}
              onCancel={() => {
                setShowForm(false);
                setEditingProduct(null);
              }}
              onSaved={(msg) => {
                setShowForm(false);
                setEditingProduct(null);
                setStatusMsg(msg);
              }}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowForm(true);
                    setStatusMsg('');
                  }}
                  className="min-h-[44px] px-5 bg-[#111315] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Yangi mahsulot qo&apos;shish
                </button>

                {products.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedStarterProducts}
                    className="min-h-[44px] px-5 border border-neutral-300 bg-white text-[#111315] text-sm font-medium hover:border-[#111315] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {seeding
                      ? 'Yuklanmoqda...'
                      : '5 ta namuna mahsulotni yuklash'}
                  </button>
                )}
              </div>

              {products.length === 0 ? (
                <div className="bg-white border border-neutral-200 py-14 px-6 text-center space-y-2">
                  <p className="font-display text-lg font-medium text-[#111315]">
                    Katalogda hali mahsulot yo&apos;q
                  </p>
                  <p className="text-sm text-neutral-500 max-w-md mx-auto">
                    Yuqoridagi tugma bilan o&apos;zingizning mahsulotingizni qo&apos;shing yoki
                    boshlanishiga 5 ta namuna mahsulotni yuklang.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-neutral-200 bg-white border border-neutral-200">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-16 h-20 bg-[#F4F4F5] shrink-0 overflow-hidden">
                          <ProductImage
                            src={product.imageData}
                            alt={product.name}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                            <span>{CATEGORY_SHORT_LABELS[product.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                product.inStock
                                  ? 'text-[#166534] font-medium'
                                  : 'text-[#991B1B] font-medium'
                              }
                            >
                              {product.inStock ? 'Mavjud' : 'Tugadi'}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-[#111315] truncate">
                            {product.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-sm">
                            <span className="font-medium text-[#111315] tabular-nums">
                              {formatPriceUZS(product.price)}
                            </span>
                            <span className="text-neutral-500 tabular-nums">
                              {product.sizes.length > 0
                                ? product.sizes.join(', ')
                                : 'Razmer yo\'q'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleStock(product)}
                          className="min-h-[40px] px-3.5 text-xs font-medium border border-neutral-300 bg-white text-[#111315] hover:border-[#111315] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {product.inStock ? 'Tugadi deb belgilash' : 'Mavjud qilish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setShowForm(true);
                            setStatusMsg('');
                          }}
                          aria-label="Tahrirlash"
                          className="min-h-[40px] px-3.5 text-xs font-medium border border-neutral-300 bg-white text-[#111315] hover:border-[#111315] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Tahrirlash
                        </button>

                        {confirmDeleteId === product.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product.id)}
                              className="min-h-[40px] px-3 text-xs font-medium bg-[#991B1B] text-white cursor-pointer"
                            >
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-3 text-xs border border-neutral-300 text-neutral-700 cursor-pointer"
                            >
                              Yo&apos;q
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            aria-label="O'chirish"
                            className="min-h-[40px] w-10 flex items-center justify-center border border-neutral-300 text-neutral-500 hover:text-[#991B1B] hover:border-[#991B1B] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'orders' && <AdminOrdersTab adminActive={isAdmin} />}

      {activeTab === 'email' && <AdminEmailTab />}
    </section>
  );
}
