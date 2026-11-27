import {
  DEFAULT_ADMIN_PASSCODE,
  DEFAULT_BKASH_NUMBER,
  GRADIENT_PRESETS,
  INITIAL_META_AI_URL,
  INITIAL_PRODUCTS,
  INITIAL_SHORTCUTS,
  INITIAL_SUPPORT_MESSAGE_TEXT,
  normalizeUrl,
  toBengaliNumber,
} from '../data/initialData';
import {
  CategoryType,
  DepositRequest,
  IconKey,
  OrderItem,
  Product,
  ProductDurationOption,
  ProductExtraLink,
  ShortcutLink,
  SupportMessage,
  VerificationStatus,
} from '../types';

const VALID_CATEGORIES: CategoryType[] = ['TOP-UP', 'SUBSCRIPTION', 'PANEL', 'TOOLS'];
const VALID_ICONS: IconKey[] = [
  'flame',
  'crosshair',
  'play',
  'palette',
  'scissors',
  'headphones',
  'shield',
  'bot',
  'sparkles',
];
const VALID_STATUSES: VerificationStatus[] = ['pending', 'approved', 'rejected'];

export interface AutoHealResult {
  products: Product[];
  orders: OrderItem[];
  deposits: DepositRequest[];
  shortcuts: ShortcutLink[];
  supportMessages: SupportMessage[];
  walletBalance: number;
  bkashNumber: string;
  bannerHeight: number;
  metaAiUrl: string;
  adminPasscode: string;
  fixedIssues: string[];
  storageUsedKb: number;
}

