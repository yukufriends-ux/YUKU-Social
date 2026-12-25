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

export const DEFAULT_COMPANY_ACCOUNTS: CompanyPaymentAccount[] = [
  {
    id: 'pay-qris',
    type: 'qris',
    label: 'QRIS Perusahaan',
    accountNumber: 'ID-QRIS-YUKU (Ganti di Admin)',
    accountName: 'PT YUKU Indonesia',
    active: true,
    note: 'Scan menggunakan m-Banking, GoPay, OVO, DANA, atau ShopeePay lalu unggah screenshot pembayaran.'
  },
  {
    id: 'pay-bca',
    type: 'bank',
    label: 'BCA',
    accountNumber: '0000000000',
    accountName: 'PT YUKU Indonesia',
    active: true,
    note: 'Template rekening — wajib diganti dengan nomor rekening resmi perusahaan di Panel Super Admin → Atur.'
  },
  {
    id: 'pay-mandiri',
    type: 'bank',
    label: 'Mandiri',
    accountNumber: '0000000000000',
    accountName: 'PT YUKU Indonesia',
    active: true,
    note: 'Template rekening — wajib diganti dengan nomor rekening resmi perusahaan di Panel Super Admin → Atur.'
  },
  {
    id: 'pay-ewallet',
    type: 'ewallet',
    label: 'GoPay / OVO',
    accountNumber: '081200000000',
    accountName: 'PT YUKU Indonesia',
    active: true,
    note: 'Template e-wallet bisnis — ganti dengan nomor resmi perusahaan sebelum rilis.'
  }
];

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

export const DEFAULT_PROMO_VOUCHERS: PromoVoucher[] = [
  {
    id: 'promo-yukuhemat',
    code: 'YUKUHEMAT',
    title: 'Promo Pengguna Baru',
    discountPercent: 50,
    active: true
  }
];

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

export const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-escrow',
    title: 'Proteksi Escrow Aktif',
    detail: 'Dana pesanan ORD-8921 bersama Dinda ditahan aman sampai sesi selesai.',
    time: 'Hari Ini',
    read: false
  },
  {
    id: 'notif-promo',
    title: 'Voucher YUKUHEMAT',
    detail: 'Potongan 50% siap digunakan untuk pemesanan pertama Anda.',
    time: 'Hari Ini',
    read: false
  }
];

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

export const DEFAULT_MERCHANTS: MerchantPartner[] = [
  {
    id: 'mrc-senopati',
    name: 'Kopi Senopati Jakarta',
    category: 'Kafe & Kopi',
    city: 'Jakarta',
    address: 'Jl. Senopati No. 42, Kebayoran Baru, Jakarta Selatan',
    promoBenefit: 'Diskon 15% F&B dengan tunjukkan ID Pesanan YUKU',
    image: PORTFOLIO_CAFE_IMAGE,
    active: true
  },
  {
    id: 'mrc-senayan',
    name: 'Senayan Park Social Lounge',
    category: 'Mal & Hangout',
    city: 'Jakarta',
    address: 'GF Promenade, Senayan Park, Jakarta Pusat',
    promoBenefit: 'Prioritas meja & gratis 1 welcome drink',
    image: PORTFOLIO_CAFE_IMAGE,
    active: true
  },
  {
    id: 'mrc-bali',
    name: 'Sanur Sunset Café & Kitchen',
    category: 'Restoran',
    city: 'Bali',
    address: 'Jl. Pantai Karang No. 18, Sanur, Denpasar',
    promoBenefit: 'Potongan Rp 25.000 min. transaksi Rp 150.000',
    image: PORTFOLIO_TRAVEL_IMAGE,
    active: true
  },
  {
    id: 'mrc-sby',
    name: 'Tunjungan Brew & Space',
    category: 'Coworking & WFC',
    city: 'Surabaya',
    address: 'Jl. Tunjungan No. 55, Genteng, Surabaya',
    promoBenefit: 'Gratis 2 jam ruang santai + diskon 10% minuman',
    image: PORTFOLIO_CAFE_IMAGE,
    active: true
  },
  {
    id: 'mrc-yogya',
    name: 'Pendopo WFC Malioboro',
    category: 'Coworking & WFC',
    city: 'Yogyakarta',
    address: 'Jl. Sosrowijayan No. 21, Gedong Tengen, Yogyakarta',
    promoBenefit: 'Diskon 15% paket kopi & camilan sore',
    image: PORTFOLIO_CAFE_IMAGE,
    active: true
  },
  {
    id: 'mrc-gbk',
    name: 'Hutan Kota & Taman GBK Senayan',
    category: 'Tempat Wisata & Rekreasi',
    city: 'Jakarta',
    address: 'Kompleks Gelora Bung Karno, Jl. Pintu Satu Senayan, Jakarta Pusat',
    promoBenefit: 'Akses area piknik mitra & diskon 15% minuman di tenant taman',
    image: PORTFOLIO_TRAVEL_IMAGE,
    active: true
  },
  {
    id: 'mrc-macan',
    name: 'Museum MACAN Art Space',
    category: 'Museum, Galeri & Acara',
    city: 'Jakarta',
    address: 'AKR Tower Level M, Jl. Panjang No. 5, Kebon Jeruk, Jakarta Barat',
    promoBenefit: 'Potongan 15% tiket masuk pameran berdua dengan ID Pesanan YUKU',
    image: PORTFOLIO_TRAVEL_IMAGE,
    active: true
  },
  {
    id: 'mrc-prambanan',
    name: 'Taman Wisata Candi Prambanan',
    category: 'Tempat Wisata & Rekreasi',
    city: 'Yogyakarta',
    address: 'Jl. Raya Solo - Yogyakarta No. 16, Bokoharjo, Sleman, Yogyakarta',
    promoBenefit: 'Diskon 10% tiket masuk kawasan wisata & suvenir mitra',
    image: PORTFOLIO_TRAVEL_IMAGE,
    active: true
  },
  {
    id: 'mrc-beachwalk',
    name: 'Pantai Sanur & Bali Seafront',
    category: 'Tempat Wisata & Rekreasi',
    city: 'Bali',
    address: 'Kawasan Wisata Pantai Sanur, Jl. Hang Tuah, Denpasar Selatan',
    promoBenefit: 'Diskon 15% sewa sepeda santai & welcome drink tepi pantai',
    image: PORTFOLIO_TRAVEL_IMAGE,
    active: true
  }
];

