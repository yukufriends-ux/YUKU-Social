import React, { useEffect, useState } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import { BrandAppearance, YukuBrand, YukuIcon } from './YukuBrand';
import { readAndCompressImage } from '../utils/imageUpload';

interface AdminLogoManagerProps {
  brandAppearance: BrandAppearance;
  onUpdateBrandAppearance: (next: BrandAppearance, logActionLabel: string, logDetail: string) => void;
  onError: (msg: string) => void;
}

export function AdminLogoManager({
  brandAppearance,
  onUpdateBrandAppearance,
  onError
}: AdminLogoManagerProps) {
  const [draftName, setDraftName] = useState(brandAppearance.brandName || 'YUKU');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setDraftName(brandAppearance.brandName || 'YUKU');
  }, [brandAppearance.brandName]);

  const hasCustomization = Boolean(
    brandAppearance.customLogo ||
      (brandAppearance.brandName && brandAppearance.brandName.trim() !== 'YUKU')
  );

  const handlePickLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const processed = await readAndCompressImage(file, 512, 0.9, true);
      onUpdateBrandAppearance(
        {
          ...brandAppearance,
          customLogo: processed,
          headerStyle: brandAppearance.headerStyle || 'logo-with-name'
        },
        'Logo Aplikasi Diperbarui',
        `Logo kustom baru diunggah (${file.name}).`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses file logo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveBrandName = () => {
    const clean = draftName.trim() || 'YUKU';
    onUpdateBrandAppearance(
      {
        ...brandAppearance,
        brandName: clean
      },
      'Nama Brand Diperbarui',
      `Nama merek ditampilkan sebagai "${clean}".`
    );
  };

  const handleHeaderStyleChange = (style: 'logo-with-name' | 'logo-only') => {
    onUpdateBrandAppearance(
      {
        ...brandAppearance,
        headerStyle: style
      },
      'Gaya Header Logo Diubah',
      style === 'logo-only' ? 'Header hanya menampilkan gambar logo.' : 'Header menampilkan logo + nama.'
    );
  };

  const handleReset = () => {
    setDraftName('YUKU');
    onUpdateBrandAppearance(
      {},
      'Logo Dikembalikan ke Bawaan',
      'Logo dan nama brand dikembalikan ke default YUKU.'
    );
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
          Logo & Identitas Aplikasi
        </h3>
        {hasCustomization && (
          <button
            type="button"
            onClick={handleReset}
            className="h-8 px-3 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Bawaan
          </button>
        )}
      </div>

      <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
        Ubah logo di header aplikasi, halaman masuk, dan ikon browser. Gunakan gambar PNG atau SVG transparan untuk hasil terbaik.
      </p>

      {/* Live Preview */}
      <div className="rounded-2xl bg-[#F3EFFC]/75 dark:bg-[#0B0B12] p-3.5 flex items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">Pratinjau Header</p>
          <div className="bg-white dark:bg-[#14141F] px-3 py-2 rounded-xl inline-flex items-center shadow-xs">
            <YukuBrand />
          </div>
        </div>
        <div className="space-y-1 text-center shrink-0">
          <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">Ikon Masuk</p>
          <div className="flex justify-center">
            <YukuIcon className="w-11 h-11 shadow-sm" />
          </div>
        </div>
      </div>

      <label className="w-full h-11 rounded-2xl border border-dashed border-[#661DC9]/40 bg-[#F3EFFC]/45 dark:bg-white/5 hover:bg-[#F3EFFC] dark:hover:bg-white/10 text-[#661DC9] dark:text-violet-200 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
        <ImagePlus className="w-4 h-4" />
        <span>{uploading ? 'Memproses logo...' : brandAppearance.customLogo ? 'Ganti Gambar Logo' : 'Unggah Logo Baru (PNG / SVG / JPG)'}</span>
        <input type="file" accept="image/*" className="hidden" onChange={handlePickLogo} />
      </label>

      {brandAppearance.customLogo && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Tampilan di Header Aplikasi
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleHeaderStyleChange('logo-with-name')}
              className={`h-9 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
                (brandAppearance.headerStyle || 'logo-with-name') === 'logo-with-name'
                  ? 'bg-[#661DC9] text-white'
                  : 'bg-[#F3EFFC] dark:bg-[#0B0B12] text-slate-600 dark:text-slate-300'
              }`}
            >
              Logo + Nama
            </button>
            <button
              type="button"
              onClick={() => handleHeaderStyleChange('logo-only')}
              className={`h-9 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
                brandAppearance.headerStyle === 'logo-only'
                  ? 'bg-[#661DC9] text-white'
                  : 'bg-[#F3EFFC] dark:bg-[#0B0B12] text-slate-600 dark:text-slate-300'
              }`}
            >
              Logo Saja (Horizontal)
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Nama Brand
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={24}
            value={draftName}
            onChange={e => setDraftName(e.target.value)}
            placeholder="YUKU"
            className="flex-1 h-10 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
          <button
            type="button"
            onClick={handleSaveBrandName}
            className="h-10 px-4 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer shrink-0"
          >
            Simpan
          </button>
        </div>
      </div>
    </section>
  );
}
