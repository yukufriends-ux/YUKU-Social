import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Bell,
  Heart,
  Star,
  MapPin,
  Clock,
  User,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  BadgeCheck,
  Home,
  Users,
  ShoppingBag,
  ChevronRight,
  Wallet,
  Sparkles,
  Send,
  X,
  Briefcase,
  HelpCircle,
  LogOut,
  ThumbsUp,
  Headphones,
  Camera,
  Gift,
  Video,
  Navigation,
  Sun,
  Moon,
  Copy,
  Check,
  PhoneOff,
  Mic,
  MicOff,
  VideoOff,
  ChevronLeft,
  ChevronDown,
  Plus,
  Flag,
  Trash2,
  Pencil,
  Ban,
  FileText,
  Upload,
  ShieldAlert,
  AlertTriangle,
  LocateFixed,
  ExternalLink,
  Store,
  Ticket,
  CalendarDays
} from 'lucide-react';
import { SafeImage } from './components/SafeImage';
import { YukuBrand, YukuIcon, BrandAppearance, BrandAppearanceProvider } from './components/YukuBrand';
import { getCategoryVisual } from './components/AdminCategoryManager';
import {
  EditProfileSheet,
  PartnerWithdrawSheet,
  PartnerServiceSheet,
  ReportSheet,
  ReportTarget,
  BlockedUsersSheet,
  TermsPrivacySheet,
  DeleteAccountSheet
} from './components/ExtraSheets';
import { SosSheet, DisputeSheet } from './components/SafetyAndLegalSheets';
import { AdminPanel } from './components/AdminPanel';
import { MerchantPortal } from './components/MerchantPortal';
import { TopUpSheet } from './components/TopUpSheet';
import { AuthScreen } from './components/AuthScreen';
import { signInWithPassword, signOut as signOutFromSupabase, signUpWithPassword } from './lib/auth';
import { supabase } from './lib/supabase';
import { readAndCompressImage } from './utils/imageUpload';
import {
  Talent,
  CommunityPost,
  EmergencyContact,
  Order,
  WalletTransaction,
  PendingKycItem,
  IncomingPartnerOrder,
  PartnerWithdrawal,
  PartnerServiceProfile,
  UserReport,
  AdminAuditEntry,
  AdminSession,
  AdminStaffAccount,
  CompanyPaymentAccount,
  HomeBannerConfig,
  PromoVoucher,
  ServiceCategoryItem,
  MerchantPartner,
  AppNotification,
  TopUpRequest,
  HERO_BANNER_IMAGE,
  YUKU_LOGO_IMAGE,
  USER_AVATAR_IMAGE,
  PORTFOLIO_CAFE_IMAGE,
} from './data/seed';

type TabKey = 'beranda' | 'jelajah' | 'komunitas' | 'pesanan' | 'profil';
type AppMode = 'user' | 'talent' | 'admin' | 'merchant';

const CITIES = ['Semua Kota', 'Jakarta', 'Bali', 'Surabaya', 'Yogyakarta'];

const STORAGE_KEY = 'yuku_state_v1';
const CURRENT_POLICY_VERSION = '1.0';

interface ChatMessage {
  sender: 'user' | 'talent';
  text: string;
  time: string;
}

interface CsMessage {
  sender: 'user' | 'cs';
  text: string;
  time: string;
}

interface UserProfile {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  avatar?: string;
  coverImage?: string;
  emergencyContact?: EmergencyContact;
  policyVersion?: string;
  policyAcceptedAt?: string;
  isAdultConfirmed?: boolean;
  isLoggedIn: boolean;
}

interface PersistedState {
  talents?: Talent[];
  posts?: CommunityPost[];
  orders?: Order[];
  favorites?: string[];
  walletBalance?: number;
  yukuPoints?: number;
  walletHistory?: WalletTransaction[];
  kycQueue?: PendingKycItem[];
  incomingOrders?: IncomingPartnerOrder[];
  partnerAcceptingOrders?: boolean;
  partnerWithdrawals?: PartnerWithdrawal[];
  partnerServiceProfile?: PartnerServiceProfile;
  partnerReleasedCredits?: number;
  blockedTalentIds?: string[];
  reports?: UserReport[];
  commissionRate?: number;
  adminAuditLog?: AdminAuditEntry[];
  adminStaff?: AdminStaffAccount[];
  brandAppearance?: BrandAppearance;
  homeBanner?: HomeBannerConfig;
  promoVouchers?: PromoVoucher[];
  serviceCategories?: ServiceCategoryItem[];
  merchants?: MerchantPartner[];
  merchantsVersion?: number;
  notifications?: AppNotification[];
  companyAccounts?: CompanyPaymentAccount[];
  topUpRequests?: TopUpRequest[];
  chatThreads?: Record<string, ChatMessage[]>;
  csMessages?: CsMessage[];
  userProfile?: UserProfile;
}

const DEFAULT_USER: UserProfile = {
  name: 'Alexandria',
  email: 'nexuscore.app@gmail.com',
  phone: '081234567890',
  city: 'Jakarta',
  avatar: '',
  isLoggedIn: true
};

const DEFAULT_PARTNER_PROFILE: PartnerServiceProfile = {
  displayName: 'Partner YUKU',
  role: 'Fotografer & Teman Hangout',
  city: 'Jakarta',
  rate: 150000,
  scheduleNote: 'Senin - Minggu · 09:00 - 20:00',
  bio: 'Siap menemani aktivitas positif di area publik yang aman dan nyaman.'
};

const getTodayIsoDate = (): string => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDefaultBookingDate = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getReferralCode = (name: string): string => {
  const clean = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'USER';
  return `YUKU-${clean}2026`;
};

const makeId = (prefix: string): string => {
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${ts}${rand}`;
};

const formatDuration = (totalSeconds: number): string => {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

const loadPersistedState = (): PersistedState => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PersistedState) : {};
  } catch {
    return {};
  }
};

const formatCompactRupiah = (amount: number): string => {
  if (amount >= 1000000) {
    const jt = amount / 1000000;
    return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')}jt`;
  }
  return `Rp ${Math.floor(amount / 1000)}rb`;
};

const formatIndoDate = (isoDate: string): string => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(day) || !months[monthIdx]) return isoDate;
  return `${day} ${months[monthIdx]} ${year}`;
};

const getNowClock = (): string => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const sanitizeHttpUrl = (raw?: string): string | undefined => {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
};

const captureBrowserCoords = (): Promise<string | undefined> =>
  new Promise(resolve => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(undefined);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        resolve(`${lat}, ${lng}`);
      },
      () => resolve(undefined),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  });

const CITY_COORDS: Record<string, [number, number]> = {
  jakarta: [-6.2088, 106.8456],
  senayan: [-6.225, 106.802],
  sudirman: [-6.2146, 106.819],
  kemang: [-6.2615, 106.8106],
  bali: [-8.65, 115.2167],
  sanur: [-8.6913, 115.2627],
  canggu: [-8.6478, 115.1385],
  ubud: [-8.5069, 115.2625],
  surabaya: [-7.2575, 112.7521],
  yogyakarta: [-7.7956, 110.3695],
  jogja: [-7.7956, 110.3695],
  bandung: [-6.9175, 107.6191]
};

