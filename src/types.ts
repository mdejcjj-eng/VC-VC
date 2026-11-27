export type CategoryType = 'TOP-UP' | 'SUBSCRIPTION' | 'PANEL' | 'TOOLS';

export type TabId = 'home' | 'orders' | 'links' | 'account';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type IconKey =
  | 'flame'
  | 'crosshair'
  | 'play'
  | 'palette'
  | 'scissors'
  | 'headphones'
  | 'shield'
  | 'bot'
  | 'sparkles';

export interface ProductExtraLink {
  id: string;
  label: string;
  url: string;
}

export interface ProductDurationOption {
  id: string;
  label: string;
  price: number;
}

export interface ProductKeyStockItem {
  id: string;
  key: string;
  durationLabel?: string;
  used: boolean;
  usedByOrderId?: string;
  usedAtLabel?: string;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  rating: number;
  category: CategoryType;
  price: number;
  gradient: string;
  iconKey: IconKey;
  setupLink: string;
  setupKey: string;
  setupGuide: string;
  linkLabel: string;
  extraLinks?: ProductExtraLink[];
  extraLinksCount?: number;
  durationOptions?: ProductDurationOption[];
  keyPool?: ProductKeyStockItem[];
  sortOrder?: number;
  thumbnailUrl?: string;
  hideBannerText?: boolean;
  thumbZoom?: number; // 50 - 200 (%)
  thumbPosX?: number; // 0 - 100 (%)
  thumbPosY?: number; // 0 - 100 (%)
  thumbScrim?: number; // 0 - 90 (%)
  thumbFit?: 'cover' | 'contain';
}

export interface OrderItem {
  id: string;
  userId?: string;
  userEmail?: string;
  productId: string;
  productTitle: string;
  productSubtitle: string;
  price: number;
  durationIndex?: number;
  durationLabel?: string;
  createdAt: string;
  setupLink: string;
  extraLinks?: ProductExtraLink[];
  setupKey: string;
  thumbnailUrl?: string;
  paymentMethod?: 'bKash Send Money' | 'Wallet';
  trxId?: string;
  senderNumber?: string;
  screenshotUrl?: string;
  aiVerified?: boolean;
  aiSummary?: string;
  status: VerificationStatus;
}

export interface DepositRequest {
  id: string;
  userId?: string;
  userEmail?: string;
  amount: number;
  trxId: string;
  senderNumber?: string;
  screenshotUrl?: string;
  createdAt: string;
  status: VerificationStatus;
}

export interface ShortcutLink {
  id: string;
  title: string;
  url: string;
}

export interface SupportMessage {
  id: string;
  userId?: string;
  userEmail?: string;
  sender: 'user' | 'auto' | 'admin';
  text: string;
  photoUrl?: string;
  topic?: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'error';
}
