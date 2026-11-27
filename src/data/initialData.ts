import { CategoryType, Product, ProductDurationOption, ShortcutLink } from '../types';

export function createDefaultDurationOptions(basePrice: number): ProductDurationOption[] {
  const safeBase = Math.max(0, Math.round(Number(basePrice) || 2));
  const price12h = safeBase === 0 ? 0 : Math.max(safeBase + 1, safeBase * 2);
  const price24h = safeBase === 0 ? 0 : Math.max(safeBase + 2, safeBase * 3);
  return [
    { id: 'dur-6h', label: '৬ ঘন্টা', price: safeBase },
    { id: 'dur-12h', label: '১২ ঘন্টা', price: price12h },
    { id: 'dur-24h', label: '২৪ ঘন্টা', price: price24h },
  ];
}

export const GRADIENT_PRESETS: { id: string; label: string; value: string }[] = [
  { id: 'pink-red', label: 'Ruby Rose', value: 'from-[#FF2A5F] to-[#E11D48]' },
  { id: 'orange-gold', label: 'Solar Amber', value: 'from-[#F97316] to-[#F59E0B]' },
  { id: 'red-crimson', label: 'Crimson Fire', value: 'from-[#EF4444] to-[#B91C1C]' },
  { id: 'indigo-purple', label: 'Royal Violet', value: 'from-[#6366F1] to-[#8B5CF6]' },
  { id: 'cyan-blue', label: 'Aqua Sky', value: 'from-[#06B6D4] to-[#0284C7]' },
  { id: 'emerald-teal', label: 'Emerald Mint', value: 'from-[#10B981] to-[#059669]' },
  { id: 'magenta-purple', label: 'Neon Orchid', value: 'from-[#D946EF] to-[#9333EA]' },
  { id: 'blue-indigo', label: 'Cobalt Deep', value: 'from-[#3B82F6] to-[#4F46E5]' },
];

export const CATEGORIES: ('ALL' | CategoryType)[] = [
  'ALL',
  'TOP-UP',
  'SUBSCRIPTION',
  'PANEL',
  'TOOLS',
];