export function sanitizeProducts(raw: unknown): { items: Product[]; fixed: string[] } {
  const fixed: string[] = [];
  if (!Array.isArray(raw) || raw.length === 0) {
    fixed.push('প্রোডাক্ট তালিকা খালি বা নষ্ট থাকায় ডিফল্ট ৮টি প্রোডাক্ট রিস্টোর করা হয়েছে');
    return { items: INITIAL_PRODUCTS, fixed };
  }

  const seenIds = new Set<string>();
  const sanitized: Product[] = [];

  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      fixed.push('অকার্যকর প্রোডাক্ট এন্ট্রি সরানো হয়েছে');
      return;
    }
    const p = entry as Partial<Product>;
    let id = typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `app-healed-${idx}`;
    if (seenIds.has(id)) {
      id = `${id}-${idx}`;
      fixed.push(`ডুপ্লিকেট প্রোডাক্ট আইডি (${p.title || id}) অটো ঠিক করা হয়েছে`);
    }
    seenIds.add(id);

    const price =
      typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0 ? p.price : 2;
    const rating =
      typeof p.rating === 'number' && Number.isFinite(p.rating)
        ? Math.min(5, Math.max(1, Number(p.rating.toFixed(1))))
        : 4.9;
    const category: CategoryType = VALID_CATEGORIES.includes(p.category as CategoryType)
      ? (p.category as CategoryType)
      : 'TOOLS';
    const iconKey: IconKey = VALID_ICONS.includes(p.iconKey as IconKey)
      ? (p.iconKey as IconKey)
      : 'sparkles';
    const gradient =
      typeof p.gradient === 'string' && p.gradient.includes('from-')
        ? p.gradient
        : GRADIENT_PRESETS[idx % GRADIENT_PRESETS.length].value;

    const cleanExtraLinks: ProductExtraLink[] = Array.isArray(p.extraLinks)
      ? p.extraLinks
          .filter((l): l is ProductExtraLink => Boolean(l && typeof l === 'object'))
          .map((l, lIdx) => ({
            id: typeof l.id === 'string' && l.id ? l.id : `lnk-${id}-${lIdx}`,
            label: typeof l.label === 'string' && l.label.trim() ? l.label.trim() : `লিংক ${lIdx + 1}`,
            url: normalizeUrl(typeof l.url === 'string' ? l.url : ''),
          }))
      : [];

    if (
      typeof p.price !== 'number' ||
      !Number.isFinite(p.price) ||
      p.price < 0 ||
      !p.setupKey ||
      !p.setupLink
    ) {
      fixed.push(`${p.title || 'প্রোডাক্ট'} এর অসম্পূর্ণ ডাটা অটো মেরামত করা হয়েছে`);
    }

    const cleanDurationOptions: ProductDurationOption[] | undefined = Array.isArray(p.durationOptions)
      ? p.durationOptions
          .filter((d): d is ProductDurationOption => Boolean(d && typeof d === 'object'))
          .slice(0, 10)
          .map((d, dIdx) => ({
            id: typeof d.id === 'string' && d.id ? d.id.slice(0, 64) : `dur-${id}-${dIdx}`,
            label:
              typeof d.label === 'string' && d.label.trim()
                ? d.label.trim().slice(0, 80)
                : `${(dIdx + 1) * 6} ঘন্টা`,
            price:
              typeof d.price === 'number' && Number.isFinite(d.price) && d.price >= 0
                ? Math.min(100000, d.price)
                : price,
          }))
      : undefined;

    sanitized.push({
      id,
      title: typeof p.title === 'string' && p.title.trim() ? p.title : `অ্যাপ ${idx + 1}`,
      subtitle: typeof p.subtitle === 'string' ? p.subtitle : 'Instant Digital Access',
      badge: typeof p.badge === 'string' && p.badge.trim() ? p.badge : 'INSTANT',
      rating,
      category,
      price,
      gradient,
      iconKey,
      setupLink: normalizeUrl(typeof p.setupLink === 'string' ? p.setupLink : INITIAL_META_AI_URL),
      setupKey: typeof p.setupKey === 'string' && p.setupKey.trim() ? p.setupKey : `KEY-${idx + 101}`,
      setupGuide:
        typeof p.setupGuide === 'string' && p.setupGuide.trim()
          ? p.setupGuide
          : 'সেটআপ লিংক ওপেন করে প্রোডাক্ট অ্যাক্টিভ করুন।',
      linkLabel: typeof p.linkLabel === 'string' && p.linkLabel.trim() ? p.linkLabel : 'Meta AI',
      extraLinks: cleanExtraLinks,
      durationOptions: cleanDurationOptions,
      thumbnailUrl:
        typeof p.thumbnailUrl === 'string' && p.thumbnailUrl.trim() ? p.thumbnailUrl : undefined,
      hideBannerText: Boolean(p.hideBannerText),
      thumbZoom:
        typeof p.thumbZoom === 'number' && Number.isFinite(p.thumbZoom)
          ? Math.min(200, Math.max(50, p.thumbZoom))
          : undefined,
      thumbPosX:
        typeof p.thumbPosX === 'number' && Number.isFinite(p.thumbPosX)
          ? Math.min(100, Math.max(0, p.thumbPosX))
          : undefined,
      thumbPosY:
        typeof p.thumbPosY === 'number' && Number.isFinite(p.thumbPosY)
          ? Math.min(100, Math.max(0, p.thumbPosY))
          : undefined,
      thumbScrim:
        typeof p.thumbScrim === 'number' && Number.isFinite(p.thumbScrim)
          ? Math.min(90, Math.max(0, p.thumbScrim))
          : undefined,
      thumbFit: p.thumbFit === 'contain' ? 'contain' : p.thumbFit === 'cover' ? 'cover' : undefined,
    });
  });

  if (sanitized.length === 0) {
    fixed.push('সব প্রোডাক্ট নষ্ট থাকায় ডিফল্ট প্রোডাক্ট রিস্টোর করা হয়েছে');
    return { items: INITIAL_PRODUCTS, fixed };
  }

  return { items: sanitized, fixed };
}

