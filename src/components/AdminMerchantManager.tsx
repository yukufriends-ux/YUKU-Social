import React, { useRef, useState } from 'react';
import { MapPin, Pencil, Plus, Store, Trash2, Upload, X } from 'lucide-react';
import {
  MERCHANT_CATEGORIES,
  MerchantCategory,
  MerchantPartner,
  PORTFOLIO_CAFE_IMAGE
} from '../data/seed';
import { SafeImage } from './SafeImage';
import { readAndCompressImage } from '../utils/imageUpload';

interface AdminMerchantManagerProps {
  merchants: MerchantPartner[];
  cities: string[];
  onSaveMerchant: (merchant: MerchantPartner) => void;
  onDeleteMerchant: (id: string) => void;
  onError: (msg: string) => void;
}

export function AdminMerchantManager({
  merchants,
  cities,
  onSaveMerchant,
  onDeleteMerchant,
  onError
}: AdminMerchantManagerProps) {
  const availableCities = cities.filter(c => c !== 'Semua Kota');
  const [editing, setEditing] = useState<MerchantPartner | null>(null);
  const [uploading, setUploading] = useState(false);
  const photoRef = useRef<HTMLInputElement | null>(null);

  const startCreate = () => {
    setEditing({
      id: `mrc-${Date.now().toString(36)}`,
      name: '',
      category: 'Kafe & Kopi',
      city: availableCities[0] || 'Jakarta',
      address: '',
      promoBenefit: '',
      image: '',
      active: true
    });
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    setUploading(true);
    try {
      const compressed = await readAndCompressImage(file, 720, 0.72);
      setEditing(prev => (prev ? { ...prev, image: compressed } : prev));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat foto merchant.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => {
    if (!editing) return;
    const cleanName = editing.name.trim();
    const cleanAddress = editing.address.trim();
    if (cleanName.length < 3) {
      onError('Nama merchant minimal 3 karakter.');
      return;
    }
    if (cleanAddress.length < 5) {
      onError('Masukkan alamat lengkap merchant.');
      return;
    }
    onSaveMerchant({
      ...editing,
      name: cleanName,
      address: cleanAddress,
      promoBenefit: editing.promoBenefit?.trim() || undefined,
      image: editing.image || PORTFOLIO_CAFE_IMAGE
    });
    setEditing(null);
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <Store className="w-4 h-4 text-[#661DC9] dark:text-violet-300 shrink-0" />
            Mitra Lokasi & Merchant (Titik Temu)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Tempat wisata, galeri, arena olahraga, kafe, resto, mal & ruang publik mitra YUKU untuk lokasi pertemuan.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="h-8 px-3 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20">
          <div className="flex items-center gap-3">
            <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
              <SafeImage
                src={editing.image || PORTFOLIO_CAFE_IMAGE}
                alt="Preview Merchant"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={uploading}
                onClick={() => photoRef.current?.click()}
                className="h-8 px-3 rounded-full bg-white dark:bg-[#14141F] text-[#661DC9] dark:text-violet-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Memproses...' : 'Foto Lokasi'}
              </button>
              {editing.image && (
                <button
                  type="button"
                  onClick={() => setEditing(p => (p ? { ...p, image: '' } : p))}
                  aria-label="Hapus foto"
                  className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <input
                ref={photoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePickPhoto}
              />
            </div>
          </div>

          <input
            type="text"
            value={editing.name}
            onChange={e => setEditing(p => (p ? { ...p, name: e.target.value } : p))}
            placeholder="Nama Lokasi / Merchant (mis. Taman Wisata, Museum, atau Kopi Senopati)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs font-medium focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={editing.category}
              onChange={e =>
                setEditing(p => (p ? { ...p, category: e.target.value as MerchantCategory } : p))
              }
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
            >
              {MERCHANT_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={editing.city}
              onChange={e => setEditing(p => (p ? { ...p, city: e.target.value } : p))}
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
            >
              {availableCities.map(city => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={editing.address}
            onChange={e => setEditing(p => (p ? { ...p, address: e.target.value } : p))}
            placeholder="Alamat lengkap titik temu"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />

          <input
            type="text"
            value={editing.promoBenefit || ''}
            onChange={e => setEditing(p => (p ? { ...p, promoBenefit: e.target.value } : p))}
              placeholder="Benefit / Promo YUKU (mis. Diskon 15% tiket masuk atau F&B)"
              className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />

          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.active}
              onChange={e => setEditing(p => (p ? { ...p, active: e.target.checked } : p))}
              className="w-4 h-4 accent-[#661DC9]"
            />
            <span>Lokasi mitra aktif dipilih untuk pertemuan</span>
          </label>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-9 rounded-full bg-white dark:bg-white/10 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
            >
              Simpan Lokasi
            </button>
          </div>
        </div>
      )}

      {merchants.length === 0 ? (
        <p className="text-slate-500">Belum ada merchant mitra.</p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {merchants.map(mrc => (
            <div key={mrc.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage
                  src={mrc.image || PORTFOLIO_CAFE_IMAGE}
                  alt={mrc.name}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{mrc.name}</span>
                    <button
                      type="button"
                      onClick={() => onSaveMerchant({ ...mrc, active: !mrc.active })}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer ${
                        mrc.active
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-500'
                      }`}
                    >
                      {mrc.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate inline-flex items-center gap-1 max-w-full">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{mrc.category} · {mrc.city}</span>
                  </p>
                  {mrc.promoBenefit && (
                    <p className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300 truncate">
                      {mrc.promoBenefit}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing({ ...mrc })}
                  aria-label={`Ubah ${mrc.name}`}
                  className="w-8 h-8 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMerchant(mrc.id)}
                  aria-label={`Hapus ${mrc.name}`}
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
