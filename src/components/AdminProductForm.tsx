import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Camera, ImagePlus, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CATEGORY_LABELS,
  VALIDATION_LIMITS,
  generateSafeId,
  getSizesForCategory,
} from '../config/storeConfig';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { compressProductImage } from '../lib/imageCompressor';
import type { Category, Product } from '../types/store';
import { ProductImage } from './ProductImage';

interface AdminProductFormProps {
  adminUid: string;
  editingProduct: Product | null;
  onCancel: () => void;
  onSaved: (message: string) => void;
}

export function AdminProductForm({
  adminUid,
  editingProduct,
  onCancel,
  onSaved,
}: AdminProductFormProps) {
  const [name, setName] = useState(editingProduct?.name ?? '');
  const [category, setCategory] = useState<Category>(
    editingProduct?.category ?? 'koylak',
  );
  const [priceInput, setPriceInput] = useState(
    editingProduct ? String(editingProduct.price) : '',
  );
  const [sizes, setSizes] = useState<string[]>(editingProduct?.sizes ?? []);
  const [description, setDescription] = useState(
    editingProduct?.description ?? '',
  );
  const [imageData, setImageData] = useState(editingProduct?.imageData ?? '');
  const [inStock, setInStock] = useState(editingProduct?.inStock ?? true);

  const [compressionInfo, setCompressionInfo] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const availableCategorySizes = getSizesForCategory(category);

  const handleCategoryChange = (nextCategory: Category) => {
    if (nextCategory === category) return;
    setCategory(nextCategory);
    setSizes([]);
    setError('');
  };

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
    setError('');
  };

  const selectAllSizes = () => {
    setSizes([...availableCategorySizes]);
    setError('');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setCompressing(true);
    setCompressionInfo('');
    try {
      const compressed = await compressProductImage(file);
      setImageData(compressed.dataUrl);
      setCompressionInfo(
        `Rasm kichraytirildi: ${compressed.originalKB} KB → ${compressed.compressedKB} KB (${compressed.width}×${compressed.height})`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Rasmni qayta ishlab bo'lmadi.",
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const numericPrice = Math.round(Number(priceInput.replace(/\s+/g, '')));
    const cleanDesc = description.trim();

    if (
      cleanName.length < VALIDATION_LIMITS.productNameMin ||
      cleanName.length > VALIDATION_LIMITS.productNameMax
    ) {
      setError("Mahsulot nomini kiriting (kamida 2 ta harf).");
      return;
    }

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice < VALIDATION_LIMITS.productPriceMin ||
      numericPrice > VALIDATION_LIMITS.productPriceMax
    ) {
      setError("Narxni to'g'ri kiriting (kamida 1 000 so'm).");
      return;
    }

    if (!imageData) {
      setError("Iltimos, mahsulot rasmini kameradan yoki galereyadan yuklang.");
      return;
    }

    if (imageData.length > VALIDATION_LIMITS.imageDataMax) {
      setError("Rasm hajmi juda katta. Boshqa rasm yuklang.");
      return;
    }

    if (inStock && sizes.length === 0) {
      setError("Mavjud razmerlardan kamida bittasini belgilang yoki 'Tugadi' deb belgilang.");
      return;
    }

    const orderedSizes = availableCategorySizes.filter((s) => sizes.includes(s));

    setSaving(true);
    const productId = editingProduct?.id ?? generateSafeId('prod');
    const path = `products/${productId}`;

    try {
      if (editingProduct) {
        await updateDoc(doc(db, 'products', productId), {
          name: cleanName,
          category,
          price: numericPrice,
          sizes: orderedSizes,
          description: cleanDesc.slice(0, VALIDATION_LIMITS.productDescMax),
          imageData,
          inStock,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
        onSaved("Mahsulot yangilandi.");
      } else {
        await setDoc(doc(db, 'products', productId), {
          name: cleanName,
          category,
          price: numericPrice,
          sizes: orderedSizes,
          description: cleanDesc.slice(0, VALIDATION_LIMITS.productDescMax),
          imageData,
          inStock,
          updatedBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onSaved("Yangi mahsulot qo'shildi.");
      }
    } catch (err) {
      setError("Saqlashda xatolik yuz berdi. Ruxsat va internetni tekshiring.");
      try {
        handleFirestoreError(
          err,
          editingProduct ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      } catch {
        // Structured error logged
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-neutral-200 p-5 sm:p-8">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-4 mb-6">
        <h3 className="font-display text-xl font-semibold text-[#111315]">
          {editingProduct ? "Mahsulotni tahrirlash" : "Yangi mahsulot qo'shish"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Bekor qilish"
          className="w-10 h-10 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Rasm yuklash (kamera va galereya) */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-[#111315]">
            Mahsulot rasmi
          </label>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-36 aspect-[3/4] bg-[#F4F4F5] border border-neutral-200 overflow-hidden shrink-0">
              {imageData ? (
                <ProductImage
                  src={imageData}
                  alt={name || 'Yuklangan rasm'}
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400 px-3 text-center">
                  Rasm tanlanmagan
                </div>
              )}
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap gap-2.5">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[44px] px-4 border border-[#111315] bg-[#111315] text-white text-sm font-medium flex items-center gap-2 hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  Kameradan olish
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[44px] px-4 border border-neutral-300 bg-white text-[#111315] text-sm font-medium flex items-center gap-2 hover:border-[#111315] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4" />
                  Galereyadan tanlash
                </button>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Rasm avtomatik kichraytirilib (optimallashtirilib) bazaga saqlanadi.
              </p>
              {compressing && (
                <p className="text-xs text-[#111315] font-medium">
                  Rasm kichraytirilmoqda...
                </p>
              )}
              {compressionInfo && (
                <p className="text-xs text-[#166534] font-medium tabular-nums">
                  {compressionInfo}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bo'lim */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#111315]">Bo&apos;lim</span>
          <div className="grid grid-cols-2 gap-2.5 max-w-md">
            {(['koylak', 'kurtka'] as Category[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`min-h-[44px] px-4 text-sm font-medium border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#111315] text-white border-[#111315]'
                    : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#111315]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Nomi va Narxi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="prod-name"
              className="block text-sm font-medium text-[#111315] mb-1.5"
            >
              Mahsulot nomi
            </label>
            <input
              id="prod-name"
              type="text"
              maxLength={VALIDATION_LIMITS.productNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Oq klassik ko'ylak"
              className="w-full min-h-[44px] px-3.5 text-sm border border-neutral-300 bg-white focus:outline-none focus:border-[#111315]"
            />
          </div>

          <div>
            <label
              htmlFor="prod-price"
              className="block text-sm font-medium text-[#111315] mb-1.5"
            >
              Narxi (so&apos;m)
            </label>
            <input
              id="prod-price"
              type="number"
              inputMode="numeric"
              min={VALIDATION_LIMITS.productPriceMin}
              max={VALIDATION_LIMITS.productPriceMax}
              step={1000}
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="Masalan: 280000"
              className="w-full min-h-[44px] px-3.5 text-sm border border-neutral-300 bg-white focus:outline-none focus:border-[#111315] tabular-nums"
            />
          </div>
        </div>

        {/* Razmerlar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#111315]">
              Mavjud razmerlar ({category === 'koylak' ? 'S – XXXL' : '46 – 56'})
            </span>
            <button
              type="button"
              onClick={selectAllSizes}
              className="text-xs font-medium text-neutral-600 underline underline-offset-4 hover:text-[#111315] cursor-pointer"
            >
              Hammasini belgilash
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {availableCategorySizes.map((size) => {
              const checked = sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={`min-h-[44px] text-sm font-medium tabular-nums border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#111315] text-white border-[#111315]'
                      : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#111315]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tavsif */}
        <div>
          <label
            htmlFor="prod-desc"
            className="block text-sm font-medium text-[#111315] mb-1.5"
          >
            Tavsif
          </label>
          <textarea
            id="prod-desc"
            rows={3}
            maxLength={VALIDATION_LIMITS.productDescMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mato tarkibi, bichimi, mavsumi va parvarishi haqida qisqacha yozing..."
            className="w-full p-3.5 text-sm border border-neutral-300 bg-white focus:outline-none focus:border-[#111315]"
          />
        </div>

        {/* Holati */}
        <div className="flex items-center gap-3 pt-1">
          <input
            id="prod-instock"
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="w-5 h-5 accent-[#111315] cursor-pointer"
          />
          <label htmlFor="prod-instock" className="text-sm text-[#111315] cursor-pointer">
            Sotuvda mavjud (belgilanmasa &ldquo;Tugadi&rdquo; deb ko&apos;rsatiladi)
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-[#991B1B]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2 border-t border-neutral-200">
          <button
            type="submit"
            disabled={saving || compressing}
            className="min-h-[46px] px-7 bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors cursor-pointer"
          >
            {saving
              ? 'Saqlanmoqda...'
              : editingProduct
                ? "O'zgarishlarni saqlash"
                : "Mahsulotni qo'shish"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] px-6 border border-neutral-300 bg-white text-sm font-medium text-[#111315] hover:border-[#111315] transition-colors cursor-pointer"
          >
            Bekor qilish
          </button>
        </div>
      </form>
    </div>
  );
}
