import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  VALIDATION_LIMITS,
  formatPriceUZS,
  generateOrderNumber,
  generateSafeId,
} from '../config/storeConfig';
import { sendOrderNotificationEmail } from '../lib/emailService';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type { CartItem, OrderItem } from '../types/store';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onClearCart: () => void;
}

interface PlacedOrderReceipt {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  totalAmount: number;
  items: OrderItem[];
  emailStatusMessage: string;
  emailSentOk: boolean;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PlacedOrderReceipt | null>(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const totalAmount = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  const handleCloseDrawer = () => {
    if (receipt) {
      setReceipt(null);
    }
    setFormError('');
    onClose();
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError("Savat bo'sh. Avval mahsulot tanlang.");
      return;
    }

    if (items.length > VALIDATION_LIMITS.orderMaxItems) {
      setFormError("Bir buyurtmada eng ko'pi bilan 20 xil mahsulot bo'lishi mumkin.");
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = customerAddress.trim();

    if (
      cleanName.length < VALIDATION_LIMITS.customerNameMin ||
      cleanName.length > VALIDATION_LIMITS.customerNameMax
    ) {
      setFormError("Ismingizni to'liq kiriting (kamida 2 ta harf).");
      return;
    }

    if (
      cleanPhone.length < VALIDATION_LIMITS.customerPhoneMin ||
      cleanPhone.length > VALIDATION_LIMITS.customerPhoneMax ||
      !VALIDATION_LIMITS.customerPhoneRegex.test(cleanPhone)
    ) {
      setFormError("Telefon raqamini to'g'ri kiriting (masalan: +998 90 123 45 67).");
      return;
    }

    if (
      cleanAddress.length < VALIDATION_LIMITS.customerAddressMin ||
      cleanAddress.length > VALIDATION_LIMITS.customerAddressMax
    ) {
      setFormError("Yetkazish manzilini aniqroq yozing (shahar, tuman, ko'cha/uy).");
      return;
    }

    setSubmitting(true);

    const orderItems: OrderItem[] = items.map((item) => ({
      productId: item.productId,
      name: item.name.slice(0, 120),
      category: item.category,
      size: item.size,
      quantity: Math.min(
        VALIDATION_LIMITS.orderMaxQtyPerItem,
        Math.max(1, Math.round(item.quantity)),
      ),
      unitPrice: Math.round(item.unitPrice),
    }));

    const safeTotal = orderItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const orderNumber = generateOrderNumber();
    const orderId = generateSafeId('ord');

    try {
      await setDoc(doc(db, 'orders', orderId), {
        orderNumber,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerAddress: cleanAddress,
        items: orderItems,
        totalAmount: safeTotal,
        paymentMethod: 'naqd',
        status: 'yangi',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setSubmitting(false);
      setFormError("Buyurtmani saqlashda xatolik yuz berdi. Qayta urinib ko'ring.");
      try {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      } catch {
        // Logged via handleFirestoreError; user stays on form with readable Uzbek message
      }
      return;
    }

    // Xat ketmasa ham buyurtma bazada saqlangan bo'ladi
    const emailResult = await sendOrderNotificationEmail({
      orderNumber,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerAddress: cleanAddress,
      items: orderItems,
      totalAmount: safeTotal,
    });

    onClearCart();
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setReceipt({
      orderNumber,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerAddress: cleanAddress,
      totalAmount: safeTotal,
      items: orderItems,
      emailStatusMessage: emailResult.message,
      emailSentOk: emailResult.ok,
    });
    setSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Xarid savati"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseDrawer();
      }}
    >
      <div className="animate-sheet-right w-full max-w-md bg-white h-full flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="font-display text-lg font-semibold text-[#111315]">
            {receipt ? 'Buyurtma qabul qilindi' : `Savat (${items.reduce((s, i) => s + i.quantity, 0)})`}
          </h2>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Savatni yopish"
            className="w-10 h-10 flex items-center justify-center text-[#111315] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {receipt ? (
            <div className="space-y-6 py-4">
              <div className="flex flex-col items-start gap-3">
                <CheckCircle2 className="w-10 h-10 text-[#166534] stroke-[1.5]" />
                <div>
                  <p className="text-xs text-neutral-500 font-mono tabular-nums">
                    Buyurtma raqami: {receipt.orderNumber}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#111315] mt-1">
                    Rahmat, {receipt.customerName}!
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Buyurtmangiz do&apos;kon bazasiga muvaffaqiyatli saqlandi. Tez orada
                    operatorimiz siz bilan bog&apos;lanadi.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-neutral-200 py-4 space-y-2.5 text-sm">
                {receipt.items.map((item, idx) => (
                  <div key={`${item.productId}_${item.size}_${idx}`} className="flex justify-between gap-3">
                    <span className="text-neutral-700">
                      {item.name} · {item.size} × {item.quantity}
                    </span>
                    <span className="font-medium text-[#111315] tabular-nums shrink-0">
                      {formatPriceUZS(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-3 border-t border-neutral-100 font-semibold text-[#111315]">
                  <span>Jami</span>
                  <span className="tabular-nums">{formatPriceUZS(receipt.totalAmount)}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-neutral-600">
                <p>
                  <span className="font-medium text-[#111315]">Telefon:</span>{' '}
                  {receipt.customerPhone}
                </p>
                <p>
                  <span className="font-medium text-[#111315]">Manzil:</span>{' '}
                  {receipt.customerAddress}
                </p>
                <p>
                  <span className="font-medium text-[#111315]">To&apos;lov:</span>{' '}
                  Yetkazib berilganda naqd
                </p>
                {!receipt.emailSentOk && (
                  <p className="pt-2 text-neutral-500">
                    {receipt.emailStatusMessage}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full min-h-[48px] bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Do&apos;konga qaytish
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-neutral-300 stroke-[1.25]" />
              <p className="mt-4 font-display text-lg font-medium text-[#111315]">
                Savatingiz bo&apos;sh
              </p>
              <p className="mt-1.5 text-sm text-neutral-500 max-w-[26ch]">
                Ko&apos;ylak yoki kurtkani tanlab, kerakli razmerni belgilang.
              </p>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="mt-6 px-6 py-3 bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Katalogga o&apos;tish
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-neutral-200">
                {items.map((item) => (
                  <li
                    key={`${item.productId}_${item.size}`}
                    className="py-4 first:pt-0 flex gap-4"
                  >
                    <div className="w-20 h-24 bg-[#F4F4F5] shrink-0 overflow-hidden">
                      <ProductImage
                        src={item.imageData}
                        alt={item.name}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#111315] line-clamp-2">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            aria-label="O'chirish"
                            onClick={() => onRemoveItem(item.productId, item.size)}
                            className="p-1 text-neutral-400 hover:text-[#991B1B] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-neutral-500 mt-1">
                          Razmer: <span className="font-medium text-[#111315]">{item.size}</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-3">
                        <div className="flex items-center border border-neutral-300">
                          <button
                            type="button"
                            aria-label="Kamaytirish"
                            onClick={() => onUpdateQty(item.productId, item.size, -1)}
                            className="w-8 h-8 flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Ko'paytirish"
                            onClick={() => onUpdateQty(item.productId, item.size, 1)}
                            className="w-8 h-8 flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-[#111315] tabular-nums">
                          {formatPriceUZS(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form
                id="checkout-form"
                onSubmit={handleSubmitOrder}
                className="border-t border-neutral-200 pt-5 space-y-4"
                noValidate
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-[#111315]">
                    Buyurtma ma&apos;lumotlari
                  </h3>
                  <span className="text-xs text-neutral-500">
                    Ro&apos;yxatdan o&apos;tish shart emas
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="cust-name"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Ismingiz
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.customerNameMax}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masalan: Jasur Karimov"
                    className="w-full min-h-[44px] px-3.5 text-sm border border-neutral-300 bg-white text-[#111315] focus:outline-none focus:border-[#111315]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-phone"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Telefon raqamingiz
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    maxLength={VALIDATION_LIMITS.customerPhoneMax}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full min-h-[44px] px-3.5 text-sm border border-neutral-300 bg-white text-[#111315] focus:outline-none focus:border-[#111315] tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-address"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Yetkazish manzili
                  </label>
                  <textarea
                    id="cust-address"
                    required
                    rows={2}
                    maxLength={VALIDATION_LIMITS.customerAddressMax}
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Shahar, tuman, ko'cha, uy raqami"
                    className="w-full p-3.5 text-sm border border-neutral-300 bg-white text-[#111315] focus:outline-none focus:border-[#111315] resize-none"
                  />
                </div>

                <div className="bg-[#FAFAFA] border border-neutral-200 px-3.5 py-3 text-xs text-neutral-600 flex items-center justify-between">
                  <span>To&apos;lov usuli</span>
                  <span className="font-medium text-[#111315]">
                    Yetkazib berilganda naqd
                  </span>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#991B1B]">
                    {formError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {!receipt && items.length > 0 && (
          <div className="border-t border-neutral-200 px-6 py-4 bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">Jami summa</span>
              <span className="font-display text-lg font-semibold text-[#111315] tabular-nums">
                {formatPriceUZS(totalAmount)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full min-h-[48px] bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors cursor-pointer"
            >
              {submitting ? 'Yuborilmoqda...' : 'Buyurtma berish'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