const resolveOsmLocation = (coordsText?: string, locationText?: string) => {
  let lat = -6.2088;
  let lng = 106.8456;
  let isLive = false;

  if (coordsText) {
    const parts = coordsText.split(',').map(p => Number(p.trim()));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      lat = parts[0];
      lng = parts[1];
      isLive = true;
    }
  }

  if (!isLive && locationText) {
    const lower = locationText.toLowerCase();
    for (const [key, coords] of Object.entries(CITY_COORDS)) {
      if (lower.includes(key)) {
        lat = coords[0];
        lng = coords[1];
        break;
      }
    }
  }

  const delta = isLive ? 0.008 : 0.035;
  const bbox = `${(lng - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lng + delta).toFixed(5)},${(lat + delta).toFixed(5)}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;
  const externalUrl = `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=${isLive ? 16 : 13}/${lat.toFixed(5)}/${lng.toFixed(5)}`;
  return { lat, lng, isLive, embedUrl, externalUrl };
};

export default function App() {
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const csScrollRef = useRef<HTMLDivElement | null>(null);
  const replyTimeoutsRef = useRef<number[]>([]);
  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'online'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [jelajahMode, setJelajahMode] = useState<'companion' | 'professional'>('companion');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedCity, setSelectedCity] = useState<string>('Semua Kota');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'cheapest'>('popular');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');

  // Theme & Toast
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('yuku_theme') === 'dark';
  });
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, tone });
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('yuku_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Load persisted client state once
  const [persisted] = useState<PersistedState>(() => loadPersistedState());

  // Core Data State
  const [appMode, setAppMode] = useState<AppMode>('user');
  const [userProfile, setUserProfile] = useState<UserProfile>(() => ({ ...(persisted.userProfile ?? DEFAULT_USER), isLoggedIn: false }));
  const [authName, setAuthName] = useState(persisted.userProfile?.name ?? DEFAULT_USER.name);
  const [authEmail, setAuthEmail] = useState(persisted.userProfile?.email ?? DEFAULT_USER.email);
  const [authUserId, setAuthUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setAuthUserId(null);
        setUserProfile(prev => ({ ...prev, isLoggedIn: false }));
        return;
      }
      const authUser = session.user;
      const metadata = authUser.user_metadata ?? {};
      setAuthUserId(authUser.id);
      setUserProfile(prev => ({
        ...prev,
        name: metadata.full_name || prev.name,
        email: authUser.email || prev.email,
        phone: metadata.phone || prev.phone,
        city: metadata.city || prev.city,
        isLoggedIn: true
      }));
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  // Load the authoritative profile outside the auth callback to avoid holding the auth lock.
  useEffect(() => {
    if (!supabase || !authUserId) return;
    const client = supabase;
    let cancelled = false;
    const loadProfile = async () => {
      const { data, error } = await client
        .from('profiles')
        .select('full_name, phone, city, avatar_url, is_adult_confirmed, policy_version, policy_accepted_at')
        .eq('id', authUserId)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        showToast('Profil belum dapat dimuat dari server. Data akun tetap tersimpan.', 'error');
        return;
      }
      if (!data) return;
      setUserProfile(prev => ({
        ...prev,
        name: data.full_name || prev.name,
        phone: data.phone || prev.phone,
        city: data.city || prev.city,
        avatar: data.avatar_url || prev.avatar,
        isAdultConfirmed: data.is_adult_confirmed,
        policyVersion: data.policy_version || undefined,
        policyAcceptedAt: data.policy_accepted_at || undefined,
        isLoggedIn: true
      }));
      if (data.full_name) setAuthName(data.full_name);
      if (data.city) setKycCity(data.city);
    };
    void loadProfile();
    return () => { cancelled = true; };
  }, [authUserId]);

  // Start with empty live-data collections; Supabase-backed loaders populate these after authentication.
  const [talents, setTalents] = useState<Talent[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [yukuPoints, setYukuPoints] = useState<number>(0);
  const [walletHistory, setWalletHistory] = useState<WalletTransaction[]>([]);
  const [kycQueue, setKycQueue] = useState<PendingKycItem[]>([]);
  const [incomingOrders, setIncomingOrders] = useState<IncomingPartnerOrder[]>([]);
  const [partnerAcceptingOrders, setPartnerAcceptingOrders] = useState<boolean>(
    persisted.partnerAcceptingOrders ?? true
  );
  const [partnerWithdrawals, setPartnerWithdrawals] = useState<PartnerWithdrawal[]>(
    persisted.partnerWithdrawals ?? []
  );
  const [partnerServiceProfile, setPartnerServiceProfile] = useState<PartnerServiceProfile>(
    persisted.partnerServiceProfile ?? DEFAULT_PARTNER_PROFILE
  );
  const [partnerReleasedCredits, setPartnerReleasedCredits] = useState<number>(
    persisted.partnerReleasedCredits ?? 0
  );
  const [blockedTalentIds, setBlockedTalentIds] = useState<string[]>(persisted.blockedTalentIds ?? []);
  const [reports, setReports] = useState<UserReport[]>(persisted.reports ?? []);
  const [commissionRate, setCommissionRate] = useState<number>(persisted.commissionRate ?? 10);
  const [adminAuditLog, setAdminAuditLog] = useState<AdminAuditEntry[]>(persisted.adminAuditLog ?? []);
  const [adminStaff, setAdminStaff] = useState<AdminStaffAccount[]>(persisted.adminStaff ?? []);
  const [brandAppearance, setBrandAppearance] = useState<BrandAppearance>(persisted.brandAppearance ?? {});
  const [homeBanner, setHomeBanner] = useState<HomeBannerConfig>(persisted.homeBanner ?? {});
  const [promoVouchers, setPromoVouchers] = useState<PromoVoucher[]>([]);
  const [serviceCategories, setServiceCategories] = useState<ServiceCategoryItem[]>([]);
  const [merchants, setMerchants] = useState<MerchantPartner[]>([]);
  const activeMerchants = useMemo(() => merchants.filter(m => m.active), [merchants]);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [companyAccounts, setCompanyAccounts] = useState<CompanyPaymentAccount[]>([]);
  const [topUpRequests, setTopUpRequests] = useState<TopUpRequest[]>(persisted.topUpRequests ?? []);

  // Notifications
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const unreadNotifications = notifications.filter(n => !n.read).length;

  // Community composer
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Olahraga');
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  // Selected Talent & Booking (store ID so updates to rating/KYC stay live)
  const [selectedTalentId, setSelectedTalentId] = useState<string | null>(null);
  const selectedTalent = useMemo(
    () => (selectedTalentId ? talents.find(t => t.id === selectedTalentId) ?? null : null),
    [talents, selectedTalentId]
  );
  const setSelectedTalent = (talent: Talent | null) => {
    setSelectedTalentId(talent ? talent.id : null);
  };
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingDate, setBookingDate] = useState(getDefaultBookingDate);
  const [bookingTimeSlot, setBookingTimeSlot] = useState('14:00 WIB');
  const [bookingHours, setBookingHours] = useState(2);
  const [bookingNote, setBookingNote] = useState('');
  const [bookingMerchantId, setBookingMerchantId] = useState<string>('custom');
  const [bookingCustomLocation, setBookingCustomLocation] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);
  const [bookingConsent, setBookingConsent] = useState(false);

  // Chat Modal (per-talent threads)
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatTarget, setChatTarget] = useState<Talent | null>(null);
  const [chatThreads, setChatThreads] = useState<Record<string, ChatMessage[]>>(persisted.chatThreads ?? {});
  const [inputMessage, setInputMessage] = useState('');

  // Video Meeting Modal
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoTargetName, setVideoTargetName] = useState('');
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  // Map & GPS Check-in Modal
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapTargetLocation, setMapTargetLocation] = useState('');
  const [mapTargetOrderId, setMapTargetOrderId] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // CS Modal
  const [showCsModal, setShowCsModal] = useState(false);
  const [csMessages, setCsMessages] = useState<CsMessage[]>(
    persisted.csMessages ?? [
      { sender: 'cs', text: 'Halo, selamat datang di Pusat Bantuan YUKU. Ada kendala seputar pesanan, pembayaran, atau akun Anda?', time: '09:00' }
    ]
  );
  const [csInput, setCsInput] = useState('');

  // Review / Cancel / Wallet / Account Modals
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(250000);
  const [showWalletHistoryModal, setShowWalletHistoryModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);
  const [kycNik, setKycNik] = useState('');
  const [kycCity, setKycCity] = useState(persisted.userProfile?.city || 'Jakarta Selatan');
  const [kycKtpPhoto, setKycKtpPhoto] = useState('');
  const [kycSelfiePhoto, setKycSelfiePhoto] = useState('');

  // Extra Management & Safety Sheets
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showPartnerServiceModal, setShowPartnerServiceModal] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [sosOrder, setSosOrder] = useState<Order | null>(null);
  const [disputeOrder, setDisputeOrder] = useState<Order | null>(null);
  const [talentConsent, setTalentConsent] = useState(false);
  const [deliverableReqId, setDeliverableReqId] = useState<string | null>(null);
  const [deliverableSummaryDraft, setDeliverableSummaryDraft] = useState('');
  const [deliverableUrlDraft, setDeliverableUrlDraft] = useState('');
  const [revisionOrderId, setRevisionOrderId] = useState<string | null>(null);
  const [revisionNoteDraft, setRevisionNoteDraft] = useState('');
  const [merchantCardOrder, setMerchantCardOrder] = useState<Order | null>(null);

  // Become Talent Form
  const [showBecomeTalentModal, setShowBecomeTalentModal] = useState(false);
  const [newTalentName, setNewTalentName] = useState('');
  const [newTalentCategory, setNewTalentCategory] = useState<'companion' | 'professional'>('companion');
  const [newTalentSubCategory, setNewTalentSubCategory] = useState<string>('Kondangan');
  const [newTalentRole, setNewTalentRole] = useState('');
  const [newTalentRate, setNewTalentRate] = useState('150000');
  const [newTalentCity, setNewTalentCity] = useState('Jakarta');
  const [newTalentNik, setNewTalentNik] = useState('');
  const [newTalentPhoto, setNewTalentPhoto] = useState('');
  const [newTalentCoverPhoto, setNewTalentCoverPhoto] = useState('');
  const [newTalentPortfolioPhoto, setNewTalentPortfolioPhoto] = useState('');

  // Persist app state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        talents,
        posts,
        orders,
        favorites,
        walletBalance,
        yukuPoints,
        walletHistory,
        kycQueue,
        incomingOrders,
        partnerAcceptingOrders,
        partnerWithdrawals,
        partnerServiceProfile,
        partnerReleasedCredits,
        blockedTalentIds,
        reports,
        commissionRate,
        adminAuditLog,
        adminStaff,
        brandAppearance,
        homeBanner,
        promoVouchers,
        serviceCategories,
        merchants,
        merchantsVersion: 2,
        notifications,
        companyAccounts,
        topUpRequests,
        chatThreads,
        csMessages,
        userProfile
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    talents,
    posts,
    orders,
    favorites,
    walletBalance,
    yukuPoints,
    walletHistory,
    kycQueue,
    incomingOrders,
    partnerAcceptingOrders,
    partnerWithdrawals,
    partnerServiceProfile,
    partnerReleasedCredits,
    blockedTalentIds,
    reports,
    commissionRate,
    adminAuditLog,
    adminStaff,
    brandAppearance,
    homeBanner,
    promoVouchers,
    serviceCategories,
    merchants,
    notifications,
    companyAccounts,
    topUpRequests,
    chatThreads,
    csMessages,
    userProfile
  ]);

  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = brandAppearance.customLogo || YUKU_LOGO_IMAGE;
    }
    const label = brandAppearance.brandName?.trim() || 'YUKU';
    document.title = `${label} — Teman Aktivitas & Jasa Profesional`;
  }, [brandAppearance]);

  // Clear any pending reply timers on unmount
  useEffect(() => {
    return () => {
      replyTimeoutsRef.current.forEach(id => window.clearTimeout(id));
      replyTimeoutsRef.current = [];
    };
  }, []);

  // Auto-scroll Chat & CS threads to newest message
  const activeChatMessages = chatTarget ? chatThreads[chatTarget.id] || [] : [];
  useEffect(() => {
    if (!showChatModal) return;
    chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [showChatModal, chatTarget?.id, activeChatMessages.length]);

  useEffect(() => {
    if (!showCsModal) return;
    csScrollRef.current?.scrollTo({ top: csScrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [showCsModal, csMessages.length]);

  // Live timer for in-app video call
  useEffect(() => {
    if (!showVideoModal) {
      setCallSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setCallSeconds(prev => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [showVideoModal]);

  // Escape key closes the topmost open overlay/sheet/popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showTopUpModal) { setShowTopUpModal(false); return; }
      if (showBookingModal) { setShowBookingModal(false); setDiscountApplied(false); return; }
      if (showReviewModal) { setShowReviewModal(false); return; }
      if (showCancelModal) { setShowCancelModal(false); return; }
      if (showKycModal) { setShowKycModal(false); return; }
      if (showBecomeTalentModal) { setShowBecomeTalentModal(false); return; }
      if (showReferralModal) { setShowReferralModal(false); return; }
      if (showFaqModal) { setShowFaqModal(false); return; }
      if (showWalletHistoryModal) { setShowWalletHistoryModal(false); return; }
      if (showMapModal) { setShowMapModal(false); return; }
      if (showVideoModal) { setShowVideoModal(false); return; }
      if (showCsModal) { setShowCsModal(false); return; }
      if (showChatModal) { setShowChatModal(false); return; }
      if (merchantCardOrder) { setMerchantCardOrder(null); return; }
      if (showNotifications) { setShowNotifications(false); return; }
      if (selectedTalent) { setSelectedTalent(null); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showTopUpModal,
    showBookingModal,
    showReviewModal,
    showCancelModal,
    showKycModal,
    showBecomeTalentModal,
    showReferralModal,
    showFaqModal,
    showWalletHistoryModal,
    showMapModal,
    showVideoModal,
    showCsModal,
    showChatModal,
    merchantCardOrder,
    showNotifications,
    selectedTalent
  ]);

  const activeCompanionCategories = useMemo(
    () => serviceCategories.filter(c => c.active && c.serviceType === 'companion'),
    [serviceCategories]
  );
  const activeProCategories = useMemo(
    () => serviceCategories.filter(c => c.active && c.serviceType === 'professional'),
    [serviceCategories]
  );
  const homeCategories = useMemo(() => {
    const featured = activeCompanionCategories.filter(c => c.featuredOnHome);
    return featured.length > 0 ? featured : activeCompanionCategories.slice(0, 8);
  }, [activeCompanionCategories]);
  const companionCategoryNames = useMemo(
    () => activeCompanionCategories.map(c => c.name),
    [activeCompanionCategories]
  );
  const proCategoryNames = useMemo(
    () => activeProCategories.map(c => c.name),
    [activeProCategories]
  );

  // Computed Data (hanya tampilkan talent yang terverifikasi Admin, aktif & tidak diblokir)
  const companions = useMemo(
    () => talents.filter(t => t.category === 'companion' && t.verifiedId && !t.suspended && !blockedTalentIds.includes(t.id)),
    [talents, blockedTalentIds]
  );
  const professionals = useMemo(
    () => talents.filter(t => t.category === 'professional' && t.verifiedId && !t.suspended && !blockedTalentIds.includes(t.id)),
    [talents, blockedTalentIds]
  );

  const matchesTalentQuery = (t: Talent, q: string) =>
    !q ||
    t.name.toLowerCase().includes(q) ||
    t.role.toLowerCase().includes(q) ||
    t.subCategory.toLowerCase().includes(q) ||
    t.location.toLowerCase().includes(q) ||
    t.bio.toLowerCase().includes(q) ||
    t.skills.join(' ').toLowerCase().includes(q);

  const filteredTalents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return talents
      .filter(t => {
        if (!t.verifiedId || t.suspended) return false;
        if (blockedTalentIds.includes(t.id)) return false;
        if (t.category !== jelajahMode) return false;
        const matchesSearch = matchesTalentQuery(t, q);
        const matchesOnline = onlineFilter === 'online' ? t.isOnline : true;
        const matchesCategory = (() => {
          const cat = selectedCategory.toLowerCase();
          if (cat === 'semua' || cat === 'teman' || cat === 'profesional' || cat === 'jasa pro') {
            return true;
          }
          if (cat === 'favorit') return favorites.includes(t.id);
          if (t.subCategory.toLowerCase() === cat) return true;
          const haystack = `${t.subCategory} ${t.role} ${t.skills.join(' ')} ${t.bio}`.toLowerCase();
          const matchedItem = serviceCategories.find(
            c => c.serviceType === t.category && c.name.toLowerCase() === cat
          );
          if (matchedItem) {
            const terms = [matchedItem.name.toLowerCase(), ...matchedItem.keywords];
            return terms.some(term => haystack.includes(term));
          }
          return haystack.includes(cat);
        })();
        const matchesCity =
          selectedCity === 'Semua Kota' || t.location.toLowerCase().includes(selectedCity.toLowerCase());
        return matchesSearch && matchesOnline && matchesCategory && matchesCity;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'cheapest') return a.rate - b.rate;
        return b.completedOrders - a.completedOrders;
      });
  }, [talents, blockedTalentIds, jelajahMode, searchQuery, onlineFilter, selectedCategory, selectedCity, favorites, sortBy, serviceCategories]);

  const otherModeMatchCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return 0;
    const otherMode = jelajahMode === 'companion' ? 'professional' : 'companion';
    return talents.filter(
      t => t.verifiedId && !t.suspended && !blockedTalentIds.includes(t.id) && t.category === otherMode && matchesTalentQuery(t, q)
    ).length;
  }, [talents, blockedTalentIds, jelajahMode, searchQuery]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    if (orderStatusFilter === 'active') return orders.filter(o => o.status === 'active' || o.status === 'disputed');
    return orders.filter(o => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const mapTargetOrder = useMemo(
    () => (mapTargetOrderId ? orders.find(o => o.id === mapTargetOrderId) || null : null),
    [orders, mapTargetOrderId]
  );

  const latestUserKyc = useMemo(() => {
    const normalizedName = userProfile.name.trim().toLowerCase();
    return kycQueue.find(
      k => !k.talentId && k.role === 'Pengguna VIP' && k.name.trim().toLowerCase() === normalizedName
    );
  }, [kycQueue, userProfile.name]);

  const pendingTalentCount = useMemo(
    () => kycQueue.filter(k => Boolean(k.talentId) && k.status === 'pending').length,
    [kycQueue]
  );

  const verifiedFavoritesCount = useMemo(
    () => talents.filter(t => t.verifiedId && !t.suspended && !blockedTalentIds.includes(t.id) && favorites.includes(t.id)).length,
    [talents, blockedTalentIds, favorites]
  );

  const blockedTalents = useMemo(
    () => talents.filter(t => blockedTalentIds.includes(t.id)),
    [talents, blockedTalentIds]
  );

  const platformGmv = useMemo(() => {
    const base = 48500000;
    return base + orders.reduce((acc, o) => (o.status !== 'cancelled' ? acc + o.totalPrice : acc), 0);
  }, [orders]);

  const partnerAcceptedOrders = useMemo(
    () => incomingOrders.filter(req => req.status === 'accepted'),
    [incomingOrders]
  );

  const partnerEarnings = useMemo(
    () => 3450000 + partnerReleasedCredits,
    [partnerReleasedCredits]
  );

  const partnerWithdrawnTotal = useMemo(
    () =>
      partnerWithdrawals.reduce(
        (acc, item) => (item.status !== 'ditolak' ? acc + item.amount : acc),
        0
      ),
    [partnerWithdrawals]
  );

  const availablePartnerBalance = Math.max(0, partnerEarnings - partnerWithdrawnTotal);

  const partnerSessions = useMemo(
    () => 24 + orders.filter(o => o.status === 'completed').length + partnerAcceptedOrders.filter(r => !r.orderId).length,
    [orders, partnerAcceptedOrders]
  );

  const partnerPlatformFeeTotal = useMemo(
    () =>
      commissionRate < 100
        ? Math.round((partnerEarnings * commissionRate) / (100 - commissionRate))
        : 0,
    [partnerEarnings, commissionRate]
  );

  const partnerGrossEarnings = partnerEarnings + partnerPlatformFeeTotal;

  const partnerEscrowHeld = useMemo(
    () =>
      incomingOrders
        .filter(req => {
          if (req.status !== 'accepted') return false;
          if (!req.orderId) return true;
          const linked = orders.find(o => o.id === req.orderId);
          return linked ? linked.escrowStatus === 'held' : false;
        })
        .reduce((acc, req) => acc + req.amount, 0),
    [incomingOrders, orders]
  );

  const partnerScheduleItems = useMemo(() => {
    return partnerAcceptedOrders.map(req => {
      const linked = req.orderId ? orders.find(o => o.id === req.orderId) : undefined;
      const isPro = req.category === 'professional' || linked?.category === 'professional';
      const statusLabel =
        linked?.status === 'completed'
          ? 'Selesai & Cair'
          : linked?.status === 'disputed'
            ? 'Dalam Sengketa'
            : linked?.deliverableSummary
              ? 'Hasil Terkirim'
              : linked?.checkInAt
                ? 'Sesi Berjalan'
                : 'Terjadwal';
      return {
        id: req.id,
        orderId: req.orderId,
        title: req.title,
        clientName: req.clientName,
        schedule: linked ? `${linked.date} · ${linked.time}` : req.schedule,
        location: linked?.location || req.location,
        amount: req.amount,
        isPro,
        statusLabel,
        merchantName: linked?.merchantName || req.merchantName,
        merchantPromoClaimed: linked?.merchantPromoClaimed ?? req.merchantPromoClaimed
      };
    });
  }, [partnerAcceptedOrders, orders]);

  // Handlers
  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const exists = favorites.includes(id);
    setFavorites(prev => (exists ? prev.filter(item => item !== id) : [...prev, id]));
    showToast(exists ? 'Dihapus dari daftar favorit.' : 'Disimpan ke daftar favorit.', 'info');
  };

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setShowNotifications(false);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToJelajah = (category: string, mode?: 'companion' | 'professional') => {
    const proLabels = ['profesional', 'jasa pro', 'web developer', 'desain grafis', 'digital marketing'];
    const lower = category.toLowerCase();
    const resolvedMode: 'companion' | 'professional' =
      mode ?? (proLabels.includes(lower) ? 'professional' : 'companion');

    const normalizedCat =
      lower === 'teman' || lower === 'profesional' || lower === 'jasa pro'
        ? 'Semua'
        : category;

    setJelajahMode(resolvedMode);
    setSelectedCategory(normalizedCat);
    switchTab('jelajah');
  };

  const handleBerandaSearch = () => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hasCompanion = companions.some(t => matchesTalentQuery(t, q));
      const hasPro = professionals.some(t => matchesTalentQuery(t, q));
      if (!hasCompanion && hasPro) {
        navigateToJelajah('Semua', 'professional');
        return;
      }
    }
    navigateToJelajah('Semua', 'companion');
  };

  const switchJelajahMode = (mode: 'companion' | 'professional') => {
    setJelajahMode(mode);
    setSelectedCategory('Semua');
  };

  const openChatWith = (talent: Talent) => {
    setChatTarget(talent);
    setChatThreads(prev => {
      if (prev[talent.id]) return prev;
      return {
        ...prev,
        [talent.id]: [
          {
            sender: 'talent',
            text: `Halo! Saya ${talent.name}. Ada yang bisa saya bantu untuk jadwal aktivitas atau kebutuhan proyek Anda?`,
            time: 'Baru saja'
          }
        ]
      };
    });
    setShowChatModal(true);
  };

  const copyText = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast(`${label} berhasil disalin.`);
  };

  const getRefundSummary = (order: Order) => {
    const isBeforeDay = !order.bookingIsoDate || order.bookingIsoDate > getTodayIsoDate();
    const isPending = order.partnerStatus === 'pending';
    const fullRefund = isPending || isBeforeDay;
    const rate = fullRefund ? 1 : 0.8;
    const amount = Math.round(order.totalPrice * rate);
    return {
      percent: fullRefund ? 100 : 80,
      amount,
      penalty: order.totalPrice - amount,
      reasonLabel: isPending
        ? 'Pesanan belum dikonfirmasi Partner (Refund 100%).'
        : isBeforeDay
          ? 'Pembatalan ≥ 24 jam sebelum sesi (Refund 100%).'
          : 'Pembatalan mendadak di hari sesi (Refund 80%, 20% kompensasi jadwal).'
    };
  };

  const logAdminAction = (
    category: AdminAuditEntry['category'],
    action: string,
    detail: string
  ) => {
    const entry: AdminAuditEntry = {
      id: makeId('AUD'),
      category,
      action,
      detail,
      actor: adminSession?.name || 'Super Admin',
      timestamp: `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`
    };
    setAdminAuditLog(prev => [entry, ...prev].slice(0, 50));
  };

  const pushNotification = (title: string, detail: string) => {
    const item: AppNotification = {
      id: makeId('NTF'),
      title,
      detail,
      time: `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`,
      read: false
    };
    setNotifications(prev => [item, ...prev].slice(0, 25));
  };

  const handleClaimMerchantPromo = (orderId: string, merchant: MerchantPartner) => {
    const target = orders.find(o => o.id === orderId);
    if (!target || target.status === 'cancelled' || target.merchantPromoClaimed) return;
    const stamp = `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`;
    setOrders(prev =>
      prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              merchantId: o.merchantId || merchant.id,
              merchantName: o.merchantName || merchant.name,
              merchantPromo: o.merchantPromo || merchant.promoBenefit,
              merchantPromoClaimed: true,
              merchantClaimedAt: stamp
            }
          : o
      )
    );
    setIncomingOrders(prev =>
      prev.map(req =>
        req.orderId === orderId
          ? {
              ...req,
              merchantId: req.merchantId || merchant.id,
              merchantName: req.merchantName || merchant.name,
              merchantPromo: req.merchantPromo || merchant.promoBenefit,
              merchantPromoClaimed: true,
              merchantClaimedAt: stamp
            }
          : req
      )
    );
    pushNotification(
      'Promo Merchant Diklaim',
      `${orderId}: Benefit di ${merchant.name} telah divalidasi oleh kasir.`
    );
    showToast(`Promo ${orderId} di ${merchant.name} berhasil diklaim.`);
  };

  const releaseEscrowToPartner = (order: Order) => {
    if (order.escrowStatus === 'released' || order.escrowStatus === 'refunded') return;
    const netAmount = Math.round(order.totalPrice * (1 - commissionRate / 100));
    setOrders(prev =>
      prev.map(o =>
        o.id === order.id ? { ...o, status: 'completed', escrowStatus: 'released' } : o
      )
    );
    setIncomingOrders(prev =>
      prev.map(req => (req.orderId === order.id ? { ...req, status: 'accepted' } : req))
    );
    setReports(prev =>
      prev.map(rep =>
        rep.targetType === 'dispute' && rep.targetId === order.id && rep.status === 'open'
          ? { ...rep, status: 'resolved' }
          : rep
      )
    );
    setPartnerReleasedCredits(prev => prev + netAmount);
  };

  const refundOrderToUser = (order: Order, refundAmount: number, label: string) => {
    if (order.escrowStatus === 'refunded' || order.escrowStatus === 'released') return;
    setOrders(prev =>
      prev.map(o =>
        o.id === order.id
          ? { ...o, status: 'cancelled', escrowStatus: 'refunded', refundAmount }
          : o
      )
    );
    setIncomingOrders(prev =>
      prev.map(req => (req.orderId === order.id ? { ...req, status: 'declined' } : req))
    );
    setReports(prev =>
      prev.map(rep =>
        rep.targetType === 'dispute' && rep.targetId === order.id && rep.status === 'open'
          ? { ...rep, status: 'resolved' }
          : rep
      )
    );
    setWalletBalance(prev => prev + refundAmount);
    setWalletHistory(prev => [
      {
        id: makeId('TX'),
        title: `${label} ${order.id}`,
        type: 'refund',
        amount: refundAmount,
        date: 'Hari Ini'
      },
      ...prev
    ]);
  };

  const handleOrderCheckIn = async (orderId: string) => {
    setGpsLoading(true);
    const coords = await captureBrowserCoords();
    const stamp = getNowClock();
    setOrders(prev =>
      prev.map(o =>
        o.id === orderId ? { ...o, checkInAt: stamp, checkInCoords: coords ?? o.checkInCoords } : o
      )
    );
    setGpsLoading(false);
    showToast(
      coords ? `Check-in GPS tercatat (${stamp}).` : `Check-in tercatat (${stamp}) tanpa koordinat perangkat.`
    );
  };

  const handleOrderCheckOut = async (orderId: string) => {
    setGpsLoading(true);
    const coords = await captureBrowserCoords();
    const stamp = getNowClock();
    setOrders(prev =>
      prev.map(o =>
        o.id === orderId ? { ...o, checkOutAt: stamp, checkOutCoords: coords ?? o.checkOutCoords } : o
      )
    );
    setGpsLoading(false);
    showToast(
      coords ? `Check-out GPS tercatat (${stamp}).` : `Check-out tercatat (${stamp}).`
    );
  };

  const handleConfirmBooking = () => {
    if (!selectedTalent) return;
    // Never create a local-only booking or pretend wallet funds are held in escrow.
    // This flow stays blocked until partner/service data and server-side payment
    // authorization are connected and verified end to end.
    showToast(
      'Booking nyata belum tersedia. Pembayaran dan escrow belum terhubung ke server.',
      'error'
    );
    return;
    if (!bookingDate || bookingDate < getTodayIsoDate()) {
      showToast('Pilih tanggal hari ini atau setelahnya.', 'error');
      return;
    }
    if (!bookingConsent) {
      showToast('Centang persetujuan aturan keselamatan & refund terlebih dahulu.', 'error');
      return;
    }
    const safeHours = Math.max(1, bookingHours);
    const multiplier = selectedTalent.rateUnit === 'jam' ? safeHours : 1;
    const basePrice = selectedTalent.rate * multiplier;
    const matchedVoucher = promoVouchers.find(
      v => v.active && v.code.trim().toUpperCase() === voucherCode.trim().toUpperCase()
    );
    const discount = discountApplied && matchedVoucher
      ? Math.round(basePrice * (matchedVoucher.discountPercent / 100))
      : 0;
    const escrowFee = 5000;
    const finalPrice = basePrice - discount + escrowFee;

    if (walletBalance < finalPrice) {
      showToast('Saldo YUKU Pay belum mencukupi. Silakan Top Up terlebih dahulu.', 'error');
      setShowTopUpModal(true);
      return;
    }

    const earnedPoints = Math.floor(finalPrice / 10000);
    const chosenMerchant =
      selectedTalent.category === 'companion' && bookingMerchantId !== 'custom'
        ? activeMerchants.find(m => m.id === bookingMerchantId)
        : undefined;
    const customLoc = bookingCustomLocation.trim();
    const orderLocation =
      selectedTalent.category === 'professional'
        ? 'Online Meeting'
        : chosenMerchant
          ? `${chosenMerchant.name} (${chosenMerchant.city})`
          : customLoc || selectedTalent.location;
    const formattedDate = formatIndoDate(bookingDate);
    const cleanNote = bookingNote.trim();
    const newOrder: Order = {
      id: makeId('ORD'),
      talentId: selectedTalent.id,
      talentName: selectedTalent.name,
      talentRole: selectedTalent.role,
      talentImage: selectedTalent.image,
      date: formattedDate,
      bookingIsoDate: bookingDate,
      time: bookingTimeSlot,
      duration: selectedTalent.rateUnit === 'jam' ? `${safeHours} Jam` : '1 Proyek',
      totalPrice: finalPrice,
      status: 'active',
      location: orderLocation,
      escrowStatus: 'held',
      category: selectedTalent.category,
      activityNote: cleanNote || undefined,
      merchantId: chosenMerchant?.id,
      merchantName: chosenMerchant?.name,
      merchantPromo: chosenMerchant?.promoBenefit,
      partnerStatus: 'pending'
    };

    const syncedIncoming: IncomingPartnerOrder = {
      id: makeId('REQ'),
      orderId: newOrder.id,
      title: cleanNote
        ? `${cleanNote} · ${selectedTalent.role} (${newOrder.duration})`
        : `Booking ${selectedTalent.role} (${newOrder.duration})`,
      clientName: userProfile.name,
      location: orderLocation,
      schedule: `${formattedDate} · ${bookingTimeSlot}`,
      amount: Math.round(finalPrice * (1 - commissionRate / 100)),
      category: selectedTalent.category,
      merchantId: chosenMerchant?.id,
      merchantName: chosenMerchant?.name,
      merchantPromo: chosenMerchant?.promoBenefit,
      status: 'pending'
    };

    setOrders(prev => [newOrder, ...prev]);
    setIncomingOrders(prev => [syncedIncoming, ...prev]);
    setWalletBalance(prev => prev - finalPrice);
    setYukuPoints(prev => prev + earnedPoints);
    setWalletHistory(prev => [
      {
        id: makeId('TX'),
        title: `Pembayaran ${selectedTalent.name} (Escrow)`,
        type: 'payment',
        amount: -finalPrice,
        date: 'Hari Ini'
      },
      ...prev
    ]);

    setUserProfile(prev => ({
      ...prev,
      policyVersion: CURRENT_POLICY_VERSION,
      policyAcceptedAt: `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`
    }));
    setDiscountApplied(false);
    setVoucherCode('');
    setBookingNote('');
    setBookingCustomLocation('');
    setBookingConsent(false);
    setShowBookingModal(false);
    setSelectedTalent(null);
    setActiveTab('pesanan');
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    pushNotification(
      'Pesanan Baru Terjadwal',
      `${newOrder.id} bersama ${selectedTalent.name} pada ${formattedDate}, ${bookingTimeSlot}.`
    );
    showToast(`Pesanan diteruskan ke Partner & dilindungi Escrow. +${earnedPoints} Poin VIP.`);
  };

  const handleSubmitReview = () => {
    if (!reviewOrder) return;
    releaseEscrowToPartner(reviewOrder);
    const trimmedComment = reviewText.trim();
    setTalents(prev =>
      prev.map(t => {
        if (t.name !== reviewOrder.talentName) return t;
        const nextReviewsCount = t.reviewsCount + 1;
        const nextRating = Math.round(((t.rating * t.reviewsCount + reviewRating) / nextReviewsCount) * 10) / 10;
        return {
          ...t,
          rating: nextRating,
          reviewsCount: nextReviewsCount,
          completedOrders: t.completedOrders + 1,
          reviewsList: [
            {
              user: userProfile.name,
              rating: reviewRating,
              comment: trimmedComment || `Sesi bersama ${t.name} berjalan menyenangkan dan tepat waktu.`,
              date: 'Baru saja'
            },
            ...t.reviewsList
          ]
        };
      })
    );
    setShowReviewModal(false);
    setReviewText('');
    setReviewRating(5);
    setReviewOrder(null);
    pushNotification(
      'Sesi Selesai & Escrow Cair',
      `Dana bersih (${100 - commissionRate}%) pesanan ${reviewOrder.id} telah diteruskan ke ${reviewOrder.talentName}.`
    );
    showToast(`Sesi selesai. Dana bersih (${100 - commissionRate}%) masuk ke saldo Partner.`);
  };

  const handleConfirmCancel = () => {
    if (!cancelOrderTarget) return;
    if (!cancelReason.trim()) {
      showToast('Mohon tuliskan alasan pembatalan singkat.', 'error');
      return;
    }
    const summary = getRefundSummary(cancelOrderTarget);
    refundOrderToUser(cancelOrderTarget, summary.amount, `Refund (${summary.percent}%)`);
    setIncomingOrders(prev =>
      prev.map(req =>
        req.orderId === cancelOrderTarget.id ? { ...req, status: 'declined' } : req
      )
    );
    setShowCancelModal(false);
    setCancelReason('');
    setCancelOrderTarget(null);
    pushNotification(
      'Pesanan Dibatalkan & Refund Masuk',
      `Rp ${summary.amount.toLocaleString('id-ID')} (${summary.percent}%) dari ${cancelOrderTarget.id} dikembalikan ke YUKU Pay.`
    );
    showToast(`Pesanan dibatalkan. Refund Rp ${summary.amount.toLocaleString('id-ID')} (${summary.percent}%) kembali ke YUKU Pay.`, 'info');
  };

  const handleSendChat = () => {
    const trimmed = inputMessage.trim();
    if (!trimmed || !chatTarget) return;
    const targetId = chatTarget.id;
    const targetName = chatTarget.name;
    setChatThreads(prev => ({
      ...prev,
      [targetId]: [...(prev[targetId] || []), { sender: 'user', text: trimmed, time: 'Sekarang' }]
    }));
    setInputMessage('');
    const timerId = window.setTimeout(() => {
      setChatThreads(prev => ({
        ...prev,
        [targetId]: [
          ...(prev[targetId] || []),
          { sender: 'talent', text: `Siap, pesan Anda sudah saya terima. Jadwal bersama ${targetName} tersedia.`, time: 'Sekarang' }
        ]
      }));
      pushNotification(`Pesan Baru dari ${targetName}`, `Balasan chat tersedia di ruang obrolan.`);
    }, 900);
    replyTimeoutsRef.current.push(timerId);
  };

  const handleSendCs = () => {
    const trimmed = csInput.trim();
    if (!trimmed) return;
    setCsMessages(prev => [...prev, { sender: 'user', text: trimmed, time: 'Sekarang' }]);
    setCsInput('');
    const timerId = window.setTimeout(() => {
      setCsMessages(prev => [
        ...prev,
        { sender: 'cs', text: 'Terima kasih sudah menghubungi YUKU. Tim support kami sedang meninjau pesan Anda.', time: 'Sekarang' }
      ]);
    }, 900);
    replyTimeoutsRef.current.push(timerId);
  };

  const handleCreatePost = () => {
    const content = newPostContent.trim();
    if (!content) {
      showToast('Tulis rencana aktivitas terlebih dahulu.', 'error');
      return;
    }
    const newPost: CommunityPost = {
      id: makeId('CP'),
      authorName: userProfile.name,
      authorAvatar: userProfile.avatar || USER_AVATAR_IMAGE,
      ownerEmail: userProfile.email,
      timeAgo: 'Baru saja',
      content,
      category: companionCategoryNames.includes(newPostCategory)
        ? newPostCategory
        : companionCategoryNames[0] || 'Hangout',
      likes: 0,
      commentsCount: 0,
      comments: []
    };
    setPosts(prev => [newPost, ...prev]);
    setNewPostContent('');
    showToast('Postingan komunitas berhasil dibagikan.');
  };

  const handleDeletePost = (postId: string) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    if (openCommentsPostId === postId) setOpenCommentsPostId(null);
    showToast('Postingan berhasil dihapus.', 'info');
  };

  const handleAddComment = (postId: string) => {
    const text = commentDraft.trim();
    if (!text) return;
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? {
              ...p,
              commentsCount: p.commentsCount + 1,
              comments: [...(p.comments || []), { author: userProfile.name, text, time: 'Baru saja' }]
            }
          : p
      )
    );
    setCommentDraft('');
  };

  const handlePickUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void,
    maxDim = 640
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, maxDim, 0.72);
      setter(compressed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'error');
    }
  };

  const handleSubmitNewTalent = () => {
    if (!newTalentName.trim() || !newTalentRole.trim()) {
      showToast('Mohon lengkapi nama dan keahlian utama Anda.', 'error');
      return;
    }
    const cleanNik = newTalentNik.replace(/\D/g, '');
    if (cleanNik.length !== 16) {
      showToast('Masukkan NIK 16 digit angka untuk verifikasi KTP.', 'error');
      return;
    }
    const rawRate = Number(newTalentRate);
    if (!Number.isFinite(rawRate) || rawRate < 50000 || rawRate > 50000000) {
      showToast('Masukkan tarif valid antara Rp 50.000 - Rp 50.000.000.', 'error');
      return;
    }
    const parsedRate = Math.round(rawRate);
    const validSubList = newTalentCategory === 'companion' ? companionCategoryNames : proCategoryNames;
    const resolvedSubCategory = validSubList.includes(newTalentSubCategory)
      ? newTalentSubCategory
      : validSubList[0] || newTalentSubCategory;
    const created: Talent = {
      id: makeId('TLT'),
      name: newTalentName.trim(),
      role: newTalentRole.trim(),
      category: newTalentCategory,
      subCategory: resolvedSubCategory,
      rating: 5.0,
      reviewsCount: 0,
      rate: parsedRate,
      rateUnit: newTalentCategory === 'companion' ? 'jam' : 'proyek',
      location: newTalentCity,
      isOnline: true,
      image: newTalentPhoto || userProfile.avatar || USER_AVATAR_IMAGE,
      coverImage: newTalentCoverPhoto || undefined,
      bio: `Penyedia layanan ${newTalentRole.trim()} di area ${newTalentCity}. Siap memberikan pengalaman yang aman dan menyenangkan.`,
      skills: [newTalentRole.trim(), newTalentCity],
      completedOrders: 0,
      verifiedId: false,
      portfolio: newTalentPortfolioPhoto ? [newTalentPortfolioPhoto] : [],
      reviewsList: []
    };
    setTalents(prev => [created, ...prev]);
    setKycQueue(prev => [
      {
        id: makeId('KYC'),
        talentId: created.id,
        name: created.name,
        role: created.role,
        nik: cleanNik,
        city: created.location,
        submittedAt: 'Hari Ini',
        status: 'pending'
      },
      ...prev
    ]);
    setUserProfile(prev => ({
      ...prev,
      policyVersion: CURRENT_POLICY_VERSION,
      policyAcceptedAt: `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`
    }));
    setShowBecomeTalentModal(false);
    setNewTalentName('');
    setNewTalentRole('');
    setNewTalentNik('');
    setNewTalentRate('150000');
    setNewTalentCategory('companion');
    setNewTalentSubCategory(companionCategoryNames[0] || 'Kondangan');
    setNewTalentCity('Jakarta');
    setNewTalentPhoto('');
    setNewTalentCoverPhoto('');
    setNewTalentPortfolioPhoto('');
    setTalentConsent(false);
    showToast('Pendaftaran berhasil dikirim dan akan tampil setelah disetujui Admin.');
  };

  const handleSubmitReport = (payload: {
    target: ReportTarget;
    reason: string;
    detail: string;
    alsoBlock: boolean;
  }) => {
    const newReport: UserReport = {
      id: makeId('RPT'),
      targetType: payload.target.type,
      targetId: payload.target.id,
      targetLabel: payload.target.label,
      reason: payload.reason,
      detail: payload.detail,
      createdAt: 'Hari Ini',
      status: 'open'
    };
    setReports(prev => [newReport, ...prev]);
    if (payload.target.type === 'talent' && payload.alsoBlock) {
      setBlockedTalentIds(prev => (prev.includes(payload.target.id) ? prev : [...prev, payload.target.id]));
      if (selectedTalent?.id === payload.target.id) setSelectedTalent(null);
      showToast('Laporan dikirim dan profil telah diblokir.', 'info');
    } else {
      showToast('Laporan Anda dikirim ke tim moderasi YUKU.');
    }
    setReportTarget(null);
  };

  // Active voucher & price preview inside booking modal
  const featuredPromo = promoVouchers.find(v => v.active) ?? null;
  const appliedVoucher = discountApplied
    ? promoVouchers.find(
        v => v.active && v.code.trim().toUpperCase() === voucherCode.trim().toUpperCase()
      ) ?? null
    : null;
  const bookingBasePrice = selectedTalent
    ? selectedTalent.rate * (selectedTalent.rateUnit === 'jam' ? bookingHours : 1)
    : 0;
  const bookingDiscount = appliedVoucher
    ? Math.round(bookingBasePrice * (appliedVoucher.discountPercent / 100))
    : 0;
  const bookingTotal = bookingBasePrice - bookingDiscount + 5000;

  const blockingOrdersCount = orders.filter(o => o.status === 'active' || o.status === 'disputed').length;

  const handleConfirmDeleteAccount = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors in restricted iframes.
    }
    setUserProfile({
      ...DEFAULT_USER,
      name: '',
      email: '',
      phone: '',
      city: 'Jakarta',
      avatar: '',
      coverImage: undefined,
      emergencyContact: undefined,
      policyVersion: undefined,
      policyAcceptedAt: undefined,
      isLoggedIn: false
    });
    setAuthName('');
    setAuthEmail('');
    setTalentConsent(false);
    setBookingConsent(false);
    setTalents([]);
    setPosts([]);
    setOrders([]);
    setFavorites([]);
    setWalletBalance(0);
    setYukuPoints(0);
    setWalletHistory([]);
    setTopUpRequests([]);
    setKycQueue([]);
    setIncomingOrders([]);
    setPartnerWithdrawals([]);
    setPartnerReleasedCredits(0);
    setBlockedTalentIds([]);
    setReports([]);
    setChatThreads({});
    setActiveTab('beranda');
    setAppMode('user');
    setAdminSession(null);
    setShowNotifications(false);
    setShowDeleteAccountModal(false);
    showToast('Akun dan seluruh data lokal berhasil dihapus.', 'info');
  };

  // The current App still uses localStorage-backed demo state for core workflows.
  // Fail closed on production builds until authentication, API, wallet and KYC
  // operations have all been migrated to trusted server-side services.
  if (import.meta.env.PROD && import.meta.env.VITE_YUKU_PRODUCTION_UNLOCK !== 'verified') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-amber-400/30 bg-slate-900 p-6 space-y-4">
          <div className="text-amber-300 text-xs font-bold tracking-[0.2em] uppercase">YUKU · Production Lock</div>
          <h1 className="text-2xl font-bold">Aplikasi belum siap menerima pengguna publik</h1>
          <p className="text-sm leading-6 text-slate-300">
            Versi ini masih menggunakan alur demo di browser. Login, booking, wallet,
            top up, escrow, KYC, dan dashboard belum seluruhnya terhubung ke backend
            yang tervalidasi. Akses produksi dikunci untuk mencegah transaksi atau
            data pribadi diproses secara keliru.
          </p>
          <p className="text-xs text-slate-400">
            Buka aplikasi melalui lingkungan pengembangan untuk pratinjau. Jangan
            membuka kunci produksi hanya dengan mengubah environment variable;
            lakukan setelah checklist keamanan dan pengujian pada docs/PRODUCTION_READINESS.md lulus.
          </p>
        </div>
      </div>
    );
  }

  if (!userProfile.isLoggedIn) {
    return (
      <BrandAppearanceProvider value={brandAppearance}>
        <AuthScreen
        cities={CITIES}
        initialName={authName}
        initialEmail={authEmail}
        acceptedVersion={userProfile.policyVersion}
        acceptedAt={userProfile.policyAcceptedAt}
        toast={toast}
        onError={msg => showToast(msg, 'error')}
        onLogin={async ({ name, email, password }) => {
          try {
            const { user } = await signInWithPassword(email, password);
            const metadata = user.user_metadata ?? {};
            const signedInName = metadata.full_name || name;
            setAuthName(signedInName);
            setAuthEmail(user.email || email);
            setUserProfile(prev => ({
              ...prev,
              name: signedInName,
              email: user.email || email,
              phone: metadata.phone || prev.phone,
              city: metadata.city || prev.city,
              isLoggedIn: true
            }));
            showToast(`Selamat datang kembali, ${signedInName}!`);
          } catch (error) {
            showToast(error instanceof Error ? error.message : 'Gagal masuk. Periksa email dan kata sandi.', 'error');
          }
        }}
        onRegister={async ({ name, email, password, phone, city, roleIntent, consent }) => {
          try {
            const { user, session } = await signUpWithPassword(email, password, {
              full_name: name,
              phone,
              city,
              is_adult_confirmed: consent,
              policy_version: CURRENT_POLICY_VERSION
            });
            if (!session || !user) {
              showToast('Akun dibuat. Silakan verifikasi email sebelum masuk.', 'info');
              return;
            }
            setAuthName(name);
            setAuthEmail(user.email || email);
            setKycCity(city);
            setUserProfile(prev => ({
              ...prev,
              name,
              email: user.email || email,
              phone,
              city,
              isAdultConfirmed: consent,
              isLoggedIn: true
            }));
            if (roleIntent === 'partner') {
              setNewTalentName(name);
              setNewTalentCity(city);
              setActiveTab('profil');
              setAppMode('user');
              setShowBecomeTalentModal(true);
              showToast('Akun dibuat! Lengkapi formulir Partner Anda.');
            } else {
              setActiveTab('beranda');
              setAppMode('user');
              showToast(`Pendaftaran berhasil. Selamat datang, ${name}!`);
            }
          } catch (error) {
            showToast(error instanceof Error ? error.message : 'Pendaftaran gagal. Coba lagi.', 'error');
          }
        }}
        />
      </BrandAppearanceProvider>
    );
  }

  return (
    <BrandAppearanceProvider value={brandAppearance}>
      <div className="min-h-[100dvh] bg-[#EDE9FE] dark:bg-[#05050A] text-slate-900 dark:text-slate-100 antialiased selection:bg-[#661DC9] selection:text-white transition-colors duration-200 flex flex-col items-center">
      <div className="w-full max-w-[430px] mx-auto px-3 pt-2">
        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2 text-[11px] leading-4 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-200">
          <strong>MODE DEMO:</strong> data, login, booking, wallet, top up, escrow, dan penarikan pada versi ini belum merupakan transaksi nyata.
        </div>
      </div>
      {/* ================= NATIVE MOBILE APP SHELL ================= */}
      <div className="w-full max-w-[430px] h-[100dvh] sm:h-[calc(100dvh-2rem)] sm:min-h-[600px] sm:max-h-[920px] sm:my-4 sm:rounded-[38px] sm:ring-1 sm:ring-[#661DC9]/12 dark:sm:ring-white/10 sm:shadow-[0_24px_80px_rgba(102,29,201,0.18)] bg-[#FAF9FE] dark:bg-[#0B0B12] flex flex-col overflow-hidden relative">
        {/* In-app Snackbar / Toast (contained inside app screen) */}
        {toast && (
          <div
            role="status"
            className={`absolute top-16 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-[380px] px-4 py-3 rounded-2xl shadow-xl text-[13px] font-medium flex items-center gap-2.5 animate-toast-in ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white'
                : toast.tone === 'info'
                ? 'bg-[#210E42] dark:bg-white text-white dark:text-[#210E42]'
                : 'bg-emerald-600 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{toast.message}</span>
          </div>
        )}

        {/* UNIFIED CLEAN MOBILE APP BAR (All tabs — zero sticker box, crisp logo on light surface) */}
        <header className="min-h-[52px] pt-[env(safe-area-inset-top)] shrink-0 px-3.5 bg-white/95 dark:bg-[#0B0B12]/95 backdrop-blur-xl border-b border-[#661DC9]/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2 z-30">
          <button
            onClick={() => switchTab('beranda')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#661DC9] rounded-xl cursor-pointer active:scale-95 transition-transform shrink-0"
            aria-label="Beranda YUKU"
          >
            <YukuBrand />
          </button>

          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            {activeTab === 'beranda' && (
              <button
                onClick={() => setShowTopUpModal(true)}
                aria-label="Top up saldo YUKU Pay"
                className="inline-flex items-center gap-1 h-8 pl-2 pr-1 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-[#C8A7FF] text-[11px] font-bold active:scale-95 transition-transform cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              >
                <Wallet className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>{formatCompactRupiah(walletBalance)}</span>
                <span className="w-5 h-5 rounded-full bg-[#661DC9] text-white flex items-center justify-center shrink-0">
                  <Plus className="w-3 h-3" strokeWidth={2.8} />
                </span>
              </button>
            )}
            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Ganti tema"
              className="w-8 h-8 rounded-full bg-slate-100/90 dark:bg-[#14141F] flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              {darkMode ? (
                <Sun className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
            <button
              onClick={() => {
                const nextOpen = !showNotifications;
                setShowNotifications(nextOpen);
                if (nextOpen) {
                  setNotifications(prev => prev.map(n => (n.read ? n : { ...n, read: true })));
                }
              }}
              aria-label="Notifikasi"
              className="relative w-8 h-8 rounded-full bg-slate-100/90 dark:bg-[#14141F] flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" strokeWidth={2} />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#14141F]" />
              )}
            </button>
          </div>
        </header>

        {/* Notification backdrop & popover (outside header to avoid stacking traps) */}
        {showNotifications && (
          <>
            <div
              className="absolute inset-0 z-[45] bg-black/15 backdrop-blur-[1px]"
              onClick={() => setShowNotifications(false)}
              aria-hidden="true"
            />
            <div className="absolute top-[56px] right-3.5 left-3.5 bg-white dark:bg-[#181824] rounded-[24px] shadow-2xl p-4 z-[55] text-[13px] space-y-3 ring-1 ring-violet-500/10 dark:ring-white/10 animate-sheet-up max-h-[65dvh] flex flex-col">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-white/10 shrink-0">
                <span className="font-display font-bold text-slate-900 dark:text-white">
                  Notifikasi ({notifications.length})
                </span>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <button
                      onClick={() => setNotifications([])}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Bersihkan
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    aria-label="Tutup notifikasi"
                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto no-scrollbar divide-y divide-slate-100 dark:divide-white/5">
                {notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    Belum ada notifikasi baru.
                  </p>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{notif.title}</p>
                        <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">{notif.time}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {notif.detail}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {/* ================= SCROLLABLE APP BODY ================= */}
        <main ref={mainScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar app-scroll">
          {/* ================= 1. BERANDA ================= */}
          {activeTab === 'beranda' && (
            <div className="px-3.5 pt-2.5 pb-6 space-y-3.5">
              {/* Crisp Rounded Hero Banner with Integrated Search Pill */}
              <div
                className={`relative rounded-[22px] overflow-hidden yuku-hero-gradient shadow-[0_10px_28px_rgba(102,29,201,0.20)] dark:shadow-none ${
                  homeBanner.layout === 'full' ? 'min-h-[154px] flex flex-col justify-end' : ''
                }`}
              >
                {homeBanner.layout === 'full' ? (
                  <>
                    <div className="pointer-events-none absolute inset-0">
                      <SafeImage
                        src={homeBanner.imageUrl || HERO_BANNER_IMAGE}
                        alt="Banner YUKU"
                        className="w-full h-full object-cover"
                        fallbackLabel="YUKU"
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
                  </>
                ) : (
                  <>
                    {/* Clean right-anchored photo of smiling friends (no CSS mask hacks) */}
                    <div className="pointer-events-none absolute right-0 inset-y-0 w-[60%]">
                      <SafeImage
                        src={homeBanner.imageUrl || HERO_BANNER_IMAGE}
                        alt="Banner YUKU"
                        className="w-full h-full object-cover object-[50%_58%]"
                        fallbackLabel="YUKU"
                      />
                    </div>

                    {/* Smooth reliable scrim: solid purple left for crisp copy, clear window right for faces */}
                    <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#5B18C9_0%,#661DC9_44%,rgba(102,29,201,0.72)_58%,rgba(102,29,201,0.08)_78%,rgba(102,29,201,0)_100%)]" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#4A11A6]/80 via-[#5E1AC4]/35 to-transparent" />

                    {/* Hero Headline (left half, zero photo collision) */}
                    <div className="relative z-10 px-3.5 pt-3.5 max-w-[58%] space-y-1">
                      <h1 className="font-display text-[17px] min-[360px]:text-[18px] font-extrabold text-white leading-[1.18] tracking-tight text-balance">
                        {homeBanner.headline?.trim() || 'Cari Teman Untuk Aktivitasmu!'}
                      </h1>
                      <p className="text-[11px] text-violet-100/90 leading-snug">
                        {homeBanner.subtitle?.trim() || 'Olahraga, kuliner, traveling & jasa pro.'}
                      </p>
                    </div>
                  </>
                )}

                {/* Integrated White Pill Search Bar */}
                <div className="relative z-10 px-2.5 pb-2.5 pt-3">
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleBerandaSearch();
                      }}
                      placeholder="Cari teman, aktivitas, atau jasa..."
                      className="w-full h-[42px] pl-9.5 pr-11 rounded-full bg-white dark:bg-[#171724] shadow-[0_4px_14px_rgba(33,14,66,0.16)] dark:shadow-none text-[16px] sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/80 dark:focus:ring-[#661DC9]/60"
                    />
                    <button
                      onClick={handleBerandaSearch}
                      aria-label="Cari sekarang"
                      className="absolute right-1.5 w-8 h-8 rounded-full yuku-gradient text-white flex items-center justify-center shadow-sm shadow-[#7319F9]/30 active:scale-95 transition-transform cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Crisp Dual Filter Pill Buttons */}
              <div className="grid grid-cols-2 gap-2.5 text-[12.5px] font-semibold">
                <button
                  onClick={() => setOnlineFilter('all')}
                  className={`h-9 rounded-full transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.98] ${
                    onlineFilter === 'all'
                      ? 'bg-gradient-to-r from-[#661DC9] to-[#7319F9] text-white shadow-[0_4px_12px_rgba(102,29,201,0.26)]'
                      : 'bg-white dark:bg-[#14141F] text-slate-600 dark:text-slate-300 app-surface'
                  }`}
                >
                  Semua Jadwal
                </button>
                <button
                  onClick={() => setOnlineFilter('online')}
                  className={`h-9 rounded-full transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.98] ${
                    onlineFilter === 'online'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-[0_4px_12px_rgba(16,185,129,0.26)]'
                      : 'bg-white dark:bg-[#14141F] text-slate-600 dark:text-slate-300 app-surface'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      onlineFilter === 'online' ? 'bg-white' : 'bg-emerald-500'
                    }`}
                  />
                  Aktif Online
                </button>
              </div>

              {/* Kategori Aktivitas (Khusus Teman Berbayar / per jam) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
                    Kategori Aktivitas
                  </h2>
                  <button
                    onClick={() => navigateToJelajah('Semua', 'companion')}
                    className="text-[12px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                  >
                    Lihat Semua
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-0.5 -mx-3.5 px-3.5 no-scrollbar">
                  {homeCategories.map(cat => {
                    const visual = getCategoryVisual(cat.iconKey);
                    const Icon = visual.icon;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => navigateToJelajah(cat.name, 'companion')}
                        className="w-[56px] shrink-0 flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                      >
                        <span
                          className={`w-12 h-12 rounded-[15px] flex items-center justify-center shadow-[0_2px_8px_rgba(102,29,201,0.08)] dark:shadow-none ${visual.tone}`}
                        >
                          <Icon className="w-[20px] h-[20px]" strokeWidth={2} />
                        </span>
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-full leading-tight">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Teman Pilihan (Crisp Edge-to-Edge Portrait Cards — Visible Immediately on First Screen) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
                    Teman Pilihan
                  </h2>
                  <button
                    onClick={() => navigateToJelajah('Semua', 'companion')}
                    className="text-[12px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                  >
                    Lihat Semua
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {companions.filter(t => (onlineFilter === 'online' ? t.isOnline : true)).length === 0 ? (
                  <div className="bg-white dark:bg-[#14141F] rounded-[18px] p-4 text-center app-surface space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Belum ada teman yang sedang aktif online saat ini.
                    </p>
                    <button
                      onClick={() => setOnlineFilter('all')}
                      className="h-8 px-4 rounded-full bg-[#661DC9] text-white text-xs font-semibold cursor-pointer"
                    >
                      Tampilkan Semua Jadwal
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2.5 overflow-x-auto pt-0.5 pb-1.5 -mx-3.5 px-3.5 snap-x snap-mandatory no-scrollbar">
                    {companions
                      .filter(t => (onlineFilter === 'online' ? t.isOnline : true))
                      .map(talent => {
                        const isFav = favorites.includes(talent.id);
                        return (
                          <article
                            key={talent.id}
                            onClick={() => setSelectedTalent(talent)}
                            className="w-[126px] min-[360px]:w-[132px] shrink-0 snap-start bg-white dark:bg-[#14141F] rounded-[18px] overflow-hidden app-surface active:scale-[0.97] transition-transform cursor-pointer"
                          >
                            <div className="relative h-[108px] w-full bg-slate-100 dark:bg-slate-800">
                              <SafeImage
                                src={talent.image}
                                alt={talent.name}
                                className="w-full h-full object-cover object-top"
                                fallbackLabel={talent.name}
                              />
                              <button
                                onClick={e => toggleFavorite(talent.id, e)}
                                aria-label="Simpan favorit"
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/95 dark:bg-slate-950/75 backdrop-blur-sm flex items-center justify-center text-slate-600 dark:text-slate-200 shadow-sm active:scale-90 transition-transform cursor-pointer"
                              >
                                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                              </button>
                              {talent.verifiedId && (
                                <span
                                  className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-sm"
                                  aria-label="Terverifikasi"
                                >
                                  <BadgeCheck className="w-4 h-4 fill-[#661DC9] text-white" />
                                </span>
                              )}
                            </div>
                            <div className="p-2 space-y-0.5">
                              <div className="flex items-center justify-between gap-1">
                                <h3 className="font-display text-[13px] font-bold text-slate-900 dark:text-white truncate">
                                  {talent.name}
                                </h3>
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  {talent.rating.toFixed(1)}
                                </span>
                              </div>
                              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                {talent.subCategory} · {talent.location.replace('Jakarta Selatan', 'Jaksel').replace('Jakarta Pusat', 'Jakpus')}
                              </p>
                              <p className="font-display text-[12px] font-bold text-[#661DC9] dark:text-[#B98EFF] pt-0.5 tabular-nums">
                                {formatCompactRupiah(talent.rate)}
                                <span className="text-[10px] font-normal text-slate-400">/{talent.rateUnit}</span>
                              </p>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                )}
              </section>

              {/* Jasa Profesional (Compact Inset Grouped List) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-tight">
                      Jasa Profesional
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Layanan ahli berbasis proyek
                    </p>
                  </div>
                  <button
                    onClick={() => navigateToJelajah('Semua', 'professional')}
                    className="text-[12px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                  >
                    Lihat Semua
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {professionals.filter(pro => (onlineFilter === 'online' ? pro.isOnline : true)).length === 0 ? (
                  <div className="bg-white dark:bg-[#14141F] rounded-[20px] p-4 text-center app-surface space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Belum ada profesional yang sedang aktif online saat ini.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-[#14141F] rounded-[22px] app-surface overflow-hidden divide-y divide-slate-100 dark:divide-white/5">
                    {professionals
                      .filter(pro => (onlineFilter === 'online' ? pro.isOnline : true))
                      .map(pro => (
                        <article
                          key={pro.id}
                          onClick={() => setSelectedTalent(pro)}
                          className="p-3 flex items-center gap-3 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer transition-colors"
                        >
                          <div className="relative shrink-0">
                            <SafeImage
                              src={pro.image}
                              alt={pro.name}
                              className="w-13 h-13 rounded-[14px] object-cover object-top bg-slate-100 dark:bg-slate-800"
                              fallbackLabel={pro.name}
                            />
                            {pro.isOnline && (
                              <span
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#14141F]"
                                aria-label="Online"
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-display text-[13.5px] font-bold text-slate-900 dark:text-white truncate">
                                {pro.name}
                              </h3>
                              <span className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold tabular-nums shrink-0 text-slate-700 dark:text-slate-200">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {pro.rating.toFixed(1)}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{pro.role}</p>
                            <p className="font-display text-[12.5px] font-bold text-[#661DC9] dark:text-[#B98EFF] mt-0.5 tabular-nums truncate">
                              Rp {pro.rate.toLocaleString('id-ID')}
                              <span className="text-[11px] font-normal text-slate-400"> /{pro.rateUnit} · {pro.location}</span>
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                        </article>
                      ))}
                  </div>
                )}
              </section>

              {/* Merchant Mitra (Titik Temu Resmi YUKU) */}
              {activeMerchants.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-tight inline-flex items-center gap-1.5">
                        <Store className="w-4 h-4 text-[#661DC9] dark:text-[#B98EFF] shrink-0" />
                        Titik Temu · Wisata & Mitra
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Tempat wisata, galeri, kafe & lokasi mitra dengan benefit YUKU
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-3.5 px-3.5 no-scrollbar">
                    {activeMerchants.map(mrc => (
                      <button
                        key={mrc.id}
                        type="button"
                        onClick={() => {
                          setBookingMerchantId(mrc.id);
                          setJelajahMode('companion');
                          setSelectedCategory('Semua');
                          setSelectedCity(mrc.city);
                          switchTab('jelajah');
                          showToast(`Menampilkan Teman di ${mrc.city}. Pilih ${mrc.name} saat booking!`, 'info');
                        }}
                        className="w-[215px] shrink-0 bg-white dark:bg-[#14141F] rounded-[18px] overflow-hidden app-surface text-left cursor-pointer active:scale-[0.98] transition-transform"
                      >
                        <div className="relative h-24 bg-slate-100 dark:bg-slate-800">
                          <SafeImage
                            src={mrc.image || PORTFOLIO_CAFE_IMAGE}
                            alt={mrc.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-white text-[10px] font-semibold">
                            {mrc.category}
                          </span>
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-950/80 text-slate-800 dark:text-slate-100 text-[10px] font-bold">
                            {mrc.city}
                          </span>
                        </div>
                        <div className="p-2.5 space-y-0.5">
                          <p className="font-display text-[13px] font-bold text-slate-900 dark:text-white truncate">
                            {mrc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {mrc.address}
                          </p>
                          {mrc.promoBenefit && (
                            <p className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400 truncate pt-0.5">
                              {mrc.promoBenefit}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Signature Official YUKU Brand Gradient Promo Banner */}
              {featuredPromo && (
                <div className="relative overflow-hidden rounded-[20px] yuku-gradient text-white p-3.5 flex items-center justify-between gap-2.5 shadow-[0_8px_24px_rgba(115,25,249,0.24)]">
                  <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/20 blur-xl" />
                  <div className="flex items-center gap-2.5 relative z-10 min-w-0 flex-1">
                    <span className="w-10 h-10 rounded-[14px] bg-white/22 backdrop-blur-sm ring-1 ring-white/30 flex items-center justify-center shrink-0">
                      <Gift className="w-[18px] h-[18px] text-white" strokeWidth={2.2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-semibold text-white/90 truncate">{featuredPromo.title}</p>
                      <p className="font-display text-[14px] font-extrabold leading-tight truncate">
                        Diskon {featuredPromo.discountPercent}%
                      </p>
                      <p className="text-[11px] font-mono font-semibold text-white/90 truncate mt-0.5">
                        Kode: {featuredPromo.code}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      copyText(featuredPromo.code, `Kode voucher ${featuredPromo.code}`);
                      setVoucherCode(featuredPromo.code);
                    }}
                    className="relative z-10 shrink-0 h-9 px-3 rounded-full bg-white text-[#661DC9] text-xs font-bold shadow-md inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Salin
                  </button>
                </div>
              )}

              {/* Clean Trust Assurance Strip (wraps safely on 320px screens) */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11.5px] text-slate-500 dark:text-slate-400 py-1 px-1">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" />
                  Escrow Aman
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" />
                  KYC Verified
                </span>
                <button
                  onClick={() => setShowCsModal(true)}
                  className="inline-flex items-center gap-1.5 hover:text-[#5213B0] cursor-pointer whitespace-nowrap"
                >
                  <Headphones className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" />
                  CS 24/7
                </button>
              </div>
            </div>
          )}

          {/* ================= 2. JELAJAH ================= */}
          {activeTab === 'jelajah' && (
            <div className="px-3.5 pt-3.5 pb-6 space-y-3.5">
              <div className="flex items-end justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <h1 className="font-display text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                    {jelajahMode === 'companion' ? 'Jelajah Teman' : 'Jasa Profesional'}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                    {jelajahMode === 'companion'
                      ? `${filteredTalents.length} teman tersedia · tarif per jam`
                      : `${filteredTalents.length} jasa tersedia · tarif per proyek`}
                  </p>
                </div>
                {(selectedCategory !== 'Semua' || selectedCity !== 'Semua Kota' || searchQuery.trim() || onlineFilter === 'online') && (
                  <button
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSelectedCity('Semua Kota');
                      setSearchQuery('');
                      setOnlineFilter('all');
                    }}
                    className="text-[13px] font-semibold text-[#661DC9] dark:text-[#B98EFF] cursor-pointer py-1 px-2 shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Dedicated Switcher: Teman Berbayar vs Jasa Profesional */}
              <div className="grid grid-cols-2 p-1 rounded-full bg-[#661DC9]/[0.08] dark:bg-white/10 text-[12.5px] font-semibold">
                <button
                  onClick={() => switchJelajahMode('companion')}
                  aria-pressed={jelajahMode === 'companion'}
                  className={`h-9 rounded-full transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    jelajahMode === 'companion'
                      ? 'bg-gradient-to-r from-[#661DC9] to-[#7319F9] text-white shadow-sm shadow-[#661DC9]/25'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                  Teman
                </button>
                <button
                  onClick={() => switchJelajahMode('professional')}
                  aria-pressed={jelajahMode === 'professional'}
                  className={`h-9 rounded-full transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    jelajahMode === 'professional'
                      ? 'bg-gradient-to-r from-[#661DC9] to-[#7319F9] text-white shadow-sm shadow-[#661DC9]/25'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                  Jasa Pro
                </button>
              </div>

              <div className="relative">
                <Search className="w-[18px] h-[18px] text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={
                    jelajahMode === 'companion'
                      ? 'Cari teman, aktivitas, atau kota...'
                      : 'Cari jasa, keahlian, atau kota...'
                  }
                  className="w-full h-12 pl-11 pr-4 rounded-full bg-white dark:bg-[#14141F] app-surface text-[16px] sm:text-[14px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-3.5 px-3.5 no-scrollbar">
                {/* Status & Saved Filters */}
                <button
                  onClick={() => setOnlineFilter(prev => (prev === 'online' ? 'all' : 'online'))}
                  aria-pressed={onlineFilter === 'online'}
                  className={`h-9 px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-all inline-flex items-center gap-1.5 ${
                    onlineFilter === 'online'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-white dark:bg-[#14141F] text-slate-700 dark:text-slate-200 app-surface'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      onlineFilter === 'online' ? 'bg-white' : 'bg-emerald-500'
                    }`}
                  />
                  Online
                </button>
                <button
                  onClick={() => setSelectedCategory(prev => (prev === 'Favorit' ? 'Semua' : 'Favorit'))}
                  aria-pressed={selectedCategory === 'Favorit'}
                  className={`h-9 px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-all inline-flex items-center gap-1 ${
                    selectedCategory === 'Favorit'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-white dark:bg-[#14141F] text-slate-700 dark:text-slate-200 app-surface'
                  }`}
                >
                  <Heart className={`w-3 h-3 ${selectedCategory === 'Favorit' ? 'fill-white text-white' : 'text-rose-500'}`} />
                  Favorit ({talents.filter(t => t.verifiedId && !t.suspended && !blockedTalentIds.includes(t.id) && t.category === jelajahMode && favorites.includes(t.id)).length})
                </button>

                <span className="w-px h-5 bg-slate-200 dark:bg-white/15 shrink-0" aria-hidden="true" />

                {/* Topic Category Filters */}
                {['Semua', ...(jelajahMode === 'companion' ? companionCategoryNames : proCategoryNames)].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-9 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-all ${
                      selectedCategory === cat
                        ? 'bg-[#661DC9] text-white shadow-sm shadow-violet-700/25'
                        : 'bg-white dark:bg-[#14141F] text-slate-700 dark:text-slate-200 app-surface'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative min-w-0">
                  <select
                    value={selectedCity}
                    onChange={e => setSelectedCity(e.target.value)}
                    aria-label="Filter kota"
                    className="w-full min-w-0 appearance-none h-11 pl-3.5 pr-9 rounded-2xl bg-white dark:bg-[#14141F] app-surface text-[16px] sm:text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                  >
                    {CITIES.map(city => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <div className="relative min-w-0">
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as 'popular' | 'rating' | 'cheapest')}
                    aria-label="Urutkan hasil"
                    className="w-full min-w-0 appearance-none h-11 pl-3.5 pr-9 rounded-2xl bg-white dark:bg-[#14141F] app-surface text-[16px] sm:text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                  >
                    <option value="popular">Terpopuler</option>
                    <option value="rating">Rating Tertinggi</option>
                    <option value="cheapest">Tarif Termurah</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {filteredTalents.length === 0 ? (
                <div className="py-12 text-center bg-white dark:bg-[#14141F] rounded-[24px] app-surface space-y-3 px-6">
                  <p className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
                    Belum ada yang cocok
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {otherModeMatchCount > 0
                      ? `Ditemukan ${otherModeMatchCount} hasil di bagian ${jelajahMode === 'companion' ? 'Jasa Profesional' : 'Teman'}.`
                      : 'Coba kata kunci atau kota lain.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {otherModeMatchCount > 0 && (
                      <button
                        onClick={() => switchJelajahMode(jelajahMode === 'companion' ? 'professional' : 'companion')}
                        className="h-10 px-4 rounded-full bg-[#661DC9] text-white text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
                      >
                        Lihat di {jelajahMode === 'companion' ? 'Jasa Pro' : 'Teman'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSelectedCategory('Semua');
                        setSelectedCity('Semua Kota');
                        setSearchQuery('');
                        setOnlineFilter('all');
                      }}
                      className={`h-10 px-5 rounded-full text-xs font-semibold cursor-pointer active:scale-95 transition-transform ${
                        otherModeMatchCount > 0
                          ? 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-200'
                          : 'bg-[#661DC9] text-white'
                      }`}
                    >
                      Tampilkan Semua
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {filteredTalents.map(talent => {
                    const isFav = favorites.includes(talent.id);
                    return (
                      <article
                        key={talent.id}
                        onClick={() => setSelectedTalent(talent)}
                        className="min-w-0 bg-white dark:bg-[#14141F] rounded-[22px] overflow-hidden app-surface flex flex-col justify-between active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <div>
                          <div className="relative aspect-[4/4.3] bg-slate-100 dark:bg-slate-800">
                            <SafeImage
                              src={talent.image}
                              alt={talent.name}
                              className="w-full h-full object-cover object-top"
                              fallbackLabel={talent.name}
                            />
                            <button
                              onClick={e => toggleFavorite(talent.id, e)}
                              aria-label="Simpan favorit"
                              className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-white text-[11px] font-semibold tabular-nums">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {talent.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="p-3 space-y-0.5">
                            <p className="text-[11px] font-medium text-[#661DC9] dark:text-[#B98EFF] truncate">
                              {talent.category === 'companion' ? 'Teman' : 'Pro'} · {talent.subCategory}
                            </p>
                            <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white truncate">
                              {talent.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{talent.location}</p>
                          </div>
                        </div>
                        <div className="px-3 pb-3 pt-1 min-w-0">
                          <span className="font-display text-[13px] font-bold text-slate-900 dark:text-white tabular-nums block truncate">
                            Rp {talent.rate.toLocaleString('id-ID')}
                            <span className="text-[11px] font-normal text-slate-400">/{talent.rateUnit}</span>
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= 3. KOMUNITAS ================= */}
          {activeTab === 'komunitas' && (
            <div className="px-3.5 pt-3.5 pb-6 space-y-3.5">
              <div className="px-0.5">
                <h1 className="font-display text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Komunitas
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bagikan agenda hangout & cari teman bareng.
                </p>
              </div>

              <div className="bg-white dark:bg-[#14141F] app-surface p-4 rounded-[24px] space-y-3">
                <textarea
                  value={newPostContent}
                  onChange={e => setNewPostContent(e.target.value)}
                  placeholder="Mau ajak teman aktivitas apa hari ini?"
                  rows={2}
                  className="w-full p-3 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 resize-none"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1">
                    {companionCategoryNames.map(cat => (
                      <button
                        key={cat}
                        onClick={() => setNewPostCategory(cat)}
                        className={`h-9 px-3 rounded-full text-[11px] font-semibold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                          newPostCategory === cat
                            ? 'bg-[#210E42] dark:bg-white text-white dark:text-[#210E42]'
                            : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleCreatePost}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#661DC9] text-white text-xs font-semibold active:scale-95 transition-transform cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim
                  </button>
                </div>
              </div>

              <div className="space-y-3.5">
                {posts.map(post => {
                  const commentsOpen = openCommentsPostId === post.id;
                  return (
                    <article
                      key={post.id}
                      className="bg-white dark:bg-[#14141F] app-surface p-4 rounded-[24px] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={post.authorAvatar}
                            alt={post.authorName}
                            className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-display text-[14px] font-bold text-slate-900 dark:text-white truncate">
                              {post.authorName}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {post.category} · {post.timeAgo}
                            </p>
                          </div>
                        </div>
                        {post.ownerEmail === userProfile.email ||
                        post.authorName.trim().toLowerCase() === userProfile.name.trim().toLowerCase() ? (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            aria-label="Hapus postingan"
                            className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() =>
                              setReportTarget({
                                type: 'post',
                                id: post.id,
                                label: `Postingan ${post.authorName}`
                              })
                            }
                            aria-label="Laporkan postingan"
                            className="w-8 h-8 rounded-full text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/15 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            <Flag className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <p className="text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">{post.content}</p>

                      {post.image && (
                        <div className="rounded-[18px] overflow-hidden aspect-[16/10] bg-slate-100 dark:bg-slate-800">
                          <SafeImage src={post.image} alt={post.authorName} className="w-full h-full object-cover" />
                        </div>
                      )}

                      <div className="pt-2.5 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-5">
                          <button
                            onClick={() =>
                              setPosts(prev =>
                                prev.map(p =>
                                  p.id === post.id
                                    ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 }
                                    : p
                                )
                              )
                            }
                            className={`inline-flex items-center gap-1.5 font-semibold py-1 cursor-pointer ${
                              post.isLiked ? 'text-[#661DC9] dark:text-[#B98EFF]' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <ThumbsUp className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
                            <span className="tabular-nums">{post.likes}</span>
                          </button>
                          <button
                            onClick={() => setOpenCommentsPostId(commentsOpen ? null : post.id)}
                            className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 py-1 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span className="tabular-nums">{post.commentsCount}</span>
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            setPosts(prev =>
                              prev.map(p => (p.id === post.id ? { ...p, isJoined: !p.isJoined } : p))
                            );
                            showToast(post.isJoined ? 'Batal bergabung ke agenda.' : 'Berhasil bergabung ke agenda.', 'info');
                          }}
                          className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer active:scale-95 transition-transform ${
                            post.isJoined
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-violet-50 dark:bg-violet-500/15 text-[#661DC9] dark:text-violet-300'
                          }`}
                        >
                          {post.isJoined ? 'Terdaftar' : 'Gabung'}
                        </button>
                      </div>

                      {commentsOpen && (
                        <div className="pt-2.5 border-t border-slate-100 dark:border-white/5 space-y-2.5">
                          {(post.comments || []).map((c, idx) => (
                            <div key={idx} className="text-xs bg-[#F3EFFC] dark:bg-[#0B0B12] p-2.5 rounded-xl">
                              <span className="font-semibold text-slate-900 dark:text-white">{c.author}</span>
                              <span className="text-slate-400 ml-1.5">{c.time}</span>
                              <p className="text-slate-600 dark:text-slate-300 mt-0.5">{c.text}</p>
                            </div>
                          ))}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={e => setCommentDraft(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') handleAddComment(post.id);
                              }}
                              placeholder="Tulis komentar..."
                              className="flex-1 min-w-0 h-10 px-3.5 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                            />
                            <button
                              onClick={() => handleAddComment(post.id)}
                              className="px-4 h-10 rounded-full bg-[#210E42] dark:bg-white text-white dark:text-[#210E42] text-xs font-semibold cursor-pointer shrink-0"
                            >
                              Kirim
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 4. PESANAN ================= */}
          {activeTab === 'pesanan' && (
            <div className="px-3.5 pt-3.5 pb-6 space-y-3.5">
              <div className="px-0.5">
                <h1 className="font-display text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Pesanan
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantau jadwal & perlindungan dana escrow Anda.
                </p>
              </div>

              <div className="grid grid-cols-4 p-1 rounded-full bg-slate-200/70 dark:bg-white/10 text-xs font-semibold">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'active', label: 'Aktif' },
                    { id: 'completed', label: 'Selesai' },
                    { id: 'cancelled', label: 'Batal' }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setOrderStatusFilter(tab.id)}
                      className={`min-h-[40px] rounded-full cursor-pointer transition-all whitespace-nowrap ${
                        orderStatusFilter === tab.id
                          ? 'bg-white dark:bg-[#1C1C26] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-14 text-center bg-white dark:bg-[#14141F] rounded-[24px] app-surface space-y-1.5 px-6">
                  <p className="font-display text-[15px] font-bold text-slate-900 dark:text-white">
                    Belum ada pesanan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cari teman aktivitas seru di tab Jelajah.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredOrders.map(order => (
                    <article
                      key={order.id}
                      className="bg-white dark:bg-[#14141F] app-surface p-4 rounded-[24px] space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 truncate">{order.id}</span>
                        <span
                          className={`font-semibold shrink-0 whitespace-nowrap ${
                            order.status === 'active'
                              ? 'text-amber-700 dark:text-amber-400'
                              : order.status === 'disputed'
                              ? 'text-rose-600 dark:text-rose-400'
                              : order.status === 'completed'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {order.status === 'active'
                            ? order.category === 'professional'
                              ? order.deliverableSummary
                                ? 'Hasil Dikirim · Tinjau'
                                : order.deliverableFeedback
                                  ? 'Revisi Diminta'
                                  : order.partnerStatus === 'pending'
                                    ? 'Menunggu Partner'
                                    : 'Dikerjakan · Escrow'
                              : order.partnerStatus === 'pending'
                                ? 'Menunggu Partner'
                                : 'Aktif · Escrow'
                            : order.status === 'disputed'
                            ? 'Sengketa · Dibekukan'
                            : order.status === 'completed'
                            ? 'Selesai · Cair'
                            : order.refundAmount
                            ? `Batal · Refund`
                            : 'Dibatalkan'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3.5">
                        <SafeImage
                          src={order.talentImage}
                          alt={order.talentName}
                          className="w-13 h-13 rounded-[16px] object-cover object-top shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-[15px] font-bold text-slate-900 dark:text-white truncate">
                            {order.talentName}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{order.talentRole}</p>
                        </div>
                      </div>

                      <div className="p-3 rounded-[18px] bg-[#F3EFFC] dark:bg-[#0B0B12] text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                        <p className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {order.date}, {order.time} · {order.duration}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="truncate">{order.location}</span>
                        </p>
                        {(order.merchantPromo || order.merchantName) && (
                          <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-2 flex-wrap">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              {order.merchantPromo && (
                                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                  Promo Titik Temu: {order.merchantPromo}
                                </p>
                              )}
                              {order.merchantPromoClaimed && order.merchantClaimedAt && (
                                <p className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                                  Sudah diklaim kasir ({order.merchantClaimedAt})
                                </p>
                              )}
                            </div>
                            {order.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => setMerchantCardOrder(order)}
                                className={`h-8 px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform ${
                                  order.merchantPromoClaimed
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-[#661DC9] text-white'
                                }`}
                              >
                                <Ticket className="w-3.5 h-3.5 shrink-0" />
                                {order.merchantPromoClaimed ? 'Kartu Diklaim' : 'Tunjukkan ke Kasir'}
                              </button>
                            )}
                          </div>
                        )}
                        {order.activityNote && (
                          <p className="text-[11.5px] font-medium text-[#661DC9] dark:text-[#C8A7FF] pt-1 border-t border-slate-200/70 dark:border-white/5">
                            {order.category === 'professional' ? 'Brief' : 'Agenda'}: {order.activityNote}
                          </p>
                        )}
                        {(order.checkInAt || order.checkOutAt) && (
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 pt-1 border-t border-slate-200/70 dark:border-white/5 tabular-nums">
                            {order.checkInAt ? `Check-in ${order.checkInAt}` : ''}
                            {order.checkInAt && order.checkOutAt ? ' · ' : ''}
                            {order.checkOutAt ? `Check-out ${order.checkOutAt}` : ''}
                          </p>
                        )}
                        {order.deliverableSummary && (
                          <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                Hasil Proyek Dikirim
                              </span>
                              {order.deliveredAt && (
                                <span className="text-[10.5px] text-slate-400 tabular-nums">{order.deliveredAt}</span>
                              )}
                            </div>
                            <p className="text-[11.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                              {order.deliverableSummary}
                            </p>
                            {(() => {
                              const safeLink = sanitizeHttpUrl(order.deliverableUrl);
                              if (!safeLink) return null;
                              return (
                                <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                                  <a
                                    href={safeLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#661DC9] dark:text-[#C8A7FF] underline underline-offset-2"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    Buka Hasil Proyek
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => copyText(safeLink, 'Tautan hasil')}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" /> Salin
                                  </button>
                                </div>
                              );
                            })()}
                          </div>
                        )}
                        {order.deliverableFeedback && (
                          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 pt-1 border-t border-slate-200/70 dark:border-white/5">
                            Catatan Revisi: {order.deliverableFeedback}
                          </p>
                        )}
                        {order.status === 'disputed' && order.disputeReason && (
                          <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 pt-1 border-t border-slate-200/70 dark:border-white/5">
                            Sengketa: {order.disputeReason}
                          </p>
                        )}
                      </div>

                      {order.status === 'active' && (
                        order.category === 'professional' ? (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => {
                                setVideoTargetName(order.talentName);
                                setShowVideoModal(true);
                              }}
                              className="h-10 rounded-2xl bg-[#F3EFFC] dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" /> Video Meet
                            </button>
                            <button
                              onClick={() => setShowCsModal(true)}
                              className="h-10 rounded-2xl bg-[#F3EFFC] dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                            >
                              <Headphones className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" /> Bantuan CS
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              onClick={() => {
                                setVideoTargetName(order.talentName);
                                setShowVideoModal(true);
                              }}
                              className="h-10 rounded-2xl bg-[#F3EFFC] dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" /> Video
                            </button>
                            <button
                              onClick={() => {
                                setMapTargetLocation(order.location);
                                setMapTargetOrderId(order.id);
                                setShowMapModal(true);
                              }}
                              className="h-10 rounded-2xl bg-[#F3EFFC] dark:bg-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                            >
                              <Navigation className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" /> GPS
                            </button>
                            <button
                              onClick={() => setSosOrder(order)}
                              className="h-10 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                            >
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> SOS
                            </button>
                          </div>
                        )
                      )}

                      {revisionOrderId === order.id && order.status === 'active' && (
                        <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-3 space-y-2 text-xs">
                          <textarea
                            rows={2}
                            value={revisionNoteDraft}
                            onChange={e => setRevisionNoteDraft(e.target.value)}
                            placeholder="Tulis bagian yang ingin direvisi atau diperbaiki..."
                            className="w-full p-2.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none resize-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setRevisionOrderId(null);
                                setRevisionNoteDraft('');
                              }}
                              className="h-9 rounded-full bg-white dark:bg-white/10 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const note = revisionNoteDraft.trim();
                                if (note.length < 4) {
                                  showToast('Tuliskan catatan revisi minimal 4 karakter.', 'error');
                                  return;
                                }
                                setOrders(prev =>
                                  prev.map(o =>
                                    o.id === order.id ? { ...o, deliverableFeedback: note } : o
                                  )
                                );
                                pushNotification(
                                  'Permintaan Revisi Dikirim',
                                  `${order.id}: Catatan revisi dikirim ke ${order.talentName}.`
                                );
                                setRevisionOrderId(null);
                                setRevisionNoteDraft('');
                                showToast('Permintaan revisi dikirim ke Partner.');
                              }}
                              className="h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
                            >
                              Kirim Revisi
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-2.5">
                        <div>
                          <p className="text-[11px] text-slate-400">Total Pembayaran</p>
                          <p className="font-display text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
                            Rp {order.totalPrice.toLocaleString('id-ID')}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => {
                              const found = talents.find(t => t.name === order.talentName) || talents[0];
                              openChatWith(found);
                            }}
                            className="h-9 px-3 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
                          >
                            Chat
                          </button>
                          {order.status === 'active' && (
                            <>
                              {order.category === 'professional' && order.deliverableSummary && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRevisionOrderId(prev => (prev === order.id ? null : order.id));
                                    setRevisionNoteDraft(order.deliverableFeedback || '');
                                  }}
                                  className="h-9 px-3 rounded-full text-xs font-semibold text-[#661DC9] dark:text-violet-300 bg-[#F3EFFC] dark:bg-violet-500/15 cursor-pointer"
                                >
                                  Minta Revisi
                                </button>
                              )}
                              <button
                                onClick={() => setDisputeOrder(order)}
                                className="h-9 px-3 rounded-full text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 cursor-pointer"
                              >
                                Sengketa
                              </button>
                              <button
                                onClick={() => {
                                  setCancelOrderTarget(order);
                                  setShowCancelModal(true);
                                }}
                                className="h-9 px-3 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15 cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                onClick={() => {
                                  setReviewOrder(order);
                                  setShowReviewModal(true);
                                }}
                                className="h-9 px-3.5 rounded-full bg-[#661DC9] text-white text-xs font-semibold cursor-pointer"
                              >
                                Selesai
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= 5. PROFIL & DASHBOARDS ================= */}
          {activeTab === 'profil' && (
            <div className="px-3.5 pt-3.5 pb-6 space-y-3.5">
              {appMode !== 'user' && (
                <button
                  onClick={() => setAppMode('user')}
                  className="inline-flex items-center gap-1.5 h-10 px-3 -ml-1 rounded-full text-[13px] font-semibold text-slate-700 dark:text-slate-200 active:bg-slate-200/70 dark:active:bg-white/10 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-[18px] h-[18px]" />
                  <span>Kembali ke Profil Pengguna</span>
                </button>
              )}

              {appMode === 'admin' && adminSession && (
                <AdminPanel
                  adminSession={adminSession}
                  brandAppearance={brandAppearance}
                  onUpdateBrandAppearance={(next, actionLabel, detail) => {
                    setBrandAppearance(next);
                    logAdminAction('settings', actionLabel, detail);
                    showToast(`${actionLabel}.`);
                  }}
                  homeBanner={homeBanner}
                  onUpdateHomeBanner={(next, actionLabel, detail) => {
                    setHomeBanner(next);
                    logAdminAction('settings', actionLabel, detail);
                    showToast(`${actionLabel}.`);
                  }}
                  vouchers={promoVouchers}
                  onSaveVoucher={voucher => {
                    const exists = promoVouchers.some(v => v.id === voucher.id);
                    setPromoVouchers(prev =>
                      exists ? prev.map(v => (v.id === voucher.id ? voucher : v)) : [voucher, ...prev]
                    );
                    logAdminAction(
                      'settings',
                      exists ? 'Kode Promo Diperbarui' : 'Kode Promo Ditambahkan',
                      `${voucher.code} (${voucher.discountPercent}% · ${voucher.active ? 'Aktif' : 'Nonaktif'}).`
                    );
                    showToast(`Kode promo ${voucher.code} disimpan.`);
                  }}
                  onDeleteVoucher={id => {
                    const target = promoVouchers.find(v => v.id === id);
                    setPromoVouchers(prev => prev.filter(v => v.id !== id));
                    if (target) {
                      logAdminAction('settings', 'Kode Promo Dihapus', target.code);
                    }
                    showToast('Kode promo dihapus.', 'info');
                  }}
                  categories={serviceCategories}
                  onSaveCategory={cat => {
                    const exists = serviceCategories.some(item => item.id === cat.id);
                    setServiceCategories(prev =>
                      exists ? prev.map(item => (item.id === cat.id ? cat : item)) : [cat, ...prev]
                    );
                    logAdminAction(
                      'settings',
                      exists ? 'Kategori Layanan Diperbarui' : 'Kategori Layanan Ditambahkan',
                      `${cat.name} (${cat.serviceType === 'companion' ? 'Teman Berbayar' : 'Jasa Pro'} · ${cat.active ? 'Aktif' : 'Nonaktif'}).`
                    );
                    showToast(`Kategori ${cat.name} disimpan.`);
                  }}
                  onDeleteCategory={id => {
                    const target = serviceCategories.find(item => item.id === id);
                    setServiceCategories(prev => prev.filter(item => item.id !== id));
                    if (target) {
                      logAdminAction('settings', 'Kategori Layanan Dihapus', target.name);
                      if (selectedCategory === target.name) {
                        setSelectedCategory('Semua');
                      }
                    }
                    showToast('Kategori dihapus.', 'info');
                  }}
                  merchants={merchants}
                  cities={CITIES}
                  onSaveMerchant={mrc => {
                    const exists = merchants.some(item => item.id === mrc.id);
                    setMerchants(prev =>
                      exists ? prev.map(item => (item.id === mrc.id ? mrc : item)) : [mrc, ...prev]
                    );
                    logAdminAction(
                      'settings',
                      exists ? 'Merchant Mitra Diperbarui' : 'Merchant Mitra Ditambahkan',
                      `${mrc.name} (${mrc.city} · ${mrc.active ? 'Aktif' : 'Nonaktif'}).`
                    );
                    showToast(`Merchant ${mrc.name} disimpan.`);
                  }}
                  onDeleteMerchant={id => {
                    const target = merchants.find(item => item.id === id);
                    setMerchants(prev => prev.filter(item => item.id !== id));
                    if (target) {
                      logAdminAction('settings', 'Merchant Mitra Dihapus', target.name);
                    }
                    showToast('Merchant mitra dihapus.', 'info');
                  }}
                  staffList={adminStaff}
                  onSaveStaff={staff => {
                    const exists = adminStaff.some(item => item.id === staff.id);
                    setAdminStaff(prev =>
                      exists ? prev.map(item => (item.id === staff.id ? staff : item)) : [...prev, staff]
                    );
                    logAdminAction(
                      'settings',
                      exists ? 'Admin Operasional Diperbarui' : 'Admin Operasional Ditambahkan',
                      `${staff.name} (${staff.email}) · ${staff.permissions.length} izin (${staff.active ? 'Aktif' : 'Nonaktif'}).`
                    );
                    showToast(
                      exists
                        ? `Akun ${staff.name} diperbarui.`
                        : `Akun Admin Operasional ${staff.name} ditambahkan.`
                    );
                  }}
                  onDeleteStaff={id => {
                    const target = adminStaff.find(item => item.id === id);
                    setAdminStaff(prev => prev.filter(item => item.id !== id));
                    if (target) {
                      logAdminAction(
                        'settings',
                        'Admin Operasional Dihapus',
                        `${target.name} (${target.email}).`
                      );
                    }
                    showToast('Akun Admin Operasional dihapus.', 'info');
                  }}
                  platformGmv={platformGmv}
                  commissionRate={commissionRate}
                  onChangeCommissionRate={rate => {
                    setCommissionRate(rate);
                    logAdminAction('settings', 'Komisi Platform Diubah', `Tarif komisi diatur menjadi ${rate}%.`);
                    showToast(`Komisi platform diperbarui ke ${rate}%.`);
                  }}
                  kycQueue={kycQueue}
                  orders={orders}
                  withdrawals={partnerWithdrawals}
                  topUpRequests={topUpRequests}
                  companyAccounts={companyAccounts}
                  talents={talents}
                  posts={posts}
                  reports={reports}
                  auditLog={adminAuditLog}
                  onError={msg => showToast(msg, 'error')}
                  onApproveTopUp={req => {
                    if (req.status !== 'pending') return;
                    setTopUpRequests(prev =>
                      prev.map(r => (r.id === req.id ? { ...r, status: 'approved' } : r))
                    );
                    setWalletBalance(prev => prev + req.amount);
                    setWalletHistory(prev => [
                      {
                        id: makeId('TX'),
                        title: `Top Up YUKU Pay (${req.methodLabel})`,
                        type: 'topup',
                        amount: req.amount,
                        date: 'Hari Ini'
                      },
                      ...prev
                    ]);
                    logAdminAction(
                      'topup',
                      'Top Up Diverifikasi',
                      `${req.id} · ${req.userName} · Rp ${req.amount.toLocaleString('id-ID')} via ${req.methodLabel}.`
                    );
                    pushNotification(
                      'Saldo Top Up Masuk',
                      `Top Up ${req.id} sebesar Rp ${req.amount.toLocaleString('id-ID')} disetujui.`
                    );
                    showToast(`Top Up ${req.id} disetujui. Saldo Rp ${req.amount.toLocaleString('id-ID')} masuk.`);
                  }}
                  onRejectTopUp={req => {
                    setTopUpRequests(prev =>
                      prev.map(r =>
                        r.id === req.id
                          ? { ...r, status: 'rejected', rejectReason: 'Mutasi tidak ditemukan' }
                          : r
                      )
                    );
                    logAdminAction(
                      'topup',
                      'Top Up Ditolak',
                      `${req.id} · ${req.userName} · Rp ${req.totalTransfer.toLocaleString('id-ID')}.`
                    );
                    pushNotification(
                      'Pengajuan Top Up Ditolak',
                      `Top Up ${req.id} via ${req.methodLabel} ditolak. Periksa kembali bukti transfer.`
                    );
                    showToast(`Pengajuan Top Up ${req.id} ditolak.`, 'info');
                  }}
                  onSaveCompanyAccount={acc => {
                    setCompanyAccounts(prev => {
                      const exists = prev.some(item => item.id === acc.id);
                      return exists ? prev.map(item => (item.id === acc.id ? acc : item)) : [...prev, acc];
                    });
                    logAdminAction(
                      'settings',
                      'Rekening / QRIS Diperbarui',
                      `${acc.label} · ${acc.accountName} (${acc.active ? 'Aktif' : 'Nonaktif'}).`
                    );
                    showToast(`${acc.label} berhasil disimpan.`);
                  }}
                  onDeleteCompanyAccount={id => {
                    const target = companyAccounts.find(a => a.id === id);
                    setCompanyAccounts(prev => prev.filter(a => a.id !== id));
                    if (target) {
                      logAdminAction('settings', 'Rekening / QRIS Dihapus', target.label);
                    }
                    showToast('Metode pembayaran dihapus.', 'info');
                  }}
                  onApproveKyc={item => {
                    setKycQueue(prev => prev.map(k => (k.id === item.id ? { ...k, status: 'approved' } : k)));
                    setTalents(prev =>
                      prev.map(t =>
                        item.talentId
                          ? t.id === item.talentId
                            ? { ...t, verifiedId: true, suspended: false }
                            : t
                          : t.name.trim().toLowerCase() === item.name.trim().toLowerCase()
                            ? { ...t, verifiedId: true, suspended: false }
                            : t
                      )
                    );
                    logAdminAction('kyc', 'KYC Disetujui', `${item.name} (${item.role}) di ${item.city}.`);
                    pushNotification('Verifikasi KYC Disetujui', `Profil ${item.name} kini tampil terverifikasi.`);
                    showToast(`KYC ${item.name} disetujui & lencana aktif.`);
                  }}
                  onRejectKyc={item => {
                    setKycQueue(prev => prev.map(k => (k.id === item.id ? { ...k, status: 'rejected' } : k)));
                    logAdminAction('kyc', 'KYC Ditolak', `${item.name} (${item.role}).`);
                    pushNotification('Verifikasi KYC Ditolak', `Pengajuan ${item.name} belum lolos verifikasi.`);
                    showToast(`KYC ${item.name} ditolak.`, 'info');
                  }}
                  onReleaseEscrow={order => {
                    releaseEscrowToPartner(order);
                    logAdminAction(
                      'escrow',
                      'Escrow Dilepas ke Partner',
                      `${order.id} · ${order.talentName} (${100 - commissionRate}% bersih).`
                    );
                    pushNotification('Escrow Dilepas', `Dana pesanan ${order.id} telah diteruskan ke ${order.talentName}.`);
                    showToast(`Dana ${order.id} (${100 - commissionRate}% bersih) diteruskan ke Partner.`);
                  }}
                  onRefundEscrow={order => {
                    refundOrderToUser(order, order.totalPrice, 'Refund Keputusan Admin');
                    logAdminAction(
                      'escrow',
                      'Refund Penuh ke Pengguna',
                      `${order.id} · Rp ${order.totalPrice.toLocaleString('id-ID')}.`
                    );
                    pushNotification('Refund Dana Masuk', `Rp ${order.totalPrice.toLocaleString('id-ID')} dari ${order.id} dikembalikan ke YUKU Pay.`);
                    showToast(`Dana ${order.id} dikembalikan 100% ke Pengguna.`, 'info');
                  }}
                  onApproveWithdrawal={item => {
                    setPartnerWithdrawals(prev =>
                      prev.map(w => (w.id === item.id ? { ...w, status: 'selesai' } : w))
                    );
                    logAdminAction(
                      'payout',
                      'Penarikan Partner Selesai',
                      `${item.id} · Rp ${item.amount.toLocaleString('id-ID')} ke ${item.method}.`
                    );
                    showToast(`Penarikan ${item.id} ditandai sudah ditransfer.`);
                  }}
                  onRejectWithdrawal={item => {
                    setPartnerWithdrawals(prev =>
                      prev.map(w => (w.id === item.id ? { ...w, status: 'ditolak' } : w))
                    );
                    logAdminAction(
                      'payout',
                      'Penarikan Partner Ditolak',
                      `${item.id} · Dana Rp ${item.amount.toLocaleString('id-ID')} dikembalikan ke saldo Partner.`
                    );
                    showToast(`Penarikan ${item.id} ditolak & saldo dikembalikan.`, 'info');
                  }}
                  onToggleSuspendTalent={talent => {
                    const nextSuspended = !talent.suspended;
                    setTalents(prev =>
                      prev.map(t => (t.id === talent.id ? { ...t, suspended: nextSuspended } : t))
                    );
                    if (nextSuspended && selectedTalent?.id === talent.id) setSelectedTalent(null);
                    logAdminAction(
                      'moderation',
                      nextSuspended ? 'Akun Talent Dibekukan' : 'Akun Talent Diaktifkan',
                      `${talent.name} (${talent.role}).`
                    );
                    showToast(
                      nextSuspended
                        ? `${talent.name} dibekukan dan disembunyikan dari publik.`
                        : `${talent.name} kembali aktif.`,
                      nextSuspended ? 'info' : 'success'
                    );
                  }}
                  onRevokeTalentVerification={talent => {
                    setTalents(prev =>
                      prev.map(t => (t.id === talent.id ? { ...t, verifiedId: false } : t))
                    );
                    if (selectedTalent?.id === talent.id) setSelectedTalent(null);
                    logAdminAction('moderation', 'Verifikasi KYC Dicabut', `${talent.name} (${talent.role}).`);
                    showToast(`Verifikasi KYC ${talent.name} dicabut.`, 'info');
                  }}
                  onUpdateTalent={updated => {
                    setTalents(prev => prev.map(t => (t.id === updated.id ? updated : t)));
                    logAdminAction(
                      'moderation',
                      'Profil Talent Diperbarui',
                      `${updated.name} · ${updated.subCategory} (${updated.location}).`
                    );
                    showToast(`Profil ${updated.name} berhasil diperbarui.`);
                  }}
                  onDeletePost={post => {
                    setPosts(prev => prev.filter(p => p.id !== post.id));
                    logAdminAction('moderation', 'Postingan Dihapus', `Postingan oleh ${post.authorName} (${post.category}).`);
                    showToast('Postingan dihapus oleh Admin.', 'info');
                  }}
                  onResolveReport={rep => {
                    setReports(prev => prev.map(r => (r.id === rep.id ? { ...r, status: 'resolved' } : r)));
                    logAdminAction('moderation', 'Laporan Ditandai Selesai', `${rep.targetLabel} · ${rep.reason}.`);
                    showToast('Laporan ditandai selesai.');
                  }}
                  onDeleteReport={rep => {
                    setReports(prev => prev.filter(r => r.id !== rep.id));
                    logAdminAction('moderation', 'Laporan Dihapus', rep.targetLabel);
                    showToast('Laporan dihapus.', 'info');
                  }}
                  onSuspendByReport={rep => {
                    const target = talents.find(t => t.id === rep.targetId);
                    if (!target) {
                      showToast('Profil talent tidak ditemukan.', 'error');
                      return;
                    }
                    setTalents(prev =>
                      prev.map(t => (t.id === target.id ? { ...t, suspended: true } : t))
                    );
                    setReports(prev => prev.map(r => (r.id === rep.id ? { ...r, status: 'resolved' } : r)));
                    logAdminAction('moderation', 'Talent Dibekukan via Laporan', `${target.name} · ${rep.reason}.`);
                    showToast(`${target.name} dibekukan & laporan ditandai selesai.`);
                  }}
                  onClearAuditLog={() => {
                    setAdminAuditLog([]);
                    showToast('Riwayat keputusan dibersihkan.', 'info');
                  }}
                  onLockPanel={() => {
                    setAdminSession(null);
                    setAppMode('user');
                    showToast('Panel Admin dikunci.', 'info');
                  }}
                />
              )}

              {appMode === 'merchant' && (
                <MerchantPortal
                  merchants={merchants}
                  orders={orders}
                  onClaimPromo={handleClaimMerchantPromo}
                />
              )}

              {appMode === 'talent' && (
                <div className="space-y-4">
                  <div className="relative overflow-hidden yuku-hero-gradient shadow-lg shadow-[#661DC9]/25 text-white p-5 rounded-[24px] space-y-4 app-surface">
                    {partnerServiceProfile.coverImage && (
                      <>
                        <SafeImage
                          src={partnerServiceProfile.coverImage}
                          alt="Sampul Partner"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-[#210E42]/75 to-[#210E42]/92" />
                      </>
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-[16px] font-bold truncate">Dashboard Partner</h2>
                        <p className="text-[11px] text-white/80 truncate mt-0.5">
                          {partnerServiceProfile.city} · Rp {partnerServiceProfile.rate.toLocaleString('id-ID')}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setPartnerAcceptingOrders(prev => !prev);
                          showToast(!partnerAcceptingOrders ? 'Menerima order.' : 'Mode istirahat.', 'info');
                        }}
                        className={`text-xs font-semibold px-3 h-8 rounded-full cursor-pointer transition-colors shrink-0 ${
                          partnerAcceptingOrders ? 'bg-emerald-600 text-white' : 'bg-white/15 text-slate-300'
                        }`}
                      >
                        {partnerAcceptingOrders ? 'Aktif' : 'Istirahat'}
                      </button>
                    </div>
                    <div className="relative z-10 grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
                      <div className="min-w-0">
                        <p className="text-xs text-white/75">Saldo Siap Tarik</p>
                        <p className="font-display text-[16px] min-[360px]:text-[18px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                          Rp {availablePartnerBalance.toLocaleString('id-ID')}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-white/75">Sesi Selesai</p>
                        <p className="font-display text-[16px] min-[360px]:text-[18px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                          {partnerSessions} Sesi
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowWithdrawModal(true)}
                        className="flex-1 h-10 rounded-full bg-white text-[#661DC9] text-xs font-bold cursor-pointer shadow-sm"
                      >
                        Tarik Saldo
                      </button>
                      <button
                        onClick={() => setShowPartnerServiceModal(true)}
                        className="flex-1 h-10 rounded-full bg-white/18 text-white text-xs font-semibold ring-1 ring-white/25 cursor-pointer"
                      >
                        Atur Layanan
                      </button>
                    </div>
                  </div>

                  <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                    <div className="px-4 py-3.5 font-display text-[14px] font-bold text-slate-900 dark:text-white">
                      Pesanan Masuk
                    </div>
                    {incomingOrders.map(req => {
                      const linkedOrder = req.orderId ? orders.find(o => o.id === req.orderId) : undefined;
                      const isProOrder = req.category === 'professional' || linkedOrder?.category === 'professional';
                      return (
                      <div key={req.id} className="p-4 space-y-2.5 text-[13px]">
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white min-w-0 flex-1 break-words">{req.title}</span>
                          <span className="font-bold text-[#661DC9] dark:text-[#B98EFF] tabular-nums shrink-0 whitespace-nowrap">
                            Rp {req.amount.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {req.clientName} · {req.location}
                        </p>
                        {req.merchantPromo && (
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Titik Temu Mitra: {req.merchantPromo}
                          </p>
                        )}
                        {linkedOrder?.deliverableFeedback && (
                          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-3 py-2">
                            Permintaan Revisi Klien: {linkedOrder.deliverableFeedback}
                          </p>
                        )}
                        {req.status === 'pending' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setIncomingOrders(prev =>
                                  prev.map(i => (i.id === req.id ? { ...i, status: 'accepted' } : i))
                                );
                                if (req.orderId) {
                                  setOrders(prev =>
                                    prev.map(o =>
                                      o.id === req.orderId ? { ...o, partnerStatus: 'accepted' } : o
                                    )
                                  );
                                }
                                pushNotification('Pesanan Diterima Partner', `${req.title} dikonfirmasi siap jalan.`);
                                showToast(`Order dari ${req.clientName} diterima & status tersinkron.`);
                              }}
                              className="flex-1 h-10 rounded-full bg-[#661DC9] text-white text-xs font-semibold cursor-pointer"
                            >
                              Terima
                            </button>
                            <button
                              onClick={() => {
                                setIncomingOrders(prev =>
                                  prev.map(i => (i.id === req.id ? { ...i, status: 'declined' } : i))
                                );
                                if (req.orderId) {
                                  const linked = orders.find(o => o.id === req.orderId);
                                  if (linked) {
                                    refundOrderToUser(linked, linked.totalPrice, 'Refund (Partner Menolak)');
                                  }
                                }
                                pushNotification('Pesanan Ditolak Partner', `${req.title} dibatalkan dan dana dikembalikan.`);
                                showToast(`Order ditolak. Dana otomatis kembali ke Pengguna.`, 'info');
                              }}
                              className="px-5 h-10 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-xs font-semibold cursor-pointer"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span
                                className={`text-xs font-semibold ${
                                  req.status === 'accepted' ? 'text-emerald-600' : 'text-slate-500'
                                }`}
                              >
                                {req.status === 'accepted'
                                  ? linkedOrder?.deliverableSummary
                                    ? 'Hasil Proyek Terkirim'
                                    : 'Diterima'
                                  : 'Ditolak'}
                              </span>
                              {req.status === 'accepted' && isProOrder && linkedOrder?.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (deliverableReqId === req.id) {
                                      setDeliverableReqId(null);
                                    } else {
                                      setDeliverableReqId(req.id);
                                      setDeliverableSummaryDraft(linkedOrder.deliverableSummary || '');
                                      setDeliverableUrlDraft(linkedOrder.deliverableUrl || '');
                                    }
                                  }}
                                  className="h-8 px-3.5 rounded-full bg-[#661DC9] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {linkedOrder.deliverableSummary ? 'Perbarui Hasil' : 'Kirim Hasil Proyek'}
                                </button>
                              )}
                            </div>

                            {deliverableReqId === req.id && linkedOrder && (
                              <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-3 space-y-2 text-xs">
                                <textarea
                                  rows={2}
                                  value={deliverableSummaryDraft}
                                  onChange={e => setDeliverableSummaryDraft(e.target.value)}
                                  placeholder="Ringkasan hasil pekerjaan yang dikirim ke klien..."
                                  className="w-full p-2.5 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none resize-none"
                                />
                                <input
                                  type="url"
                                  value={deliverableUrlDraft}
                                  onChange={e => setDeliverableUrlDraft(e.target.value)}
                                  placeholder="Tautan hasil / file (opsional, mis. https://...)"
                                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#14141F] text-[16px] sm:text-xs focus:outline-none"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setDeliverableReqId(null)}
                                    className="h-9 rounded-full bg-white dark:bg-white/10 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const summary = deliverableSummaryDraft.trim();
                                      if (summary.length < 6) {
                                        showToast('Isi ringkasan hasil proyek minimal 6 karakter.', 'error');
                                        return;
                                      }
                                      const rawUrl = deliverableUrlDraft.trim();
                                      const cleanUrl = rawUrl ? sanitizeHttpUrl(rawUrl) : undefined;
                                      if (rawUrl && !cleanUrl) {
                                        showToast('Tautan harus diawali https:// atau http://.', 'error');
                                        return;
                                      }
                                      const stamp = `${formatIndoDate(getTodayIsoDate())} · ${getNowClock()}`;
                                      setOrders(prev =>
                                        prev.map(o =>
                                          o.id === linkedOrder.id
                                            ? {
                                                ...o,
                                                deliverableSummary: summary,
                                                deliverableUrl: cleanUrl,
                                                deliveredAt: stamp,
                                                deliverableFeedback: undefined
                                              }
                                            : o
                                        )
                                      );
                                      pushNotification(
                                        'Hasil Proyek Dikirim',
                                        `${linkedOrder.id}: ${linkedOrder.talentName} telah mengirim hasil pekerjaan untuk Anda tinjau.`
                                      );
                                      setDeliverableReqId(null);
                                      showToast('Hasil proyek dikirim ke klien untuk ditinjau.');
                                    }}
                                    className="h-9 rounded-full bg-[#661DC9] text-white font-semibold cursor-pointer"
                                  >
                                    Kirim ke Klien
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      );
                    })}
                  </section>

                  {/* Jadwal & Agenda Sesi Partner */}
                  <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                    <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-slate-900 dark:text-white">
                        <CalendarDays className="w-4 h-4 text-[#661DC9] dark:text-[#C8A7FF]" />
                        Jadwal & Agenda Sesi
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                        {partnerScheduleItems.length} Agenda
                      </span>
                    </div>
                    {partnerScheduleItems.length === 0 ? (
                      <div className="px-4 py-6 text-center space-y-1">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Belum ada agenda terjadwal
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Terima pesanan masuk di atas agar jadwal sesi Anda muncul di sini.
                        </p>
                      </div>
                    ) : (
                      partnerScheduleItems.map(item => (
                        <div key={item.id} className="p-4 space-y-1.5 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white min-w-0 flex-1 break-words">
                              {item.title}
                            </span>
                            <span
                              className={`text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                                item.statusLabel === 'Selesai & Cair'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : item.statusLabel === 'Dalam Sengketa'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-[#661DC9] dark:text-[#C8A7FF]'
                              }`}
                            >
                              {item.statusLabel}
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">
                            Klien: <strong className="text-slate-900 dark:text-white">{item.clientName}</strong>
                            {item.orderId ? ` · ${item.orderId}` : ''}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.schedule}</span>
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.location}</span>
                          </p>
                          {item.merchantName && item.merchantPromoClaimed && (
                            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Check-in Promo {item.merchantName} sudah diverifikasi kasir
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </section>

                  {/* Ringkasan & Riwayat Keuangan Partner */}
                  <section className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface overflow-hidden">
                    <div className="px-4 py-3.5 border-b border-slate-100 dark:divide-white/5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-slate-900 dark:text-white">
                        <Wallet className="w-4 h-4 text-[#661DC9] dark:text-[#C8A7FF]" />
                        Ringkasan & Riwayat Keuangan
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Komisi {commissionRate}%
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5 text-xs">
                      <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400">Pendapatan Kotor</span>
                          <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                            Rp {partnerGrossEarnings.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400">
                            Biaya Platform ({commissionRate}%)
                          </span>
                          <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                            - Rp {partnerPlatformFeeTotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400">
                            Dana Escrow Berjalan
                          </span>
                          <span className="font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                            Rp {partnerEscrowHeld.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400">Total Ditarik</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            Rp {partnerWithdrawnTotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            Saldo Siap Tarik
                          </span>
                          <span className="font-display text-[14px] font-bold text-[#661DC9] dark:text-[#C8A7FF] tabular-nums">
                            Rp {availablePartnerBalance.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>

                      <div className="pt-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11.5px] font-bold text-slate-800 dark:text-slate-200">
                            Riwayat Penarikan Dana
                          </p>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {partnerWithdrawals.length} Transaksi
                          </span>
                        </div>

                        {partnerWithdrawals.length === 0 ? (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 py-2">
                            Belum ada riwayat penarikan. Gunakan tombol Tarik Saldo di atas untuk mencairkan dana ke rekening atau e-wallet.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-white/5 rounded-2xl border border-slate-100 dark:border-white/5 overflow-hidden">
                            {partnerWithdrawals.map(wd => (
                              <div
                                key={wd.id}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-[#14141F]"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                                    {wd.method} · {wd.accountNumber}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {wd.accountName} · {wd.date}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                                    Rp {wd.amount.toLocaleString('id-ID')}
                                  </p>
                                  <p
                                    className={`text-[10.5px] font-semibold capitalize ${
                                      wd.status === 'selesai'
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : wd.status === 'ditolak'
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    {wd.status}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {appMode === 'user' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface overflow-hidden">
                    <div className="relative h-28 yuku-hero-gradient">
                      {userProfile.coverImage && (
                        <SafeImage
                          src={userProfile.coverImage}
                          alt="Sampul profil"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                      <button
                        onClick={() => setShowEditProfileModal(true)}
                        aria-label="Ubah foto sampul"
                        className="absolute top-3 right-3 h-8 px-3 rounded-full bg-black/45 backdrop-blur-sm text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {userProfile.coverImage ? 'Sampul' : 'Tambah Sampul'}
                      </button>
                    </div>
                    <div className="px-4 pb-4 -mt-8 relative z-10 flex items-end gap-3">
                      <SafeImage
                        src={userProfile.avatar || USER_AVATAR_IMAGE}
                        alt={userProfile.name}
                        className="w-16 h-16 rounded-full object-cover object-top shrink-0 ring-4 ring-white dark:ring-[#14141F]"
                      />
                      <div className="min-w-0 flex-1 pt-9">
                        <h2 className="font-display text-[17px] font-bold text-slate-900 dark:text-white truncate">
                          {userProfile.name}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {userProfile.email}
                        </p>
                        <p className="text-xs font-semibold text-[#661DC9] dark:text-[#B98EFF] mt-0.5 tabular-nums truncate">
                          VIP · {yukuPoints.toLocaleString('id-ID')} Poin
                          {userProfile.city ? ` · ${userProfile.city}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => setShowEditProfileModal(true)}
                        aria-label="Edit profil"
                        className="h-9 px-3 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[#661DC9] dark:text-violet-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer mb-0.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </div>
                  </div>

                  <div className="yuku-hero-gradient text-white p-5 rounded-[24px] flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-[#661DC9]/25">
                    <div className="min-w-0">
                      <p className="text-xs text-white/85">Saldo YUKU Pay</p>
                      <p className="font-display text-[21px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                        Rp {walletBalance.toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => setShowWalletHistoryModal(true)}
                        className="h-10 px-3.5 rounded-full bg-white/18 text-xs font-semibold cursor-pointer ring-1 ring-white/25 whitespace-nowrap"
                      >
                        Mutasi
                      </button>
                      <button
                        onClick={() => setShowTopUpModal(true)}
                        className="h-10 px-4 rounded-full bg-white text-[#661DC9] text-xs font-bold cursor-pointer shadow-sm whitespace-nowrap"
                      >
                        Top Up
                      </button>
                    </div>
                  </div>

                  {/* Native iOS/Android Inset Grouped Menu */}
                  <div className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden text-[14px]">
                    <button
                      onClick={() => setShowReferralModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                          <Gift className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Referral · Bonus Rp 50rb</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </button>
                    <button
                      onClick={() => setShowKycModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Verifikasi Identitas (KYC)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {latestUserKyc && (
                          <span
                            className={`text-[11px] font-semibold whitespace-nowrap ${
                              latestUserKyc.status === 'approved'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : latestUserKyc.status === 'rejected'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {latestUserKyc.status === 'approved'
                              ? 'Terverifikasi'
                              : latestUserKyc.status === 'rejected'
                                ? 'Ditolak'
                                : 'Menunggu'}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </span>
                    </button>
                    <button
                      onClick={() => setShowBecomeTalentModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-[#661DC9] dark:text-violet-300 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-semibold min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-[#661DC9] dark:text-violet-300 flex items-center justify-center shrink-0">
                          <Briefcase className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Daftar Jadi Talent / Partner</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {pendingTalentCount > 0 && (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap tabular-nums">
                            {pendingTalentCount} Menunggu
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        const hasFavCompanion = companions.some(t => favorites.includes(t.id));
                        const hasFavPro = professionals.some(t => favorites.includes(t.id));
                        navigateToJelajah('Favorit', !hasFavCompanion && hasFavPro ? 'professional' : 'companion');
                      }}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                          <Heart className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Talent Favorit ({verifiedFavoritesCount})</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden text-[14px]">
                    <button
                      onClick={() => setShowFaqModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                          <HelpCircle className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">FAQ & Panduan</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </button>
                    <button
                      onClick={() => setShowCsModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <Headphones className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Live Chat CS YUKU</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </button>
                    <button
                      onClick={() => setShowBlockedModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                          <Ban className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Daftar Blokir</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {blockedTalents.length > 0 && (
                          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                            {blockedTalents.length}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </span>
                    </button>
                    <button
                      onClick={() => setShowTermsModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                          <FileText className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Syarat & Kebijakan Privasi</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await signOutFromSupabase();
                          setAuthName(userProfile.name);
                          setAuthEmail(userProfile.email);
                          setUserProfile(prev => ({ ...prev, isLoggedIn: false }));
                          setAdminSession(null);
                          setAppMode('user');
                          setShowNotifications(false);
                          showToast('Anda berhasil keluar dari akun.', 'info');
                        } catch (error) {
                          showToast(error instanceof Error ? error.message : 'Gagal keluar dari akun. Coba lagi.', 'error');
                        }
                      }}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-rose-600 dark:text-rose-400 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                          <LogOut className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Keluar Akun</span>
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
                    </button>
                    <button
                      onClick={() => setShowDeleteAccountModal(true)}
                      className="w-full px-4 min-h-[54px] flex items-center justify-between gap-2 text-rose-700 dark:text-rose-400 active:bg-rose-50/70 dark:active:bg-rose-500/10 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 font-medium min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                          <Trash2 className="w-[18px] h-[18px]" />
                        </span>
                        <span className="truncate">Hapus Akun</span>
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
                    </button>
                  </div>

                  {/* Ruang Kelola (subtle switch to Talent / Admin dashboards) */}
                  <div className="space-y-2 pt-2">
                    <p className="px-2 text-[11.5px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
                      Ruang Kelola
                    </p>
                    <div className="bg-white dark:bg-[#14141F] rounded-[24px] app-surface divide-y divide-slate-100 dark:divide-white/5 overflow-hidden text-[14px]">
                      <button
                        onClick={() => setAppMode('talent')}
                        className="w-full px-4 min-h-[52px] flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3 font-medium min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-[#661DC9] dark:text-violet-300 flex items-center justify-center shrink-0">
                            <Briefcase className="w-[16px] h-[16px]" />
                          </span>
                          <span className="truncate">Buka Dashboard Partner</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                      <button
                        onClick={() => setAppMode('merchant')}
                        className="w-full px-4 min-h-[52px] flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3 font-medium min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <Store className="w-[16px] h-[16px]" />
                          </span>
                          <span className="truncate">Buka Portal Merchant</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                      <button
                        onClick={() => {
                          void (async () => {
                            if (!supabase) {
                              showToast('Supabase belum dikonfigurasi. Panel admin dikunci.', 'error');
                              return;
                            }
                            const { data: { user }, error: userError } = await supabase.auth.getUser();
                            if (userError || !user) {
                              showToast('Silakan login terlebih dahulu.', 'error');
                              return;
                            }
                            const { data: roles, error: roleError } = await supabase
                              .from('user_roles')
                              .select('role')
                              .eq('user_id', user.id)
                              .eq('role', 'super_admin');
                            if (roleError) {
                              showToast('Gagal memverifikasi hak akses admin. Coba lagi.', 'error');
                              return;
                            }
                            if (!roles || roles.length === 0) {
                              setAdminSession(null);
                              setAppMode('user');
                              showToast('Akses ditolak. Akun ini tidak memiliki role Super Admin.', 'error');
                              return;
                            }
                            setAdminSession({
                              role: 'superadmin',
                              name: user.email || 'Super Admin',
                              permissions: 'all'
                            });
                            setAppMode('admin');
                            showToast('Hak akses Super Admin terverifikasi.');
                          })();
                        }}
                        className="w-full px-4 min-h-[52px] flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/5 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3 font-medium min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-[16px] h-[16px]" />
                          </span>
                          <span className="truncate">Panel Super Admin</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                    </div>
                  </div>

                  {/* Official Master Brand Footer */}
                  <div className="flex flex-col items-center gap-1.5 pt-3 pb-1 opacity-90">
                    <YukuBrand showTagline showIcon={false} className="justify-center" />
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* ================= CLEAN NATIVE BOTTOM TAB BAR ================= */}
        <nav
          className="shrink-0 bg-white/95 dark:bg-[#12121C]/95 backdrop-blur-xl border-t border-[#661DC9]/[0.07] dark:border-white/[0.08] px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-30"
          aria-label="Navigasi aplikasi"
        >
          <div className="grid grid-cols-5 items-center">
            {(
              [
                { id: 'beranda', label: 'Beranda', icon: Home },
                { id: 'jelajah', label: 'Jelajah', icon: Search },
                { id: 'komunitas', label: 'Komunitas', icon: Users },
                { id: 'pesanan', label: 'Pesanan', icon: ShoppingBag },
                { id: 'profil', label: 'Profil', icon: User }
              ] as { id: TabKey; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[]
            ).map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => switchTab(tab.id)}
                  className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 cursor-pointer ${
                    active
                      ? 'text-[#661DC9] dark:text-violet-300 font-bold'
                      : 'text-slate-400 dark:text-slate-500 font-medium'
                  }`}
                >
                  <span
                    className={`w-11 h-7 rounded-full flex items-center justify-center transition-colors ${
                      active ? 'bg-[#661DC9]/10 dark:bg-violet-500/20' : ''
                    }`}
                  >
                    <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.4 : 1.8} />
                  </span>
                  <span className="text-[10.5px] leading-none tracking-tight whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ================= IN-APP SHEETS & FULL-SCREEN VIEWS ================= */}

        {/* 1. TALENT DETAIL (Full-screen native view) */}
        {selectedTalent && (
          <div className="absolute inset-0 z-40 bg-[#F3EFFC] dark:bg-[#0B0B12] flex flex-col animate-sheet-up">
            <div className="flex-1 overflow-y-auto no-scrollbar app-scroll pb-4">
              <div className="relative h-80 shrink-0 bg-slate-200 dark:bg-slate-800">
                <SafeImage
                  src={selectedTalent.coverImage || selectedTalent.image}
                  alt={selectedTalent.name}
                  className={`w-full h-full object-cover ${selectedTalent.coverImage ? 'object-center' : 'object-top'}`}
                  fallbackLabel={selectedTalent.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-black/25" />
                <button
                  onClick={() => setSelectedTalent(null)}
                  aria-label="Kembali"
                  className="absolute top-[max(1rem,env(safe-area-inset-top))] left-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={e => toggleFavorite(selectedTalent.id, e)}
                  aria-label="Simpan favorit"
                  className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <Heart
                    className={`w-5 h-5 ${favorites.includes(selectedTalent.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                  />
                </button>
                <div className="absolute bottom-5 left-5 right-5 text-white flex items-end gap-3.5">
                  {selectedTalent.coverImage && (
                    <SafeImage
                      src={selectedTalent.image}
                      alt={selectedTalent.name}
                      className="w-16 h-16 rounded-full object-cover object-top ring-2 ring-white/80 shrink-0"
                      fallbackLabel={selectedTalent.name}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-white/85">
                      {selectedTalent.category === 'companion' ? 'Teman Berbayar' : 'Jasa Profesional'} · {selectedTalent.subCategory}
                      {selectedTalent.verifiedId ? ' · Terverifikasi KYC' : ''}
                    </p>
                    <h2 className="font-display text-[26px] font-bold leading-tight mt-1">{selectedTalent.name}</h2>
                    <p className="text-[13px] text-white/85 mt-0.5">
                      {selectedTalent.role} · {selectedTalent.location}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-4 -mt-3 relative z-10 space-y-3.5">
                <div className="bg-white dark:bg-[#14141F] app-surface rounded-[22px] grid grid-cols-3 py-4 text-center tabular-nums">
                  <div>
                    <p className="text-xs text-slate-400">Rating</p>
                    <p className="font-display text-[17px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1 mt-0.5">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      {selectedTalent.rating.toFixed(1)}
                    </p>
                  </div>
                  <div className="border-x border-slate-100 dark:border-white/5">
                    <p className="text-xs text-slate-400">Ulasan</p>
                    <p className="font-display text-[17px] font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedTalent.reviewsCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Selesai</p>
                    <p className="font-display text-[17px] font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedTalent.completedOrders}+
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#14141F] app-surface rounded-[22px] p-4 space-y-2">
                  <h3 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">Tentang</h3>
                  <p className="text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed">{selectedTalent.bio}</p>
                </div>

                <div className="bg-white dark:bg-[#14141F] app-surface rounded-[22px] p-4 space-y-2">
                  <h3 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">Keahlian & Minat</h3>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedTalent.skills.join(' · ')}
                  </p>
                </div>

                {selectedTalent.portfolio.length > 0 && (
                  <div className="bg-white dark:bg-[#14141F] app-surface rounded-[22px] p-4 space-y-3">
                    <h3 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">Galeri Momen</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {selectedTalent.portfolio.map((imgUrl, idx) => (
                        <div key={idx} className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <SafeImage src={imgUrl} alt={`Galeri ${selectedTalent.name}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white dark:bg-[#14141F] app-surface rounded-[22px] p-4 space-y-2">
                  <h3 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">Ulasan Klien</h3>
                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {selectedTalent.reviewsList.map((rev, idx) => (
                      <div key={idx} className="py-3 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">{rev.user}</span>
                          <span className="text-slate-400">{rev.date}</span>
                        </div>
                        <p className="text-[13px] text-slate-600 dark:text-slate-300">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() =>
                    setReportTarget({
                      type: 'talent',
                      id: selectedTalent.id,
                      label: selectedTalent.name
                    })
                  }
                  className="w-full bg-white dark:bg-[#14141F] app-surface rounded-[22px] px-4 h-12 flex items-center justify-between text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Flag className="w-4 h-4" />
                    Laporkan atau blokir profil ini
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>
              </div>
            </div>

            <div className="px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white/95 dark:bg-[#111118]/95 backdrop-blur-xl border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div>
                <p className="text-[11px] text-slate-400">Tarif Layanan</p>
                <p className="font-display text-[17px] font-bold text-slate-900 dark:text-white tabular-nums">
                  Rp {selectedTalent.rate.toLocaleString('id-ID')}
                  <span className="text-xs font-normal text-slate-400"> /{selectedTalent.rateUnit}</span>
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => openChatWith(selectedTalent)}
                  className="h-12 px-4 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-slate-900 dark:text-white text-[13px] font-semibold active:scale-95 transition-transform cursor-pointer"
                >
                  Chat
                </button>
                <button
                  onClick={() => {
                    setDiscountApplied(false);
                    if (selectedTalent.category === 'companion') {
                      const alreadyMatchesCity = activeMerchants.some(
                        m =>
                          m.id === bookingMerchantId &&
                          selectedTalent.location.toLowerCase().includes(m.city.toLowerCase())
                      );
                      if (!alreadyMatchesCity) {
                        const cityMerchant = activeMerchants.find(m =>
                          selectedTalent.location.toLowerCase().includes(m.city.toLowerCase())
                        );
                        setBookingMerchantId(cityMerchant?.id || activeMerchants[0]?.id || 'custom');
                      }
                    }
                    setShowBookingModal(true);
                  }}
                  className="h-12 px-5 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[13px] font-bold shadow-md shadow-[#661DC9]/25 active:scale-95 transition-transform cursor-pointer"
                >
                  Pesan Sekarang
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. BOOKING BOTTOM SHEET */}
        {showBookingModal && selectedTalent && (
          <div
            className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => {
              setShowBookingModal(false);
              setDiscountApplied(false);
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Konfirmasi Pemesanan</h3>
                <button
                  onClick={() => {
                    setShowBookingModal(false);
                    setDiscountApplied(false);
                  }}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <SafeImage
                  src={selectedTalent.image}
                  alt={selectedTalent.name}
                  className="w-12 h-12 rounded-2xl object-cover object-top shrink-0"
                />
                <div>
                  <h4 className="font-display text-[15px] font-bold text-slate-900 dark:text-white">{selectedTalent.name}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedTalent.role}</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  {selectedTalent.category === 'professional'
                    ? 'Dilindungi YUKU Escrow. Dana ditahan aman hingga hasil proyek dikirim dan Anda setujui.'
                    : 'Dilindungi YUKU Escrow. Dana ditahan aman hingga sesi Anda selesai.'}
                </p>
              </div>

              {selectedTalent.category === 'companion' && (
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 px-1">
                  Layanan Teman Aktivitas hanya untuk kegiatan publik yang aman, positif, dan saling menghormati.
                </p>
              )}

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Tanggal</label>
                    <input
                      type="date"
                      min={getTodayIsoDate()}
                      value={bookingDate}
                      onChange={e => setBookingDate(e.target.value)}
                      className="w-full min-w-0 max-w-full block h-11 px-2.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                    />
                  </div>
                  {selectedTalent.rateUnit === 'jam' && (
                    <div className="min-w-0">
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Durasi</label>
                      <div className="relative">
                        <select
                          value={bookingHours}
                          onChange={e => setBookingHours(Number(e.target.value))}
                          className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3 pr-8 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
                        >
                          {[1, 2, 3, 4, 6].map(hr => (
                            <option key={hr} value={hr}>
                              {hr} Jam
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Pilih Waktu</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['10:00 WIB', '14:00 WIB', '16:30 WIB', '19:00 WIB'].map(slot => (
                      <button
                        key={slot}
                        onClick={() => setBookingTimeSlot(slot)}
                        className={`h-10 rounded-full font-semibold cursor-pointer transition-colors ${
                          bookingTimeSlot === slot
                            ? 'bg-[#661DC9] text-white'
                            : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {slot.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    {selectedTalent.category === 'professional'
                      ? 'Brief / Kebutuhan Proyek (Opsional)'
                      : 'Keperluan / Agenda (Opsional)'}
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(selectedTalent.category === 'companion'
                      ? ['Teman Kondangan', 'Ngemal Santai', 'Cafe / Kopi', 'Nonton Bioskop']
                      : ['Landing Page Usaha', 'Desain Logo & Kemasan', 'Kampanye Iklan & Konten', 'Konsultasi & Audit']
                    ).map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBookingNote(preset)}
                        className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                          bookingNote === preset
                            ? 'bg-[#661DC9] text-white'
                            : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    maxLength={80}
                    value={bookingNote}
                    onChange={e => setBookingNote(e.target.value)}
                    placeholder={
                      selectedTalent.category === 'companion'
                        ? 'Mis. Teman kondangan di Balai Kartini / Ngemal di GI'
                        : 'Mis. Desain landing page & katalog usaha'
                    }
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                  />
                </div>

                {selectedTalent.category === 'companion' && (
                  <div className="space-y-2">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                      Lokasi Pertemuan (Wisata, Kafe & Mitra YUKU)
                    </label>
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                      {[
                        ...activeMerchants.filter(m =>
                          selectedTalent.location.toLowerCase().includes(m.city.toLowerCase())
                        ),
                        ...activeMerchants.filter(
                          m => !selectedTalent.location.toLowerCase().includes(m.city.toLowerCase())
                        )
                      ].map(mrc => (
                        <button
                          key={mrc.id}
                          type="button"
                          onClick={() => setBookingMerchantId(mrc.id)}
                          className={`h-8 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            bookingMerchantId === mrc.id
                              ? 'bg-[#661DC9] text-white'
                              : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {mrc.name} · {mrc.city}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setBookingMerchantId('custom')}
                        className={`h-8 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          bookingMerchantId === 'custom'
                            ? 'bg-[#210E42] dark:bg-white text-white dark:text-[#210E42]'
                            : 'bg-[#F3EFFC] dark:bg-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Wisata / Lokasi Publik Lain
                      </button>
                    </div>
                    {bookingMerchantId === 'custom' ? (
                      <input
                        type="text"
                        maxLength={80}
                        value={bookingCustomLocation}
                        onChange={e => setBookingCustomLocation(e.target.value)}
                        placeholder={`Mis. tempat wisata, taman, mal, atau area publik di ${selectedTalent.location}...`}
                        className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                      />
                    ) : (
                      (() => {
                        const picked = activeMerchants.find(m => m.id === bookingMerchantId);
                        if (!picked) return null;
                        return (
                          <div className="p-3 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] space-y-1">
                            <p className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                              <Store className="w-3.5 h-3.5 text-[#661DC9] dark:text-[#B98EFF] shrink-0" />
                              {picked.name} ({picked.category})
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">{picked.address}</p>
                            {picked.promoBenefit && (
                              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Benefit: {picked.promoBenefit}
                              </p>
                            )}
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kode Voucher</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={e => {
                        const next = e.target.value;
                        setVoucherCode(next);
                        const stillValid = promoVouchers.some(
                          v => v.active && v.code.trim().toUpperCase() === next.trim().toUpperCase()
                        );
                        if (discountApplied && !stillValid) {
                          setDiscountApplied(false);
                        }
                      }}
                      placeholder={featuredPromo ? featuredPromo.code : 'Kode promo'}
                      className="flex-1 min-w-0 h-11 px-4 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                    />
                    <button
                      onClick={() => {
                        const found = promoVouchers.find(
                          v => v.active && v.code.trim().toUpperCase() === voucherCode.trim().toUpperCase()
                        );
                        if (found) {
                          setDiscountApplied(true);
                          showToast(`Voucher ${found.code} aktif. Diskon ${found.discountPercent}% diterapkan.`);
                        } else {
                          setDiscountApplied(false);
                          showToast(
                            featuredPromo
                              ? `Kode voucher tidak ditemukan atau nonaktif. Coba ${featuredPromo.code}.`
                              : 'Kode voucher tidak ditemukan atau sedang nonaktif.',
                            'error'
                          );
                        }
                      }}
                      className="px-5 h-11 rounded-full bg-[#210E42] dark:bg-white text-white dark:text-[#210E42] font-semibold cursor-pointer shrink-0"
                    >
                      Pakai
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Tarif ({selectedTalent.rateUnit === 'jam' ? `${bookingHours} jam` : '1 proyek'})</span>
                  <span>Rp {bookingBasePrice.toLocaleString('id-ID')}</span>
                </div>
                {appliedVoucher && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Diskon {appliedVoucher.code} ({appliedVoucher.discountPercent}%)</span>
                    <span>- Rp {bookingDiscount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Biaya Layanan Escrow</span>
                  <span>Rp 5.000</span>
                </div>
                <div className="flex justify-between font-bold text-[15px] pt-2.5 border-t border-slate-200 dark:border-white/10 text-slate-900 dark:text-white">
                  <span>Total Bayar</span>
                  <span>Rp {bookingTotal.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bookingConsent}
                  onChange={e => setBookingConsent(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#661DC9] shrink-0"
                />
                <span>
                  Saya berusia <strong>18+</strong>, setuju bertemu di area publik aman, dan memahami aturan refund (100% H-1+ / 80% mendadak).
                </span>
              </label>

              <button
                onClick={handleConfirmBooking}
                className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold active:scale-[0.98] transition-transform cursor-pointer"
              >
                Bayar Aman via YUKU Pay
              </button>
            </div>
          </div>
        )}

        {/* 3. CHAT (Full-screen in-app messaging) */}
        {showChatModal && chatTarget && (
          <div className="absolute inset-0 z-50 bg-[#F3EFFC] dark:bg-[#0B0B12] flex flex-col animate-sheet-up">
            <div className="min-h-[60px] pt-[env(safe-area-inset-top)] px-3 bg-white/95 dark:bg-[#14141F]/95 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.08] flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowChatModal(false)}
                aria-label="Kembali"
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <SafeImage
                src={chatTarget.image}
                alt={chatTarget.name}
                className="w-9 h-9 rounded-full object-cover object-top shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-display text-[14px] font-bold text-slate-900 dark:text-white truncate">{chatTarget.name}</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {chatTarget.isOnline ? 'Tersedia sekarang' : 'Sedang offline'}
                </p>
              </div>
            </div>

            <div ref={chatScrollRef} className="flex-1 p-4 overflow-y-auto no-scrollbar space-y-3 text-[13.5px]">
              {activeChatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-[20px] ${
                      msg.sender === 'user'
                        ? 'bg-[#661DC9] text-white rounded-br-md'
                        : 'bg-white dark:bg-[#1B1B29] text-slate-800 dark:text-slate-100 rounded-bl-md app-surface'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span className={`block text-[10px] mt-1 ${msg.sender === 'user' ? 'text-violet-200' : 'text-slate-400'}`}>
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-[#14141F] border-t border-black/[0.05] dark:border-white/[0.08] flex gap-2 shrink-0">
              <input
                type="text"
                value={inputMessage}
                onChange={e => setInputMessage(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleSendChat();
                }}
                placeholder="Tulis pesan..."
                className="flex-1 min-w-0 h-11 px-4 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
              <button
                onClick={handleSendChat}
                aria-label="Kirim pesan"
                className="w-11 h-11 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 4. VIDEO CALL (Full-screen in-app call) */}
        {showVideoModal && (
          <div className="absolute inset-0 z-50 bg-gradient-to-b from-[#210E42] via-[#140B29] to-[#0B0B12] text-white flex flex-col justify-between px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] animate-sheet-up">
            <div className="flex items-center justify-between pt-2">
              <div>
                <h3 className="font-display text-[18px] font-bold">{videoTargetName}</h3>
                <p className="text-xs text-white/75 mt-0.5 tabular-nums">
                  Sesi Video Meeting · {formatDuration(callSeconds)}
                </p>
              </div>
              <button
                onClick={() => setShowVideoModal(false)}
                aria-label="Tutup panggilan"
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              <div className="w-24 h-24 rounded-full bg-[#661DC9]/30 ring-4 ring-violet-500/25 flex items-center justify-center">
                {camOff ? <VideoOff className="w-10 h-10 text-slate-400" /> : <Video className="w-10 h-10 text-violet-300" />}
              </div>
              <p className="text-sm text-slate-300">
                {camOff ? 'Kamera dimatikan' : `Terhubung dengan ${videoTargetName}`}
              </p>
            </div>

            <div className="flex items-center justify-center gap-4 pb-6">
              <button
                onClick={() => setMicMuted(!micMuted)}
                className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  micMuted ? 'bg-rose-600' : 'bg-white/15 hover:bg-white/25'
                }`}
                aria-label="Toggle mikrofon"
              >
                {micMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>
              <button
                onClick={() => setCamOff(!camOff)}
                className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  camOff ? 'bg-rose-600' : 'bg-white/15 hover:bg-white/25'
                }`}
                aria-label="Toggle kamera"
              >
                {camOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
              <button
                onClick={() => {
                  setShowVideoModal(false);
                  showToast('Panggilan video berakhir.', 'info');
                }}
                className="h-14 px-6 rounded-full bg-rose-600 hover:bg-rose-700 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
              >
                <PhoneOff className="w-5 h-5" /> Akhiri
              </button>
            </div>
          </div>
        )}

        {/* 5. GPS CHECK-IN / CHECK-OUT & TITIK TEMU SHEET */}
        {showMapModal && (() => {
          const osm = resolveOsmLocation(
            mapTargetOrder?.checkInCoords || mapTargetOrder?.checkOutCoords,
            mapTargetLocation
          );
          return (
            <div
              className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
              onClick={() => setShowMapModal(false)}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
              >
                <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">GPS & Titik Temu</h3>
                  <button
                    onClick={() => setShowMapModal(false)}
                    aria-label="Tutup"
                    className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-[22px] overflow-hidden bg-[#F3EFFC] dark:bg-[#0B0B12] border border-slate-200/70 dark:border-white/10">
                  <div className="relative h-48 w-full bg-slate-200 dark:bg-slate-800">
                    <iframe
                      title={`Peta ${mapTargetLocation}`}
                      src={osm.embedUrl}
                      loading="lazy"
                      className="w-full h-full border-0"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold backdrop-blur-sm ${
                        osm.isLive
                          ? 'bg-emerald-600/90 text-white'
                          : 'bg-slate-900/75 text-white'
                      }`}
                    >
                      {osm.isLive ? 'Titik GPS Aktif' : 'Perkiraan Area Kota'}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#661DC9] dark:text-violet-300 shrink-0" />
                          <span className="truncate">{mapTargetLocation}</span>
                        </p>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Pastikan bertemu di area publik yang aman dan terang.
                        </p>
                      </div>
                      <a
                        href={osm.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-3 rounded-full bg-white dark:bg-white/10 text-[#661DC9] dark:text-violet-200 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 shadow-sm"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Peta
                      </a>
                    </div>
                    {mapTargetOrder && (mapTargetOrder.checkInAt || mapTargetOrder.checkOutAt) && (
                      <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-white/10 text-[11px] space-y-1 text-left tabular-nums">
                        {mapTargetOrder.checkInAt && (
                          <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Check-in: {mapTargetOrder.checkInAt}
                            {mapTargetOrder.checkInCoords ? ` · ${mapTargetOrder.checkInCoords}` : ''}
                          </p>
                        )}
                        {mapTargetOrder.checkOutAt && (
                          <p className="text-sky-700 dark:text-sky-400 font-semibold">
                            Check-out: {mapTargetOrder.checkOutAt}
                            {mapTargetOrder.checkOutCoords ? ` · ${mapTargetOrder.checkOutCoords}` : ''}
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 pt-1">
                      Peta didukung oleh © OpenStreetMap contributors
                    </p>
                  </div>
                </div>

                {mapTargetOrder && mapTargetOrder.status === 'active' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      disabled={gpsLoading}
                      onClick={() => handleOrderCheckIn(mapTargetOrder.id)}
                      className="h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <LocateFixed className="w-4 h-4" />
                      {mapTargetOrder.checkInAt ? 'Update Check-in' : 'Check-in GPS'}
                    </button>
                    <button
                      disabled={gpsLoading}
                      onClick={() => handleOrderCheckOut(mapTargetOrder.id)}
                      className="h-11 rounded-2xl bg-[#210E42] dark:bg-white text-white dark:text-[#210E42] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <LocateFixed className="w-4 h-4" />
                      {mapTargetOrder.checkOutAt ? 'Update Check-out' : 'Check-out GPS'}
                    </button>
                  </div>
                )}

                <div className="flex gap-2.5">
                  <button
                    onClick={() => {
                      const extra = mapTargetOrder?.checkInCoords ? ` (GPS: ${mapTargetOrder.checkInCoords})` : '';
                      copyText(`${mapTargetLocation}${extra} — ${osm.externalUrl}`, 'Lokasi & tautan peta');
                    }}
                    className="flex-1 h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[13.5px] font-bold cursor-pointer"
                  >
                    Salin Lokasi & GPS
                  </button>
                  {mapTargetOrder && (
                    <button
                      onClick={() => {
                        setShowMapModal(false);
                        setSosOrder(mapTargetOrder);
                      }}
                      className="px-5 h-12 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[13.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      SOS
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* 6. CS LIVE CHAT (Full-screen in-app support) */}
        {showCsModal && (
          <div className="absolute inset-0 z-50 bg-[#F3EFFC] dark:bg-[#0B0B12] flex flex-col animate-sheet-up">
            <div className="min-h-[60px] pt-[env(safe-area-inset-top)] px-3 bg-white/95 dark:bg-[#14141F]/95 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.08] flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowCsModal(false)}
                aria-label="Kembali"
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-500/20 text-[#661DC9] dark:text-violet-300 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-display text-[14px] font-bold text-slate-900 dark:text-white truncate">Customer Support YUKU</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Layanan 24 jam</p>
              </div>
            </div>
            <div ref={csScrollRef} className="flex-1 p-4 overflow-y-auto no-scrollbar space-y-3 text-[13.5px]">
              {csMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-[20px] ${
                      msg.sender === 'user'
                        ? 'bg-[#661DC9] text-white rounded-br-md'
                        : 'bg-white dark:bg-[#1B1B29] text-slate-800 dark:text-slate-100 rounded-bl-md app-surface'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span className={`block text-[10px] mt-1 ${msg.sender === 'user' ? 'text-violet-200' : 'text-slate-400'}`}>
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-[#14141F] border-t border-black/[0.05] dark:border-white/[0.08] flex gap-2 shrink-0">
              <input
                type="text"
                value={csInput}
                onChange={e => setCsInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleSendCs();
                }}
                placeholder="Tulis kendala Anda..."
                className="flex-1 min-w-0 h-11 px-4 rounded-full bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
              />
              <button
                onClick={handleSendCs}
                aria-label="Kirim pesan CS"
                className="w-11 h-11 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 7. WALLET HISTORY BOTTOM SHEET */}
        {showWalletHistoryModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowWalletHistoryModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3 max-h-[88dvh] flex flex-col animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto shrink-0" />
              <div className="flex items-center justify-between shrink-0">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Riwayat YUKU Pay</h3>
                <button
                  onClick={() => setShowWalletHistoryModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-y-auto no-scrollbar divide-y divide-slate-100 dark:divide-white/5">
                {walletHistory.map(tx => (
                  <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3 text-[13px]">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{tx.title}</p>
                      <p className="text-xs text-slate-400">{tx.date}</p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        tx.amount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {tx.amount > 0
                        ? `+ Rp ${tx.amount.toLocaleString('id-ID')}`
                        : `- Rp ${Math.abs(tx.amount).toLocaleString('id-ID')}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 8. FAQ BOTTOM SHEET */}
        {showFaqModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowFaqModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3 max-h-[88dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">FAQ & Panduan</h3>
                <button
                  onClick={() => setShowFaqModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-white/5 text-[13px]">
                <div className="py-3.5 space-y-1">
                  <h4 className="font-semibold text-slate-900 dark:text-white">
                    Apa beda Teman Berbayar dan Jasa Profesional?
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Teman Berbayar berfokus pada pendampingan sosial dan hiburan seperti olahraga, kuliner, dan traveling (tarif per jam). Jasa Profesional berfokus pada keahlian teknis untuk penyelesaian proyek seperti desain dan web development (tarif per proyek).
                  </p>
                </div>
                <div className="py-3.5 space-y-1">
                  <h4 className="font-semibold text-slate-900 dark:text-white">Bagaimana perlindungan Escrow bekerja?</h4>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Dana Anda disimpan sementara oleh YUKU saat pemesanan dan baru diteruskan kepada talent setelah Anda menekan tombol Selesaikan Sesi.
                  </p>
                </div>
                <div className="py-3.5 space-y-1">
                  <h4 className="font-semibold text-slate-900 dark:text-white">Apakah semua talent terverifikasi?</h4>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ya, setiap talent wajib melalui pemeriksaan identitas (KYC) oleh tim admin sebelum tampil dengan tanda Terverifikasi.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 9. REFERRAL BOTTOM SHEET */}
        {showReferralModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowReferralModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 text-center max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Ajak Teman</h3>
                <button
                  onClick={() => setShowReferralModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Dapatkan bonus saldo <strong className="text-slate-900 dark:text-white">Rp 50.000</strong> setiap teman Anda menyelesaikan pemesanan pertama menggunakan kode ini.
              </p>
              <div className="py-3.5 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] font-mono text-[15px] font-bold tracking-wider text-[#661DC9] dark:text-[#B98EFF]">
                {getReferralCode(userProfile.name)}
              </div>
              <button
                onClick={() => {
                  copyText(getReferralCode(userProfile.name), 'Kode referral');
                  setShowReferralModal(false);
                }}
                className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer"
              >
                Salin Kode Referral
              </button>
            </div>
          </div>
        )}

        {/* 10. KYC BOTTOM SHEET */}
        {showKycModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowKycModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Verifikasi Identitas (KYC)</h3>
                <button
                  onClick={() => setShowKycModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {latestUserKyc && (
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
                    latestUserKyc.status === 'approved'
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : latestUserKyc.status === 'rejected'
                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {latestUserKyc.status === 'approved'
                    ? 'Identitas Anda sudah terverifikasi oleh Admin.'
                    : latestUserKyc.status === 'rejected'
                      ? 'Pengajuan sebelumnya ditolak. Periksa kembali NIK lalu kirim ulang.'
                      : `Pengajuan Anda (${latestUserKyc.city}) sedang menunggu verifikasi Admin.`}
                </div>
              )}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nomor Induk Kependudukan</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={kycNik}
                    onChange={e => setKycNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="3271xxxxxxxxxxxx"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kota Domisili</label>
                  <input
                    type="text"
                    value={kycCity}
                    onChange={e => setKycCity(e.target.value)}
                    placeholder="Contoh: Jakarta Selatan"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">Foto KTP (Opsional)</label>
                    {kycKtpPhoto ? (
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <SafeImage src={kycKtpPhoto} alt="Preview KTP" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setKycKtpPhoto('')}
                          aria-label="Hapus foto KTP"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="h-20 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/70 dark:bg-[#0B0B12] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        Unggah KTP
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handlePickUpload(e, setKycKtpPhoto, 720)}
                        />
                      </label>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">Selfie KTP (Opsional)</label>
                    {kycSelfiePhoto ? (
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <SafeImage src={kycSelfiePhoto} alt="Preview Selfie" className="w-full h-full object-cover object-top" />
                        <button
                          type="button"
                          onClick={() => setKycSelfiePhoto('')}
                          aria-label="Hapus foto selfie"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="h-20 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/70 dark:bg-[#0B0B12] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                        <Camera className="w-4 h-4" />
                        Unggah Selfie
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handlePickUpload(e, setKycSelfiePhoto, 640)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
              <button
                disabled={latestUserKyc?.status === 'pending'}
                onClick={() => {
                  const hasPending = kycQueue.some(
                    k =>
                      !k.talentId &&
                      k.role === 'Pengguna VIP' &&
                      k.name.trim().toLowerCase() === userProfile.name.trim().toLowerCase() &&
                      k.status === 'pending'
                  );
                  if (hasPending) {
                    showToast('Pengajuan KYC Anda masih menunggu verifikasi Admin.', 'info');
                    return;
                  }
                  const cleanNik = kycNik.replace(/\D/g, '');
                  if (cleanNik.length !== 16) {
                    showToast('Masukkan NIK 16 digit angka yang valid.', 'error');
                    return;
                  }
                  if (!kycCity.trim()) {
                    showToast('Masukkan kota domisili yang valid.', 'error');
                    return;
                  }
                  setKycQueue(prev => [
                    {
                      id: makeId('KYC'),
                      name: userProfile.name,
                      role: 'Pengguna VIP',
                      nik: cleanNik,
                      city: kycCity.trim(),
                      submittedAt: 'Hari Ini',
                      status: 'pending',
                      ktpPhoto: kycKtpPhoto || undefined,
                      selfiePhoto: kycSelfiePhoto || undefined
                    },
                    ...prev
                  ]);
                  setKycNik('');
                  setKycKtpPhoto('');
                  setKycSelfiePhoto('');
                  setShowKycModal(false);
                  showToast('Pengajuan KYC dikirim ke antrean verifikasi Admin.');
                }}
                className={`w-full h-12 rounded-full text-white text-[14px] font-bold transition-opacity ${
                  latestUserKyc?.status === 'pending'
                    ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-75'
                    : 'bg-[#661DC9] hover:bg-[#5213B0] cursor-pointer'
                }`}
              >
                {latestUserKyc?.status === 'pending' ? 'Menunggu Verifikasi Admin' : 'Kirim Pengajuan Verifikasi'}
              </button>
            </div>
          </div>
        )}

        {/* 11. CANCEL ORDER BOTTOM SHEET */}
        {showCancelModal && cancelOrderTarget && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowCancelModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Batalkan Pesanan</h3>
                <button
                  onClick={() => setShowCancelModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {(() => {
                const summary = getRefundSummary(cancelOrderTarget);
                return (
                  <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-3.5 text-xs space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Estimasi Refund: <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">Rp {summary.amount.toLocaleString('id-ID')} ({summary.percent}%)</span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">{summary.reasonLabel}</p>
                    {summary.penalty > 0 && (
                      <p className="text-amber-700 dark:text-amber-400 tabular-nums">
                        Potongan kompensasi jadwal: Rp {summary.penalty.toLocaleString('id-ID')}
                      </p>
                    )}
                  </div>
                );
              })()}
              <textarea
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="Tuliskan alasan pembatalan..."
                rows={3}
                className="w-full p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
              />
              <div className="flex gap-2.5">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 h-12 rounded-full bg-[#F3EFFC] dark:bg-white/10 text-[13px] font-semibold cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  onClick={handleConfirmCancel}
                  className="flex-1 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-bold cursor-pointer"
                >
                  Konfirmasi Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 12. REVIEW BOTTOM SHEET */}
        {showReviewModal && reviewOrder && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowReviewModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Ulasan & Penyelesaian</h3>
                <button
                  onClick={() => setShowReviewModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 text-center">
                Bagaimana pengalaman Anda bersama <strong className="text-slate-900 dark:text-white">{reviewOrder.talentName}</strong>?
              </p>
              <div className="flex justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setReviewRating(star)}
                    aria-label={`Beri ${star} bintang`}
                    className="p-1.5 active:scale-90 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-9 h-9 transition-colors ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={reviewText}
                onChange={e => setReviewText(e.target.value)}
                placeholder="Bagikan kesan singkat Anda..."
                rows={3}
                className="w-full p-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 resize-none"
              />
              <button
                onClick={handleSubmitReview}
                className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer"
              >
                Kirim Ulasan & Cairkan Escrow
              </button>
            </div>
          </div>
        )}

        {/* 13. TOP UP BOTTOM SHEET (Manual Rekening / QRIS Perusahaan) */}
        <TopUpSheet
          open={showTopUpModal}
          onClose={() => setShowTopUpModal(false)}
          accounts={companyAccounts}
          history={topUpRequests}
          initialAmount={topUpAmount}
          onCopy={(text, label) => copyText(text, label)}
          onError={msg => showToast(msg, 'error')}
          onSubmitRequest={({ amount, uniqueCode, totalTransfer, account, proofPhoto, senderNote }) => {
            const newReq: TopUpRequest = {
              id: makeId('TOP'),
              userName: userProfile.name || 'Pengguna YUKU',
              userEmail: userProfile.email || '',
              amount,
              uniqueCode,
              totalTransfer,
              methodLabel: account.label,
              accountSnapshot: `${account.label} · ${account.accountNumber} a.n. ${account.accountName}`,
              proofPhoto,
              senderNote: senderNote || undefined,
              status: 'pending',
              createdAt: `${formatIndoDate(getTodayIsoDate())}, ${getNowClock()}`
            };
            setTopUpAmount(amount);
            setTopUpRequests(prev => [newReq, ...prev]);
            setShowTopUpModal(false);
            pushNotification(
              'Pengajuan Top Up Dikirim',
              `${newReq.id} sebesar Rp ${amount.toLocaleString('id-ID')} via ${account.label} menunggu verifikasi Admin.`
            );
            showToast('Bukti transfer dikirim! Saldo masuk setelah diverifikasi Admin.');
          }}
        />

        {/* 14. BECOME TALENT BOTTOM SHEET */}
        {showBecomeTalentModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
            onClick={() => setShowBecomeTalentModal(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-white dark:bg-[#14141F] rounded-t-[28px] px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto no-scrollbar animate-sheet-up"
            >
              <span className="block w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">Daftar Jadi Talent YUKU</h3>
                <button
                  onClick={() => setShowBecomeTalentModal(false)}
                  aria-label="Tutup"
                  className="w-9 h-9 rounded-full bg-[#F3EFFC] dark:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Nama Lengkap</label>
                  <input
                    type="text"
                    value={newTalentName}
                    onChange={e => setNewTalentName(e.target.value)}
                    placeholder="Contoh: Bima Pratama"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Jenis Layanan</label>
                  <div className="relative">
                    <select
                      value={newTalentCategory}
                      onChange={e => {
                        const next = e.target.value as 'companion' | 'professional';
                        setNewTalentCategory(next);
                        setNewTalentSubCategory(
                          next === 'companion'
                            ? companionCategoryNames[0] || 'Kondangan'
                            : proCategoryNames[0] || 'Web Developer'
                        );
                      }}
                      className="w-full appearance-none h-11 pl-4 pr-10 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
                    >
                      <option value="companion">Teman Berbayar (Per Jam)</option>
                      <option value="professional">Jasa Profesional (Per Proyek)</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kelompok / Sub-Kategori</label>
                  <div className="relative">
                    <select
                      value={
                        (newTalentCategory === 'companion' ? companionCategoryNames : proCategoryNames).includes(
                          newTalentSubCategory
                        )
                          ? newTalentSubCategory
                          : (newTalentCategory === 'companion' ? companionCategoryNames[0] : proCategoryNames[0]) || ''
                      }
                      onChange={e => setNewTalentSubCategory(e.target.value)}
                      className="w-full appearance-none h-11 pl-4 pr-10 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer"
                    >
                      {(newTalentCategory === 'companion' ? companionCategoryNames : proCategoryNames).map(sub => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Peran / Keahlian Utama</label>
                  <input
                    type="text"
                    value={newTalentRole}
                    onChange={e => setNewTalentRole(e.target.value)}
                    placeholder="Contoh: Teman Jogging atau Desainer Grafis"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">NIK (Verifikasi KTP · 16 Digit)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={newTalentNik}
                    onChange={e => setNewTalentNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="3271xxxxxxxxxxxx"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Kota</label>
                    <div className="relative">
                      <select
                        value={newTalentCity}
                        onChange={e => setNewTalentCity(e.target.value)}
                        className="w-full min-w-0 max-w-full appearance-none block h-11 pl-3.5 pr-9 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 cursor-pointer truncate"
                      >
                        {CITIES.filter(c => c !== 'Semua Kota').map(city => (
                          <option key={city} value={city}>
                            {city}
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
                      value={newTalentRate}
                      onChange={e => setNewTalentRate(e.target.value)}
                      className="w-full min-w-0 max-w-full block h-11 px-3.5 rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] text-[16px] sm:text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#661DC9]/50 tabular-nums"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block">Foto Sampul (Opsional)</label>
                  {newTalentCoverPhoto ? (
                    <div className="relative h-24 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <SafeImage src={newTalentCoverPhoto} alt="Preview Sampul" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewTalentCoverPhoto('')}
                        aria-label="Hapus foto sampul"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="h-16 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/70 dark:bg-[#0B0B12] flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                      <Camera className="w-4 h-4" />
                      Unggah Foto Sampul Profil
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => handlePickUpload(e, setNewTalentCoverPhoto, 960)}
                      />
                    </label>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">Foto Profil (Opsional)</label>
                    {newTalentPhoto ? (
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <SafeImage src={newTalentPhoto} alt="Preview Profil" className="w-full h-full object-cover object-top" />
                        <button
                          type="button"
                          onClick={() => setNewTalentPhoto('')}
                          aria-label="Hapus foto profil"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="h-20 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/70 dark:bg-[#0B0B12] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                        <Camera className="w-4 h-4" />
                        Unggah Foto
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handlePickUpload(e, setNewTalentPhoto, 640)}
                        />
                      </label>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">Portofolio (Opsional)</label>
                    {newTalentPortfolioPhoto ? (
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <SafeImage src={newTalentPortfolioPhoto} alt="Preview Portofolio" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setNewTalentPortfolioPhoto('')}
                          aria-label="Hapus portofolio"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="h-20 rounded-2xl border border-dashed border-[#661DC9]/35 bg-[#F3EFFC]/70 dark:bg-[#0B0B12] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#661DC9] dark:text-violet-300 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        Unggah Karya
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handlePickUpload(e, setNewTalentPortfolioPhoto, 720)}
                        />
                      </label>
                    )}
                  </div>
                </div>
                <label className="flex items-start gap-2.5 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={talentConsent}
                    onChange={e => setTalentConsent(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#661DC9] shrink-0"
                  />
                  <span>
                    Saya berusia <strong>18+</strong> dan berkomitmen memberikan layanan sosial-positif / profesional sesuai aturan YUKU (komisi platform {commissionRate}%).
                  </span>
                </label>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Profil Anda akan otomatis tayang di Beranda dan Jelajah setelah disetujui Admin melalui antrean verifikasi.
                </p>
              </div>
              <button
                onClick={() => {
                  if (!talentConsent) {
                    showToast('Centang pernyataan usia 18+ dan etika layanan terlebih dahulu.', 'error');
                    return;
                  }
                  handleSubmitNewTalent();
                }}
                className="w-full h-12 rounded-full bg-[#661DC9] hover:bg-[#5213B0] text-white text-[14px] font-bold cursor-pointer"
              >
                Kirim untuk Verifikasi
              </button>
            </div>
          </div>
        )}

        {/* 15–20. EXTRA MANAGEMENT & SAFETY SHEETS */}
        <EditProfileSheet
          open={showEditProfileModal}
          onClose={() => setShowEditProfileModal(false)}
          profile={userProfile}
          cities={CITIES}
          onError={msg => showToast(msg, 'error')}
          onSave={async next => {
            if (!supabase) {
              showToast('Koneksi server belum tersedia. Profil tidak disimpan.', 'error');
              return;
            }
            const { data: authData, error: authError } = await supabase.auth.getUser();
            if (authError || !authData.user) {
              showToast('Sesi login tidak valid. Silakan masuk kembali.', 'error');
              return;
            }
            const { data: savedProfile, error: saveError } = await supabase
              .from('profiles')
              .update({
                full_name: next.name.trim(),
                phone: next.phone || null,
                city: next.city || null,
                avatar_url: next.avatar || null
              })
              .eq('id', authData.user.id)
              .select('id')
              .maybeSingle();
            if (saveError || !savedProfile) {
              showToast(
                'Gagal menyimpan profil ke server: ' + (saveError?.message || 'baris profil tidak ditemukan'),
                'error'
              );
              return;
            }
            setUserProfile(prev => ({
              ...prev,
              name: next.name,
              email: authData.user.email || prev.email,
              phone: next.phone,
              city: next.city,
              avatar: next.avatar,
              coverImage: next.coverImage,
              emergencyContact: next.emergencyContact
            }));
            setAuthName(next.name);
            setAuthEmail(authData.user.email || authEmail);
            if (next.city) setKycCity(next.city);
            setShowEditProfileModal(false);
            showToast('Profil utama berhasil disimpan ke Supabase. Kontak darurat dan cover masih tersimpan lokal.');
          }}
        />
        <PartnerWithdrawSheet
          open={showWithdrawModal}
          onClose={() => setShowWithdrawModal(false)}
          availableBalance={availablePartnerBalance}
          defaultAccountName={userProfile.name}
          history={partnerWithdrawals}
          onError={msg => showToast(msg, 'error')}
          onSubmit={payload => {
            const entry: PartnerWithdrawal = {
              id: makeId('WD'),
              method: payload.method,
              accountNumber: payload.accountNumber,
              accountName: payload.accountName,
              amount: payload.amount,
              date: 'Hari Ini',
              status: 'diproses'
            };
            setPartnerWithdrawals(prev => [entry, ...prev]);
            setShowWithdrawModal(false);
            showToast(`Penarikan Rp ${payload.amount.toLocaleString('id-ID')} sedang diproses.`);
          }}
        />
        <PartnerServiceSheet
          open={showPartnerServiceModal}
          onClose={() => setShowPartnerServiceModal(false)}
          value={partnerServiceProfile}
          cities={CITIES}
          categories={serviceCategories}
          onError={msg => showToast(msg, 'error')}
          onSave={next => {
            setPartnerServiceProfile(next);
            const ownTalentIds = new Set(
              kycQueue.filter(k => Boolean(k.talentId)).map(k => k.talentId as string)
            );
            const matchedCat = next.subCategory
              ? serviceCategories.find(c => c.name === next.subCategory)
              : undefined;
            setTalents(prev =>
              prev.map(t => {
                if (!ownTalentIds.has(t.id)) return t;
                const nextCategory = matchedCat ? matchedCat.serviceType : t.category;
                return {
                  ...t,
                  name: next.displayName.trim() || t.name,
                  role: next.role.trim() || t.role,
                  category: nextCategory,
                  rateUnit: nextCategory === 'companion' ? 'jam' : 'proyek',
                  subCategory: next.subCategory || t.subCategory,
                  location: next.city || t.location,
                  rate: next.rate > 0 ? next.rate : t.rate,
                  bio: next.bio.trim() || t.bio,
                  skills: next.skills && next.skills.length > 0 ? next.skills : t.skills,
                  portfolio: next.portfolio ?? t.portfolio,
                  coverImage: next.coverImage
                };
              })
            );
            setShowPartnerServiceModal(false);
            showToast('Pengaturan layanan Partner diperbarui.');
          }}
        />
        <ReportSheet
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmit={handleSubmitReport}
        />
        <BlockedUsersSheet
          open={showBlockedModal}
          onClose={() => setShowBlockedModal(false)}
          blockedTalents={blockedTalents}
          onUnblock={id => {
            setBlockedTalentIds(prev => prev.filter(item => item !== id));
            showToast('Blokir dibuka. Profil kembali tampil.', 'info');
          }}
        />
        <TermsPrivacySheet
          open={showTermsModal}
          onClose={() => setShowTermsModal(false)}
          acceptedVersion={userProfile.policyVersion}
          acceptedAt={userProfile.policyAcceptedAt}
        />
        <DeleteAccountSheet
          open={showDeleteAccountModal}
          onClose={() => setShowDeleteAccountModal(false)}
          hasBlockingOrders={blockingOrdersCount > 0}
          blockingCount={blockingOrdersCount}
          onConfirmDelete={handleConfirmDeleteAccount}
        />
        <SosSheet
          order={sosOrder}
          userName={userProfile.name}
          emergencyContact={userProfile.emergencyContact}
          onClose={() => setSosOrder(null)}
          onCopyAlert={msg => copyText(msg, 'Pesan darurat SOS')}
          onOpenEditProfile={() => setShowEditProfileModal(true)}
          onTriggerAdminAlert={(order, note) => {
            const alertReport: UserReport = {
              id: makeId('SOS'),
              targetType: 'sos',
              targetId: order.id,
              targetLabel: `DARURAT ${order.id} · ${order.talentName}`,
              reason: 'Peringatan Darurat SOS',
              detail: `${order.location}${order.checkInCoords ? ` (${order.checkInCoords})` : ''}${note ? ` — ${note}` : ''}`,
              createdAt: 'Baru saja',
              status: 'open'
            };
            setReports(prev => [alertReport, ...prev]);
            setCsMessages(prev => [
              ...prev,
              {
                sender: 'user',
                text: `[SOS] Butuh bantuan pada pesanan ${order.id} di ${order.location}.${note ? ` ${note}` : ''}`,
                time: getNowClock()
              },
              {
                sender: 'cs',
                text: 'Peringatan SOS Anda sudah kami terima dan diteruskan ke tim keamanan prioritas.',
                time: getNowClock()
              }
            ]);
            setSosOrder(null);
            setShowCsModal(true);
            showToast('Peringatan SOS dikirim ke CS & Admin!', 'error');
          }}
        />
        <DisputeSheet
          order={disputeOrder}
          onClose={() => setDisputeOrder(null)}
          onSubmit={(order, reason, detail) => {
            setOrders(prev =>
              prev.map(o =>
                o.id === order.id
                  ? { ...o, status: 'disputed', escrowStatus: 'frozen', disputeReason: reason }
                  : o
              )
            );
            setReports(prev => [
              {
                id: makeId('DSP'),
                targetType: 'dispute',
                targetId: order.id,
                targetLabel: `Sengketa ${order.id} · ${order.talentName}`,
                reason,
                detail: detail || 'Dana Escrow dibekukan menunggu keputusan Admin.',
                createdAt: 'Hari Ini',
                status: 'open'
              },
              ...prev
            ]);
            setDisputeOrder(null);
            showToast('Sengketa dikirim. Dana Escrow dibekukan sampai ditinjau Admin.', 'info');
          }}
        />

        {/* Kartu Titik Temu Merchant Modal */}
        {merchantCardOrder && (() => {
          const liveOrder = orders.find(o => o.id === merchantCardOrder.id) || merchantCardOrder;
          const matchedMerchant = merchants.find(
            m =>
              m.id === liveOrder.merchantId ||
              (liveOrder.merchantName && m.name.toLowerCase() === liveOrder.merchantName.toLowerCase())
          );
          return (
            <div
              className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setMerchantCardOrder(null)}
            >
              <div
                className="w-full max-w-[430px] bg-white dark:bg-[#14141F] rounded-t-[28px] sm:rounded-[28px] overflow-hidden shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="yuku-hero-gradient text-white p-5 space-y-2 relative">
                  <button
                    type="button"
                    onClick={() => setMerchantCardOrder(null)}
                    aria-label="Tutup kartu merchant"
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
                    <Store className="w-3.5 h-3.5" />
                    <span>Kartu Titik Temu Resmi YUKU</span>
                  </div>
                  <h3 className="font-display text-[18px] font-bold pr-10">
                    {liveOrder.merchantName || matchedMerchant?.name || liveOrder.location}
                  </h3>
                  {matchedMerchant?.address && (
                    <p className="text-[11.5px] text-white/80 leading-snug">
                      {matchedMerchant.address}
                    </p>
                  )}
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div className="rounded-2xl bg-[#F3EFFC] dark:bg-[#0B0B12] p-4 text-center space-y-1.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Kode Validasi Pesanan
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="font-mono text-[22px] font-bold tracking-wider text-[#210E42] dark:text-white">
                        {liveOrder.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(liveOrder.id, 'Kode pesanan')}
                        className="w-8 h-8 rounded-full bg-white dark:bg-white/10 text-[#661DC9] dark:text-[#C8A7FF] flex items-center justify-center cursor-pointer"
                        aria-label="Salin kode pesanan"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="pt-1">
                      {liveOrder.merchantPromoClaimed ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Promo Diklaim · {liveOrder.merchantClaimedAt}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#661DC9]/10 text-[#661DC9] dark:text-[#C8A7FF] text-[11px] font-bold">
                          <Ticket className="w-3.5 h-3.5" />
                          Siap Divalidasi Kasir
                        </span>
                      )}
                    </div>
                  </div>

                  {(liveOrder.merchantPromo || matchedMerchant?.promoBenefit) && (
                    <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 p-3.5 space-y-1">
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Benefit Mitra Merchant
                      </p>
                      <p className="text-[13px] font-bold text-emerald-900 dark:text-emerald-200">
                        {liveOrder.merchantPromo || matchedMerchant?.promoBenefit}
                      </p>
                    </div>
                  )}

                  <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Pemesan</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{userProfile.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Partner</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{liveOrder.talentName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Jadwal Sesi</span>
                      <span className="font-semibold text-slate-900 dark:text-white text-right">
                        {liveOrder.date}, {liveOrder.time} ({liveOrder.duration})
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 text-center">
                    Tunjukkan kartu ini kepada kasir. Kasir dapat memverifikasi kode di atas lewat Portal Merchant YUKU.
                  </p>

                  <button
                    type="button"
                    onClick={() => setMerchantCardOrder(null)}
                    className="w-full h-11 rounded-full bg-[#210E42] dark:bg-white text-white dark:text-[#210E42] font-bold cursor-pointer"
                  >
                    Tutup Kartu
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
    </BrandAppearanceProvider>
  );
}