export const UNIQUE_APP_LINK_PRESETS: { label: string; url: string }[] = [
  { label: 'YouTube Music', url: 'https://music.youtube.com' },
  { label: 'Spotify Open', url: 'https://open.spotify.com' },
  { label: 'Suno AI (গান)', url: 'https://suno.com' },
  { label: 'SoundCloud', url: 'https://soundcloud.com' },
  { label: 'Netflix App', url: 'https://www.netflix.com' },
  { label: 'Canva Pro', url: 'https://www.canva.com' },
  { label: 'CapCut Pro', url: 'https://www.capcut.com' },
  { label: 'ChatGPT App', url: 'https://chatgpt.com' },
  { label: 'Garena Top-Up', url: 'https://shop.garena.sg' },
  { label: 'Midasbuy UC', url: 'https://www.midasbuy.com' },
  { label: 'Play Store App', url: 'https://play.google.com/store/apps' },
  { label: 'Telegram App', url: 'https://t.me' },
  { label: 'Discord App', url: 'https://discord.com' },
  { label: 'Meta AI', url: 'https://www.meta.ai' },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'music-song-app',
    title: 'গান ও মিউজিক অ্যাপস (Song App)',
    subtitle: 'YT Music, Suno AI & Music',
    badge: 'MUSIC APP',
    rating: 4.9,
    category: 'SUBSCRIPTION',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#10B981] to-[#0284C7]',
    iconKey: 'headphones',
    setupLink: 'https://music.youtube.com',
    setupKey: 'GAAN-MUSIC-VIP-2026',
    setupGuide: 'এই প্যাকেজে YouTube Music, Suno AI (গান তৈরি) ও SoundCloud গানের অ্যাপসের লিংক পাবেন।',
    linkLabel: 'YouTube Music',
    extraLinks: [
      { id: 'gaan-suno-3', label: 'Suno AI (গান তৈরি)', url: 'https://suno.com' },
      { id: 'gaan-sc-4', label: 'SoundCloud', url: 'https://soundcloud.com' },
    ],
  },
  {
    id: 'ff-diamond-100',
    title: 'Free Fire Diamond Top-Up',
    subtitle: '100 Diamond',
    badge: 'INSTANT',
    rating: 4.9,
    category: 'TOP-UP',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#FF2A5F] to-[#E11D48]',
    iconKey: 'flame',
    setupLink: 'https://shop.garena.sg',
    setupKey: 'FF-TOPUP-100D-INSTANT',
    setupGuide: 'অর্ডার করার পর আপনার Free Fire Player UID প্রদান করুন অথবা নিচের লিংক থেকে ইনস্ট্যান্ট ডেলিভারি নিন।',
    linkLabel: 'Garena Top-Up',
  },
  {
    id: 'pubg-uc-60',
    title: 'PUBG UC Top-Up',
    subtitle: '60 UC Pack',
    badge: 'HOT',
    rating: 4.9,
    category: 'TOP-UP',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#F97316] to-[#F59E0B]',
    iconKey: 'crosshair',
    setupLink: 'https://www.midasbuy.com',
    setupKey: 'PUBG-UC60-FAST-KEY',
    setupGuide: 'আপনার PUBG Mobile Character ID ব্যবহার করে ২ মিনিটের মধ্যেই ৬০ ইউসি অ্যাকাউন্টে পেয়ে যাবেন।',
    linkLabel: 'Midasbuy UC',
  },
  {
    id: 'netflix-1m',
    title: 'Netflix 1 Month',
    subtitle: '4K Premium Profile',
    badge: 'PREMIUM',
    rating: 4.9,
    category: 'SUBSCRIPTION',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#EF4444] to-[#DC2626]',
    iconKey: 'play',
    setupLink: 'https://www.netflix.com',
    setupKey: 'NF-4K-PRO-2026',
    setupGuide: '১ মাসের ডেডিকেটেড প্রাইভেট 4K প্রোফাইল ও পিন লক অ্যাক্সেস লিংক।',
    linkLabel: 'Netflix App',
  },
  {
    id: 'canva-pro-1m',
    title: 'Canva Pro 1 Month',
    subtitle: 'Pro Team Access',
    badge: 'BEST VALUE',
    rating: 4.9,
    category: 'SUBSCRIPTION',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#6366F1] to-[#8B5CF6]',
    iconKey: 'palette',
    setupLink: 'https://www.canva.com',
    setupKey: 'CANVA-TEAM-INVITE-PRO',
    setupGuide: 'ইনভাইটেশন লিংকে ক্লিক করে সরাসরি আপনার ইমেইল দিয়ে Canva Pro অ্যাক্টিভ করুন।',
    linkLabel: 'Canva Pro',
  },
  {
    id: 'capcut-pro-1m',
    title: 'CapCut Pro 1 Month',
    subtitle: 'VIP Editing Access',
    badge: 'POPULAR',
    rating: 4.9,
    category: 'TOOLS',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#06B6D4] to-[#0284C7]',
    iconKey: 'scissors',
    setupLink: 'https://www.capcut.com',
    setupKey: 'CAPCUT-VIP-ACCESS-1M',
    setupGuide: 'অ্যান্ড্রয়েড, পিসি ও আইওএস এর জন্য প্রিমিয়াম এফেক্ট ও নো-ওয়াটারমার্ক এক্সপোর্ট অ্যাক্সেস।',
    linkLabel: 'CapCut Pro',
  },
  {
    id: 'spotify-1m',
    title: 'Spotify Premium 1 Month',
    subtitle: 'Ad-Free Hi-Fi Audio',
    badge: 'TRENDING',
    rating: 4.9,
    category: 'SUBSCRIPTION',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#10B981] to-[#059669]',
    iconKey: 'headphones',
    setupLink: 'https://open.spotify.com',
    setupKey: 'SPOTIFY-HIFI-INDIVIDUAL',
    setupGuide: 'অ্যাড-ফ্রি মিউজিক এবং অফলাইন ডাউনলোড ফিচার অ্যাক্টিভেট করতে সেটআপ লিংক ওপেন করুন।',
    linkLabel: 'Spotify Open',
  },
  {
    id: 'vip-gaming-panel',
    title: 'VIP Gaming Panel',
    subtitle: 'Pro Sensitivity & Setup',
    badge: 'VIP PANEL',
    rating: 4.9,
    category: 'PANEL',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#D946EF] to-[#9333EA]',
    iconKey: 'shield',
    setupLink: 'https://play.google.com/store/apps',
    setupKey: 'VIP-PANEL-SENSE-V8',
    setupGuide: 'প্যানেল ফাইল ও সেন্সিটিভিটি কনফিগারেশন সেটআপ গাইড নিচের লিংক থেকে ডাউনলোড ও সেটআপ করুন।',
    linkLabel: 'Panel App',
  },
  {
    id: 'chatgpt-plus',
    title: 'ChatGPT Plus Access',
    subtitle: 'Fast AI Pro Tools',
    badge: 'AI TOOL',
    rating: 4.9,
    category: 'TOOLS',
    price: 2,
    durationOptions: createDefaultDurationOptions(2),
    gradient: 'from-[#3B82F6] to-[#4F46E5]',
    iconKey: 'bot',
    setupLink: 'https://chatgpt.com',
    setupKey: 'GPT-PLUS-PRO-ACCESS',
    setupGuide: 'ফাস্ট AI প্রো অ্যাক্সেস ও শেয়ার্ড প্রোফাইল সেটআপ ইনস্ট্রাকশন।',
    linkLabel: 'ChatGPT App',
  },
];