export function sanitizeOrders(raw: unknown): { items: OrderItem[]; fixed: string[] } {
  const fixed: string[] = [];
  if (!Array.isArray(raw)) return { items: [], fixed };

  const seenIds = new Set<string>();
  const sanitized: OrderItem[] = [];

  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const o = entry as Partial<OrderItem>;
    let id = typeof o.id === 'string' && o.id.trim() ? o.id.trim() : `ORD-HEAL-${idx}`;
    if (seenIds.has(id)) {
      id = `${id}-${idx}`;
      fixed.push('অর্ডারের ডুপ্লিকেট আইডি অটো ঠিক করা হয়েছে');
    }
    seenIds.add(id);

    let status: VerificationStatus = VALID_STATUSES.includes(o.status as VerificationStatus)
      ? (o.status as VerificationStatus)
      : 'approved';

    if (o.paymentMethod === 'Wallet' && status === 'pending') {
      status = 'approved';
      fixed.push(`ওয়ালেট অর্ডার (${o.productTitle || id}) অটো অ্যাপ্রুভ করা হয়েছে`);
    }

    sanitized.push({
      id,
      productId: typeof o.productId === 'string' ? o.productId : `prod-${idx}`,
      productTitle: typeof o.productTitle === 'string' && o.productTitle ? o.productTitle : 'ডিজিটাল প্রোডাক্ট',
      productSubtitle: typeof o.productSubtitle === 'string' ? o.productSubtitle : 'Instant Access',
      price: typeof o.price === 'number' && Number.isFinite(o.price) && o.price >= 0 ? o.price : 0,
      durationIndex: typeof o.durationIndex === 'number' ? o.durationIndex : undefined,
      durationLabel: typeof o.durationLabel === 'string' ? o.durationLabel : undefined,
      createdAt: typeof o.createdAt === 'string' && o.createdAt ? o.createdAt : 'সম্পন্ন',
      setupLink: normalizeUrl(typeof o.setupLink === 'string' ? o.setupLink : INITIAL_META_AI_URL),
      extraLinks: Array.isArray(o.extraLinks) ? o.extraLinks : undefined,
      setupKey: typeof o.setupKey === 'string' && o.setupKey ? o.setupKey : 'KEY-UNLOCKED',
      thumbnailUrl: typeof o.thumbnailUrl === 'string' ? o.thumbnailUrl : undefined,
      paymentMethod: o.paymentMethod,
      trxId: typeof o.trxId === 'string' ? o.trxId : undefined,
      senderNumber: typeof o.senderNumber === 'string' ? o.senderNumber : undefined,
      screenshotUrl: typeof o.screenshotUrl === 'string' ? o.screenshotUrl : undefined,
      aiVerified: typeof o.aiVerified === 'boolean' ? o.aiVerified : undefined,
      aiSummary: typeof o.aiSummary === 'string' ? o.aiSummary : undefined,
      status,
    });
  });

  return { items: sanitized, fixed };
}

export function sanitizeDeposits(raw: unknown): { items: DepositRequest[]; fixed: string[] } {
  const fixed: string[] = [];
  if (!Array.isArray(raw)) return { items: [], fixed };

  const seenIds = new Set<string>();
  const sanitized: DepositRequest[] = [];

  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const d = entry as Partial<DepositRequest>;
    let id = typeof d.id === 'string' && d.id.trim() ? d.id.trim() : `DEP-HEAL-${idx}`;
    if (seenIds.has(id)) {
      id = `${id}-${idx}`;
      fixed.push('ডিপোজিটের ডুপ্লিকেট আইডি অটো ঠিক করা হয়েছে');
    }
    seenIds.add(id);

    const status: VerificationStatus = VALID_STATUSES.includes(d.status as VerificationStatus)
      ? (d.status as VerificationStatus)
      : 'pending';

    sanitized.push({
      id,
      amount: typeof d.amount === 'number' && Number.isFinite(d.amount) && d.amount >= 0 ? d.amount : 0,
      trxId: typeof d.trxId === 'string' ? d.trxId : '',
      senderNumber: typeof d.senderNumber === 'string' ? d.senderNumber : undefined,
      screenshotUrl: typeof d.screenshotUrl === 'string' ? d.screenshotUrl : undefined,
      createdAt: typeof d.createdAt === 'string' && d.createdAt ? d.createdAt : 'এখনই',
      status,
    });
  });

  return { items: sanitized, fixed };
}

