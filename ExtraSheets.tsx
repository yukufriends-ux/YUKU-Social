import React, { useState, useEffect, useRef } from 'react';
import { X, Camera, ChevronDown, ShieldCheck, FileText, Trash2, Plus } from 'lucide-react';
import { SafeImage } from './SafeImage';
import {
  EmergencyContact,
  PartnerServiceProfile,
  PartnerWithdrawal,
  ServiceCategoryItem,
  Talent,
  USER_AVATAR_IMAGE
} from '../data/seed';
import { readAndCompressImage } from '../utils/imageUpload';

export interface EditableProfile {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  avatar?: string;
  coverImage?: string;
  emergencyContact?: EmergencyContact;
}

const WITHDRAW_METHODS = ['BCA', 'Mandiri', 'BNI', 'BRI', 'GoPay', 'OVO', 'DANA'];

const REPORT_REASONS = [
  'Perilaku tidak pantas',
  'Informasi palsu atau penipuan',
  'Spam atau promosi ilegal',
  'Pelanggaran keamanan saat sesi',
  'Lainnya'
];

interface EditProfileSheetProps {
  open: boolean;
  onClose: () => void;
  profile: EditableProfile;
  cities: string[];
  onSave: (next: EditableProfile) => void;
  onError: (msg: string) => void;
}

export function EditProfileSheet({
  open,
  onClose,
  profile,
  cities,
  onSave,
  onError
}: EditProfileSheetProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone || '');
  const [city, setCity] = useState(profile.city || 'Jakarta');
  const [avatar, setAvatar] = useState(profile.avatar || '');
  const [coverImage, setCoverImage] = useState(profile.coverImage || '');
  const [ecName, setEcName] = useState(profile.emergencyContact?.name || '');
  const [ecPhone, setEcPhone] = useState(profile.emergencyContact?.phone || '');
  const [ecRelation, setEcRelation] = useState(profile.emergencyContact?.relation || 'Keluarga');
  const [uploading, setUploading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(profile.name);
    setEmail(profile.email);
    setPhone(profile.phone || '');
    setCity(profile.city || 'Jakarta');
    setAvatar(profile.avatar || '');
    setCoverImage(profile.coverImage || '');
    setEcName(profile.emergencyContact?.name || '');
    setEcPhone(profile.emergencyContact?.phone || '');
    setEcRelation(profile.emergencyContact?.relation || 'Keluarga');
  }, [open, profile]);

  if (!open) return null;

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await readAndCompressImage(file, 480, 0.76);
      setAvatar(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat foto.');
    } finally {
      setUploading(false);
    }
  };

  const handlePickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    try {
      const compressed = await readAndCompressImage(file, 960, 0.72);
      setCoverImage(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat foto sampul.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.replace(/[^\d+]/g, '').trim();
    const cleanEcPhone = ecPhone.replace(/[^\d+]/g, '').trim();
    if (!cleanName) {
      onError('Nama lengkap tidak boleh kosong.');
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      onError('Masukkan alamat email yang valid.');
      return;
    }
    if (cleanPhone && cleanPhone.replace(/\D/g, '').length < 9) {
      onError('Masukkan nomor HP yang valid (minimal 9 digit).');
      return;
    }
    if (cleanEcPhone && cleanEcPhone.replace(/\D/g, '').length < 9) {
      onError('Nomor kontak darurat minimal 9 digit.');
      return;
    }
    onSave({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      city: city.trim() || 'Jakarta',
      avatar,
      coverImage,
      emergencyContact:
        ecName.trim() && cleanEcPhone
          ? { name: ecName.trim(), phone: cleanEcPhone, relation: ecRelation.trim() || 'Kontak' }
          : undefined
    });
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Edit Profil</h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {uploadingCover ? 'Memproses sampul...' : 'Foto Sampul'}
            </p>
            {coverImage && (
              <button
                type="button"
                onClick={() => setCoverImage('')}
                className="text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                Hapus Sampul
              </button>
            )}
          </div>
          <div className="relative h-28 rounded-2xl overflow-hidden yuku-hero-gradient">
            {coverImage && (
              <SafeImage
                src={coverImage}
                alt="Sampul profil"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/20 flex items-end justify-end p-2.5">
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverRef.current?.click()}
                className="h-8 px-3 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {coverImage ? 'Ganti Sampul' : 'Unggah Sampul'}
              </button>
            </div>
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePickCover}
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <SafeImage
              src={avatar || USER_AVATAR_IMAGE}
              alt={name || 'Profil'}
              className="w-18 h-18 rounded-full object-cover object-top ring-2 ring-[#661DC9]/20"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Ubah foto profil"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#661DC9] text-white flex items-center justify-center shadow-md cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePickPhoto}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
              {uploading ? 'Memproses foto...' : 'Foto Profil'}
            </p>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer"
              >
                Pilih dari Galeri
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar('')}
                  className="font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nama Lengkap</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Nama Anda"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nomor HP</label>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
              />
            </div>
            <div className="min-w-0">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kota Domisili</label>
              <div className="relative">
                <select
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3.5 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                >
                  {cities.filter(c => c !== 'Semua Kota').map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2.5">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Kontak Darurat (untuk tombol SOS)</p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={ecName}
                onChange={e => setEcName(e.target.value)}
                placeholder="Nama kontak"
                className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
              <input
                type="text"
                value={ecRelation}
                onChange={e => setEcRelation(e.target.value)}
                placeholder="Hubungan"
                className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
            </div>
            <input
              type="tel"
              inputMode="tel"
              value={ecPhone}
              onChange={e => setEcPhone(e.target.value)}
              placeholder="Nomor HP kontak darurat (0812...)"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={uploading}
          className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer disabled:opacity-60"
        >
          Simpan Perubahan
        </button>
      </div>
    </div>
  );
}