export const INITIAL_META_AI_URL = 'https://www.meta.ai';

export const INITIAL_SHORTCUTS: ShortcutLink[] = [
  {
    id: 'meta-ai-main',
    title: 'Meta AI',
    url: 'https://www.meta.ai',
  },
  {
    id: 'gaan-spotify',
    title: 'গান অ্যাপস (Spotify)',
    url: 'https://open.spotify.com',
  },
  {
    id: 'gaan-yt-music',
    title: 'YouTube Music (গান)',
    url: 'https://music.youtube.com',
  },
];

export const DEFAULT_ADMIN_PASSCODE = '1234';
export const DEFAULT_BKASH_NUMBER = '01729766134';
export const DEFAULT_WHATSAPP_NUMBER = '01729766134';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliNumber(num: number | string): string {
  return String(num)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? BENGALI_DIGITS[Number(ch)] : ch))
    .join('');
}

export function normalizeUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || /^https?:\/\/?$/i.test(trimmed)) return 'https://www.meta.ai';
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return 'https://www.meta.ai';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildWhatsAppUrl(rawNumber: string, prefillText?: string): string {
  const digits = (rawNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '');
  let normalized = digits;
  if (digits.length === 11 && digits.startsWith('01')) {
    normalized = `88${digits}`;
  } else if (digits.length === 10 && digits.startsWith('1')) {
    normalized = `880${digits}`;
  }
  if (!normalized) {
    normalized = `88${DEFAULT_WHATSAPP_NUMBER}`;
  }
  const base = `https://wa.me/${normalized}`;
  if (prefillText && prefillText.trim()) {
    return `${base}?text=${encodeURIComponent(prefillText.trim())}`;
  }
  return base;
}

export function generateAutoTrxId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'BK';
  for (let i = 0; i < 8; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export interface TrxCheckResult {
  normalized: string;
  isFormatValid: boolean;
  isUnique: boolean;
  isValid: boolean;
  message: string;
}

export function verifyBkashTrxId(
  raw: string,
  usedTrxIds: string[]
): TrxCheckResult {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) {
    return {
      normalized,
      isFormatValid: false,
      isUnique: true,
      isValid: false,
      message: 'বিকাশ ট্রানজেকশন আইডি (TrxID) লিখুন',
    };
  }

  const hasValidLengthAndChars = /^[A-Z0-9]{8,12}$/.test(normalized);
  const hasLetter = /[A-Z]/.test(normalized);
  const hasDigit = /[0-9]/.test(normalized);
  const notAllRepeated = !/^(.)\1+$/.test(normalized);

  const isFormatValid =
    hasValidLengthAndChars && hasLetter && hasDigit && notAllRepeated;

  const isUnique = !usedTrxIds.some(
    (existing) => existing.trim().toUpperCase() === normalized
  );

  if (!isFormatValid) {
    return {
      normalized,
      isFormatValid: false,
      isUnique,
      isValid: false,
      message: 'TrxID ৮–১২ অক্ষরের ইংরেজি বড় হাতের অক্ষর ও সংখ্যা হতে হবে (যেমন: BKA84X2P9Q)',
    };
  }

  if (!isUnique) {
    return {
      normalized,
      isFormatValid: true,
      isUnique: false,
      isValid: false,
      message: 'এই TrxID ইতোমধ্যে ব্যবহার করা হয়েছে! নতুন পেমেন্টের TrxID দিন।',
    };
  }

  return {
    normalized,
    isFormatValid: true,
    isUnique: true,
    isValid: true,
    message: 'TrxID ফরম্যাট ও ইউনিক চেক পাস হয়েছে',
  };
}