export function sanitizeShortcuts(raw: unknown): { items: ShortcutLink[]; fixed: string[] } {
  const fixed: string[] = [];
  if (!Array.isArray(raw) || raw.length === 0) {
    return { items: INITIAL_SHORTCUTS, fixed };
  }
  const seen = new Set<string>();
  const sanitized: ShortcutLink[] = [];
  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const s = entry as Partial<ShortcutLink>;
    let id = typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `sc-${idx}`;
    if (seen.has(id)) id = `${id}-${idx}`;
    seen.add(id);
    sanitized.push({
      id,
      title: typeof s.title === 'string' && s.title.trim() ? s.title : `লিংক ${idx + 1}`,
      url: typeof s.url === 'string' && s.url.trim() ? s.url.trim() : 'meta.ai',
    });
  });
  return { items: sanitized.length > 0 ? sanitized : INITIAL_SHORTCUTS, fixed };
}

export function sanitizeSupportMessages(raw: unknown): SupportMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [
      {
        id: 'welcome-auto',
        sender: 'auto',
        text: INITIAL_SUPPORT_MESSAGE_TEXT,
        createdAt: 'এখনই',
      },
    ];
  }
  const valid = raw
    .filter((m): m is SupportMessage => Boolean(m && typeof m === 'object' && typeof (m as SupportMessage).text === 'string'))
    .slice(-30);

  if (valid.length === 0) {
    return [
      {
        id: 'welcome-auto',
        sender: 'auto',
        text: INITIAL_SUPPORT_MESSAGE_TEXT,
        createdAt: 'এখনই',
      },
    ];
  }
  return valid;
}

export function estimateStorageUsageKb(): number {
  try {
    let totalChars = 0;
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k);
      totalChars += k.length + (v ? v.length : 0);
    }
    return Math.round((totalChars * 2) / 1024);
  } catch {
    return 0;
  }
}

export function safeSaveStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Auto-heal storage quota pressure: strip heavy screenshots from completed/rejected history
    try {
      const ordersRaw = localStorage.getItem('panelbazar_orders_v1');
      if (ordersRaw) {
        const orders = JSON.parse(ordersRaw) as OrderItem[];
        if (Array.isArray(orders)) {
          const trimmed = orders.map((o) =>
            o.status !== 'pending' && o.screenshotUrl ? { ...o, screenshotUrl: undefined } : o
          );
          localStorage.setItem('panelbazar_orders_v1', JSON.stringify(trimmed));
        }
      }
      const depsRaw = localStorage.getItem('panelbazar_deposits_v1');
      if (depsRaw) {
        const deps = JSON.parse(depsRaw) as DepositRequest[];
        if (Array.isArray(deps)) {
          const trimmed = deps.map((d) =>
            d.status !== 'pending' && d.screenshotUrl ? { ...d, screenshotUrl: undefined } : d
          );
          localStorage.setItem('panelbazar_deposits_v1', JSON.stringify(trimmed));
        }
      }
      const msgsRaw = localStorage.getItem('panelbazar_support_msgs_v1');
      if (msgsRaw) {
        const msgs = JSON.parse(msgsRaw) as SupportMessage[];
        if (Array.isArray(msgs)) {
          const trimmed = msgs.slice(-10).map((m, idx, arr) =>
            idx < arr.length - 3 && m.photoUrl ? { ...m, photoUrl: undefined } : m
          );
          localStorage.setItem('panelbazar_support_msgs_v1', JSON.stringify(trimmed));
        }
      }
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
}