export const INITIAL_TALENTS: Talent[] = [
  {
    id: 't1',
    name: 'Dinda',
    role: 'Fotografer & Teman Hangout',
    category: 'companion',
    subCategory: 'Fotografi',
    rating: 4.9,
    reviewsCount: 128,
    rate: 150000,
    rateUnit: 'jam',
    location: 'Jakarta Selatan',
    isOnline: true,
    image: '/src/assets/images/talent_dinda_1798102907279.jpg',
    bio: 'Siap menemani ke acara kondangan, ngemal santai, nonton bioskop, cafe hopping, atau jalan-jalan kota lengkap dengan foto estetik.',
    skills: ['Teman Kondangan', 'Ngemal / Mall', 'Nonton Bioskop', 'Street Photography', 'Cafe Hopping', 'OOTD Styling'],
    completedOrders: 94,
    verifiedId: true,
    portfolio: [PORTFOLIO_CAFE_IMAGE, PORTFOLIO_TRAVEL_IMAGE],
    reviewsList: [
      { user: 'Rian Kusuma', rating: 5, comment: 'Kak Dinda ramah dan paham banget spot foto tenang di area Senopati.', date: '2 hari lalu' },
      { user: 'Siti Rahma', rating: 5, comment: 'Hasil fotonya rapi, tepat waktu, dan asyik diajak ngobrol.', date: 'Minggu lalu' }
    ]
  },
  {
    id: 't2',
    name: 'Rizky',
    role: 'Tour Guide, Kuliner & Mabar',
    category: 'companion',
    subCategory: 'Traveling',
    rating: 4.8,
    reviewsCount: 96,
    rate: 120000,
    rateUnit: 'jam',
    location: 'Bali',
    isOnline: true,
    image: '/src/assets/images/talent_rizky_1798102920769.jpg',
    bio: 'Berpengalaman menjelajahi kuliner tersembunyi, road trip santai, nonton konser, hingga teman mabar game kompetitif.',
    skills: ['Adventure', 'Hidden Gems', 'Kuliner Lokal', 'Gaming & Mabar', 'Konser & Event'],
    completedOrders: 112,
    verifiedId: true,
    portfolio: [PORTFOLIO_TRAVEL_IMAGE],
    reviewsList: [
      { user: 'Dewi Lestari', rating: 5, comment: 'Rute keliling Bali jadi super nyaman dan bebas ribet.', date: '3 hari lalu' }
    ]
  },
  {
    id: 't3',
    name: 'Sari',
    role: 'Teman Olahraga, Relaksasi & Curhat',
    category: 'companion',
    subCategory: 'Relaksasi',
    rating: 4.9,
    reviewsCount: 142,
    rate: 175000,
    rateUnit: 'jam',
    location: 'Jakarta Pusat',
    isOnline: true,
    image: '/src/assets/images/talent_sari_1798102935294.jpg',
    bio: 'Instruktur bersertifikat dan pendengar yang baik untuk menemani olahraga pagi, yoga, ngopi, atau sesi curhat santai.',
    skills: ['Yoga & Pilates', 'Mental Wellness', 'Teman Curhat', 'Ngopi Santai', 'Gym Buddy'],
    completedOrders: 85,
    verifiedId: true,
    portfolio: [PORTFOLIO_CAFE_IMAGE],
    reviewsList: [
      { user: 'Budi Santoso', rating: 5, comment: 'Sesi yoga sangat tertata dan bikin badan jauh lebih rileks.', date: 'Seminggu lalu' }
    ]
  },
  {
    id: 'p1',
    name: 'Aldo Pratama',
    role: 'Senior UI/UX & Web Developer',
    category: 'professional',
    subCategory: 'Web Developer',
    rating: 5.0,
    reviewsCount: 78,
    rate: 500000,
    rateUnit: 'proyek',
    location: 'Jakarta',
    isOnline: true,
    image: '/src/assets/images/pro_aldo_1798118173739.jpg',
    bio: 'Full-stack web developer dan desainer antarmuka berpengalaman lebih dari 5 tahun membangun website bisnis dan aplikasi web modern.',
    skills: ['React & Next.js', 'UI/UX Design', 'Tailwind CSS', 'Node.js'],
    completedOrders: 64,
    verifiedId: true,
    portfolio: [],
    reviewsList: [
      { user: 'Hendra Wijaya', rating: 5, comment: 'Pengerjaan landing page cepat, rapi, dan responsif di mobile.', date: 'Kemarin' }
    ]
  },
  {
    id: 'p2',
    name: 'Nadia Salsabila',
    role: 'Brand & Graphic Designer',
    category: 'professional',
    subCategory: 'Desain Grafis',
    rating: 4.9,
    reviewsCount: 115,
    rate: 350000,
    rateUnit: 'proyek',
    location: 'Surabaya',
    isOnline: false,
    image: '/src/assets/images/pro_nadia_1798118174153.jpg',
    bio: 'Spesialis identitas visual, kemasan produk, dan materi media sosial yang bersih dan konsisten untuk UMKM dan brand lokal.',
    skills: ['Brand Identity', 'Packaging Design', 'Editorial Layout', 'Social Media Kit'],
    completedOrders: 108,
    verifiedId: true,
    portfolio: [],
    reviewsList: [
      { user: 'Owner Kopi Timur', rating: 5, comment: 'Desain kemasan dan katalog kami jauh lebih rapi setelah revisi pertama.', date: '4 hari lalu' }
    ]
  },
  {
    id: 'p3',
    name: 'Dimas Anggara',
    role: 'Digital Marketing Strategist',
    category: 'professional',
    subCategory: 'Digital Marketing',
    rating: 4.8,
    reviewsCount: 62,
    rate: 400000,
    rateUnit: 'proyek',
    location: 'Yogyakarta',
    isOnline: true,
    image: '/src/assets/images/pro_dimas_1798118174506.jpg',
    bio: 'Berfokus pada strategi Meta Ads, TikTok Ads, dan optimasi SEO terukur untuk mendorong pertumbuhan penjualan bisnis online.',
    skills: ['Meta Ads', 'SEO Optimization', 'Content Strategy', 'Conversion Funnel'],
    completedOrders: 51,
    verifiedId: true,
    portfolio: [],
    reviewsList: [
      { user: 'Nusa Craft Jogja', rating: 5, comment: 'Evaluasi kampanye sangat jelas dan hasil iklan meningkat signifikan.', date: 'Minggu lalu' }
    ]
  }
];

