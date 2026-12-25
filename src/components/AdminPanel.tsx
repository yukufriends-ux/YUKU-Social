import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Check,
  Ban,
  Trash2,
  X,
  Users,
  Wallet,
  Flag,
  Settings,
  History,
  BadgeCheck,
  ShieldOff,
  QrCode,
  Building2,
  Plus,
  Upload,
  Pencil
} from 'lucide-react';
import { SafeImage } from './SafeImage';
import { readAndCompressImage } from '../utils/imageUpload';
import { AdminStaffManager } from './AdminStaffManager';
import { AdminLogoManager } from './AdminLogoManager';
import { AdminBannerManager } from './AdminBannerManager';
import { AdminPromoManager } from './AdminPromoManager';
import { AdminCategoryManager } from './AdminCategoryManager';
import { AdminMerchantManager } from './AdminMerchantManager';
import { BrandAppearance } from './YukuBrand';
import {
  AdminAuditEntry,
  AdminPermission,
  AdminSession,
  AdminStaffAccount,
  CommunityPost,
  CompanyPaymentAccount,
  HomeBannerConfig,
  MerchantPartner,
  Order,
  PartnerWithdrawal,
  PendingKycItem,
  PromoVoucher,
  ServiceCategoryItem,
  Talent,
  TopUpRequest,
  UserReport
} from '../data/seed';

interface AdminPanelProps {
  adminSession: AdminSession;
  brandAppearance: BrandAppearance;
  onUpdateBrandAppearance: (next: BrandAppearance, logAction: string, logDetail: string) => void;
  homeBanner: HomeBannerConfig;
  onUpdateHomeBanner: (next: HomeBannerConfig, logAction: string, logDetail: string) => void;
  vouchers: PromoVoucher[];
  onSaveVoucher: (voucher: PromoVoucher) => void;
  onDeleteVoucher: (id: string) => void;
  categories: ServiceCategoryItem[];
  onSaveCategory: (category: ServiceCategoryItem) => void;
  onDeleteCategory: (id: string) => void;
  merchants: MerchantPartner[];
  cities: string[];
  onSaveMerchant: (merchant: MerchantPartner) => void;
  onDeleteMerchant: (id: string) => void;
  staffList: AdminStaffAccount[];
  onSaveStaff: (staff: AdminStaffAccount) => void;
  onDeleteStaff: (id: string) => void;
  platformGmv: number;
  commissionRate: number;
  onChangeCommissionRate: (rate: number) => void;
  kycQueue: PendingKycItem[];
  orders: Order[];
  withdrawals: PartnerWithdrawal[];
  topUpRequests: TopUpRequest[];
  companyAccounts: CompanyPaymentAccount[];
  talents: Talent[];
  posts: CommunityPost[];
  reports: UserReport[];
  auditLog: AdminAuditEntry[];
  onApproveKyc: (item: PendingKycItem) => void;
  onRejectKyc: (item: PendingKycItem) => void;
  onReleaseEscrow: (order: Order) => void;
  onRefundEscrow: (order: Order) => void;
  onApproveWithdrawal: (item: PartnerWithdrawal) => void;
  onRejectWithdrawal: (item: PartnerWithdrawal) => void;
  onApproveTopUp: (req: TopUpRequest) => void;
  onRejectTopUp: (req: TopUpRequest) => void;
  onSaveCompanyAccount: (acc: CompanyPaymentAccount) => void;
  onDeleteCompanyAccount: (id: string) => void;
  onToggleSuspendTalent: (talent: Talent) => void;
  onRevokeTalentVerification: (talent: Talent) => void;
  onUpdateTalent: (talent: Talent) => void;
  onDeletePost: (post: CommunityPost) => void;
  onResolveReport: (rep: UserReport) => void;
  onDeleteReport: (rep: UserReport) => void;
  onSuspendByReport: (rep: UserReport) => void;
  onChangeAdminPin: (newPin: string) => void;
  onClearAuditLog: () => void;
  onLockPanel: () => void;
  onError: (msg: string) => void;
}

type AdminSectionTab = 'ops' | 'moderation' | 'reports' | 'settings';

