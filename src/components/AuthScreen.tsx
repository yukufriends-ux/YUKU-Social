import React, { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, ChevronDown, UserRound, Briefcase } from 'lucide-react';
import { YukuBrand, YukuIcon, useBrandAppearance } from './YukuBrand';
import { TermsPrivacySheet } from './ExtraSheets';

interface AuthScreenProps {
  cities: string[];
  initialName?: string;
  initialEmail?: string;
  acceptedVersion?: string;
  acceptedAt?: string;
  toast: { message: string; tone: 'success' | 'info' | 'error' } | null;
  onError: (msg: string) => void;
  onLogin: (payload: { name: string; email: string; password: string; consent: boolean }) => void;
  onRegister: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    city: string;
    roleIntent: 'user' | 'partner';
    consent: boolean;
  }) => void;
  onPreviewGuest: () => void;
}

export function AuthScreen({
  cities,
  initialName = '',
  initialEmail = '',
  acceptedVersion,
  acceptedAt,
  toast,
  onError,
  onLogin,
  onRegister,
  onPreviewGuest
}: AuthScreenProps) {
  const { brandName } = useBrandAppearance();
  const brandLabel = brandName?.trim() || 'YUKU';
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [roleIntent, setRoleIntent] = useState<'user' | 'partner'>('user');
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Jakarta');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const cityOptions = cities.filter(c => c !== 'Semua Kota');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.replace(/[^\d+]/g, '').trim();

    if (mode === 'login') {
      if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        onError('Masukkan email yang valid.');
        return;
      }
      if (password.length < 6) {
        onError('Kata sandi minimal 6 karakter.');
        return;
      }
      if (!consent) {
        onError('Konfirmasi usia 18+ dan persetujuan ketentuan terlebih dahulu.');
        return;
      }
      onLogin({ name: cleanName || cleanEmail.split('@')[0], email: cleanEmail, password, consent });
      return;
    }

    if (cleanName.length < 2) {
      onError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      onError('Masukkan alamat email yang valid.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 9) {
      onError('Masukkan nomor HP yang valid (minimal 9 digit).');
      return;
    }
    if (password.length < 6) {
      onError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      onError('Ulangi kata sandi dengan benar.');
      return;
    }
    if (!consent) {
      onError('Centang konfirmasi usia 18+ dan persetujuan kebijakan terlebih dahulu.');
      return;
    }
    onRegister({
      name: cleanName,
      email: cleanEmail,
      password,
      phone: cleanPhone,
      city,
      roleIntent,
      consent
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#EDE9FE] dark:bg-[#05050A] text-slate-900 dark:text-slate-100 antialiased selection:bg-[#661DC9] selection:text-white transition-colors duration-200 flex justify-center">
      <div className="w-full max-w-[430px] h-[100dvh] sm:h-[calc(100dvh-2rem)] sm:min-h-[600px] sm:max-h-[920px] sm:my-4 sm:rounded-[38px] sm:ring-1 sm:ring-[#661DC9]/15 dark:sm:ring-white/10 sm:shadow-[0_24px_80px_rgba(102,29,201,0.22)] bg-[#FAF9FE] dark:bg-[#0B0B12] flex flex-col justify-between overflow-y-auto no-scrollbar relative px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] gap-5">
        {toast && (
          <div
            role="status"
            className={`absolute top-6 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-[380px] px-4 py-3 rounded-2xl shadow-xl text-[13px] font-medium flex items-center gap-2.5 animate-toast-in ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white'
                : toast.tone === 'info'
                  ? 'bg-[#210E42] dark:bg-white text-white dark:text-slate-900'
                  : 'bg-emerald-600 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{toast.message}</span>
          </div>
        )}

        <div className="flex flex-col items-center text-center pt-6 space-y-3">
          <YukuIcon className="w-15 h-15 shadow-lg shadow-[#661DC9]/25" />
          <YukuBrand showTagline showIcon={false} className="justify-center" />
          <p className="text-[12.5px] text-slate-500 dark:text-slate-400 max-w-[290px] leading-relaxed">
            Teman aktivitas sosial & jasa profesional dalam satu aplikasi aman.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#14141F] rounded-[28px] p-5 app-surface space-y-4">
          <div className="text-center space-y-1">
            <h2 className="font-display text-[19px] font-bold text-slate-900 dark:text-white tracking-tight">
              {mode === 'login' ? `Masuk ke ${brandLabel}` : 'Daftar Akun Baru'}
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Lanjutkan dengan akun Anda untuk mulai terhubung.'
                : `Lengkapi data singkat untuk bergabung di ${brandLabel}.`}
            </p>
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <p className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300">Daftar sebagai</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRoleIntent('user')}
                  className={`h-10 rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    roleIntent === 'user'
                      ? 'bg-[#661DC9]/10 border-[#661DC9] text-[#661DC9] dark:text-violet-200'
                      : 'bg-[#F3EFFC]/60 dark:bg-[#0B0B12] border-transparent text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <UserRound className="w-3.5 h-3.5" />
                  Pengguna
                </button>
                <button
                  type="button"
                  onClick={() => setRoleIntent('partner')}
                  className={`h-10 rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    roleIntent === 'partner'
                      ? 'bg-[#661DC9]/10 border-[#661DC9] text-[#661DC9] dark:text-violet-200'
                      : 'bg-[#F3EFFC]/60 dark:bg-[#0B0B12] border-transparent text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  Partner / Talent
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Nama sesuai identitas"
                className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
            </div>

            {mode === 'login' && (
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Kata Sandi</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                  />
                  <button type="button" onClick={() => setShowPassword(p => !p)} aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nomor HP</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Kota Domisili</label>
                    <div className="relative">
                      <select
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3.5 pr-8 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                      >
                        {cityOptions.map(c => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Kata Sandi</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Min. 6 karakter"
                        className="w-full min-w-0 block h-11 pl-3.5 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(p => !p)}
                        aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Ulangi Sandi</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi sandi"
                      className="w-full min-w-0 block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                    />
                  </div>
                </div>
              </>
            )}

            <label className="flex items-start gap-2.5 pt-1 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={e => setConsent(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#661DC9] shrink-0"
              />
              <span>
                Saya berusia <strong>18+</strong> dan menyetujui{' '}
                <button
                  type="button"
                  onClick={() => setShowTerms(true)}
                  className="font-semibold text-[#661DC9] dark:text-[#B98EFF] underline underline-offset-2 cursor-pointer"
                >
                  Syarat, Privasi & Refund
                </button>{' '}
                YUKU.
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-full yuku-gradient text-white text-[14px] font-bold shadow-lg shadow-[#661DC9]/25 active:scale-[0.98] transition-transform cursor-pointer"
          >
            {mode === 'register'
              ? roleIntent === 'partner'
                ? 'Buat Akun & Lanjut Daftar Partner'
                : 'Buat Akun Sekarang'
              : 'Masuk Sekarang'}
          </button>

          <p className="text-center text-[12.5px] text-slate-500 dark:text-slate-400 pt-1">
            {mode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="font-bold text-[#661DC9] dark:text-[#B98EFF] hover:underline underline-offset-2 cursor-pointer"
            >
              {mode === 'login' ? 'Daftar Akun' : 'Masuk'}
            </button>
          </p>
        </form>

        <div className="space-y-1.5 text-center pb-1">
          <button
            type="button"
            onClick={onPreviewGuest}
            className="text-[12px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer"
          >
            Lewati & lihat pratinjau aplikasi
          </button>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Data tersimpan di perangkat ini untuk pengalaman pratinjau.
          </p>
        </div>

        <TermsPrivacySheet
          open={showTerms}
          onClose={() => setShowTerms(false)}
          acceptedVersion={acceptedVersion}
          acceptedAt={acceptedAt}
        />
      </div>
    </div>
  );
}