export function isValidBdPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s-]/g, '');
  if (!cleaned) return true; // optional field
  return /^01[3-9]\d{8}$/.test(cleaned);
}

export const INITIAL_SUPPORT_MESSAGE_TEXT =
  'আসসালামু আলাইকুম! বিডি ইয়াসিন ৯৯ অটো সাপোর্ট চালু আছে। অ্যাপে কোনো সমস্যা হলে নিচের যেকোনো বাটনে চাপ দিন অথবা সমস্যার ফটো/স্ক্রিনশটসহ মেসেজ পাঠান।';

export function buildAutoSupportReply(
  userText: string,
  hasPhoto: boolean,
  bkashNumber: string
): string {
  const lower = userText.toLowerCase();

  if (
    lower.includes('trx') ||
    lower.includes('বিকাশ') ||
    lower.includes('bkash') ||
    lower.includes('পেমেন্ট') ||
    lower.includes('টাকা') ||
    lower.includes('ডিপোজিট')
  ) {
    return `অটো সমাধান বার্তা: বিকাশ Send Money (${bkashNumber}) করার পর ৮–১২ অক্ষরের সঠিক ইংরেজি বড় হাতের TrxID (যেমন BKA84X2P9Q) ও স্ক্রিনশট দিন। পেমেন্ট পাঠানোর পর অ্যাডমিন যাচাই করে ৫-১০ মিনিটের মধ্যে অ্যাপ্রুভ করে দেবেন।`;
  }

  if (
    lower.includes('পেন্ডিং') ||
    lower.includes('pending') ||
    lower.includes('অর্ডার') ||
    lower.includes('আনলক')
  ) {
    return 'অটো সমাধান বার্তা: আপনার অর্ডার বা ডিপোজিট "যাচাই চলছে (Pending)" থাকলে অ্যাডমিন TrxID ও স্ক্রিনশট মিলিয়ে অ্যাপ্রুভ করার সাথে সাথেই "অর্ডার" ও "কি ও লিংক" ট্যাবে ফাইল ও কি আনলক হয়ে যাবে।';
  }

  if (
    lower.includes('লিংক') ||
    lower.includes('ফাইল') ||
    lower.includes('কি') ||
    lower.includes('key') ||
    lower.includes('খুল')
  ) {
    return 'অটো সমাধান বার্তা: অর্ডার অ্যাপ্রুভ হওয়ার পর "অর্ডার" ট্যাব বা কার্ডের "FILE & SETUP" বাটনে ক্লিক করলে সব ফাইল লিংক ও সেটআপ কি দেখতে পারবেন। তবুও লিংক কাজ না করলে অ্যাডমিন দ্রুত আপডেট লিংক পাঠিয়ে দেবেন।';
  }

  if (
    lower.includes('ছবি') ||
    lower.includes('থাম্বনেইল') ||
    lower.includes('আপলোড') ||
    lower.includes('ফটো')
  ) {
    return 'অটো সমাধান বার্তা: JPG, PNG বা WebP ফরম্যাটের ছবি আপলোড করুন। ছবি অটোমেটিক কমপ্রেস হয়ে সেভ হয়, তাই বারবার ক্র্যাশ বা লোড সমস্যা হবে না।';
  }

  if (hasPhoto) {
    return 'অটো বার্তা: আপনার সমস্যার ফটো ও মেসেজ সফলভাবে অ্যাডমিনের কাছে পাঠানো হয়েছে! অ্যাডমিন ফটো দেখে খুব দ্রুত সমাধান দেবেন।';
  }

  return 'অটো বার্তা: আপনার মেসেজটি গ্রহণ করা হয়েছে। আরও দ্রুত সমাধানের জন্য চাইলে সমস্যার একটি স্ক্রিনশট/ফটো যুক্ত করে পাঠাতে পারেন—অ্যাডমিন দ্রুত উত্তর দেবেন।';
}