export const INITIAL_POSTS: CommunityPost[] = [
  {
    id: 'cp1',
    authorName: 'Rizky',
    authorAvatar: '/src/assets/images/talent_rizky_1798102920769.jpg',
    timeAgo: '2 jam lalu',
    content: 'Besok sore ada agenda sunset jogging santai di jalur pantai Sanur, Bali mulai pukul 16.30. Yang sedang mencari teman lari dengan pace santai, silakan gabung.',
    image: PORTFOLIO_TRAVEL_IMAGE,
    category: 'Olahraga',
    likes: 24,
    commentsCount: 2,
    comments: [
      { author: 'Dinda', text: 'Asyik banget, semoga cuacanya cerah sore nanti.', time: '1 jam lalu' },
      { author: 'Rian', text: 'Titik kumpul di area parkir selatan ya?', time: '45 menit lalu' }
    ]
  },
  {
    id: 'cp2',
    authorName: 'Dinda',
    authorAvatar: '/src/assets/images/talent_dinda_1798102907279.jpg',
    timeAgo: '5 jam lalu',
    content: 'Baru saja selesai sesi cafe hopping dan foto sore di kawasan Senopati. Cahaya jendelanya bagus sekali untuk potret santai. Ada yang mau ditemani akhir pekan ini?',
    image: PORTFOLIO_CAFE_IMAGE,
    category: 'Kuliner',
    likes: 41,
    commentsCount: 1,
    comments: [
      { author: 'Sari', text: 'Kopi susunya enak banget di sana.', time: '3 jam lalu' }
    ]
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-8921',
    talentName: 'Dinda',
    talentRole: 'Fotografer & Teman Hangout',
    talentImage: '/src/assets/images/talent_dinda_1798102907279.jpg',
    date: '25 Des 2026',
    time: '14:00 - 16:00 WIB',
    duration: '2 Jam',
    totalPrice: 300000,
    status: 'active',
    location: 'Senayan Park Social Lounge (Jakarta)',
    escrowStatus: 'held',
    category: 'companion',
    merchantId: 'mrc-senayan',
    merchantName: 'Senayan Park Social Lounge',
    merchantPromo: 'Prioritas meja & gratis 1 welcome drink'
  },
  {
    id: 'ORD-7412',
    talentName: 'Aldo Pratama',
    talentRole: 'Senior UI/UX & Web Developer',
    talentImage: '/src/assets/images/pro_aldo_1798118173739.jpg',
    date: '20 Des 2026',
    time: '10:00 WIB',
    duration: '1 Proyek',
    totalPrice: 500000,
    status: 'completed',
    location: 'Online Meeting',
    escrowStatus: 'released',
    category: 'professional',
    deliverableSummary: 'Desain & landing page UMKM responsif selesai lengkap dengan katalog produk dan integrasi WhatsApp.',
    deliverableUrl: 'https://yuku.id/showcase/katalog-umkm',
    deliveredAt: '20 Des 2026 · 14:30'
  }
];

