import React, { useState } from 'react';
import {
  Briefcase,
  Camera,
  Coffee,
  Dumbbell,
  Film,
  Gamepad2,
  Heart,
  Music,
  PartyPopper,
  Pencil,
  Plane,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Users,
  Utensils
} from 'lucide-react';
import { CategoryIconKey, ServiceCategoryItem } from '../data/seed';

export interface CategoryVisual {
  key: CategoryIconKey;
  label: string;
  icon: typeof PartyPopper;
  tone: string;
}

export const CATEGORY_VISUAL_OPTIONS: CategoryVisual[] = [
  {
    key: 'party',
    label: 'Acara',
    icon: PartyPopper,
    tone: 'bg-gradient-to-br from-pink-100 to-rose-50 text-pink-700 dark:from-pink-500/25 dark:to-rose-500/15 dark:text-pink-300'
  },
  {
    key: 'shopping',
    label: 'Mal',
    icon: ShoppingBag,
    tone: 'bg-gradient-to-br from-indigo-100 to-violet-50 text-indigo-700 dark:from-indigo-500/25 dark:to-violet-500/15 dark:text-indigo-300'
  },
  {
    key: 'users',
    label: 'Hangout',
    icon: Users,
    tone: 'bg-gradient-to-br from-violet-100 to-purple-50 text-[#661DC9] dark:from-violet-500/25 dark:to-purple-500/15 dark:text-violet-300'
  },
  {
    key: 'utensils',
    label: 'Kuliner',
    icon: Utensils,
    tone: 'bg-gradient-to-br from-amber-100 to-orange-50 text-amber-700 dark:from-amber-500/25 dark:to-orange-500/15 dark:text-amber-300'
  },
  {
    key: 'film',
    label: 'Nonton',
    icon: Film,
    tone: 'bg-gradient-to-br from-purple-100 to-fuchsia-50 text-purple-700 dark:from-purple-500/25 dark:to-fuchsia-500/15 dark:text-purple-300'
  },
  {
    key: 'dumbbell',
    label: 'Olahraga',
    icon: Dumbbell,
    tone: 'bg-gradient-to-br from-emerald-100 to-teal-50 text-emerald-700 dark:from-emerald-500/25 dark:to-teal-500/15 dark:text-emerald-300'
  },
  {
    key: 'plane',
    label: 'Travel',
    icon: Plane,
    tone: 'bg-gradient-to-br from-sky-100 to-blue-50 text-sky-700 dark:from-sky-500/25 dark:to-blue-500/15 dark:text-sky-300'
  },
  {
    key: 'gamepad',
    label: 'Game',
    icon: Gamepad2,
    tone: 'bg-gradient-to-br from-cyan-100 to-sky-50 text-cyan-700 dark:from-cyan-500/25 dark:to-sky-500/15 dark:text-cyan-300'
  },
  {
    key: 'coffee',
    label: 'Ngopi',
    icon: Coffee,
    tone: 'bg-gradient-to-br from-orange-100 to-amber-50 text-orange-700 dark:from-orange-500/25 dark:to-amber-500/15 dark:text-orange-300'
  },
  {
    key: 'camera',
    label: 'Foto',
    icon: Camera,
    tone: 'bg-gradient-to-br from-fuchsia-100 to-pink-50 text-fuchsia-700 dark:from-fuchsia-500/25 dark:to-pink-500/15 dark:text-fuchsia-300'
  },
  {
    key: 'sparkles',
    label: 'Spesial',
    icon: Sparkles,
    tone: 'bg-gradient-to-br from-rose-100 to-orange-50 text-rose-600 dark:from-rose-500/25 dark:to-orange-500/15 dark:text-rose-300'
  },
  {
    key: 'music',
    label: 'Musik',
    icon: Music,
    tone: 'bg-gradient-to-br from-teal-100 to-emerald-50 text-teal-700 dark:from-teal-500/25 dark:to-emerald-500/15 dark:text-teal-300'
  },
  {
    key: 'briefcase',
    label: 'Pro',
    icon: Briefcase,
    tone: 'bg-gradient-to-br from-slate-200 to-slate-100 text-slate-700 dark:from-slate-500/25 dark:to-slate-500/15 dark:text-slate-200'
  },
  {
    key: 'heart',
    label: 'Sosial',
    icon: Heart,
    tone: 'bg-gradient-to-br from-rose-100 to-pink-50 text-rose-600 dark:from-rose-500/25 dark:to-pink-500/15 dark:text-rose-300'
  }
];

