import { CATEGORY_SHORT_LABELS, formatPriceUZS } from '../config/storeConfig';
import type { Product } from '../types/store';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const soldOut = !product.inStock || product.sizes.length === 0;

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-2 cursor-pointer"
        aria-label={`${product.name} mahsulotini ko'rish`}
      >
        <div className="relative aspect-[3/4] w-full bg-[#F4F4F5] overflow-hidden">
          <ProductImage
            src={product.imageData}
            alt={product.name}
            className={`w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              soldOut ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />
          {soldOut && (
            <div className="absolute inset-x-0 bottom-0 bg-[#111315]/80 text-white text-xs font-medium py-2 text-center tracking-wide">
              Tugadi
            </div>
          )}
        </div>

        <div className="pt-3.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
            <span>{CATEGORY_SHORT_LABELS[product.category]}</span>
            <span className="truncate tabular-nums">
              {soldOut ? 'Mavjud emas' : product.sizes.join(' · ')}
            </span>
          </div>

          <h3 className="text-[15px] font-semibold text-[#111315] leading-snug line-clamp-2 min-h-[2.6em]">
            {product.name}
          </h3>

          <p className="text-[15px] font-medium text-[#111315] tabular-nums pt-0.5">
            {formatPriceUZS(product.price)}
          </p>
        </div>
      </button>
    </article>
  );
}