export function AdminPanel({
  adminSession,
  brandAppearance,
  onUpdateBrandAppearance,
  homeBanner,
  onUpdateHomeBanner,
  vouchers,
  onSaveVoucher,
  onDeleteVoucher,
  categories,
  onSaveCategory,
  onDeleteCategory,
  merchants,
  cities,
  onSaveMerchant,
  onDeleteMerchant,
  staffList,
  onSaveStaff,
  onDeleteStaff,
  platformGmv,
  commissionRate,
  onChangeCommissionRate,
  kycQueue,
  orders,
  withdrawals,
  topUpRequests,
  companyAccounts,
  talents,
  posts,
  reports,
  auditLog,
  onApproveKyc,
  onRejectKyc,
  onReleaseEscrow,
  onRefundEscrow,
  onApproveWithdrawal,
  onRejectWithdrawal,
  onApproveTopUp,
  onRejectTopUp,
  onSaveCompanyAccount,
  onDeleteCompanyAccount,
  onToggleSuspendTalent,
  onRevokeTalentVerification,
  onUpdateTalent,
  onDeletePost,
  onResolveReport,
  onDeleteReport,
  onSuspendByReport,
  onChangeAdminPin,
  onClearAuditLog,
  onLockPanel,
  onError
}: AdminPanelProps) {
  const isSuperAdmin = adminSession.role === 'superadmin';
  const can = (perm: AdminPermission) =>
    isSuperAdmin || (adminSession.permissions !== 'all' && adminSession.permissions.includes(perm));

  const availableTabs: { id: AdminSectionTab; label: string; icon: typeof Wallet }[] = [];
  if (can('topup') || can('kyc') || can('escrow') || can('payout')) {
    availableTabs.push({ id: 'ops', label: 'Antrean', icon: Wallet });
  }
  if (can('moderation')) {
    availableTabs.push({ id: 'moderation', label: 'Moderasi', icon: Users });
  }
  if (can('reports')) {
    availableTabs.push({ id: 'reports', label: 'Laporan', icon: Flag });
  }
  if (isSuperAdmin) {
    availableTabs.push({ id: 'settings', label: 'Atur', icon: Settings });
  }

  const [tab, setTab] = useState<AdminSectionTab>(availableTabs[0]?.id || 'ops');
  const activeTab: AdminSectionTab = availableTabs.some(t => t.id === tab)
    ? tab
    : availableTabs[0]?.id || 'ops';
  const [draftRate, setDraftRate] = useState(String(commissionRate));
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [zoomProof, setZoomProof] = useState<string | null>(null);
  const [editingAcc, setEditingAcc] = useState<CompanyPaymentAccount | null>(null);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [editingTalent, setEditingTalent] = useState<{
    id: string;
    category: 'companion' | 'professional';
    subCategory: string;
    role: string;
    location: string;
    rate: string;
    skillsText: string;
    bio: string;
  } | null>(null);

  const pendingKycCount = kycQueue.filter(k => k.status === 'pending').length;
  const pendingTopUps = topUpRequests.filter(t => t.status === 'pending');
  const heldOrders = orders.filter(o => o.escrowStatus === 'held' || o.escrowStatus === 'frozen');
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'diproses');
  const openReportsCount = reports.filter(r => r.status === 'open').length;
  const suspendedCount = talents.filter(t => t.suspended).length;
  const activeTalentCount = talents.filter(t => t.verifiedId && !t.suspended).length;

  const handlePickQris = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingAcc) return;
    setUploadingQris(true);
    try {
      const compressed = await readAndCompressImage(file, 960, 0.78);
      setEditingAcc(prev => (prev ? { ...prev, qrisImage: compressed } : prev));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat gambar QRIS.');
    } finally {
      setUploadingQris(false);
    }
  };

  const handleSaveAccountForm = () => {
    if (!editingAcc) return;
    if (!editingAcc.label.trim() || !editingAcc.accountName.trim()) {
      onError('Label bank/QRIS dan nama pemilik rekening wajib diisi.');
      return;
    }
    if (editingAcc.type !== 'qris' && !editingAcc.accountNumber.trim()) {
      onError('Nomor rekening / nomor e-wallet wajib diisi.');
      return;
    }
    onSaveCompanyAccount({
      ...editingAcc,
      label: editingAcc.label.trim(),
      accountNumber: editingAcc.accountNumber.trim(),
      accountName: editingAcc.accountName.trim(),
      note: editingAcc.note?.trim() || ''
    });
    setEditingAcc(null);
  };

  const handleSaveRate = () => {
    const parsed = Number(draftRate);
    if (!Number.isFinite(parsed) || parsed < 5 || parsed > 30) {
      onError('Komisi platform harus antara 5% sampai 30%.');
      return;
    }
    onChangeCommissionRate(Math.round(parsed));
  };

  const handleSavePin = () => {
    const clean = newPin.replace(/\D/g, '');
    if (clean.length < 4 || clean.length > 8) {
      onError('PIN akses harus 4–8 digit angka.');
      return;
    }
    if (clean !== confirmPin.replace(/\D/g, '')) {
      onError('Konfirmasi PIN tidak cocok.');
      return;
    }
    onChangeAdminPin(clean);
    setNewPin('');
    setConfirmPin('');
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="yuku-hero-gradient shadow-lg shadow-[#661DC9]/25 text-white p-5 rounded-[24px] space-y-4 app-surface">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-[16px] font-bold truncate">
              {isSuperAdmin ? 'Dashboard Super Admin' : 'Panel Admin Operasional'}
            </h2>
            <p className="text-[11px] text-white/80 mt-0.5 truncate">
              {isSuperAdmin
                ? `${activeTalentCount} Talent aktif · ${suspendedCount} dibekukan`
                : `Masuk sebagai ${adminSession.name}`}
            </p>
          </div>
          <button
            onClick={onLockPanel}
            className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Kunci
          </button>
        </div>
        {isSuperAdmin && (
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
            <div className="min-w-0">
              <p className="text-xs text-white/75">Total GMV</p>
              <p className="font-display text-[16px] min-[360px]:text-[18px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                Rp {platformGmv.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white/75">Komisi ({commissionRate}%)</p>
              <p className="font-display text-[16px] min-[360px]:text-[18px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                Rp {Math.round(platformGmv * (commissionRate / 100)).toLocaleString('id-ID')}
              </p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-white/15 text-center text-[10px]">
          <div className={`rounded-xl bg-white/10 py-1.5 ${can('topup') ? '' : 'opacity-40'}`}>
            <p className="font-bold text-[13px] tabular-nums">{can('topup') ? pendingTopUps.length : '-'}</p>
            <p className="text-white/75">Top Up</p>
          </div>
          <div className={`rounded-xl bg-white/10 py-1.5 ${can('kyc') ? '' : 'opacity-40'}`}>
            <p className="font-bold text-[13px] tabular-nums">{can('kyc') ? pendingKycCount : '-'}</p>
            <p className="text-white/75">KYC</p>
          </div>
          <div className={`rounded-xl bg-white/10 py-1.5 ${can('escrow') ? '' : 'opacity-40'}`}>
            <p className="font-bold text-[13px] tabular-nums">{can('escrow') ? heldOrders.length : '-'}</p>
            <p className="text-white/75">Escrow</p>
          </div>
          <div className={`rounded-xl bg-white/10 py-1.5 ${can('payout') ? '' : 'opacity-40'}`}>
            <p className="font-bold text-[13px] tabular-nums">{can('payout') ? pendingWithdrawals.length : '-'}</p>
            <p className="text-white/75">Payout</p>
          </div>
          <div className={`rounded-xl bg-white/10 py-1.5 ${can('reports') ? '' : 'opacity-40'}`}>
            <p className="font-bold text-[13px] tabular-nums">{can('reports') ? openReportsCount : '-'}</p>
            <p className="text-white/75">Lapor</p>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      {availableTabs.length > 1 && (
        <div
          className={`grid gap-1 p-1 rounded-full bg-[#F3EFFC] dark:bg-[#14141F] ${
            availableTabs.length === 4
              ? 'grid-cols-4'
              : availableTabs.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2'
          }`}
        >
          {availableTabs.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`h-9 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-[#232336] text-[#661DC9] dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: OPS (Top Up, KYC, Escrow, Payout) */}
      {activeTab === 'ops' && (
        <div className="space-y-4">
          {can('topup') && (
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Verifikasi Top Up Saldo ({pendingTopUps.length})
            </div>
            {topUpRequests.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Belum ada bukti transfer Top Up masuk.</div>
            ) : (
              topUpRequests.map(req => (
                <div key={req.id} className="p-4 space-y-2.5 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                        Rp {req.totalTransfer.toLocaleString('id-ID')} · {req.methodLabel}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {req.userName} · Nominal Rp {req.amount.toLocaleString('id-ID')} (+{req.uniqueCode})
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        req.status === 'approved'
                          ? 'text-emerald-600'
                          : req.status === 'rejected'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {req.status === 'approved' ? 'Disetujui' : req.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tujuan: {req.accountSnapshot} · {req.createdAt}
                  </p>
                  {req.senderNote && (
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Catatan pengirim: <strong>{req.senderNote}</strong>
                    </p>
                  )}
                  {req.proofPhoto && (
                    <button
                      type="button"
                      onClick={() => setZoomProof(req.proofPhoto || null)}
                      className="block w-28 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer ring-1 ring-slate-200 dark:ring-white/10"
                    >
                      <SafeImage src={req.proofPhoto} alt="Bukti transfer" className="w-full h-full object-cover" />
                    </button>
                  )}
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => onApproveTopUp(req)}
                        className="flex-1 h-9 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Setujui & Masuk Saldo
                      </button>
                      <button
                        onClick={() => onRejectTopUp(req)}
                        className="px-4 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
          )}

          {can('kyc') && (
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Antrean Verifikasi KYC ({pendingKycCount})
            </div>
            {kycQueue.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Belum ada pengajuan KYC.</div>
            ) : (
              kycQueue.map(item => (
                <div key={item.id} className="p-4 space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {item.name} · {item.role}
                    </span>
                    {item.status !== 'pending' && (
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          item.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {item.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    NIK: {item.nik} · {item.city}
                  </p>
                  {(item.ktpPhoto || item.selfiePhoto) && (
                    <div className="flex gap-2">
                      {item.ktpPhoto && (
                        <div className="w-20 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <SafeImage src={item.ktpPhoto} alt="Foto KTP" className="w-full h-full object-cover" />
                        </div>
                      )}
                      {item.selfiePhoto && (
                        <div className="w-16 aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <SafeImage src={item.selfiePhoto} alt="Foto Selfie" className="w-full h-full object-cover object-top" />
                        </div>
                      )}
                    </div>
                  )}
                  {item.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => onApproveKyc(item)}
                        className="flex-1 h-10 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Setujui
                      </button>
                      <button
                        onClick={() => onRejectKyc(item)}
                        className="px-5 h-10 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
          )}

          {can('escrow') && (
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Kontrol Escrow & Sengketa ({heldOrders.length})
            </div>
            {heldOrders.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Tidak ada dana tertahan atau sengketa.</div>
            ) : (
              heldOrders.map(order => (
                <div key={order.id} className="p-4 space-y-2.5 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                        {order.id} · Rp {order.totalPrice.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {order.talentName}
                        {order.checkInAt ? ` · In ${order.checkInAt}` : ''}
                        {order.checkOutAt ? ` · Out ${order.checkOutAt}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        order.escrowStatus === 'frozen' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    >
                      {order.escrowStatus === 'frozen' ? 'Sengketa' : 'Escrow'}
                    </span>
                  </div>
                  {order.disputeReason && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">Alasan: {order.disputeReason}</p>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => onReleaseEscrow(order)}
                      className="flex-1 h-9 rounded-full bg-[#661DC9] text-white text-xs font-semibold cursor-pointer"
                    >
                      Lepas ({100 - commissionRate}%)
                    </button>
                    <button
                      onClick={() => onRefundEscrow(order)}
                      className="px-4 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold cursor-pointer"
                    >
                      Refund
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
          )}

          {can('payout') && (
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Penarikan Saldo Partner ({pendingWithdrawals.length})
            </div>
            {withdrawals.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Belum ada permintaan tarik saldo Partner.</div>
            ) : (
              withdrawals.map(wd => (
                <div key={wd.id} className="p-4 space-y-2 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                        Rp {wd.amount.toLocaleString('id-ID')} · {wd.method}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {wd.accountName} · {wd.accountNumber} · {wd.date}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        wd.status === 'selesai'
                          ? 'text-emerald-600'
                          : wd.status === 'ditolak'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {wd.status === 'selesai' ? 'Selesai' : wd.status === 'ditolak' ? 'Ditolak' : 'Menunggu'}
                    </span>
                  </div>
                  {wd.status === 'diproses' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => onApproveWithdrawal(wd)}
                        className="flex-1 h-9 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Tandai Ditransfer
                      </button>
                      <button
                        onClick={() => onRejectWithdrawal(wd)}
                        className="px-4 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
          )}
        </div>
      )}

      {/* TAB 2: MODERATION (Talents & Community Posts) */}
      {activeTab === 'moderation' && can('moderation') && (
        <div className="space-y-4">
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Kelola Talent ({talents.length})
            </div>
            {talents.map(t => (
              <div key={t.id} className="p-4 space-y-2.5 text-[13px]">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={t.image}
                    alt={t.name}
                    className="w-11 h-11 rounded-full object-cover object-top shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white truncate inline-flex items-center gap-1 max-w-full">
                      <span className="truncate">{t.name}</span>
                      {t.verifiedId && !t.suspended && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#661DC9] dark:text-violet-300 shrink-0" />
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t.role} · {t.location}
                    </p>
                  </div>
                  <span
                    className={`text-[10.5px] font-semibold shrink-0 ${
                      t.suspended
                        ? 'text-rose-600'
                        : t.verifiedId
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                    }`}
                  >
                    {t.suspended ? 'Dibekukan' : t.verifiedId ? 'Tayang' : 'Menunggu'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTalent(
                        editingTalent?.id === t.id
                          ? null
                          : {
                              id: t.id,
                              category: t.category,
                              subCategory: t.subCategory,
                              role: t.role,
                              location: t.location,
                              rate: String(t.rate),
                              skillsText: t.skills.join(', '),
                              bio: t.bio
                            }
                      )
                    }
                    className="px-3.5 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 text-xs font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {editingTalent?.id === t.id ? 'Tutup' : 'Ubah'}
                  </button>
                  <button
                    onClick={() => onToggleSuspendTalent(t)}
                    className={`flex-1 h-9 rounded-full text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1 ${
                      t.suspended
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {t.suspended ? 'Aktifkan Kembali' : 'Bekukan Akun'}
                  </button>
                  {t.verifiedId && !t.suspended && (
                    <button
                      onClick={() => onRevokeTalentVerification(t)}
                      className="px-3.5 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      Cabut KYC
                    </button>
                  )}
                </div>

                {editingTalent?.id === t.id && (
                  <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20 text-xs">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'companion', label: 'Teman Berbayar' },
                          { id: 'professional', label: 'Jasa Profesional' }
                        ] as const
                      ).map(mode => {
                        const firstSub =
                          categories.find(c => c.active && c.serviceType === mode.id)?.name ||
                          editingTalent.subCategory;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() =>
                              setEditingTalent(prev =>
                                prev
                                  ? {
                                      ...prev,
                                      category: mode.id,
                                      subCategory: firstSub
                                    }
                                  : prev
                              )
                            }
                            className={`h-8 rounded-xl text-[11px] font-semibold cursor-pointer ${
                              editingTalent.category === mode.id
                                ? 'bg-[#661DC9] text-white'
                                : 'bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>

                    <select
                      value={editingTalent.subCategory}
                      onChange={e =>
                        setEditingTalent(prev => (prev ? { ...prev, subCategory: e.target.value } : prev))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs font-medium focus:outline-none"
                    >
                      {Array.from(
                        new Set([
                          ...categories
                            .filter(c => c.active && c.serviceType === editingTalent.category)
                            .map(c => c.name),
                          editingTalent.subCategory
                        ])
                      )
                        .filter(Boolean)
                        .map(sub => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                    </select>

                    <input
                      type="text"
                      value={editingTalent.role}
                      onChange={e =>
                        setEditingTalent(prev => (prev ? { ...prev, role: e.target.value } : prev))
                      }
                      placeholder="Peran / Judul layanan"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editingTalent.location}
                        onChange={e =>
                          setEditingTalent(prev => (prev ? { ...prev, location: e.target.value } : prev))
                        }
                        placeholder="Kota"
                        className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                      />
                      <input
                        type="number"
                        value={editingTalent.rate}
                        onChange={e =>
                          setEditingTalent(prev => (prev ? { ...prev, rate: e.target.value } : prev))
                        }
                        placeholder="Tarif (Rp)"
                        className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs tabular-nums focus:outline-none"
                      />
                    </div>

                    <input
                      type="text"
                      value={editingTalent.skillsText}
                      onChange={e =>
                        setEditingTalent(prev => (prev ? { ...prev, skillsText: e.target.value } : prev))
                      }
                      placeholder="Tag keahlian, pisahkan koma"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                    />

                    <textarea
                      rows={2}
                      value={editingTalent.bio}
                      onChange={e =>
                        setEditingTalent(prev => (prev ? { ...prev, bio: e.target.value } : prev))
                      }
                      placeholder="Bio singkat"
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none resize-none"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTalent(null)}
                        className="h-9 rounded-full bg-white dark:bg-white/10 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingTalent.role.trim() || !editingTalent.location.trim()) {
                            onError('Peran layanan dan kota wajib diisi.');
                            return;
                          }
                          const parsedRate = Math.round(Number(editingTalent.rate));
                          if (!Number.isFinite(parsedRate) || parsedRate < 50000 || parsedRate > 50000000) {
                            onError('Tarif harus antara Rp 50.000 - Rp 50.000.000.');
                            return;
                          }
                          const parsedSkills = Array.from(
                            new Set(
                              editingTalent.skillsText
                                .split(',')
                                .map(s => s.trim())
                                .filter(Boolean)
                            )
                          );
                          onUpdateTalent({
                            ...t,
                            category: editingTalent.category,
                            rateUnit: editingTalent.category === 'companion' ? 'jam' : 'proyek',
                            subCategory: editingTalent.subCategory,
                            role: editingTalent.role.trim(),
                            location: editingTalent.location.trim(),
                            rate: parsedRate,
                            skills: parsedSkills.length > 0 ? parsedSkills : t.skills,
                            bio: editingTalent.bio.trim() || t.bio
                          });
                          setEditingTalent(null);
                        }}
                        className="h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
                      >
                        Simpan Profil
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>

          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Moderasi Postingan Komunitas ({posts.length})
            </div>
            {posts.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Belum ada postingan komunitas.</div>
            ) : (
              posts.map(post => (
                <div key={post.id} className="p-4 flex items-start justify-between gap-3 text-[12.5px]">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {post.authorName} · {post.category}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{post.content}</p>
                    <p className="text-[11px] text-slate-400">{post.timeAgo}</p>
                  </div>
                  <button
                    onClick={() => onDeletePost(post)}
                    className="h-9 px-3 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB 3: REPORTS */}
      {activeTab === 'reports' && can('reports') && (
        <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
          <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
            Laporan Pengguna & SOS ({openReportsCount})
          </div>
          {reports.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">Belum ada laporan masuk.</div>
          ) : (
            reports.map(rep => (
              <div key={rep.id} className="p-4 space-y-2 text-[13px]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{rep.targetLabel}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rep.reason} · {rep.createdAt}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      rep.status === 'open' ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {rep.status === 'open' ? 'Terbuka' : 'Selesai'}
                  </span>
                </div>
                {rep.detail && <p className="text-xs text-slate-600 dark:text-slate-300">{rep.detail}</p>}
                <div className="flex flex-wrap gap-2">
                  {rep.status === 'open' && (
                    <button
                      onClick={() => onResolveReport(rep)}
                      className="flex-1 min-w-[110px] h-9 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Tandai Selesai
                    </button>
                  )}
                  {rep.targetType === 'talent' && (
                    <button
                      onClick={() => onSuspendByReport(rep)}
                      className="px-3.5 h-9 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                    >
                      Bekukan
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteReport(rep)}
                    className="px-4 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 4: SETTINGS & AUDIT LOG (Super Admin Only) */}
      {activeTab === 'settings' && isSuperAdmin && (
        <div className="space-y-4">
          <AdminLogoManager
            brandAppearance={brandAppearance}
            onUpdateBrandAppearance={onUpdateBrandAppearance}
            onError={onError}
          />
          <AdminBannerManager
            homeBanner={homeBanner}
            onUpdateHomeBanner={onUpdateHomeBanner}
            onError={onError}
          />
          <AdminPromoManager
            vouchers={vouchers}
            onSaveVoucher={onSaveVoucher}
            onDeleteVoucher={onDeleteVoucher}
            onError={onError}
          />
          <AdminCategoryManager
            categories={categories}
            onSaveCategory={onSaveCategory}
            onDeleteCategory={onDeleteCategory}
            onError={onError}
          />
          <AdminMerchantManager
            merchants={merchants}
            cities={cities}
            onSaveMerchant={onSaveMerchant}
            onDeleteMerchant={onDeleteMerchant}
            onError={onError}
          />
          <AdminStaffManager
            staffList={staffList}
            onSaveStaff={onSaveStaff}
            onDeleteStaff={onDeleteStaff}
            onError={onError}
          />
          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
                Rekening & QRIS Perusahaan
              </h3>
              <button
                type="button"
                onClick={() =>
                  setEditingAcc({
                    id: `pay-${Date.now()}`,
                    type: 'bank',
                    label: '',
                    accountNumber: '',
                    accountName: 'PT YUKU Indonesia',
                    active: true,
                    note: ''
                  })
                }
                className="h-8 px-3 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Seluruh metode pembayaran aktif di bawah ini otomatis muncul di halaman Top Up pengguna.
            </p>

            {editingAcc && (
              <div className="rounded-2xl bg-[#F3EFFC]/80 dark:bg-[#0B0B12] p-3.5 space-y-2.5 border border-[#661DC9]/20">
                <div className="grid grid-cols-3 gap-1.5">
                  {(['qris', 'bank', 'ewallet'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditingAcc(p => (p ? { ...p, type: t } : p))}
                      className={`h-8 rounded-xl text-[11px] font-semibold cursor-pointer ${
                        editingAcc.type === t
                          ? 'bg-[#661DC9] text-white'
                          : 'bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t === 'qris' ? 'QRIS' : t === 'bank' ? 'Bank' : 'E-Wallet'}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={editingAcc.label}
                  onChange={e => setEditingAcc(p => (p ? { ...p, label: e.target.value } : p))}
                  placeholder="Nama (mis. BCA, Mandiri, QRIS Utama)"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                />
                <input
                  type="text"
                  value={editingAcc.accountNumber}
                  onChange={e => setEditingAcc(p => (p ? { ...p, accountNumber: e.target.value } : p))}
                  placeholder={editingAcc.type === 'qris' ? 'NMID / Merchant ID (opsional)' : 'Nomor rekening / e-wallet'}
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs tabular-nums focus:outline-none"
                />
                <input
                  type="text"
                  value={editingAcc.accountName}
                  onChange={e => setEditingAcc(p => (p ? { ...p, accountName: e.target.value } : p))}
                  placeholder="Atas nama perusahaan (mis. PT YUKU Indonesia)"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                />
                <input
                  type="text"
                  value={editingAcc.note || ''}
                  onChange={e => setEditingAcc(p => (p ? { ...p, note: e.target.value } : p))}
                  placeholder="Catatan instruksi (opsional)"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                />
                {editingAcc.type === 'qris' && (
                  <div className="space-y-1.5">
                    {editingAcc.qrisImage ? (
                      <div className="relative w-36 aspect-square rounded-xl overflow-hidden bg-white p-1.5 mx-auto">
                        <SafeImage src={editingAcc.qrisImage} alt="QRIS" className="w-full h-full object-contain" />
                        <button
                          type="button"
                          onClick={() => setEditingAcc(p => (p ? { ...p, qrisImage: '' } : p))}
                          aria-label="Hapus gambar QRIS"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="h-14 rounded-xl border border-dashed border-[#661DC9]/35 bg-white dark:bg-[#14141F] flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingQris ? 'Memproses...' : 'Unggah Gambar QRIS Perusahaan'}
                        <input type="file" accept="image/*" className="hidden" onChange={handlePickQris} />
                      </label>
                    )}
                  </div>
                )}
                <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingAcc.active}
                    onChange={e => setEditingAcc(p => (p ? { ...p, active: e.target.checked } : p))}
                    className="w-4 h-4 accent-[#661DC9]"
                  />
                  Tampilkan di halaman Top Up pengguna
                </label>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingAcc(null)}
                    className="flex-1 h-9 rounded-full bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAccountForm}
                    className="flex-1 h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
                  >
                    Simpan Metode
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {companyAccounts.map(acc => (
                <div key={acc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-300 flex items-center justify-center shrink-0">
                      {acc.type === 'qris' ? <QrCode className="w-4 h-4" /> : acc.type === 'ewallet' ? <Wallet className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {acc.label}{' '}
                        <span className={`text-[10px] font-medium ${acc.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                          ({acc.active ? 'Aktif' : 'Nonaktif'})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {acc.accountNumber} · {acc.accountName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingAcc({ ...acc })}
                      aria-label="Edit rekening"
                      className="w-8 h-8 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-200 flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {companyAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCompanyAccount(acc.id)}
                        aria-label="Hapus rekening"
                        className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
            <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Pengaturan Komisi Platform
            </h3>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Persentase potongan otomatis untuk setiap pesanan baru dan pencairan Escrow ke Partner (5% – 30%).
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  min={5}
                  max={30}
                  value={draftRate}
                  onChange={e => setDraftRate(e.target.value)}
                  className="w-full h-11 pl-4 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">%</span>
              </div>
              <button
                onClick={handleSaveRate}
                className="h-11 px-5 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer shrink-0"
              >
                Simpan
              </button>
            </div>
          </section>

          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface p-4 space-y-3 text-xs">
            <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white">
              Ubah PIN Akses Panel Admin
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="PIN baru"
                className="h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Ulangi PIN"
                className="h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
            </div>
            <button
              onClick={handleSavePin}
              className="w-full h-10 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-200 font-semibold cursor-pointer"
            >
              Simpan PIN Baru
            </button>
            <p className="text-[10.5px] text-slate-400 dark:text-slate-500">
              Kunci pratinjau lokal. Untuk peluncuran produksi, wajib gunakan verifikasi peran Super Admin di sisi server.
            </p>
          </section>

          <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-2">
              <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#661DC9] dark:text-violet-300" />
                Riwayat Keputusan ({auditLog.length})
              </h3>
              {auditLog.length > 0 && (
                <button
                  onClick={onClearAuditLog}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Bersihkan
                </button>
              )}
            </div>
            {auditLog.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Belum ada aktivitas tercatat.</div>
            ) : (
              auditLog.slice(0, 20).map(entry => (
                <div key={entry.id} className="p-3.5 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{entry.action}</span>
                    <span className="text-[10.5px] text-slate-400 shrink-0 tabular-nums">{entry.timestamp}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    {entry.actor ? `${entry.actor} · ` : ''}
                    {entry.detail}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {zoomProof && (
        <div
          className="fixed inset-0 z-[95] bg-black/85 flex items-center justify-center p-5"
          onClick={() => setZoomProof(null)}
        >
          <div className="relative bg-white dark:bg-[#14141F] rounded-3xl p-3 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomProof(null)}
              aria-label="Tutup bukti transfer"
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <SafeImage src={zoomProof} alt="Bukti Transfer" className="w-full max-h-[75dvh] object-contain rounded-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminPinModalProps {
  open: boolean;
  expectedPin: string;
  staffList: AdminStaffAccount[];
  onClose: () => void;
  onSuccess: (session: AdminSession) => void;
  onError: (msg: string) => void;
}

export function AdminPinModal({
  open,
  expectedPin,
  staffList,
  onClose,
  onSuccess,
  onError
}: AdminPinModalProps) {
  const [loginRole, setLoginRole] = useState<'superadmin' | 'ops'>('superadmin');
  const [staffEmail, setStaffEmail] = useState('');
  const [pinInput, setPinInput] = useState('');

  if (!open) return null;

  const activeStaff = staffList.filter(s => s.active);

  const resetAndClose = () => {
    setPinInput('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginRole === 'superadmin') {
      if (pinInput.trim() !== expectedPin) {
        onError('PIN Super Admin tidak sesuai.');
        setPinInput('');
        return;
      }
      setPinInput('');
      onSuccess({
        role: 'superadmin',
        name: 'Super Admin',
        permissions: 'all'
      });
      return;
    }

    const cleanEmail = staffEmail.trim().toLowerCase();
    const matched = activeStaff.find(s => s.email.trim().toLowerCase() === cleanEmail);
    if (!matched) {
      onError('Email Admin Operasional tidak ditemukan atau nonaktif.');
      return;
    }
    if (pinInput.trim() !== matched.pin) {
      onError('PIN Admin Operasional tidak sesuai.');
      setPinInput('');
      return;
    }
    setPinInput('');
    setStaffEmail('');
    onSuccess({
      role: 'ops',
      staffId: matched.id,
      name: `${matched.name} (${matched.roleLabel})`,
      permissions: matched.permissions
    });
  };

  return (
    <div
      className="absolute inset-0 z-[80] bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
      onClick={resetAndClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 animate-sheet-up"
      >
        <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#661DC9] dark:text-violet-300" />
            Masuk Panel Admin
          </h3>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12]">
          <button
            type="button"
            onClick={() => {
              setLoginRole('superadmin');
              setPinInput('');
            }}
            className={`h-9 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              loginRole === 'superadmin'
                ? 'bg-white dark:bg-[#232336] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Super Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginRole('ops');
              setPinInput('');
            }}
            className={`h-9 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              loginRole === 'ops'
                ? 'bg-white dark:bg-[#232336] text-[#661DC9] dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Admin Operasional
          </button>
        </div>

        {loginRole === 'superadmin' ? (
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Masukkan PIN akses penuh Super Admin. PIN pratinjau awal: <strong className="text-slate-800 dark:text-white tabular-nums">2026</strong>.
          </p>
        ) : activeStaff.length === 0 ? (
          <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-2xl p-3">
            Belum ada akun Admin Operasional aktif. Tambahkan terlebih dahulu melalui <strong>Super Admin → Tab Atur</strong>.
          </p>
        ) : (
          <input
            type="email"
            value={staffEmail}
            onChange={e => setStaffEmail(e.target.value)}
            placeholder="Email Admin Operasional"
            list="admin-staff-emails"
            className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
          />
        )}
        <datalist id="admin-staff-emails">
          {activeStaff.map(s => (
            <option key={s.id} value={s.email}>
              {s.name} — {s.roleLabel}
            </option>
          ))}
        </datalist>

        <input
          type="password"
          inputMode="numeric"
          autoFocus
          maxLength={8}
          value={pinInput}
          onChange={e => setPinInput(e.target.value.replace(/\D/g, ''))}
          placeholder="Masukkan PIN (4–8 digit)"
          className="w-full h-12 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[18px] tracking-[0.25em] text-center font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={resetAndClose}
            className="h-11 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-800 dark:text-white text-[13.5px] font-semibold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={pinInput.length < 4 || (loginRole === 'ops' && activeStaff.length === 0)}
            className="h-11 rounded-full bg-[#661DC9] text-white text-[13.5px] font-bold cursor-pointer disabled:opacity-40"
          >
            Buka Panel
          </button>
        </div>
      </form>
    </div>
  );
}
