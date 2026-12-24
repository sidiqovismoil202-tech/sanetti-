import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { Phone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ORDER_STATUS_LABELS,
  formatOrderDate,
  formatPriceUZS,
} from '../config/storeConfig';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type { Order, OrderStatus } from '../types/store';

interface AdminOrdersTabProps {
  adminActive: boolean;
}

const STATUS_SEQUENCE: OrderStatus[] = ['yangi', 'tasdiqlandi', 'yetkazildi'];

export function AdminOrdersTab({ adminActive }: AdminOrdersTabProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!adminActive) return;
    setLoading(true);
    setError('');

    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const list: Order[] = snapshot.docs.map((snap) => ({
          id: snap.id,
          ...(snap.data() as Omit<Order, 'id'>),
        }));
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError("Buyurtmalarni yuklashda xatolik yuz berdi.");
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch {
          // Logged for diagnostics
        }
      },
    );

    return unsubscribe;
  }, [adminActive]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    setError('');
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError("Buyurtma holatini o'zgartirishda xatolik.");
      try {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      } catch {
        // Logged
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setError('');
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError("Buyurtmani o'chirishda xatolik.");
      try {
        handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
      } catch {
        // Logged
      }
    }
  };

  const filtered =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  const counts = {
    all: orders.length,
    yangi: orders.filter((o) => o.status === 'yangi').length,
    tasdiqlandi: orders.filter((o) => o.status === 'tasdiqlandi').length,
    yetkazildi: orders.filter((o) => o.status === 'yetkazildi').length,
  };

  const statusColorClass = (status: OrderStatus) => {
    if (status === 'yangi') return 'text-[#9A3412]';
    if (status === 'tasdiqlandi') return 'text-[#1E40AF]';
    return 'text-[#166534]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 w-fit">
        {(['all', ...STATUS_SEQUENCE] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab
                ? 'bg-white text-[#111315] shadow-sm'
                : 'text-neutral-600 hover:text-[#111315]'
            }`}
          >
            {tab === 'all' ? 'Barchasi' : ORDER_STATUS_LABELS[tab]} ({counts[tab]})
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[#991B1B]">
          {error}
        </p>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-neutral-500">
          Buyurtmalar yuklanmoqda...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 py-14 px-6 text-center">
          <p className="font-display text-lg font-medium text-[#111315]">
            Hozircha buyurtmalar yo&apos;q
          </p>
          <p className="mt-1.5 text-sm text-neutral-500">
            Xaridorlar buyurtma berganda shu yerda darhol ko&apos;rinadi.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <article
              key={order.id}
              className="bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-mono font-semibold text-[#111315] tabular-nums">
                    {order.orderNumber}
                  </span>
                  <span aria-hidden="true" className="text-neutral-300">·</span>
                  <span className="text-neutral-500 tabular-nums">
                    {formatOrderDate(order.createdAt)}
                  </span>
                  <span aria-hidden="true" className="text-neutral-300">·</span>
                  <span className={`font-semibold ${statusColorClass(order.status)}`}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-base font-semibold text-[#111315] tabular-nums">
                    {formatPriceUZS(order.totalAmount)}
                  </span>
                  {confirmDeleteId === order.id ? (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleDeleteOrder(order.id)}
                        className="px-2.5 py-1.5 bg-[#991B1B] text-white font-medium cursor-pointer"
                      >
                        O&apos;chirish
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 border border-neutral-300 text-neutral-700 cursor-pointer"
                      >
                        Yo&apos;q
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="Buyurtmani o'chirish"
                      onClick={() => setConfirmDeleteId(order.id)}
                      className="p-2 text-neutral-400 hover:text-[#991B1B] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#111315]">
                    {order.customerName}
                  </p>
                  <a
                    href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-neutral-700 hover:text-[#111315] underline underline-offset-4 tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {order.customerPhone}
                  </a>
                  <p className="text-neutral-600 leading-relaxed">
                    {order.customerAddress}
                  </p>
                  <p className="text-xs text-neutral-500 pt-1">
                    To&apos;lov: Yetkazib berilganda naqd
                  </p>
                </div>

                <div className="space-y-2 border-t md:border-t-0 md:border-l border-neutral-100 pt-3 md:pt-0 md:pl-5">
                  <p className="text-xs font-medium text-neutral-500">
                    Buyurtma tarkibi
                  </p>
                  <ul className="space-y-1.5 text-sm">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${item.productId}_${item.size}_${idx}`}
                        className="flex justify-between gap-3"
                      >
                        <span className="text-neutral-800">
                          {item.name} · <strong className="font-medium">{item.size}</strong> × {item.quantity}
                        </span>
                        <span className="text-neutral-600 tabular-nums shrink-0">
                          {formatPriceUZS(item.unitPrice * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-neutral-100">
                <span className="text-xs text-neutral-500 mr-1">Holat:</span>
                {STATUS_SEQUENCE.map((statusOption) => {
                  const active = order.status === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      disabled={updatingId === order.id || active}
                      onClick={() => handleStatusChange(order.id, statusOption)}
                      className={`min-h-[38px] px-3.5 text-xs font-medium border transition-colors cursor-pointer disabled:cursor-default ${
                        active
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#111315]'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[statusOption]}
                    </button>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
