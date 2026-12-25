import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Phone, Copy, Send, ChevronDown, AlertTriangle } from 'lucide-react';
import { EmergencyContact, Order } from '../data/seed';

const DISPUTE_REASONS = [
  'Talent tidak hadir di lokasi',
  'Terlambat lebih dari 30 menit',
  'Layanan tidak sesuai kesepakatan',
  'Perilaku tidak sopan atau melanggar etika',
  'Lainnya'
];

interface SosSheetProps {
  order: Order | null;
  userName: string;
  emergencyContact?: EmergencyContact;
  onClose: () => void;
  onCopyAlert: (message: string) => void;
  onTriggerAdminAlert: (order: Order, note: string) => void;
  onOpenEditProfile: () => void;
}

export function SosSheet({
  order,
  userName,
  emergencyContact,
  onClose,
  onCopyAlert,
  onTriggerAdminAlert,
  onOpenEditProfile
}: SosSheetProps) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (order) setNote('');
  }, [order]);

  if (!order) return null;

  const coordsText = order.checkInCoords || order.checkOutCoords || 'Belum tersedia';
  const alertMessage = [
    `[DARURAT YUKU]`,
    `Pengguna: ${userName}`,
    `Pesanan: ${order.id} bersama ${order.talentName}`,
    `Lokasi: ${order.location}`,
    `Waktu: ${order.date}, ${order.time}`,
    `Koordinat GPS: ${coordsText}`,
    note.trim() ? `Catatan: ${note.trim()}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="absolute inset-0 z-[75] bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="font-display text-[17px] font-bold">Bantuan Darurat (SOS)</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 p-3.5 text-xs space-y-1 text-rose-900 dark:text-rose-200">
          <p className="font-bold">
            {order.id} · {order.talentName}
          </p>
          <p>{order.location}</p>
          <p className="tabular-nums opacity-85">GPS: {coordsText}</p>
        </div>

        <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-3.5 text-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-slate-500 dark:text-slate-400">Kontak Darurat Anda</p>
            {emergencyContact?.phone ? (
              <p className="font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {emergencyContact.name} ({emergencyContact.relation || 'Kontak'}) · {emergencyContact.phone}
              </p>
            ) : (
              <p className="font-medium text-amber-700 dark:text-amber-400 mt-0.5">Belum diatur</p>
            )}
          </div>
          {emergencyContact?.phone ? (
            <a
              href={`tel:${emergencyContact.phone.replace(/[^\d+]/g, '')}`}
              className="h-9 px-3.5 rounded-full bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <Phone className="w-3.5 h-3.5" /> Hubungi
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEditProfile();
              }}
              className="h-9 px-3.5 rounded-full bg-[#661DC9] text-white font-semibold shrink-0 cursor-pointer"
            >
              Atur
            </button>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
            Catatan Situasi (Opsional)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Jelaskan kondisi singkat jika butuh bantuan..."
            className="w-full p-3 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
          />
        </div>

        <div className="space-y-2">
          <button
            onClick={() => onTriggerAdminAlert(order, note.trim())}
            className="w-full h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Kirim Peringatan ke CS & Admin
          </button>
          <button
            onClick={() => onCopyAlert(alertMessage)}
            className="w-full h-11 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-900 dark:text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Salin Pesan Lokasi Darurat
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-white/5 grid grid-cols-3 gap-2 text-center text-xs">
          <a
            href="tel:112"
            className="py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums"
          >
            Darurat 112
          </a>
          <a
            href="tel:110"
            className="py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums"
          >
            Polisi 110
          </a>
          <a
            href="tel:119"
            className="py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums"
          >
            Medis 119
          </a>
        </div>
      </div>
    </div>
  );
}

interface DisputeSheetProps {
  order: Order | null;
  onClose: () => void;
  onSubmit: (order: Order, reason: string, detail: string) => void;
}

export function DisputeSheet({ order, onClose, onSubmit }: DisputeSheetProps) {
  const [reason, setReason] = useState(DISPUTE_REASONS[0]);
  const [detail, setDetail] = useState('');

  useEffect(() => {
    if (!order) return;
    setReason(DISPUTE_REASONS[0]);
    setDetail('');
  }, [order]);

  if (!order) return null;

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
          <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-display text-[17px] font-bold">Ajukan Sengketa</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-500/15 rounded-2xl p-3">
          Dana sebesar <strong className="tabular-nums">Rp {order.totalPrice.toLocaleString('id-ID')}</strong> untuk pesanan <strong>{order.id}</strong> akan <strong>dibekukan di Escrow</strong> sampai Admin meninjau bukti Check-in/Check-out dan pesan chat.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Alasan Sengketa</label>
            <div className="relative">
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full appearance-none h-11 pl-4 pr-10 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
              >
                {DISPUTE_REASONS.map(r => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kronologi Singkat</label>
            <textarea
              rows={3}
              value={detail}
              onChange={e => setDetail(e.target.value)}
              placeholder="Jelaskan apa yang terjadi dan waktu kejadian..."
              className="w-full p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            />
          </div>
        </div>

        <button
          onClick={() => onSubmit(order, reason, detail.trim())}
          className="w-full h-12 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-[14px] font-bold cursor-pointer"
        >
          Bekukan Dana & Kirim Sengketa
        </button>
      </div>
    </div>
  );
}