export function getCategoryVisual(iconKey?: CategoryIconKey): CategoryVisual {
  return CATEGORY_VISUAL_OPTIONS.find(v => v.key === iconKey) || CATEGORY_VISUAL_OPTIONS[2];
}

interface AdminCategoryManagerProps {
  categories: ServiceCategoryItem[];
  onSaveCategory: (cat: ServiceCategoryItem) => void;
  onDeleteCategory: (id: string) => void;
  onError: (msg: string) => void;
}

export function AdminCategoryManager({
  categories,
  onSaveCategory,
  onDeleteCategory,
  onError
}: AdminCategoryManagerProps) {
  const [filterType, setFilterType] = useState<'all' | 'companion' | 'professional'>('all');
  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    serviceType: 'companion' | 'professional';
    iconKey: CategoryIconKey;
    keywordsText: string;
    featuredOnHome: boolean;
    active: boolean;
  } | null>(null);

  const visibleCategories = categories.filter(c =>
    filterType === 'all' ? true : c.serviceType === filterType
  );

  const startCreate = () => {
    setEditing({
      id: `cat-${Date.now().toString(36)}`,
      name: '',
      serviceType: filterType === 'professional' ? 'professional' : 'companion',
      iconKey: filterType === 'professional' ? 'briefcase' : 'party',
      keywordsText: '',
      featuredOnHome: filterType !== 'professional',
      active: true
    });
  };

  const startEdit = (cat: ServiceCategoryItem) => {
    setEditing({
      id: cat.id,
      name: cat.name,
      serviceType: cat.serviceType,
      iconKey: cat.iconKey,
      keywordsText: cat.keywords.join(', '),
      featuredOnHome: cat.featuredOnHome,
      active: cat.active
    });
  };

  const countOtherActive = (serviceType: 'companion' | 'professional', excludeId: string) =>
    categories.filter(c => c.serviceType === serviceType && c.active && c.id !== excludeId).length;

  const handleSave = () => {
    if (!editing) return;
    const cleanName = editing.name.trim();
    if (cleanName.length < 2) {
      onError('Nama kategori minimal 2 karakter.');
      return;
    }

    const duplicate = categories.some(
      c =>
        c.id !== editing.id &&
        c.serviceType === editing.serviceType &&
        c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      onError(`Kategori "${cleanName}" sudah ada di layanan ini.`);
      return;
    }

    if (!editing.active && countOtherActive(editing.serviceType, editing.id) === 0) {
      onError('Minimal harus ada 1 kategori aktif untuk setiap jenis layanan.');
      return;
    }

    const parsedKeywords = Array.from(
      new Set(
        editing.keywordsText
          .split(',')
          .map(k => k.trim().toLowerCase())
          .filter(Boolean)
      )
    );
    const finalKeywords = parsedKeywords.length > 0 ? parsedKeywords : [cleanName.toLowerCase()];

    onSaveCategory({
      id: editing.id,
      name: cleanName,
      serviceType: editing.serviceType,
      iconKey: editing.iconKey,
      keywords: finalKeywords,
      featuredOnHome: editing.serviceType === 'companion' ? editing.featuredOnHome : false,
      active: editing.active
    });
    setEditing(null);
  };

  const handleToggleActive = (cat: ServiceCategoryItem) => {
    if (cat.active && countOtherActive(cat.serviceType, cat.id) === 0) {
      onError('Minimal harus ada 1 kategori aktif untuk setiap jenis layanan.');
      return;
    }
    onSaveCategory({ ...cat, active: !cat.active });
  };

  const handleDelete = (cat: ServiceCategoryItem) => {
    if (countOtherActive(cat.serviceType, cat.id) === 0) {
      onError('Minimal harus tersisa 1 kategori aktif untuk setiap jenis layanan.');
      return;
    }
    onDeleteCategory(cat.id);
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-[#661DC9] dark:text-violet-300 shrink-0" />
            Kategori Aktivitas & Jasa
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Tambah atau kelola kategori untuk Beranda, Jelajah, Komunitas, dan pendaftaran Partner.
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

      <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12]">
        {[
          { id: 'all', label: `Semua (${categories.length})` },
          { id: 'companion', label: 'Teman' },
          { id: 'professional', label: 'Jasa Pro' }
        ].map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilterType(item.id as 'all' | 'companion' | 'professional')}
            className={`h-8 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
              filterType === item.id
                ? 'bg-white dark:bg-[#232336] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {editing && (
        <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'companion', label: 'Teman Berbayar' },
                { id: 'professional', label: 'Jasa Profesional' }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setEditing(prev =>
                    prev
                      ? {
                          ...prev,
                          serviceType: t.id,
                          featuredOnHome: t.id === 'companion' ? prev.featuredOnHome : false
                        }
                      : prev
                  )
                }
                className={`h-8 rounded-xl text-[11px] font-semibold cursor-pointer ${
                  editing.serviceType === t.id
                    ? 'bg-[#661DC9] text-white'
                    : 'bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            maxLength={24}
            value={editing.name}
            onChange={e => setEditing(prev => (prev ? { ...prev, name: e.target.value } : prev))}
            placeholder="Nama kategori (mis. Konser, WFC, Wisuda)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs font-medium focus:outline-none"
          />

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Pilih Ikon</p>
            <div className="grid grid-cols-7 gap-1.5">
              {CATEGORY_VISUAL_OPTIONS.map(opt => {
                const Icon = opt.icon;
                const selected = editing.iconKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setEditing(prev => (prev ? { ...prev, iconKey: opt.key } : prev))}
                    title={opt.label}
                    className={`h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all ${opt.tone} ${
                      selected ? 'ring-2 ring-[#661DC9] scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            value={editing.keywordsText}
            onChange={e => setEditing(prev => (prev ? { ...prev, keywordsText: e.target.value } : prev))}
            placeholder="Kata kunci pencocokan, pisahkan koma (mis. konser, festival, musik)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />

          {editing.serviceType === 'companion' && (
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featuredOnHome}
                onChange={e =>
                  setEditing(prev => (prev ? { ...prev, featuredOnHome: e.target.checked } : prev))
                }
                className="w-4 h-4 accent-[#661DC9]"
              />
              <span>Tampilkan di strip Beranda</span>
            </label>
          )}

          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.active}
              onChange={e => setEditing(prev => (prev ? { ...prev, active: e.target.checked } : prev))}
              className="w-4 h-4 accent-[#661DC9]"
            />
            <span>Kategori aktif dipakai</span>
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
              Simpan Kategori
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-100 dark:divide-white/5">
        {visibleCategories.map(cat => {
          const visual = getCategoryVisual(cat.iconKey);
          const Icon = visual.icon;
          return (
            <div key={cat.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${visual.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{cat.name}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer ${
                        cat.active
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-500'
                      }`}
                    >
                      {cat.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                    {cat.serviceType === 'companion' && cat.featuredOnHome && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 dark:bg-violet-500/15 text-[#661DC9] dark:text-violet-300">
                        Beranda
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {cat.serviceType === 'companion' ? 'Teman Berbayar' : 'Jasa Pro'} · {cat.keywords.slice(0, 4).join(', ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  aria-label={`Ubah kategori ${cat.name}`}
                  className="w-8 h-8 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