interface PartnerWithdrawSheetProps {
  open: boolean;
  onClose: () => void;
  availableBalance: number;
  defaultAccountName: string;
  history: PartnerWithdrawal[];
  onSubmit: (payload: { method: string; accountNumber: string; accountName: string; amount: number }) => void;
  onError: (msg: string) => void;
}

export function PartnerWithdrawSheet({
  open,
  onClose,
  availableBalance,
  defaultAccountName,
  history,
  onSubmit,
  onError
}: PartnerWithdrawSheetProps) {
  const [method, setMethod] = useState('BCA');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState(defaultAccountName);
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (!open) return;
    setAccountName(defaultAccountName);
    setAmount('');
  }, [open, defaultAccountName]);

  if (!open) return null;

  const handleSubmit = () => {
    const cleanAcc = accountNumber.replace(/\D/g, '');
    const parsedAmount = Math.round(Number(amount));
    if (cleanAcc.length < 8) {
      onError('Masukkan nomor rekening atau e-wallet minimal 8 digit.');
      return;
    }
    if (!accountName.trim()) {
      onError('Nama pemilik rekening wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 50000) {
      onError('Minimal penarikan adalah Rp 50.000.');
      return;
    }
    if (parsedAmount > availableBalance) {
      onError('Nominal melebihi saldo Partner yang tersedia.');
      return;
    }
    onSubmit({
      method,
      accountNumber: cleanAcc,
      accountName: accountName.trim(),
      amount: parsedAmount
    });
    setAccountNumber('');
    setAmount('');
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Tarik Saldo Partner</h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Saldo Tersedia</span>
          <span className="font-display text-[16px] font-bold text-[#661DC9] dark:text-[#B98EFF] tabular-nums">
            Rp {availableBalance.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Tujuan Penarikan</label>
            <div className="relative">
              <select
                value={method}
                onChange={e => setMethod(e.target.value)}
                className="w-full appearance-none h-11 pl-4 pr-10 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
              >
                {WITHDRAW_METHODS.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nomor Rekening / HP</label>
            <input
              type="text"
              inputMode="numeric"
              value={accountNumber}
              onChange={e => setAccountNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="Contoh: 1234567890"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nama Pemilik Rekening</label>
            <input
              type="text"
              value={accountName}
              onChange={e => setAccountName(e.target.value)}
              placeholder="Sesuai buku tabungan / akun"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Nominal (min. Rp 50.000)</label>
              {availableBalance >= 50000 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAmount(String(Math.floor(availableBalance / 2)))}
                    className="text-[11px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmount(String(availableBalance))}
                    className="text-[11px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer"
                  >
                    Semua
                  </button>
                </div>
              )}
            </div>
            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="Contoh: 250000"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
            />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={availableBalance < 50000}
          className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Ajukan Penarikan
        </button>

        {history.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Riwayat Penarikan Terbaru</p>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {history.slice(0, 4).map(item => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {item.method} · ••••{item.accountNumber.slice(-4)}
                    </p>
                    <p className={`text-[11px] ${item.status === 'ditolak' ? 'text-rose-500 font-medium' : item.status === 'selesai' ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-400'}`}>
                      {item.date} · {item.status === 'diproses' ? 'Diproses' : item.status === 'selesai' ? 'Selesai' : 'Ditolak (Dana Dikembalikan)'}
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    -Rp {item.amount.toLocaleString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface PartnerServiceSheetProps {
  open: boolean;
  onClose: () => void;
  value: PartnerServiceProfile;
  cities: string[];
  categories?: ServiceCategoryItem[];
  onSave: (next: PartnerServiceProfile) => void;
  onError: (msg: string) => void;
}

export function PartnerServiceSheet({
  open,
  onClose,
  value,
  cities,
  categories = [],
  onSave,
  onError
}: PartnerServiceSheetProps) {
  const [draft, setDraft] = useState<PartnerServiceProfile>(value);
  const [skillsText, setSkillsText] = useState((value.skills || []).join(', '));
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const coverRef = useRef<HTMLInputElement | null>(null);
  const portfolioRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(value);
      setSkillsText((value.skills || []).join(', '));
    }
  }, [open, value]);

  if (!open) return null;

  const activeCategoryNames = Array.from(
    new Set(categories.filter(c => c.active).map(c => c.name))
  );

  const handlePickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    try {
      const compressed = await readAndCompressImage(file, 960, 0.72);
      setDraft(p => ({ ...p, coverImage: compressed }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat foto sampul.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handlePickPortfolio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const current = draft.portfolio || [];
    if (current.length >= 4) {
      onError('Maksimal 4 foto portofolio.');
      return;
    }
    setUploadingPortfolio(true);
    try {
      const compressed = await readAndCompressImage(file, 720, 0.72);
      setDraft(p => ({ ...p, portfolio: [...(p.portfolio || []), compressed] }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat foto galeri.');
    } finally {
      setUploadingPortfolio(false);
    }
  };

  const handleSave = () => {
    if (!draft.displayName.trim() || !draft.role.trim()) {
      onError('Nama tampilan dan peran layanan wajib diisi.');
      return;
    }
    const rate = Math.round(Number(draft.rate));
    if (!Number.isFinite(rate) || rate < 50000 || rate > 50000000) {
      onError('Tarif layanan harus antara Rp 50.000 - Rp 50.000.000.');
      return;
    }
    const parsedSkills = Array.from(
      new Set(
        skillsText
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 8);
    onSave({
      ...draft,
      displayName: draft.displayName.trim(),
      role: draft.role.trim(),
      subCategory: draft.subCategory || activeCategoryNames[0],
      scheduleNote: draft.scheduleNote.trim() || 'Fleksibel sesuai kesepakatan',
      bio: draft.bio.trim(),
      skills: parsedSkills,
      portfolio: draft.portfolio || [],
      rate
    });
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Atur Layanan Partner</h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                {uploadingCover ? 'Memproses sampul...' : 'Foto Sampul Partner (Opsional)'}
              </label>
              {draft.coverImage && (
                <button
                  type="button"
                  onClick={() => setDraft(p => ({ ...p, coverImage: '' }))}
                  className="font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </div>
            <div className="relative h-24 rounded-2xl overflow-hidden yuku-hero-gradient">
              {draft.coverImage && (
                <SafeImage
                  src={draft.coverImage}
                  alt="Sampul Partner"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-black/20 flex items-end justify-end p-2">
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverRef.current?.click()}
                  className="h-8 px-3 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {draft.coverImage ? 'Ganti Sampul' : 'Unggah Sampul'}
                </button>
              </div>
              <input
                ref={coverRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePickCover}
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nama Tampilan</label>
            <input
              type="text"
              value={draft.displayName}
              onChange={e => setDraft(p => ({ ...p, displayName: e.target.value }))}
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Layanan / Peran Utama</label>
            <input
              type="text"
              value={draft.role}
              onChange={e => setDraft(p => ({ ...p, role: e.target.value }))}
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          {activeCategoryNames.length > 0 && (
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kategori Utama</label>
              <div className="relative">
                <select
                  value={
                    draft.subCategory && activeCategoryNames.includes(draft.subCategory)
                      ? draft.subCategory
                      : activeCategoryNames[0]
                  }
                  onChange={e => setDraft(p => ({ ...p, subCategory: e.target.value }))}
                  className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3.5 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                >
                  {activeCategoryNames.map(catName => (
                    <option key={catName} value={catName}>
                      {catName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kota</label>
              <div className="relative">
                <select
                  value={draft.city}
                  onChange={e => setDraft(p => ({ ...p, city: e.target.value }))}
                  className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3.5 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                >
                  {cities.filter(c => c !== 'Semua Kota').map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
            <div className="min-w-0">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Tarif (Rp)</label>
              <input
                type="number"
                value={draft.rate}
                onChange={e => setDraft(p => ({ ...p, rate: Number(e.target.value) }))}
                className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Jadwal Ketersediaan</label>
            <input
              type="text"
              value={draft.scheduleNote}
              onChange={e => setDraft(p => ({ ...p, scheduleNote: e.target.value }))}
              placeholder="Contoh: Senin - Jumat, 17:00 - 21:00"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
              Keahlian & Tag Aktivitas (Pisahkan Koma)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={e => setSkillsText(e.target.value)}
              placeholder="Mis. Teman Kondangan, Ngemal, Fotografi OOTD"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Bio Singkat</label>
            <textarea
              rows={3}
              value={draft.bio}
              onChange={e => setDraft(p => ({ ...p, bio: e.target.value }))}
              placeholder="Jelaskan gaya layanan dan pengalaman Anda..."
              className="w-full p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 resize-none"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                {uploadingPortfolio ? 'Mengunggah foto...' : `Galeri Momen / Portofolio (${(draft.portfolio || []).length}/4)`}
              </label>
              {(draft.portfolio || []).length < 4 && (
                <button
                  type="button"
                  disabled={uploadingPortfolio}
                  onClick={() => portfolioRef.current?.click()}
                  className="h-7 px-3 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  Tambah Foto
                </button>
              )}
              <input
                ref={portfolioRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePickPortfolio}
              />
            </div>
            {(draft.portfolio || []).length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {(draft.portfolio || []).map((imgUrl, idx) => (
                  <div key={idx} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <SafeImage src={imgUrl} alt={`Portofolio ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft(p => ({
                          ...p,
                          portfolio: (p.portfolio || []).filter((_, i) => i !== idx)
                        }))
                      }
                      aria-label="Hapus foto portofolio"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleSave}
          className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer"
        >
          Simpan Layanan
        </button>
      </div>
    </div>
  );
}

export interface ReportTarget {
  type: 'talent' | 'post';
  id: string;
  label: string;
}

interface ReportSheetProps {
  target: ReportTarget | null;
  onClose: () => void;
  onSubmit: (payload: { target: ReportTarget; reason: string; detail: string; alsoBlock: boolean }) => void;
}

export function ReportSheet({ target, onClose, onSubmit }: ReportSheetProps) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [detail, setDetail] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);

  useEffect(() => {
    if (!target) return;
    setReason(REPORT_REASONS[0]);
    setDetail('');
    setAlsoBlock(false);
  }, [target]);

  if (!target) return null;

  return (
    <div
      className="absolute inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
            Laporkan {target.type === 'talent' ? 'Profil' : 'Postingan'}
          </h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Laporan mengenai <span className="font-semibold text-slate-800 dark:text-slate-200">{target.label}</span> akan ditinjau tim moderasi YUKU.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Alasan Laporan</label>
            <div className="relative">
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full appearance-none h-11 pl-4 pr-10 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
              >
                {REPORT_REASONS.map(r => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Keterangan Tambahan (Opsional)</label>
            <textarea
              rows={3}
              value={detail}
              onChange={e => setDetail(e.target.value)}
              placeholder="Ceritakan singkat kendala yang Anda alami..."
              className="w-full p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 resize-none"
            />
          </div>
          {target.type === 'talent' && (
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] cursor-pointer">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={e => setAlsoBlock(e.target.checked)}
                className="w-4 h-4 accent-[#661DC9]"
              />
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Sekaligus blokir dan sembunyikan profil ini
              </span>
            </label>
          )}
        </div>

        <button
          onClick={() => onSubmit({ target, reason, detail: detail.trim(), alsoBlock })}
          className="w-full h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[14px] font-bold cursor-pointer"
        >
          Kirim Laporan
        </button>
      </div>
    </div>
  );
}

interface BlockedUsersSheetProps {
  open: boolean;
  onClose: () => void;
  blockedTalents: Talent[];
  onUnblock: (talentId: string) => void;
}

export function BlockedUsersSheet({
  open,
  onClose,
  blockedTalents,
  onUnblock
}: BlockedUsersSheetProps) {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Daftar Blokir</h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {blockedTalents.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
            Belum ada talent yang Anda blokir.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {blockedTalents.map(t => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={t.image}
                    alt={t.name}
                    className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-slate-900 dark:text-white truncate">{t.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{t.role}</p>
                  </div>
                </div>
                <button
                  onClick={() => onUnblock(t.id)}
                  className="h-9 px-3.5 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Buka
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface TermsPrivacySheetProps {
  open: boolean;
  onClose: () => void;
  acceptedVersion?: string;
  acceptedAt?: string;
}

export function TermsPrivacySheet({ open, onClose, acceptedVersion, acceptedAt }: TermsPrivacySheetProps) {
  const [tab, setTab] = useState<'terms' | 'privacy' | 'refund'>('terms');

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-[80] bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
              Ketentuan, Privasi & Refund
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Versi 1.0 · Berlaku efektif 25 Des 2026
            </p>
            {acceptedVersion && acceptedAt && (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 mt-1">
                Anda menyetujui v{acceptedVersion} pada {acceptedAt}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
          Untuk peluncuran komersial, lengkapi identitas badan usaha resmi (nama PT, NIB, alamat domisili) dan tinjau naskah final bersama konsultan hukum.
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12]">
          <button
            onClick={() => setTab('terms')}
            className={`h-9 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
              tab === 'terms'
                ? 'bg-white dark:bg-[#1D1D2C] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            Ketentuan
          </button>
          <button
            onClick={() => setTab('privacy')}
            className={`h-9 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
              tab === 'privacy'
                ? 'bg-white dark:bg-[#1D1D2C] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Privasi
          </button>
          <button
            onClick={() => setTab('refund')}
            className={`h-9 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
              tab === 'refund'
                ? 'bg-white dark:bg-[#1D1D2C] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Refund
          </button>
        </div>

        {tab === 'terms' && (
          <div className="space-y-3 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">1. Identitas & Peran Platform</h4>
              <p>YUKU adalah platform perantara pencocokan dan sistem penahanan dana sementara (Escrow) yang menghubungkan pengguna dengan Partner pendamping aktivitas sosial maupun penyedia jasa profesional. Pengelola: Tim YUKU Indonesia · dukungan@yuku.id.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">2. Syarat Usia 18+ & Verifikasi Akun</h4>
              <p>Seluruh pengguna dan Partner wajib berusia minimal 18 tahun serta memiliki identitas sah. Profil Partner baru tayang di publik setelah lolos verifikasi KYC Admin.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">3. Etika, Keselamatan & Larangan Tegas</h4>
              <p>Pertemuan tatap muka wajib berlangsung di area publik yang aman dan terang, serta disarankan memakai Check-in/Check-out GPS dan tombol SOS bila diperlukan. Dilarang keras menawarkan atau meminta aktivitas seksual, narkoba, kekerasan, penipuan, pelecehan, maupun mengalihkan pembayaran ke luar Escrow (bypass).</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">4. Sanksi Berjenjang</h4>
              <p>Pelanggaran ketentuan dikenai tindakan bertahap: (a) peringatan tertulis, (b) pembekuan sementara akun dan penahanan saldo selama investigasi, hingga (c) pemblokiran permanen dan pelaporan ke aparat berwenang apabila mengandung unsur pidana.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">5. Batasan Tanggung Jawab & Komisi 10%</h4>
              <p>YUKU bukan majikan dari Partner dan bertanggung jawab sebatas penyediaan sistem pencocokan, moderasi, serta Escrow. Setiap sesi yang selesai dikenai biaya komisi platform sebesar 10% sebelum dana masuk ke saldo siap tarik Partner.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">6. Hukum yang Berlaku & Sengketa</h4>
              <p>Ketentuan ini tunduk pada hukum Negara Kesatuan Republik Indonesia. Perselisihan diselesaikan terlebih dahulu melalui musyawarah dan mediasi tim YUKU sebelum ditempuh jalur hukum sesuai domisili pengelola.</p>
            </div>
          </div>
        )}

        {tab === 'privacy' && (
          <div className="space-y-3 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">1. Data yang Dikumpulkan & Tujuan</h4>
              <p>Kami memproses nama, email, nomor HP, kota domisili, foto profil, kontak darurat, koordinat Check-in/Check-out (hanya saat Anda mengizinkan GPS perangkat), serta data KYC (NIK, foto KTP, selfie) untuk keamanan transaksi, verifikasi usia 18+, dan pencegahan penipuan.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">2. Masa Simpan (Retensi Data)</h4>
              <p>Data profil disimpan selama akun aktif. Data verifikasi KYC disimpan selama akun aktif dan maksimal 90 hari setelah penutupan akun untuk keperluan audit keamanan, sedangkan catatan transaksi disimpan sesuai kewajiban pembukuan dan perpajakan yang berlaku.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">3. Berbagi Data ke Pihak Ketiga</h4>
              <p>NIK, foto KTP, dan selfie tidak pernah ditampilkan ke pengguna lain. Data hanya dibagikan seperlunya kepada penyedia infrastruktur server, mitra gerbang pembayaran, atau aparat penegak hukum bila terdapat laporan darurat/SOS maupun perintah resmi sesuai hukum.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">4. Keamanan & Pemberitahuan Insiden</h4>
              <p>Akses data dibatasi sesuai peran dan dipantau secara berkala. Apabila terjadi kegagalan perlindungan data pribadi, kami menyampaikan pemberitahuan tertulis maksimal 3×24 jam sejak insiden diketahui sesuai ketentuan UU PDP (UU No. 27/2022).</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">5. Hak Subjek Data Anda</h4>
              <p>Anda berhak mengakses dan memperbarui profil serta kontak darurat, menarik izin GPS lewat pengaturan perangkat, menghapus postingan sendiri, memblokir profil tertentu, serta mengajukan penghapusan akun secara mandiri melalui tombol <strong>Hapus Akun</strong> di menu Profil.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">6. Kontak Perlindungan Data</h4>
              <p>Untuk pertanyaan, koreksi, atau permohonan data pribadi, hubungi petugas perlindungan data kami di <strong>privasi@yuku.id</strong>.</p>
            </div>
          </div>
        )}

        {tab === 'refund' && (
          <div className="space-y-3 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">1. Pembatalan 24 Jam+ atau Sebelum Diterima</h4>
              <p>Jika dibatalkan minimal 1 hari sebelum jadwal sesi, atau selama Partner belum mengonfirmasi pesanan, dana kembali <strong>100%</strong> ke saldo YUKU Pay.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">2. Pembatalan Mendadak (&lt; 24 Jam)</h4>
              <p>Jika pesanan sudah diterima Partner lalu dibatalkan di hari sesi, dana kembali <strong>80%</strong> dan 20% dialokasikan sebagai kompensasi jadwal Partner yang telah diblokir.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">3. Penolakan oleh Partner</h4>
              <p>Jika Partner menolak pesanan di Dashboard Partner, status pesanan otomatis dibatalkan dan dana kembali <strong>100%</strong> ke saldo YUKU Pay Anda.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">4. Sengketa (Dispute)</h4>
              <p>Ajukan sengketa melalui menu Pesanan jika Partner tidak hadir atau melanggar etika. Dana Escrow dibekukan sementara hingga Admin memutuskan <strong>Refund Pengguna</strong> atau <strong>Lepas ke Partner</strong> berdasarkan bukti Check-in/Check-out dan percakapan.</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-0.5">5. Pengecualian & Proses Pengembalian</h4>
              <p>Pengembalian dana diproses langsung ke saldo YUKU Pay setelah pembatalan atau putusan Admin. Dana tidak dapat diajukan refund setelah sesi dikonfirmasi selesai dan ulasan dikirimkan.</p>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full h-11 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-900 dark:text-white text-[13.5px] font-semibold cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

interface DeleteAccountSheetProps {
  open: boolean;
  onClose: () => void;
  hasBlockingOrders: boolean;
  blockingCount: number;
  onConfirmDelete: () => void;
}

export function DeleteAccountSheet({
  open,
  onClose,
  hasBlockingOrders,
  blockingCount,
  onConfirmDelete
}: DeleteAccountSheetProps) {
  const [confirmText, setConfirmText] = useState('');

  if (!open) return null;

  const isConfirmed = confirmText.trim().toUpperCase() === 'HAPUS';
  const canDelete = !hasBlockingOrders && isConfirmed;

  const handleClose = () => {
    setConfirmText('');
    onClose();
  };

  const handleDelete = () => {
    if (!canDelete) return;
    setConfirmText('');
    onConfirmDelete();
  };

  return (
    <div
      className="absolute inset-0 z-[85] bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
      onClick={handleClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-rose-600 dark:text-rose-400">
            Hapus Akun & Data
          </h3>
          <button
            onClick={handleClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
          Tindakan ini bersifat permanen dan tidak dapat dibatalkan. Data berikut akan dihapus dari perangkat ini sesuai hak subjek data pada Kebijakan Privasi YUKU:
        </p>

        <ul className="space-y-1.5 text-[12px] text-slate-600 dark:text-slate-300 bg-rose-50/70 dark:bg-rose-500/10 rounded-2xl px-4 py-3 list-disc list-inside">
          <li>Profil, foto avatar, dan kontak darurat</li>
          <li>Riwayat pesanan, saldo lokal, poin, dan catatan transaksi</li>
          <li>Data pengajuan KYC terkait akun ini dan draf percakapan</li>
          <li>Daftar favorit, blokir profil, serta catatan persetujuan kebijakan</li>
        </ul>

        {hasBlockingOrders ? (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/15 px-4 py-3 text-[12px] leading-relaxed text-amber-800 dark:text-amber-200">
            Anda masih memiliki <strong>{blockingCount}</strong> pesanan aktif atau dalam sengketa. Selesaikan, batalkan, atau tunggu putusan Admin terlebih dahulu agar dana Escrow tidak tertahan tanpa pemilik.
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-[12px] font-medium text-slate-700 dark:text-slate-200">
              Ketik <strong className="text-rose-600 dark:text-rose-400">HAPUS</strong> untuk mengonfirmasi penghapusan akun
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              placeholder="Ketik HAPUS"
              className="w-full h-11 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] px-4 text-[16px] sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={handleClose}
            className="h-11 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-800 dark:text-white text-[13.5px] font-semibold cursor-pointer"
          >
            Batal
          </button>
          <button
            disabled={!canDelete}
            onClick={handleDelete}
            className="h-11 rounded-full bg-rose-600 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Hapus Permanen
          </button>
        </div>
      </div>
    </div>
  );
}

