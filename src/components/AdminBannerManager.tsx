import React, { useEffect, useState } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import { HERO_BANNER_IMAGE, HomeBannerConfig } from '../data/seed';
import { readAndCompressImage } from '../utils/imageUpload';
import { SafeImage } from './SafeImage';

interface AdminBannerManagerProps {
  homeBanner: HomeBannerConfig;
  onUpdateHomeBanner: (next: HomeBannerConfig, logAction: string, logDetail: string) => void;
  onError: (msg: string) => void;
}

const DEFAULT_HEADLINE = 'Cari Teman Untuk Aktivitasmu!';
const DEFAULT_SUBTITLE = 'Olahraga, kuliner, traveling & jasa pro.';

export function AdminBannerManager({
  homeBanner,
  onUpdateHomeBanner,
  onError
}: AdminBannerManagerProps) {
  const [draftHeadline, setDraftHeadline] = useState(homeBanner.headline || DEFAULT_HEADLINE);
  const [draftSubtitle, setDraftSubtitle] = useState(homeBanner.subtitle || DEFAULT_SUBTITLE);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setDraftHeadline(homeBanner.headline || DEFAULT_HEADLINE);
    setDraftSubtitle(homeBanner.subtitle || DEFAULT_SUBTITLE);
  }, [homeBanner.headline, homeBanner.subtitle]);

  const activeImage = homeBanner.imageUrl || HERO_BANNER_IMAGE;
  const activeLayout = homeBanner.layout || 'split';
  const hasCustomization = Boolean(
    homeBanner.imageUrl ||
      homeBanner.layout === 'full' ||
      (homeBanner.headline && homeBanner.headline.trim() !== DEFAULT_HEADLINE) ||
      (homeBanner.subtitle && homeBanner.subtitle.trim() !== DEFAULT_SUBTITLE)
  );

  const handlePickBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await readAndCompressImage(file, 1200, 0.82);
      onUpdateHomeBanner(
        {
          ...homeBanner,
          imageUrl: compressed
        },
        'Banner Beranda Diperbarui',
        `Foto banner Beranda diganti (${file.name}).`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses gambar banner.');
    } finally {
      setUploading(false);
    }
  };

  const handleLayoutChange = (layout: 'split' | 'full') => {
    onUpdateHomeBanner(
      {
        ...homeBanner,
        layout
      },
      'Tata Letak Banner Diubah',
      layout === 'full' ? 'Banner Beranda diatur ke mode Poster Penuh.' : 'Banner Beranda diatur ke mode Hero + Teks.'
    );
  };

  const handleSaveCopy = () => {
    const cleanHeadline = draftHeadline.trim() || DEFAULT_HEADLINE;
    const cleanSubtitle = draftSubtitle.trim() || DEFAULT_SUBTITLE;
    onUpdateHomeBanner(
      {
        ...homeBanner,
        headline: cleanHeadline,
        subtitle: cleanSubtitle
      },
      'Teks Banner Beranda Diperbarui',
      `"${cleanHeadline}"`
    );
  };

  const handleReset = () => {
    setDraftHeadline(DEFAULT_HEADLINE);
    setDraftSubtitle(DEFAULT_SUBTITLE);
    onUpdateHomeBanner(
      {},
      'Banner Beranda Direset',
      'Gambar dan teks banner Beranda dikembalikan ke default.'
    );
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
          Banner Utama Beranda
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
        Ganti foto latar, tata letak, judul promo, dan subjudul pada banner paling atas di halaman Beranda.
      </p>

      {/* Live Preview */}
      {activeLayout === 'full' ? (
        <div className="relative rounded-[18px] overflow-hidden yuku-hero-gradient h-[112px]">
          <SafeImage
            src={activeImage}
            alt="Pratinjau poster banner"
            className="w-full h-full object-cover"
            fallbackLabel="Banner"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/45 to-transparent" />
        </div>
      ) : (
        <div className="relative rounded-[18px] overflow-hidden yuku-hero-gradient min-h-[102px] flex items-center">
          <div className="pointer-events-none absolute right-0 inset-y-0 w-[60%]">
            <SafeImage
              src={activeImage}
              alt="Pratinjau banner beranda"
              className="w-full h-full object-cover object-[50%_58%]"
              fallbackLabel="Banner"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#5B18C9_0%,#661DC9_44%,rgba(102,29,201,0.72)_58%,rgba(102,29,201,0.08)_78%,rgba(102,29,201,0)_100%)]" />
          <div className="relative z-10 px-3.5 py-3 max-w-[62%] space-y-1">
            <p className="font-display text-[13px] font-extrabold text-white leading-tight line-clamp-2">
              {draftHeadline.trim() || DEFAULT_HEADLINE}
            </p>
            <p className="text-[10px] text-violet-100/90 leading-snug line-clamp-2">
              {draftSubtitle.trim() || DEFAULT_SUBTITLE}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleLayoutChange('split')}
          className={`h-9 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
            activeLayout === 'split'
              ? 'bg-[#661DC9] text-white'
              : 'bg-[#F3EFFC] dark:bg-[#0B0B12] text-slate-600 dark:text-slate-300'
          }`}
        >
          Hero + Teks
        </button>
        <button
          type="button"
          onClick={() => handleLayoutChange('full')}
          className={`h-9 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
            activeLayout === 'full'
              ? 'bg-[#661DC9] text-white'
              : 'bg-[#F3EFFC] dark:bg-[#0B0B12] text-slate-600 dark:text-slate-300'
          }`}
        >
          Poster Penuh
        </button>
      </div>

      <label className="w-full h-11 rounded-2xl border border-dashed border-[#661DC9]/40 bg-[#F3EFFC]/45 dark:bg-white/5 hover:bg-[#F3EFFC] dark:hover:bg-white/10 text-[#661DC9] dark:text-violet-200 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
        <ImagePlus className="w-4 h-4" />
        <span>
          {uploading
            ? 'Memproses foto banner...'
            : homeBanner.imageUrl
              ? 'Ganti Foto Banner Beranda'
              : 'Unggah Foto Banner Baru'}
        </span>
        <input type="file" accept="image/*" className="hidden" onChange={handlePickBanner} />
      </label>

      <div className="space-y-2 pt-0.5">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Judul Banner</p>
          <input
            type="text"
            maxLength={54}
            value={draftHeadline}
            onChange={e => setDraftHeadline(e.target.value)}
            placeholder={DEFAULT_HEADLINE}
            className="w-full h-10 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Subjudul</p>
          <input
            type="text"
            maxLength={90}
            value={draftSubtitle}
            onChange={e => setDraftSubtitle(e.target.value)}
            placeholder={DEFAULT_SUBTITLE}
            className="w-full h-10 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
        </div>
        <button
          type="button"
          onClick={handleSaveCopy}
          className="w-full h-10 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
        >
          Simpan Teks Banner
        </button>
      </div>
    </section>
  );
}
