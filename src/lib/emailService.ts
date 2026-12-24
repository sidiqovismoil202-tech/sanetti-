import emailjs from '@emailjs/browser';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, formatPriceUZS } from '../config/storeConfig';
import type { EmailJsConfig, EmailSendResult, OrderItem } from '../types/store';
import { db } from './firebase';

function getEnvEmailJsConfig(): EmailJsConfig {
  return {
    serviceId: (import.meta.env.VITE_EMAILJS_SERVICE_ID ?? '').trim(),
    templateId: (import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? '').trim(),
    publicKey: (import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? '').trim(),
  };
}

export async function loadEmailJsConfig(): Promise<EmailJsConfig> {
  const envCfg = getEnvEmailJsConfig();
  try {
    const snap = await getDoc(doc(db, 'settings', 'emailjs'));
    if (snap.exists()) {
      const data = snap.data() as Partial<EmailJsConfig>;
      const serviceId = (data.serviceId ?? '').trim() || envCfg.serviceId;
      const templateId = (data.templateId ?? '').trim() || envCfg.templateId;
      const publicKey = (data.publicKey ?? '').trim() || envCfg.publicKey;
      return { serviceId, templateId, publicKey };
    }
  } catch (err) {
    console.warn('EmailJS sozlamalarini olishda xato:', err);
  }
  return envCfg;
}

export function isEmailJsConfigured(cfg: EmailJsConfig): boolean {
  return Boolean(cfg.serviceId && cfg.templateId && cfg.publicKey);
}

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  totalAmount: number;
}

export async function sendOrderNotificationEmail(
  payload: OrderEmailPayload,
  overrideConfig?: EmailJsConfig,
): Promise<EmailSendResult> {
  try {
    const cfg = overrideConfig ?? (await loadEmailJsConfig());
    if (!isEmailJsConfigured(cfg)) {
      return {
        ok: false,
        skipped: true,
        message: 'EmailJS kalitlari hali sozlanmagan. Buyurtma bazada saqlandi.',
      };
    }

    const itemsText = payload.items
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} | Razmer: ${item.size} | Soni: ${item.quantity} dona | Summa: ${formatPriceUZS(item.unitPrice * item.quantity)}`,
      )
      .join('\n');

    const now = new Date();
    const orderDate = now.toLocaleString('uz-UZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    await emailjs.send(
      cfg.serviceId,
      cfg.templateId,
      {
        to_email: ADMIN_EMAIL,
        order_number: payload.orderNumber,
        customer_name: payload.customerName,
        customer_phone: payload.customerPhone,
        customer_address: payload.customerAddress,
        items_text: itemsText,
        total_amount: formatPriceUZS(payload.totalAmount),
        payment_method: 'Yetkazib berilganda naqd',
        order_date: orderDate,
      },
      { publicKey: cfg.publicKey },
    );

    return {
      ok: true,
      message: `${ADMIN_EMAIL} manziliga xabar yuborildi.`,
    };
  } catch (error) {
    console.error('EmailJS xabar yuborish xatosi:', error);
    return {
      ok: false,
      message: "Email xabar yuborilmadi, ammo buyurtma bazada muvaffaqiyatli saqlandi.",
    };
  }
}

export async function sendTestEmail(cfg: EmailJsConfig): Promise<EmailSendResult> {
  return sendOrderNotificationEmail(
    {
      orderNumber: 'MRD-TEST01',
      customerName: 'Sinov Xaridor',
      customerPhone: '+998 90 000 00 00',
      customerAddress: 'Toshkent sh., Sinov ko\'chasi, 1-uy',
      items: [
        {
          productId: 'test_item',
          name: "Oq Oxford paxta ko'ylak",
          category: 'koylak',
          size: 'L',
          quantity: 1,
          unitPrice: 285000,
        },
      ],
      totalAmount: 285000,
    },
    cfg,
  );
}
