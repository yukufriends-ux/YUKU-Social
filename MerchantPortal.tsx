import React, { useMemo, useState } from 'react';
import { Store, Search, CheckCircle2, Clock, MapPin, Ticket, User } from 'lucide-react';
import { MerchantPartner, Order } from '../data/seed';

interface MerchantPortalProps {
  merchants: MerchantPartner[];
  orders: Order[];
  onClaimPromo: (orderId: string, merchant: MerchantPartner) => void;
}

export const MerchantPortal: React.FC<MerchantPortalProps> = ({
  merchants,
  orders,
  onClaimPromo
}) => {
  const activeMerchants = useMemo(
    () => merchants.filter(m => m.active),
    [merchants]
  );
  const selectableMerchants = activeMerchants.length > 0 ? activeMerchants : merchants;

  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(
    selectableMerchants[0]?.id || ''
  );
  const [lookupCode, setLookupCode] = useState('');
  const [checkedOrderId, setCheckedOrderId] = useState<string | null>(null);

  const currentMerchant = useMemo(
    () =>
      selectableMerchants.find(m => m.id === selectedMerchantId) ||
      selectableMerchants[0] ||
      null,
    [selectableMerchants, selectedMerchantId]
  );

  const merchantOrders = useMemo(() => {
    if (!currentMerchant) return [];
    return orders.filter(
      o =>
        o.merchantId === currentMerchant.id ||
        (o.merchantName && o.merchantName.toLowerCase() === currentMerchant.name.toLowerCase())
    );
  }, [orders, currentMerchant]);

  const claimedCount = useMemo(
    () => merchantOrders.filter(o => o.merchantPromoClaimed).length,
    [merchantOrders]
  );
  const waitingCount = useMemo(
    () => merchantOrders.filter(o => o.status !== 'cancelled' && !o.merchantPromoClaimed).length,
    [merchantOrders]
  );

  const inspectedOrder = useMemo(() => {
    if (!checkedOrderId) return null;
    const normalized = checkedOrderId.trim().toUpperCase();
    return orders.find(o => o.id.toUpperCase() === normalized) || null;
  }, [orders, checkedOrderId]);

  const isMatchedVenue = Boolean(
    inspectedOrder &&
      currentMerchant &&
      (inspectedOrder.merchantId === currentMerchant.id ||
        (inspectedOrder.merchantName &&
          inspectedOrder.merchantName.toLowerCase() === currentMerchant.name.toLowerCase()))
  );

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;
    setCheckedOrderId(cleaned);
  };

  if (!currentMerchant) {
    return (
      <div className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-6 text-center space-y-1.5">
        <p className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
          Belum ada Merchant Mitra
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tambahkan merchant melalui Panel Super Admin → Atur terlebih dahulu.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Hero Venue Header */}
      <div className="yuku-hero-gradient text-white p-5 rounded-[24px] app-surface shadow-lg shadow-[#661DC9]/25 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span>Portal Mitra Lokasi & Merchant</span>
            </div>
            <h2 className="font-display text-[17px] font-bold truncate mt-0.5">
              {currentMerchant.name}
            </h2>
            <p className="text-[11.5px] text-white/80 truncate mt-0.5">
              {currentMerchant.category} · {currentMerchant.city}
            </p>
          </div>
          <span className="px-2.5 h-7 rounded-full bg-white/15 text-[11px] font-semibold inline-flex items-center shrink-0">
            {currentMerchant.active ? 'Mitra Aktif' : 'Nonaktif'}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium text-white/80">
            Ganti Lokasi / Merchant Aktif
          </label>
          <select
            value={currentMerchant.id}
            onChange={e => {
              setSelectedMerchantId(e.target.value);
              setCheckedOrderId(null);
            }}
            className="w-full h-10 px-3.5 rounded-2xl bg-white/15 text-white text-xs font-semibold focus:outline-none border border-white/20 cursor-pointer"
          >
            {selectableMerchants.map(m => (
              <option key={m.id} value={m.id} className="text-slate-900">
                {m.name} ({m.city})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
          <div>
            <p className="text-[11px] text-white/75">Menunggu Kedatangan</p>
            <p className="font-display text-[18px] font-bold tabular-nums mt-0.5">
              {waitingCount} Tamu
            </p>
          </div>
          <div>
            <p className="text-[11px] text-white/75">Promo Diklaim</p>
            <p className="font-display text-[18px] font-bold tabular-nums mt-0.5">
              {claimedCount} Pesanan
            </p>
          </div>
        </div>
      </div>

      {/* Cashier Validation Box */}
      <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3">
        <div>
          <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
            Validasi ID Pesanan di Loket / Kasir
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Masukkan kode pesanan tamu YUKU untuk verifikasi tiket, akses masuk, atau promo mitra.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={lookupCode}
              onChange={e => setLookupCode(e.target.value.toUpperCase())}
              placeholder="Contoh: ORD-8921"
              className="w-full h-11 pl-10 pr-3 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs font-mono font-semibold text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-4 rounded-2xl bg-[#661DC9] text-white text-xs font-semibold cursor-pointer shrink-0 active:scale-95 transition-transform"
          >
            Cek ID
          </button>
        </form>

        {checkedOrderId && !inspectedOrder && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 font-medium">
            ID pesanan <span className="font-mono font-bold">{checkedOrderId}</span> tidak ditemukan.
          </div>
        )}

        {checkedOrderId && inspectedOrder && (
          <div className="p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {inspectedOrder.id}
              </span>
              {inspectedOrder.merchantPromoClaimed ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Diklaim · {inspectedOrder.merchantClaimedAt}
                </span>
              ) : inspectedOrder.status === 'cancelled' ? (
                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  Pesanan Dibatalkan
                </span>
              ) : isMatchedVenue ? (
                <span className="text-[11px] font-bold text-[#661DC9] dark:text-[#C8A7FF]">
                  Valid · Siap Diklaim
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Titik Temu Berbeda
                </span>
              )}
            </div>

            <div className="space-y-1 text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Partner: <strong className="text-slate-900 dark:text-white">{inspectedOrder.talentName}</strong>
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {inspectedOrder.date}, {inspectedOrder.time} · {inspectedOrder.duration}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{inspectedOrder.location}</span>
              </p>
              {(inspectedOrder.merchantPromo || currentMerchant.promoBenefit) && (
                <p className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
                  <Ticket className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{inspectedOrder.merchantPromo || currentMerchant.promoBenefit}</span>
                </p>
              )}
            </div>

            {!isMatchedVenue && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Pesanan ini terjadwal di {inspectedOrder.merchantName || inspectedOrder.location}. Pindahkan merchant aktif di atas jika perlu memvalidasi lokasi tersebut.
              </p>
            )}

            {isMatchedVenue &&
              inspectedOrder.status !== 'cancelled' &&
              !inspectedOrder.merchantPromoClaimed && (
                <button
                  type="button"
                  onClick={() => onClaimPromo(inspectedOrder.id, currentMerchant)}
                  className="w-full h-10 rounded-full bg-emerald-600 text-white text-xs font-bold cursor-pointer active:scale-[0.98] transition-transform"
                >
                  Validasi & Tandai Promo Diklaim
                </button>
              )}
          </div>
        )}
      </section>

      {/* Incoming Reservations at this Venue */}
      <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between gap-2">
          <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
            Reservasi Titik Temu
          </h3>
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            {merchantOrders.length} Pesanan
          </span>
        </div>

        {merchantOrders.length === 0 ? (
          <div className="px-4 py-8 text-center space-y-1">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Belum ada reservasi di {currentMerchant.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pesanan pengguna yang memilih lokasi ini akan otomatis muncul di sini.
            </p>
          </div>
        ) : (
          merchantOrders.map(order => (
            <div key={order.id} className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {order.id}
                </span>
                {order.merchantPromoClaimed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Diklaim
                  </span>
                ) : order.status === 'cancelled' ? (
                  <span className="text-[11px] font-semibold text-slate-400">Dibatalkan</span>
                ) : (
                  <span className="text-[11px] font-semibold text-[#661DC9] dark:text-[#C8A7FF]">
                    Siap Klaim
                  </span>
                )}
              </div>

              <div className="text-slate-600 dark:text-slate-300 space-y-0.5">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Partner: {order.talentName}
                </p>
                <p>
                  {order.date}, {order.time} · {order.duration}
                </p>
                {order.merchantPromo && (
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Benefit: {order.merchantPromo}
                  </p>
                )}
              </div>

              {order.status !== 'cancelled' && !order.merchantPromoClaimed && (
                <div className="flex gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLookupCode(order.id);
                      setCheckedOrderId(order.id);
                    }}
                    className="h-9 px-3.5 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-800 dark:text-slate-100 text-[11px] font-semibold cursor-pointer"
                  >
                    Periksa
                  </button>
                  <button
                    type="button"
                    onClick={() => onClaimPromo(order.id, currentMerchant)}
                    className="flex-1 h-9 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Tandai Promo Diklaim
                  </button>
                </div>
              )}

              {order.merchantPromoClaimed && order.merchantClaimedAt && (
                <p className="text-[11px] text-slate-400 tabular-nums">
                  Divalidasi kasir pada {order.merchantClaimedAt}
                </p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
};
