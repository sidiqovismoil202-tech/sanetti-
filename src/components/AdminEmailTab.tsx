import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ADMIN_EMAIL } from '../config/storeConfig';
import {
  isEmailJsConfigured,
  loadEmailJsConfig,
  sendTestEmail,
} from '../lib/emailService';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';

export function AdminEmailTab() {
  const [serviceId, setServiceId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    loadEmailJsConfig().then((cfg) => {
      if (!active) return;
      setServiceId(cfg.serviceId);
      setTemplateId(cfg.templateId);
      setPublicKey(cfg.publicKey);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await setDoc(doc(db, 'settings', 'emailjs'), {
        serviceId: serviceId.trim().slice(0, 120),
        templateId: templateId.trim().slice(0, 120),
        publicKey: publicKey.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      setNotice({ type: 'ok', text: 'EmailJS sozlamalari saqlandi.' });
    } catch (err) {
      setNotice({ type: 'err', text: "Sozlamalarni saqlashda xatolik yuz berdi." });
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/emailjs');
      } catch {
        // Logged
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    const cfg = {
      serviceId: serviceId.trim(),
      templateId: templateId.trim(),
      publicKey: publicKey.trim(),
    };
    if (!isEmailJsConfigured(cfg)) {
      setNotice({
        type: 'err',
        text: "Avval Service ID, Template ID va Public Key maydonlarini to'ldiring.",
      });
      return;
    }
    setTesting(true);
    setNotice(null);
    const result = await sendTestEmail(cfg);
    setNotice({
      type: result.ok ? 'ok' : 'err',
      text: result.ok
        ? `Sinov xati ${ADMIN_EMAIL} manziliga yuborildi. Pochtangizni tekshiring!`
        : result.message,
    });
    setTesting(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="bg-white border border-neutral-200 p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#111315]">
            EmailJS ulash
          </h3>
          <p className="text-sm text-neutral-600 mt-1">
            Har bir yangi buyurtma <strong className="text-[#111315]">{ADMIN_EMAIL}</strong> manziliga
            EmailJS orqali yuboriladi. Xat ketmasa ham buyurtma bazada saqlanadi.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Yuklanmoqda...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="ejs-service"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Service ID
              </label>
              <input
                id="ejs-service"
                type="text"
                maxLength={120}
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                placeholder="service_xxxxxxx"
                className="w-full min-h-[44px] px-3.5 text-sm font-mono border border-neutral-300 focus:outline-none focus:border-[#111315]"
              />
            </div>

            <div>
              <label
                htmlFor="ejs-template"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Template ID
              </label>
              <input
                id="ejs-template"
                type="text"
                maxLength={120}
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                placeholder="template_xxxxxxx"
                className="w-full min-h-[44px] px-3.5 text-sm font-mono border border-neutral-300 focus:outline-none focus:border-[#111315]"
              />
            </div>

            <div>
              <label
                htmlFor="ejs-key"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Public Key
              </label>
              <input
                id="ejs-key"
                type="text"
                maxLength={120}
                value={publicKey}
                onChange={(e) => setPublicKey(e.target.value)}
                placeholder="xxxxxxxxxxxxxxxxx"
                className="w-full min-h-[44px] px-3.5 text-sm font-mono border border-neutral-300 focus:outline-none focus:border-[#111315]"
              />
            </div>

            <p className="text-xs text-neutral-500">
              Izoh: Bu kalitlar EmailJS brauzer (public) identifikatorlaridir — Gmail parolingiz
              bu yerga yozilmaydi.
            </p>

            {notice && (
              <p
                role="status"
                className={`text-sm font-medium ${
                  notice.type === 'ok' ? 'text-[#166534]' : 'text-[#991B1B]'
                }`}
              >
                {notice.text}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 bg-[#111315] text-white text-sm font-medium flex items-center gap-2 hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
              <button
                type="button"
                disabled={testing}
                onClick={handleSendTest}
                className="min-h-[44px] px-5 border border-neutral-300 bg-white text-[#111315] text-sm font-medium flex items-center gap-2 hover:border-[#111315] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {testing ? 'Yuborilmoqda...' : 'Sinov xati yuborish'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white border border-neutral-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#111315]">
          EmailJS sozlash qo&apos;llanmasi
        </h3>
        <ol className="space-y-3 text-sm text-neutral-700 leading-relaxed list-decimal list-inside">
          <li>
            <strong>emailjs.com</strong> saytiga kiring va bepul hisob oching.
          </li>
          <li>
            <strong>Email Services → Add New Service → Gmail</strong> tanlab,{' '}
            <span className="font-mono text-xs">{ADMIN_EMAIL}</span> hisobingizni ulang. Olingan{' '}
            <strong>Service ID</strong> ni chapdagi maydonga qo&apos;ying.
          </li>
          <li>
            <strong>Email Templates → Create New Template</strong> yarating.{' '}
            <em>To Email</em> maydoniga <span className="font-mono text-xs">{'{{to_email}}'}</span>{' '}
            (yoki o&apos;z Gmailingizni) yozing.
          </li>
          <li>
            Xat matniga (Content) quyidagi shablonni ko&apos;chirib qo&apos;ying va{' '}
            <strong>Template ID</strong> ni chapga kiriting:
          </li>
        </ol>

        <pre className="bg-[#F4F4F5] p-4 text-xs font-mono text-[#111315] overflow-x-auto leading-relaxed">
{`Yangi buyurtma: {{order_number}}
Sana: {{order_date}}

Xaridor: {{customer_name}}
Telefon: {{customer_phone}}
Manzil: {{customer_address}}

Mahsulotlar:
{{items_text}}

Jami summa: {{total_amount}}
To'lov: {{payment_method}}`}
        </pre>

        <p className="text-sm text-neutral-700 leading-relaxed">
          5. <strong>Account → General</strong> bo&apos;limidan <strong>Public Key</strong> ni olib
          chapga kiriting va <strong>Saqlash → Sinov xati yuborish</strong> tugmasini bosing.
        </p>
      </div>
    </div>
  );
}