export const INITIAL_WALLET_HISTORY: WalletTransaction[] = [
  { id: 'TX-01', title: 'Top Up YUKU Pay', type: 'topup', amount: 500000, date: '22 Des 2026' },
  { id: 'TX-02', title: 'Pembayaran Sesi Foto (Dinda)', type: 'payment', amount: -300000, date: '21 Des 2026' },
  { id: 'TX-03', title: 'Bonus Referral Teman', type: 'bonus', amount: 50000, date: '19 Des 2026' }
];

export const INITIAL_KYC_QUEUE: PendingKycItem[] = [
  {
    id: 'KYC-104',
    name: 'Raka Pratama',
    role: 'Teman Olahraga & Gym',
    nik: '3271052901980002',
    city: 'Jakarta Selatan',
    submittedAt: '24 Des 2026',
    status: 'pending'
  },
  {
    id: 'KYC-105',
    name: 'Maya Kusuma',
    role: 'Desain Grafis',
    nik: '3578046104970005',
    city: 'Surabaya',
    submittedAt: '23 Des 2026',
    status: 'pending'
  }
];

export const INITIAL_INCOMING_ORDERS: IncomingPartnerOrder[] = [
  {
    id: 'REQ-442',
    title: 'Booking Teman Foto & Cafe Hopping',
    clientName: 'Alexandria',
    location: 'Senayan Park Social Lounge (Jakarta)',
    schedule: '26 Des 2026 · 15:00 WIB',
    amount: 300000,
    category: 'companion',
    merchantId: 'mrc-senayan',
    merchantName: 'Senayan Park Social Lounge',
    merchantPromo: 'Prioritas meja & gratis 1 welcome drink',
    status: 'pending'
  },
  {
    id: 'REQ-443',
    title: 'Teman Jogging Pagi (2 Jam)',
    clientName: 'Bima Saputra',
    location: 'GBK Senayan, Jakarta',
    schedule: '27 Des 2026 · 06:30 WIB',
    amount: 240000,
    status: 'pending'
  }
];
