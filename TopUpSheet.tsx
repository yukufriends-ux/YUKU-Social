import React, { useState, useMemo, useRef } from 'react';
import { X, Copy, Check, Upload, QrCode, Building2, Wallet, ZoomIn } from 'lucide-react';
import { SafeImage } from './SafeImage';
import { CompanyPaymentAccount, TopUpRequest } from '../data/seed';
import { readAndCompressImage } from '../utils/imageUpload';

interface TopUpSheetProps {
  open: boolean;
  onClose: () => void;
  accounts: CompanyPaymentAccount[];
  history: TopUpRequest[];
  initialAmount?: number;
  onCopy: (text: string, label: string) => void;
  onError: (msg: string) => void;
  onSubmitRequest: (payload: {
    amount: number;
    uniqueCode: number;
    totalTransfer: number;
    account: CompanyPaymentAccount;
    proofPhoto?: string;
    senderNote: string;
  }) => void;
}

const PRESET_AMOUNTS = [50000, 100000, 250000, 500000, 1000000, 2000000];

export function TopUpSheet({
  open,
  onClose,
  accounts,
  history,
  initialAmount = 250000,
  onCopy,
  onError,
  onSubmitRequest
}: TopUpSheetProps) {
  const activeAccounts = useMemo(() => accounts.filter(a => a.active), [accounts]);
  const [amount, setAmount] = useState(initialAmount);
  const [customAmount, setCustomAmount] = useState('');
  const [selectedId, setSelectedId] = useState<string>(activeAccounts[0]?.id || '');
  const [proofPhoto, setProofPhoto] = useState('');
  const [senderNote, setSenderNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [uniqueCode, setUniqueCode] = useState<number>(() => 101 + Math.floor(Math.random() * 890));
  const proofRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const selectedAccount =
    activeAccounts.find(a => a.id === selectedId) || activeAccounts[0] || null;
  const effectiveAmount = customAmount.trim()
    ? Math.max(0, Math.round(Number(customAmount)))
    : amount;
  const totalTransfer = effectiveAmount > 0 ? effectiveAmount + uniqueCode : 0;

  const handlePickProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await readAndCompressImage(file, 960, 0.72);
      setProofPhoto(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat bukti transfer.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    if (!selectedAccount) {
      onError('Belum ada rekening/QRIS perusahaan yang aktif.');
      return;
    }
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < 20000) {
      onError('Minimal Top Up adalah Rp 20.000.');
      return;
    }
    if (!proofPhoto && !senderNote.trim()) {
      onError('Unggah bukti transfer atau isi nama pengirim agar Admin dapat memverifikasi.');
      return;
    }
    onSubmitRequest({
      amount: effectiveAmount,
      uniqueCode,
      totalTransfer,
      account: selectedAccount,
      proofPhoto: proofPhoto || undefined,
      senderNote: senderNote.trim()
    });
    setProofPhoto('');
    setSenderNote('');
    setCustomAmount('');
    setUniqueCode(101 + Math.floor(Math.random() * 890));
  };

  const getTypeIcon = (type: CompanyPaymentAccount['type']) => {
    if (type === 'qris') return <QrCode className="w-3.5 h-3.5 shrink-0" />;
    if (type === 'ewallet') return <Wallet className="w-3.5 h-3.5 shrink-0" />;
    return <Building2 className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div
      className="absolute inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[92dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
              Top Up YUKU Pay
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Transfer manual ke Rekening / QRIS Resmi Perusahaan
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nominal */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2 text-[13px] tabular-nums">
            {PRESET_AMOUNTS.map(amt => {
              const selected = !customAmount.trim() && amount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setCustomAmount('');
                    setAmount(amt);
                  }}
                  className={`h-11 rounded-2xl font-bold transition-all active:scale-95 cursor-pointer ${
                    selected
                      ? 'bg-[#661DC9] text-white shadow-md shadow-[#661DC9]/25'
                      : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {amt >= 1000000 ? `${amt / 1000000} jt` : `${amt / 1000} rb`}
                </button>
              );
            })}
          </div>
          <input
            type="number"
            inputMode="numeric"
            value={customAmount}
            onChange={e => setCustomAmount(e.target.value)}
            placeholder="Atau ketik nominal lain (min. 20000)"
            className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
        </div>

        {/* Metode Rekening / QRIS Perusahaan */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Pilih Tujuan Transfer Perusahaan
          </p>
          {activeAccounts.length === 0 ? (
            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-2xl p-3">
              Belum ada rekening/QRIS aktif. Silakan atur di Panel Super Admin → Tab Atur.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {activeAccounts.map(acc => {
                  const active = selectedAccount?.id === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setSelectedId(acc.id)}
                      className={`h-10 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate ${
                        active
                          ? 'bg-[#210E42] dark:bg-white text-white dark:text-[#210E42]'
                          : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {getTypeIcon(acc.type)}
                      <span className="truncate">{acc.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedAccount && (
                <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-4 space-y-3 text-xs">
                  {selectedAccount.type === 'qris' ? (
                    <div className="space-y-2.5 text-center">
                      {selectedAccount.qrisImage ? (
                        <button
                          type="button"
                          onClick={() => setZoomImage(selectedAccount.qrisImage || null)}
                          className="relative mx-auto block w-48 aspect-square rounded-2xl overflow-hidden bg-white p-2 shadow-sm cursor-pointer"
                        >
                          <SafeImage
                            src={selectedAccount.qrisImage}
                            alt={selectedAccount.label}
                            className="w-full h-full object-contain"
                          />
                          <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ) : (
                        <div className="mx-auto w-44 py-7 px-3 rounded-2xl border border-dashed border-[#661DC9]/35 bg-white dark:bg-[#14141F] flex flex-col items-center gap-1.5 text-slate-500">
                          <QrCode className="w-9 h-9 text-[#661DC9] dark:text-violet-300" />
                          <p className="text-[11px] font-medium">Gambar QRIS belum diunggah</p>
                          <p className="text-[10px] text-slate-400">Unggah di Admin → Atur</p>
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{selectedAccount.accountName}</p>
                        {selectedAccount.accountNumber && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            NMID / ID: {selectedAccount.accountNumber}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {selectedAccount.label} · a.n. {selectedAccount.accountName}
                        </p>
                        <p className="font-display text-[16px] font-bold text-slate-900 dark:text-white tabular-nums mt-0.5 truncate">
                          {selectedAccount.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCopy(selectedAccount.accountNumber, `Nomor ${selectedAccount.label}`)}
                        className="h-9 px-3 rounded-full bg-white dark:bg-white/10 text-[#661DC9] dark:text-violet-200 font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer shadow-sm"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin
                      </button>
                    </div>
                  )}

                  {selectedAccount.note && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {selectedAccount.note}
                    </p>
                  )}

                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Transfer Tepat (termasuk kode unik +{uniqueCode})
                      </p>
                      <p className="font-display text-[17px] font-bold text-[#661DC9] dark:text-[#B98EFF] tabular-nums">
                        Rp {totalTransfer.toLocaleString('id-ID')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopy(String(totalTransfer), 'Total transfer')}
                      className="h-9 px-3 rounded-full bg-[#661DC9] text-white font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Salin
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Upload Bukti Transfer & Catatan */}
        <div className="space-y-2.5 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              {uploading ? 'Memproses bukti...' : 'Unggah Bukti Transfer / Screenshot QRIS'}
            </label>
            {proofPhoto ? (
              <div className="relative h-32 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                <SafeImage
                  src={proofPhoto}
                  alt="Bukti Transfer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setProofPhoto('')}
                  aria-label="Hapus bukti transfer"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => proofRef.current?.click()}
                className="w-full h-18 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/60 dark:bg-[#0B0B12] flex flex-col items-center justify-center gap-1 text-[11.5px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Pilih Foto Bukti Transfer
              </button>
            )}
            <input
              ref={proofRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePickProof}
            />
          </div>

          <input
            type="text"
            value={senderNote}
            onChange={e => setSenderNote(e.target.value)}
            placeholder="Nama pengirim / catatan bank (opsional jika foto sudah ada)"
            className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!selectedAccount || effectiveAmount < 20000}
          className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Check className="w-4 h-4" />
          Kirim Bukti Top Up
        </button>
        <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 leading-relaxed">
          Saldo akan ditambahkan ke YUKU Pay setelah Super Admin memverifikasi mutasi masuk.
        </p>

        {/* History */}
        {history.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Riwayat Pengajuan Top Up
            </p>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {history.slice(0, 5).map(req => (
                <div key={req.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {req.methodLabel} · {req.id}
                    </p>
                    <p
                      className={`text-[11px] ${
                        req.status === 'approved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : req.status === 'rejected'
                            ? 'text-rose-500'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {req.createdAt} ·{' '}
                      {req.status === 'approved'
                        ? 'Disetujui & Masuk Saldo'
                        : req.status === 'rejected'
                          ? `Ditolak${req.rejectReason ? `: ${req.rejectReason}` : ''}`
                          : 'Menunggu Verifikasi Admin'}
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    Rp {req.totalTransfer.toLocaleString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Zoom for QRIS */}
      {zoomImage && (
        <div
          className="absolute inset-0 z-[90] bg-black/85 flex items-center justify-center p-6"
          onClick={e => {
            e.stopPropagation();
            setZoomImage(null);
          }}
        >
          <div className="relative bg-white rounded-3xl p-4 max-w-xs w-full">
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              aria-label="Tutup pratinjau QRIS"
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <SafeImage src={zoomImage} alt="QRIS Perusahaan" className="w-full h-auto object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
