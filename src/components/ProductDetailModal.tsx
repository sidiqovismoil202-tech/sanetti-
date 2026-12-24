import { Check, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CATEGORY_LABELS,
  formatPriceUZS,
  getSizesForCategory,
} from '../config/storeConfig';
import type { Product } from '../types/store';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [sizeError, setSizeError] = useState<string>('');
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

  useEffect(() => {
    setSelectedSize('');
    setQuantity(1);
    setSizeError('');
    setAddedFeedback(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [product, onClose]);

  if (!product) return null;

  const allCategorySizes = getSizesForCategory(product.category);
  const availableSizes = new Set(product.sizes);
  const soldOut = !product.inStock || product.sizes.length === 0;

  const handleAdd = () => {
    if (soldOut) return;
    if (!selectedSize) {
      setSizeError("Iltimos, avval razmerni tanlang.");
      return;
    }
    setSizeError('');
    onAddToCart(product, selectedSize, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => {
      setAddedFeedback(false);
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in relative w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-white grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center bg-white/90 text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-[#F4F4F5] aspect-[3/4] md:aspect-auto md:min-h-[460px] w-full overflow-hidden">
          <ProductImage
            src={product.imageData}
            alt={product.name}
            className="w-full h-full"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs text-neutral-500">
                {CATEGORY_LABELS[product.category]}
                {soldOut && <span className="text-[#991B1B]"> · Tugadi</span>}
              </p>
              <h2
                id="pdp-title"
                className="font-display mt-1.5 text-2xl font-semibold text-[#111315] leading-tight text-balance"
              >
                {product.name}
              </h2>
              <p className="mt-2 font-display text-xl font-semibold text-[#111315] tabular-nums">
                {formatPriceUZS(product.price)}
              </p>
            </div>

            {product.description && (
              <p className="text-sm text-neutral-600 leading-relaxed border-t border-neutral-100 pt-4">
                {product.description}
              </p>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#111315]">
                  Razmerni tanlang
                </span>
                <span className="text-neutral-500">
                  {selectedSize ? `Tanlangan: ${selectedSize}` : 'Majburiy'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {allCategorySizes.map((size) => {
                  const isAvailable = !soldOut && availableSizes.has(size);
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError('');
                      }}
                      className={`min-h-[44px] text-sm font-medium tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : isAvailable
                            ? 'bg-white text-[#111315] border-neutral-300 hover:border-[#111315]'
                            : 'bg-neutral-50 text-neutral-300 border-neutral-200 line-through cursor-not-allowed'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {sizeError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#991B1B] pt-1"
                >
                  {sizeError}
                </p>
              )}
            </div>

            {!soldOut && (
              <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
                <span className="text-sm font-medium text-[#111315]">Soni</span>
                <div className="flex items-center border border-neutral-300">
                  <button
                    type="button"
                    aria-label="Kamaytirish"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-11 flex items-center justify-center text-[#111315] hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Ko'paytirish"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-11 h-11 flex items-center justify-center text-[#111315] hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={soldOut || addedFeedback}
              onClick={handleAdd}
              className={`w-full min-h-[48px] px-6 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                soldOut
                  ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                  : addedFeedback
                    ? 'bg-[#166534] text-white'
                    : 'bg-[#111315] text-white hover:bg-neutral-800'
              }`}
            >
              {soldOut ? (
                "Hozircha tugagan"
              ) : addedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  Savatga qo&apos;shildi
                </>
              ) : (
                `Savatga qo'shish · ${formatPriceUZS(product.price * quantity)}`
              )}
            </button>

            <p className="text-xs text-center text-neutral-500">
              To&apos;lov: yetkazib berilganda naqd
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
