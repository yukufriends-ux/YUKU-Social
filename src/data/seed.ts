export interface TalentReview {
  user: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Talent {
  id: string;
  name: string;
  role: string;
  category: 'companion' | 'professional';
  subCategory: string;
  rating: number;
  reviewsCount: number;
  rate: number;
  rateUnit: 'jam' | 'proyek';
  location: string;
  isOnline: boolean;
  image: string;
  coverImage?: string;
  bio: string;
  skills: string[];
  completedOrders: number;
  verifiedId: boolean;
  suspended?: boolean;
  portfolio: string[];
  reviewsList: TalentReview[];
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  timeAgo: string;
  content: string;
  image?: string;
  category: string;
  likes: number;
  commentsCount: number;
  isLiked?: boolean;
  isJoined?: boolean;
  ownerEmail?: string;
  comments?: { author: string; text: string; time: string }[];
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export interface Order {
  id: string;
  talentId?: string;
  talentName: string;
  talentRole: string;
  talentImage: string;
  date: string;
  bookingIsoDate?: string;
  time: string;
  duration: string;
  totalPrice: number;
  status: 'active' | 'completed' | 'cancelled' | 'disputed';
  location: string;
  escrowStatus: 'held' | 'released' | 'refunded' | 'frozen';
  category: 'companion' | 'professional';
  activityNote?: string;
  partnerStatus?: 'pending' | 'accepted' | 'declined';
  checkInAt?: string;
  checkOutAt?: string;
  checkInCoords?: string;
  checkOutCoords?: string;
  disputeReason?: string;
  refundAmount?: number;
  deliverableSummary?: string;
  deliverableUrl?: string;
  deliveredAt?: string;
  deliverableFeedback?: string;
  merchantId?: string;
  merchantName?: string;
  merchantPromo?: string;
  merchantPromoClaimed?: boolean;
  merchantClaimedAt?: string;
}

export interface WalletTransaction {
  id: string;
  title: string;
  type: 'topup' | 'payment' | 'bonus' | 'refund';
  amount: number;
  date: string;
}

export interface PendingKycItem {
  id: string;
  name: string;
  role: string;
  nik: string;
  city: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  talentId?: string;
  ktpPhoto?: string;
  selfiePhoto?: string;
}

export interface IncomingPartnerOrder {
  id: string;
  orderId?: string;
  title: string;
  clientName: string;
  location: string;
  schedule: string;
  amount: number;
  category?: 'companion' | 'professional';
  merchantId?: string;
  merchantName?: string;
  merchantPromo?: string;
  merchantPromoClaimed?: boolean;
  merchantClaimedAt?: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface PartnerWithdrawal {
  id: string;
  method: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  date: string;
  status: 'diproses' | 'selesai' | 'ditolak';
}

export type AdminPermission =
  | 'topup'
  | 'kyc'
  | 'escrow'
  | 'payout'
  | 'moderation'
  | 'reports';

export const ADMIN_PERMISSION_OPTIONS: { key: AdminPermission; label: string }[] = [
  { key: 'topup', label: 'Verifikasi Top Up' },
  { key: 'kyc', label: 'Verifikasi KYC' },
  { key: 'escrow', label: 'Escrow & Sengketa' },
  { key: 'payout', label: 'Payout Partner' },
  { key: 'moderation', label: 'Moderasi Talent & Post' },
  { key: 'reports', label: 'Laporan & SOS' }
];

export interface AdminStaffAccount {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  pin: string;
  permissions: AdminPermission[];
  active: boolean;
  createdAt: string;
}

export interface AdminSession {
  role: 'superadmin' | 'ops';
  staffId?: string;
  name: string;
  permissions: AdminPermission[] | 'all';
}

export interface AdminAuditEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  actor?: string;
  category: 'kyc' | 'escrow' | 'payout' | 'topup' | 'moderation' | 'settings';
}

export interface CompanyPaymentAccount {
  id: string;
  type: 'bank' | 'ewallet' | 'qris';
  label: string;
  accountNumber: string;
  accountName: string;
  qrisImage?: string;
  active: boolean;
  note?: string;
}

export interface TopUpRequest {
  id: string;
  userName: string;
  userEmail: string;
  amount: number;
  uniqueCode: number;
  totalTransfer: number;
  methodLabel: string;
  accountSnapshot: string;
  proofPhoto?: string;
  senderNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  rejectReason?: string;
}

export const DEFAULT_COMPANY_ACCOUNTS: CompanyPaymentAccount[] = [];

export interface PartnerServiceProfile {
  displayName: string;
  role: string;
  subCategory?: string;
  city: string;
  rate: number;
  scheduleNote: string;
  bio: string;
  skills?: string[];
  portfolio?: string[];
  coverImage?: string;
}

export interface UserReport {
  id: string;
  targetType: 'talent' | 'post' | 'dispute' | 'sos';
  targetId: string;
  targetLabel: string;
  reason: string;
  detail: string;
  createdAt: string;
  status: 'open' | 'resolved';
}

export interface HomeBannerConfig {
  imageUrl?: string;
  headline?: string;
  subtitle?: string;
  layout?: 'split' | 'full';
}

export interface PromoVoucher {
  id: string;
  code: string;
  title: string;
  discountPercent: number;
  active: boolean;
}

export const DEFAULT_PROMO_VOUCHERS: PromoVoucher[] = [];

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

export const DEFAULT_NOTIFICATIONS: AppNotification[] = [];

export type CategoryIconKey =
  | 'party'
  | 'shopping'
  | 'users'
  | 'utensils'
  | 'film'
  | 'dumbbell'
  | 'plane'
  | 'gamepad'
  | 'coffee'
  | 'camera'
  | 'sparkles'
  | 'music'
  | 'briefcase'
  | 'heart';

export interface ServiceCategoryItem {
  id: string;
  name: string;
  serviceType: 'companion' | 'professional';
  iconKey: CategoryIconKey;
  keywords: string[];
  featuredOnHome: boolean;
  active: boolean;
}

export const DEFAULT_SERVICE_CATEGORIES: ServiceCategoryItem[] = [
  {
    id: 'cat-kondangan',
    name: 'Kondangan',
    serviceType: 'companion',
    iconKey: 'party',
    keywords: ['kondangan', 'acara', 'pesta', 'wedding', 'ootd'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-ngemal',
    name: 'Ngemal',
    serviceType: 'companion',
    iconKey: 'shopping',
    keywords: ['ngemal', 'mall', 'belanja', 'cafe', 'hangout'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-hangout',
    name: 'Hangout',
    serviceType: 'companion',
    iconKey: 'users',
    keywords: ['hangout', 'cafe', 'jalan-jalan', 'kopi', 'kondangan', 'ngemal', 'mall', 'nonton', 'bioskop', 'acara'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-kuliner',
    name: 'Kuliner',
    serviceType: 'companion',
    iconKey: 'utensils',
    keywords: ['kuliner', 'cafe', 'ngopi', 'makan'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-nonton',
    name: 'Nonton',
    serviceType: 'companion',
    iconKey: 'film',
    keywords: ['nonton', 'bioskop', 'konser', 'event', 'film'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-olahraga',
    name: 'Olahraga',
    serviceType: 'companion',
    iconKey: 'dumbbell',
    keywords: ['olahraga', 'gym', 'yoga', 'pilates', 'jogging', 'adventure'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-traveling',
    name: 'Traveling',
    serviceType: 'companion',
    iconKey: 'plane',
    keywords: ['travel', 'tour', 'hidden gems', 'road trip', 'adventure'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-gaming',
    name: 'Gaming',
    serviceType: 'companion',
    iconKey: 'gamepad',
    keywords: ['gaming', 'mabar', 'game', 'esports'],
    featuredOnHome: true,
    active: true
  },
  {
    id: 'cat-curhat',
    name: 'Curhat',
    serviceType: 'companion',
    iconKey: 'coffee',
    keywords: ['curhat', 'diskusi', 'ngopi', 'wellness', 'konseling'],
    featuredOnHome: false,
    active: true
  },
  {
    id: 'cat-fotografi',
    name: 'Fotografi',
    serviceType: 'companion',
    iconKey: 'camera',
    keywords: ['foto', 'photography', 'ootd'],
    featuredOnHome: false,
    active: true
  },
  {
    id: 'cat-relaksasi',
    name: 'Relaksasi',
    serviceType: 'companion',
    iconKey: 'sparkles',
    keywords: ['relaksasi', 'wellness', 'yoga', 'pilates'],
    featuredOnHome: false,
    active: true
  },
  {
    id: 'cat-webdev',
    name: 'Web Developer',
    serviceType: 'professional',
    iconKey: 'briefcase',
    keywords: ['web', 'website', 'developer', 'react', 'frontend', 'landing page', 'ui/ux'],
    featuredOnHome: false,
    active: true
  },
  {
    id: 'cat-desain',
    name: 'Desain Grafis',
    serviceType: 'professional',
    iconKey: 'camera',
    keywords: ['desain', 'grafis', 'logo', 'branding', 'poster'],
    featuredOnHome: false,
    active: true
  },
  {
    id: 'cat-marketing',
    name: 'Digital Marketing',
    serviceType: 'professional',
    iconKey: 'sparkles',
    keywords: ['marketing', 'seo', 'iklan', 'konten', 'sosmed'],
    featuredOnHome: false,
    active: true
  }
];

export type MerchantCategory =
  | 'Tempat Wisata & Rekreasi'
  | 'Kafe & Kopi'
  | 'Restoran'
  | 'Hiburan, Bioskop & Game'
  | 'Olahraga & Gym'
  | 'Mal & Hangout'
  | 'Coworking & WFC'
  | 'Museum, Galeri & Acara'
  | 'Venue & Hotel';

export const MERCHANT_CATEGORIES: MerchantCategory[] = [
  'Tempat Wisata & Rekreasi',
  'Kafe & Kopi',
  'Restoran',
  'Hiburan, Bioskop & Game',
  'Olahraga & Gym',
  'Mal & Hangout',
  'Coworking & WFC',
  'Museum, Galeri & Acara',
  'Venue & Hotel'
];

export interface MerchantPartner {
  id: string;
  name: string;
  category: MerchantCategory;
  city: string;
  address: string;
  promoBenefit?: string;
  image?: string;
  active: boolean;
}

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_yuku_banner_1798102891718.jpg';
export const YUKU_LOGO_IMAGE = '/assets/aistudio/yuku-logo-master-padded_85d696a1.png';
export const USER_AVATAR_IMAGE = '/src/assets/images/user_alexandria_1798118171346.jpg';
export const PORTFOLIO_CAFE_IMAGE = '/src/assets/images/portfolio_cafe_1798118174947.jpg';
export const PORTFOLIO_TRAVEL_IMAGE = '/src/assets/images/portfolio_travel_1798118174758.jpg';

export const DEFAULT_MERCHANTS: MerchantPartner[] = [];

export const INITIAL_TALENTS: Talent[] = [];

export const INITIAL_POSTS: CommunityPost[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_WALLET_HISTORY: WalletTransaction[] = [];

export const INITIAL_KYC_QUEUE: PendingKycItem[] = [];

export const INITIAL_INCOMING_ORDERS: IncomingPartnerOrder[] = [];