export function runSystemHealthCheckAndHeal(input: {
  products: Product[];
  orders: OrderItem[];
  deposits: DepositRequest[];
  shortcuts: ShortcutLink[];
  supportMessages: SupportMessage[];
  walletBalance: number;
  bkashNumber: string;
  bannerHeight: number;
  metaAiUrl: string;
  adminPasscode: string;
}): AutoHealResult {
  const fixedIssues: string[] = [];

  const prodRes = sanitizeProducts(input.products);
  fixedIssues.push(...prodRes.fixed);

  const ordRes = sanitizeOrders(input.orders);
  fixedIssues.push(...ordRes.fixed);

  const depRes = sanitizeDeposits(input.deposits);
  fixedIssues.push(...depRes.fixed);

  const scRes = sanitizeShortcuts(input.shortcuts);
  fixedIssues.push(...scRes.fixed);

  let supportMessages = sanitizeSupportMessages(input.supportMessages);

  const walletBalance =
    typeof input.walletBalance === 'number' && Number.isFinite(input.walletBalance) && input.walletBalance >= 0
      ? input.walletBalance
      : 0;
  if (walletBalance !== input.walletBalance) {
    fixedIssues.push('অস্বাভাবিক ওয়ালেট ব্যালেন্স অটো ঠিক করা হয়েছে');
  }

  const cleanedBkash = (input.bkashNumber || '').replace(/[\s-]/g, '');
  const bkashNumber = /^01[3-9]\d{8}$/.test(cleanedBkash)
    ? cleanedBkash
    : DEFAULT_BKASH_NUMBER;
  if (bkashNumber !== cleanedBkash) {
    fixedIssues.push(`অকার্যকর বিকাশ নাম্বার অটো ঠিক করে ${DEFAULT_BKASH_NUMBER} সেট করা হয়েছে`);
  }

  const bannerHeight =
    typeof input.bannerHeight === 'number' && Number.isFinite(input.bannerHeight)
      ? Math.min(240, Math.max(115, input.bannerHeight))
      : 152;
  if (bannerHeight !== input.bannerHeight) {
    fixedIssues.push('ব্যানার সাইজ সীমার ভেতরে অটো ঠিক করা হয়েছে');
  }

  const metaAiUrl = normalizeUrl(input.metaAiUrl || INITIAL_META_AI_URL);
  const adminPasscode =
    typeof input.adminPasscode === 'string' && input.adminPasscode.trim().length >= 3
      ? input.adminPasscode.trim()
      : DEFAULT_ADMIN_PASSCODE;

  // Check storage pressure and auto-trim old non-pending screenshots if > 2.5MB
  let storageUsedKb = estimateStorageUsageKb();
  let orders = ordRes.items;
  let deposits = depRes.items;

  if (storageUsedKb > 2500) {
    let trimmedCount = 0;
    orders = orders.map((o) => {
      if (o.status !== 'pending' && o.screenshotUrl) {
        trimmedCount += 1;
        return { ...o, screenshotUrl: undefined };
      }
      return o;
    });
    deposits = deposits.map((d) => {
      if (d.status !== 'pending' && d.screenshotUrl) {
        trimmedCount += 1;
        return { ...d, screenshotUrl: undefined };
      }
      return d;
    });
    if (supportMessages.length > 15) {
      supportMessages = supportMessages.slice(-15);
      trimmedCount += 1;
    }
    if (trimmedCount > 0) {
      fixedIssues.push(
        `স্টোরেজ ভারী হওয়ায় পুরোনো ${toBengaliNumber(trimmedCount)}টি অপ্রয়োজনীয় ক্যাশ স্ক্রিনশট অটো পরিষ্কার করা হয়েছে`
      );
    }
    storageUsedKb = estimateStorageUsageKb();
  }

  return {
    products: prodRes.items,
    orders,
    deposits,
    shortcuts: scRes.items,
    supportMessages,
    walletBalance,
    bkashNumber,
    bannerHeight,
    metaAiUrl,
    adminPasscode,
    fixedIssues,
    storageUsedKb,
  };
}

export function repairCorruptedLocalStorage(): void {
  const keysToValidate: Record<string, (val: unknown) => unknown> = {
    panelbazar_products_v1: (v) => sanitizeProducts(v).items,
    panelbazar_orders_v1: (v) =>
      sanitizeOrders(v).items.map((o) =>
        o.status !== 'pending' ? { ...o, screenshotUrl: undefined } : o
      ),
    panelbazar_deposits_v1: (v) =>
      sanitizeDeposits(v).items.map((d) =>
        d.status !== 'pending' ? { ...d, screenshotUrl: undefined } : d
      ),
    panelbazar_shortcuts_v1: (v) => sanitizeShortcuts(v).items,
    panelbazar_support_msgs_v1: (v) => sanitizeSupportMessages(v).slice(-10),
  };

  Object.entries(keysToValidate).forEach(([k, sanitizer]) => {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      localStorage.setItem(k, JSON.stringify(sanitizer(parsed)));
    } catch {
      try {
        localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    }
  });
}
