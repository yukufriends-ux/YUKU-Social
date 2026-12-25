import React from 'react';
import { UserCog } from 'lucide-react';
import { AdminStaffAccount } from '../data/seed';

interface AdminStaffManagerProps {
  staffList: AdminStaffAccount[];
  onSaveStaff: (staff: AdminStaffAccount) => void;
  onDeleteStaff: (id: string) => void;
  onError: (msg: string) => void;
}

/**
 * Staff management is intentionally read-only until staff identities,
 * permissions, and audit events are backed by Supabase Auth and server-side
 * authorization. Local PINs are not an authentication mechanism.
 */
export function AdminStaffManager(_props: AdminStaffManagerProps) {
  return (
    <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
      <div className="flex items-center gap-2">
        <UserCog className="w-4 h-4 text-[#661DC9] dark:text-violet-300" />
        <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
          Admin Operasional
        </h3>
      </div>
      <p className="text-[11.5px] leading-relaxed text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-2xl p-3">
        Pengelolaan staf sementara dikunci. Akun staf harus dibuat melalui Supabase Auth,
        hak akses harus disimpan dan diperiksa di backend, serta setiap perubahan dicatat
        ke audit log. PIN lokal tidak dapat digunakan sebagai autentikasi produksi.
      </p>
    </section>
  );
}
