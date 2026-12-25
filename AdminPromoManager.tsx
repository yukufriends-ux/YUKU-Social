import React, { useState } from 'react';
import { Gift, Pencil, Plus, Trash2 } from 'lucide-react';
import { PromoVoucher } from '../data/seed';

interface AdminPromoManagerProps {
  vouchers: PromoVoucher[];
  onSaveVoucher: (voucher: PromoVoucher) => void;
  onDeleteVoucher: (id: string) => void;
  onError: (msg: string) => void;
}

export function AdminPromoManager({
  vouchers,
  onSaveVoucher,
  onDeleteVoucher,
  onError
}: AdminPromoManagerProps) {
  const [editing, setEditing] = useState<PromoVoucher | null>(null);

  const handleSaveForm = () => {
    if (!editing) return;
    const cleanCode = editing.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanTitle = editing.title.trim();
    const pct = Number(editing.discountPercent);
    if (cleanCode.length < 3 || cleanCode.length > 18) {
      onError('Kode voucher harus 3–18 huruf/angka.');
      return;
    }
    if (!cleanTitle) {
      onError('Nama promo wajib diisi.');
      return;
    }
    if (!Number.isFinite(pct) || pct < 5 || pct > 80) {
      onError('Persentase diskon harus antara 5% sampai 80%.');
      return;
    }
    const duplicate = vouchers.some(
      v => v.id !== editing.id && v.code.trim().toUpperCase() === cleanCode
    );
    if (duplicate) {
      onError(`Kode voucher ${cleanCode} sudah terdaftar.`);
      return;
    }
    onSaveVoucher({
      ...editing,
      code: cleanCode,
      title: cleanTitle,
      discountPercent: Math.round(pct)
    });
    setEditing(null);
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
          Kode Promo & Voucher ({vouchers.filter(v => v.active).length} aktif)
        </h3>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `promo-${Date.now()}`,
              code: '',
              title: '',
              discountPercent: 20,
              active: true
            })
          }
          className="h-8 px-3 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah
        </button>
      </div>

      <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
        Buat, edit, atau nonaktifkan kode promo diskon pemesanan. Promo aktif teratas otomatis tampil di Beranda.
      </p>

      {editing && (
        <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={18}
              value={editing.code}
              onChange={e =>
                setEditing(p =>
                  p ? { ...p, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') } : p
                )
              }
              placeholder="Kode (mis. HEMAT25)"
              className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs font-mono font-bold uppercase focus:outline-none"
            />
            <div className="relative">
              <input
                type="number"
                min={5}
                max={80}
                value={editing.discountPercent || ''}
                onChange={e =>
                  setEditing(p => (p ? { ...p, discountPercent: Number(e.target.value) } : p))
                }
                placeholder="Diskon"
                className="w-full h-10 pl-3.5 pr-7 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs font-semibold tabular-nums focus:outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">%</span>
            </div>
          </div>
          <input
            type="text"
            maxLength={40}
            value={editing.title}
            onChange={e => setEditing(p => (p ? { ...p, title: e.target.value } : p))}
            placeholder="Judul promo (mis. Diskon Akhir Pekan)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />
          <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.active}
              onChange={e => setEditing(p => (p ? { ...p, active: e.target.checked } : p))}
              className="w-4 h-4 accent-[#661DC9]"
            />
            Promo aktif dan dapat digunakan saat checkout
          </label>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex-1 h-9 rounded-full bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveForm}
              className="flex-1 h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
            >
              Simpan Promo
            </button>
          </div>
        </div>
      )}

      {vouchers.length === 0 ? (
        <div className="p-3 rounded-2xl bg-[#F3EFFC]/50 dark:bg-white/5 text-slate-500">
          Belum ada kode promo.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {vouchers.map(v => (
            <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    <span className="font-mono">{v.code}</span> · {v.discountPercent}%{' '}
                    <span className={`text-[10px] font-medium ${v.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                      ({v.active ? 'Aktif' : 'Nonaktif'})
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{v.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing({ ...v })}
                  aria-label="Edit voucher"
                  className="w-8 h-8 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-200 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteVoucher(v.id)}
                  aria-label="Hapus voucher"
                  className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
