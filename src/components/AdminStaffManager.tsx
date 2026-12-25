import React, { useState } from 'react';
import { Plus, Pencil, Trash2, UserCog, X, Check } from 'lucide-react';
import {
  ADMIN_PERMISSION_OPTIONS,
  AdminPermission,
  AdminStaffAccount
} from '../data/seed';

interface AdminStaffManagerProps {
  staffList: AdminStaffAccount[];
  onSaveStaff: (staff: AdminStaffAccount) => void;
  onDeleteStaff: (id: string) => void;
  onError: (msg: string) => void;
}

const DEFAULT_OPS_PERMISSIONS: AdminPermission[] = ['topup', 'kyc', 'reports'];

export function AdminStaffManager({
  staffList,
  onSaveStaff,
  onDeleteStaff,
  onError
}: AdminStaffManagerProps) {
  const [editing, setEditing] = useState<AdminStaffAccount | null>(null);

  const togglePermission = (perm: AdminPermission) => {
    setEditing(prev => {
      if (!prev) return prev;
      const exists = prev.permissions.includes(perm);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter(p => p !== perm)
          : [...prev.permissions, perm]
      };
    });
  };

  const handleSave = () => {
    if (!editing) return;
    const cleanName = editing.name.trim();
    const cleanEmail = editing.email.trim();
    const cleanPin = editing.pin.replace(/\D/g, '');

    if (cleanName.length < 2) {
      onError('Nama Admin Operasional minimal 2 karakter.');
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      onError('Masukkan email Admin Operasional yang valid.');
      return;
    }
    if (cleanPin.length < 4 || cleanPin.length > 8) {
      onError('PIN Admin Operasional harus 4–8 digit angka.');
      return;
    }
    if (editing.permissions.length === 0) {
      onError('Pilih minimal 1 hak akses untuk Admin Operasional.');
      return;
    }
    const duplicateEmail = staffList.some(
      s => s.id !== editing.id && s.email.trim().toLowerCase() === cleanEmail.toLowerCase()
    );
    if (duplicateEmail) {
      onError('Email tersebut sudah terdaftar sebagai Admin Operasional.');
      return;
    }

    onSaveStaff({
      ...editing,
      name: cleanName,
      email: cleanEmail,
      roleLabel: editing.roleLabel.trim() || 'Admin Operasional',
      pin: cleanPin
    });
    setEditing(null);
  };

  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <UserCog className="w-4 h-4 text-[#661DC9] dark:text-violet-300 shrink-0" />
            Admin Operasional
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Khusus Super Admin · Atur hak akses terbatas
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `OPS-${Date.now()}`,
              name: '',
              email: '',
              roleLabel: 'Admin Operasional',
              pin: '',
              permissions: [...DEFAULT_OPS_PERMISSIONS],
              active: true,
              createdAt: 'Hari Ini'
            })
          }
          className="h-8 px-3 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20">
          <div className="flex items-center justify-between">
            <p className="font-bold text-slate-900 dark:text-white">
              {staffList.some(s => s.id === editing.id) ? 'Edit Admin Operasional' : 'Tambah Admin Operasional'}
            </p>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Tutup form"
              className="w-6 h-6 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={editing.name}
            onChange={e => setEditing(p => (p ? { ...p, name: e.target.value } : p))}
            placeholder="Nama lengkap admin"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />
          <input
            type="email"
            value={editing.email}
            onChange={e => setEditing(p => (p ? { ...p, email: e.target.value } : p))}
            placeholder="Email kerja (mis. ops@yuku.id)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={editing.roleLabel}
              onChange={e => setEditing(p => (p ? { ...p, roleLabel: e.target.value } : p))}
              placeholder="Jabatan"
              className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none min-w-0"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={editing.pin}
              onChange={e => setEditing(p => (p ? { ...p, pin: e.target.value.replace(/\D/g, '') } : p))}
              placeholder="PIN (4–8 digit)"
              className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs tabular-nums focus:outline-none min-w-0"
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Hak Akses yang Diberikan</p>
            <div className="grid grid-cols-2 gap-1.5">
              {ADMIN_PERMISSION_OPTIONS.map(opt => {
                const checked = editing.permissions.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => togglePermission(opt.key)}
                    className={`min-h-[34px] px-2.5 py-1.5 rounded-xl text-[11px] font-medium flex items-center gap-1.5 text-left transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#661DC9] text-white'
                        : 'bg-white dark:bg-[#14141F] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 shrink-0 ${checked ? 'opacity-100' : 'opacity-20'}`} />
                    <span className="leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={editing.active}
              onChange={e => setEditing(p => (p ? { ...p, active: e.target.checked } : p))}
              className="w-4 h-4 accent-[#661DC9]"
            />
            Akun aktif & diizinkan masuk Panel Admin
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
              onClick={handleSave}
              className="flex-1 h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
            >
              Simpan Admin
            </button>
          </div>
        </div>
      )}

      {staffList.length === 0 ? (
        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 bg-[#F3EFFC]/50 dark:bg-[#0B0B12] rounded-2xl p-3">
          Belum ada Admin Operasional. Tambahkan staf untuk membantu verifikasi KYC, Top Up, laporan, atau moderasi tanpa membuka akses rekening & komisi.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {staffList.map(staff => (
            <div key={staff.id} className="py-2.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-semibold text-slate-900 dark:text-white truncate">
                  {staff.name}{' '}
                  <span className={`text-[10px] font-medium ${staff.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                    ({staff.active ? 'Aktif' : 'Nonaktif'})
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {staff.roleLabel} · {staff.email}
                </p>
                <p className="text-[10.5px] text-[#661DC9] dark:text-violet-300 leading-snug">
                  Izin:{' '}
                  {staff.permissions
                    .map(p => ADMIN_PERMISSION_OPTIONS.find(o => o.key === p)?.label || p)
                    .join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => setEditing({ ...staff, permissions: [...staff.permissions] })}
                  aria-label="Edit admin"
                  className="w-8 h-8 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-200 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStaff(staff.id)}
                  aria-label="Hapus admin"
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
