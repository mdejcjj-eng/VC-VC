import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AlertTriangle, BellRing, Camera, CheckCircle2, MessageCircle, MessageSquare, X } from 'lucide-react';
import { AccountView, BatchThumbnailPayload } from './components/AccountView';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { LinksHubView } from './components/LinksHubView';
import {
  AddMoneyModal,
  BuyNowModal,
  FileSetupModal,
  SupportModal,
  ThumbnailEditorModal,
} from './components/Modals';
import { OrdersView } from './components/OrdersView';
import { TopBar } from './components/TopBar';
import {
  buildAutoSupportReply,
  buildWhatsAppUrl,
  createDefaultDurationOptions,
  DEFAULT_ADMIN_PASSCODE,
  DEFAULT_BKASH_NUMBER,
  DEFAULT_WHATSAPP_NUMBER,
  INITIAL_META_AI_URL,
  INITIAL_PRODUCTS,
  INITIAL_SHORTCUTS,
  INITIAL_SUPPORT_MESSAGE_TEXT,
  normalizeUrl,
  toBengaliNumber,
  UNIQUE_APP_LINK_PRESETS,
} from './data/initialData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAdminAuthUser,
  OperationType,
} from './firebase';
import {
  CategoryType,
  DepositRequest,
  OrderItem,
  Product,
  ProductDurationOption,
  ProductExtraLink,
  ProductKeyStockItem,
  ShortcutLink,
  SupportMessage,
  TabId,
  ToastMessage,
} from './types';
import {
  AutoHealResult,
  runSystemHealthCheckAndHeal,
  safeSaveStorage,
  sanitizeProducts,
  sanitizeShortcuts,
} from './utils/autoHeal';
import { analyzeSupportPhoto, analyzeThumbnailPhoto } from './utils/aiRobot';

interface ProductSecretData {
  productId: string;
  setupLink: string;
  setupKey: string;
  extraLinks: ProductExtraLink[];
  keyPool: ProductKeyStockItem[];
}

const STORAGE_KEYS = {
  products: 'panelbazar_products_v1',
  bkashNumber: 'panelbazar_bkash_v1',
  bannerHeight: 'panelbazar_banner_height_v1',
  autoName: 'panelbazar_auto_name_v1',
  metaUrl: 'panelbazar_meta_url_v1',
  shortcuts: 'panelbazar_shortcuts_v1',
  adminPin: 'panelbazar_admin_pin_v1',
  adminUnlocked: 'panelbazar_admin_unlocked_v1',
  notifications: 'panelbazar_notifications_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function toTimeMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    const sec = (val as { seconds?: unknown }).seconds;
    if (typeof sec === 'number') return sec * 1000;
  }
  return 0;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildPublicProductDoc(product: Product, sortOrder: number) {
  const extraLinksCount = (product.extraLinks ?? []).length;
  const docData: Record<string, unknown> = {
    id: product.id,
    title: (product.title || 'অ্যাপ').slice(0, 120),
    subtitle: (product.subtitle || '').slice(0, 160),
    badge: (product.badge || 'INSTANT').slice(0, 40),
    rating: Math.min(5, Math.max(1, Number(product.rating) || 4.9)),
    category: product.category,
    price: Math.max(0, Math.min(100000, Number(product.price) || 0)),
    gradient: (product.gradient || 'from-[#3B82F6] to-[#4F46E5]').slice(0, 100),
    iconKey: product.iconKey,
    setupGuide: (product.setupGuide || '').slice(0, 1000),
    linkLabel: (product.linkLabel || 'Meta AI').slice(0, 80),
    extraLinksCount: Math.min(15, extraLinksCount),
    sortOrder,
    updatedAt: serverTimestamp(),
  };

  if (Array.isArray(product.durationOptions)) {
    docData.durationOptions = product.durationOptions.slice(0, 10).map((opt, idx) => ({
      id: (opt.id || `dur-${idx}`).slice(0, 64),
      label: (opt.label || `${(idx + 1) * 6} ঘন্টা`).trim().slice(0, 80) || `${(idx + 1) * 6} ঘন্টা`,
      price: Math.max(0, Math.min(100000, Number(opt.price) || 0)),
    }));
  }
  if (product.thumbnailUrl && product.thumbnailUrl.length <= 200000) {
    docData.thumbnailUrl = product.thumbnailUrl;
  }
  if (typeof product.hideBannerText === 'boolean') {
    docData.hideBannerText = product.hideBannerText;
  }
  if (typeof product.thumbZoom === 'number') {
    docData.thumbZoom = Math.min(200, Math.max(50, product.thumbZoom));
  }
  if (typeof product.thumbPosX === 'number') {
    docData.thumbPosX = Math.min(100, Math.max(0, product.thumbPosX));
  }
  if (typeof product.thumbPosY === 'number') {
    docData.thumbPosY = Math.min(100, Math.max(0, product.thumbPosY));
  }
  if (typeof product.thumbScrim === 'number') {
    docData.thumbScrim = Math.min(90, Math.max(0, product.thumbScrim));
  }
  if (product.thumbFit === 'cover' || product.thumbFit === 'contain') {
    docData.thumbFit = product.thumbFit;
  }

  return docData;
}

function serializeKeyPool(keyPool: ProductKeyStockItem[]) {
  return keyPool
    .filter((k) => Boolean(k && typeof k.key === 'string' && k.key.trim()))
    .slice(0, 100)
    .map((k, idx) => {
      const entry: Record<string, unknown> = {
        id: (k.id || `key-${idx}-${Date.now()}`).slice(0, 64),
        key: k.key.trim().slice(0, 200),
        used: Boolean(k.used),
      };
      if (k.durationLabel && k.durationLabel.trim()) {
        entry.durationLabel = k.durationLabel.trim().slice(0, 80);
      }
      if (k.usedByOrderId && k.usedByOrderId.trim()) {
        entry.usedByOrderId = k.usedByOrderId.trim().slice(0, 128);
      }
      if (k.usedAtLabel && k.usedAtLabel.trim()) {
        entry.usedAtLabel = k.usedAtLabel.trim().slice(0, 60);
      }
      return entry;
    });
}

function pickNextAutoStockKey(
  keyPool: ProductKeyStockItem[],
  durationLabel?: string
): { matchedItem: ProductKeyStockItem | null; updatedPool: ProductKeyStockItem[]; remainingCount: number } {
  const unusedList = keyPool.filter((k) => !k.used && k.key.trim().length > 0);
  if (unusedList.length === 0) {
    return { matchedItem: null, updatedPool: keyPool, remainingCount: 0 };
  }

  let chosen: ProductKeyStockItem | undefined;
  if (durationLabel && durationLabel.trim()) {
    chosen = unusedList.find(
      (k) => (k.durationLabel || '').trim() === durationLabel.trim()
    );
  }
  if (!chosen) {
    chosen = unusedList.find(
      (k) => !k.durationLabel || !k.durationLabel.trim() || k.durationLabel === 'ALL'
    );
  }
  if (!chosen) {
    chosen = unusedList[0];
  }

  const timeLabel = nowTimeLabel();
  return {
    matchedItem: chosen,
    updatedPool: keyPool.map((k) =>
      k.id === chosen!.id
        ? { ...k, used: true, usedAtLabel: timeLabel }
        : k
    ),
    remainingCount: Math.max(0, unusedList.length - 1),
  };
}

function buildProductSecretDoc(product: Product) {
  const extraLinks = (product.extraLinks ?? []).slice(0, 15).map((l, idx) => ({
    id: l.id || `lnk-${idx}`,
    label: (l.label || `লিংক ${idx + 1}`).slice(0, 80),
    url: normalizeUrl(l.url).slice(0, 500),
  }));

  const secretDoc: Record<string, unknown> = {
    productId: product.id,
    setupLink: normalizeUrl(product.setupLink || INITIAL_META_AI_URL).slice(0, 500),
    setupKey: (product.setupKey || `KEY-${product.id}`).slice(0, 200),
    extraLinks,
    updatedAt: serverTimestamp(),
  };

  if (Array.isArray(product.keyPool)) {
    secretDoc.keyPool = serializeKeyPool(product.keyPool);
  }

  return secretDoc;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | CategoryType>('ALL');

  // Auth State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const isCloudAdmin = isAdminAuthUser(authUser);

  // Storefront Cloud State (Public Read)
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudProductsLoaded, setCloudProductsLoaded] = useState(false);
  const [storeConfigLoaded, setStoreConfigLoaded] = useState(false);
  const [storeConfigExists, setStoreConfigExists] = useState(true);
  const [secretsMap, setSecretsMap] = useState<Record<string, ProductSecretData>>({});
  const [secretsLoaded, setSecretsLoaded] = useState(false);

  const [bkashNumber, setBkashNumber] = useState<string>(DEFAULT_BKASH_NUMBER);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(DEFAULT_WHATSAPP_NUMBER);
  const [bannerHeight, setBannerHeight] = useState<number>(152);
  const [autoNameFromThumbnail, setAutoNameFromThumbnail] = useState<boolean>(true);
  const [metaAiUrl, setMetaAiUrl] = useState<string>(INITIAL_META_AI_URL);
  const [shortcuts, setShortcuts] = useState<ShortcutLink[]>(INITIAL_SHORTCUTS);

  // User / Cloud Account State
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([
    {
      id: 'welcome-auto',
      sender: 'auto',
      text: INITIAL_SUPPORT_MESSAGE_TEXT,
      createdAt: 'এখনই',
    },
  ]);

  // Local Preferences (Admin PIN & Toast Preference)
  const [adminPasscode, setAdminPasscode] = useState<string>(() =>
    readStorage(STORAGE_KEYS.adminPin, DEFAULT_ADMIN_PASSCODE)
  );
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.adminUnlocked, true)
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.notifications, true)
  );

  // Modals & Toast
  const [fileSetupProduct, setFileSetupProduct] = useState<Product | null>(null);
  const [buyNowProduct, setBuyNowProduct] = useState<Product | null>(null);
  const [buyNowDurationIndex, setBuyNowDurationIndex] = useState<number>(0);
  const [thumbnailProduct, setThumbnailProduct] = useState<Product | null>(null);
  const [thumbnailInitialTab, setThumbnailInitialTab] = useState<'thumbnail' | 'controls'>('thumbnail');
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const seedingRef = useRef(false);
  const walletCreateInFlightRef = useRef<string | null>(null);

  useEffect(() => {
    safeSaveStorage(STORAGE_KEYS.adminPin, adminPasscode);
  }, [adminPasscode]);

  useEffect(() => {
    safeSaveStorage(STORAGE_KEYS.adminUnlocked, isAdminUnlocked);
  }, [isAdminUnlocked]);

  useEffect(() => {
    safeSaveStorage(STORAGE_KEYS.notifications, notificationsEnabled);
  }, [notificationsEnabled]);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success', force = false) => {
      if (!notificationsEnabled && !force) return;
      const id = String(Date.now());
      setToast({ id, text, type });
      setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, type === 'error' ? 5200 : 3200);
    },
    [notificationsEnabled]
  );

  const reportWriteError = useCallback(
    (error: unknown, operationType: OperationType, path: string, fallbackMessage: string) => {
      try {
        handleFirestoreError(error, operationType, path);
      } catch {
        // Error already logged to console by handleFirestoreError
      }
      const raw = error instanceof Error ? error.message : String(error || '');
      const msg = raw.includes('permission-denied')
        ? 'অনুমতি নেই বা তথ্য নিয়ম অনুযায়ী মেলেনি (Permission Denied)। লগইন ও তথ্য যাচাই করুন।'
        : fallbackMessage;
      showToast(msg, 'error', true);
    },
    [showToast]
  );

  // 1. Firebase Auth State Observer
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (isAdminAuthUser(user)) {
        setIsAdminUnlocked(true);
      }
      if (!user) {
        setOrders([]);
        setDeposits([]);
        setWalletBalance(0);
        setSecretsMap({});
        setSupportMessages([
          {
            id: 'welcome-auto',
            sender: 'auto',
            text: INITIAL_SUPPORT_MESSAGE_TEXT,
            createdAt: 'এখনই',
          },
        ]);
      }
    });
    return () => unsub();
  }, []);

  // 2. Public Real-Time StoreConfig Listener
  useEffect(() => {
    const configRef = doc(db, 'storeConfig', 'main');
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        setStoreConfigLoaded(true);
        if (!snap.exists()) {
          setStoreConfigExists(false);
          return;
        }
        setStoreConfigExists(true);
        const data = snap.data();
        if (typeof data.bkashNumber === 'string' && /^01[3-9]\d{8}$/.test(data.bkashNumber)) {
          setBkashNumber(data.bkashNumber);
        }
        if (
          typeof data.whatsappNumber === 'string' &&
          /^[0-9+\-\s]{10,20}$/.test(data.whatsappNumber)
        ) {
          setWhatsappNumber(data.whatsappNumber);
        }
        if (typeof data.bannerHeight === 'number') {
          setBannerHeight(Math.min(240, Math.max(115, data.bannerHeight)));
        }
        if (typeof data.autoNameFromThumbnail === 'boolean') {
          setAutoNameFromThumbnail(data.autoNameFromThumbnail);
        }
        if (typeof data.metaAiUrl === 'string' && data.metaAiUrl.trim()) {
          setMetaAiUrl(data.metaAiUrl);
        }
        if (Array.isArray(data.shortcuts)) {
          setShortcuts(sanitizeShortcuts(data.shortcuts).items);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'storeConfig/main');
      }
    );
    return () => unsub();
  }, []);

  // 3. Public Real-Time Products Catalog Listener
  useEffect(() => {
    const prodQuery = query(collection(db, 'products'), orderBy('sortOrder', 'asc'));
    const unsub = onSnapshot(
      prodQuery,
      (snapshot) => {
        const list: Product[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            title: String(data.title || 'অ্যাপ'),
            subtitle: String(data.subtitle || ''),
            badge: String(data.badge || 'INSTANT'),
            rating: typeof data.rating === 'number' ? data.rating : 4.9,
            category: (data.category as CategoryType) || 'TOOLS',
            price: typeof data.price === 'number' ? data.price : 2,
            gradient: String(data.gradient || 'from-[#3B82F6] to-[#4F46E5]'),
            iconKey: (data.iconKey as Product['iconKey']) || 'sparkles',
            setupGuide: String(data.setupGuide || ''),
            linkLabel: String(data.linkLabel || 'Meta AI'),
            extraLinksCount:
              typeof data.extraLinksCount === 'number' ? data.extraLinksCount : 0,
            durationOptions: Array.isArray(data.durationOptions)
              ? (data.durationOptions as ProductDurationOption[]).map((opt, oIdx) => ({
                  id: String(opt?.id || `dur-${oIdx}`),
                  label: String(opt?.label || `${(oIdx + 1) * 6} ঘন্টা`),
                  price: typeof opt?.price === 'number' ? opt.price : 2,
                }))
              : undefined,
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
            setupLink: '',
            setupKey: '',
            extraLinks: [],
            thumbnailUrl:
              typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : undefined,
            hideBannerText: Boolean(data.hideBannerText),
            thumbZoom: typeof data.thumbZoom === 'number' ? data.thumbZoom : undefined,
            thumbPosX: typeof data.thumbPosX === 'number' ? data.thumbPosX : undefined,
            thumbPosY: typeof data.thumbPosY === 'number' ? data.thumbPosY : undefined,
            thumbScrim: typeof data.thumbScrim === 'number' ? data.thumbScrim : undefined,
            thumbFit:
              data.thumbFit === 'contain'
                ? 'contain'
                : data.thumbFit === 'cover'
                ? 'cover'
                : undefined,
          };
        });
        setCloudProducts(list);
        setCloudProductsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );
    return () => unsub();
  }, []);

  // 4. Admin-Only ProductSecrets Listener
  useEffect(() => {
    if (!authReady || !isCloudAdmin) {
      setSecretsMap({});
      setSecretsLoaded(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'productSecrets'),
      (snapshot) => {
        const next: Record<string, ProductSecretData> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data();
          const pid = String(data.productId || d.id);
          next[pid] = {
            productId: pid,
            setupLink: String(data.setupLink || INITIAL_META_AI_URL),
            setupKey: String(data.setupKey || ''),
            extraLinks: Array.isArray(data.extraLinks)
              ? (data.extraLinks as ProductExtraLink[])
              : [],
            keyPool: Array.isArray(data.keyPool)
              ? (data.keyPool as ProductKeyStockItem[]).map((k, kIdx) => ({
                  id: String(k?.id || `key-${kIdx}`),
                  key: String(k?.key || ''),
                  durationLabel:
                    typeof k?.durationLabel === 'string' && k.durationLabel.trim()
                      ? k.durationLabel.trim()
                      : undefined,
                  used: Boolean(k?.used),
                  usedByOrderId:
                    typeof k?.usedByOrderId === 'string' ? k.usedByOrderId : undefined,
                  usedAtLabel:
                    typeof k?.usedAtLabel === 'string' ? k.usedAtLabel : undefined,
                }))
              : [],
          };
        });
        setSecretsMap(next);
        setSecretsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'productSecrets');
      }
    );
    return () => unsub();
  }, [authReady, isCloudAdmin]);

  // 5. Auto-Seed Firestore Catalog & Config when Owner signs in on an empty cloud DB
  useEffect(() => {
    if (
      !authReady ||
      !isCloudAdmin ||
      !cloudProductsLoaded ||
      !storeConfigLoaded ||
      seedingRef.current
    ) {
      return;
    }

    const needConfig = !storeConfigExists;
    const needProducts = cloudProducts.length === 0;

    if (!needConfig && !needProducts) {
      if (!secretsLoaded) return;
      let linksUpgraded = false;
      let durationsUpgraded = false;
      let phantomThumbUpgraded = false;
      let dripThumbUpgraded = false;
      let numericTitleHealed = false;
      try {
        linksUpgraded = localStorage.getItem('panelbazar_unique_links_v3') === 'done';
        durationsUpgraded = localStorage.getItem('panelbazar_duration_options_v4') === 'done';
        phantomThumbUpgraded = localStorage.getItem('panelbazar_phantom_thumb_v6') === 'done';
        dripThumbUpgraded = localStorage.getItem('panelbazar_dripwire_thumb_v7') === 'done';
        numericTitleHealed = localStorage.getItem('panelbazar_numeric_title_heal_v8') === 'done';
      } catch {
        linksUpgraded = true;
        durationsUpgraded = true;
        phantomThumbUpgraded = true;
        dripThumbUpgraded = true;
        numericTitleHealed = true;
      }
      if (
        linksUpgraded &&
        durationsUpgraded &&
        phantomThumbUpgraded &&
        dripThumbUpgraded &&
        numericTitleHealed
      ) {
        return;
      }

      seedingRef.current = true;
      const upgradeUntouchedLinks = async () => {
        try {
          const batch = writeBatch(db);
          let hasWrites = false;
          const updatedProductIds = new Set<string>();

          const musicInit = INITIAL_PRODUCTS.find((p) => p.id === 'music-song-app');
          if (musicInit && !cloudProducts.some((cp) => cp.id === 'music-song-app')) {
            batch.set(doc(db, 'products', musicInit.id), buildPublicProductDoc(musicInit, 0));
            batch.set(doc(db, 'productSecrets', musicInit.id), buildProductSecretDoc(musicInit));
            updatedProductIds.add(musicInit.id);
            hasWrites = true;
          }

          const usedUrls = new Set<string>();
          cloudProducts.forEach((cp) => {
            const existingUrl = (secretsMap[cp.id]?.setupLink || '').trim();
            if (existingUrl && existingUrl !== INITIAL_META_AI_URL) {
              usedUrls.add(existingUrl);
            }
          });

          const phantomTarget = !phantomThumbUpgraded
            ? cloudProducts.find(
                (cp) =>
                  !cp.thumbnailUrl &&
                  ((cp.linkLabel || '').toLowerCase().includes('phantom') || cp.id === cloudProducts[0]?.id)
              )
            : undefined;

          const dripTarget = !dripThumbUpgraded
            ? cloudProducts.find(
                (cp) =>
                  !cp.thumbnailUrl &&
                  cp.id !== phantomTarget?.id &&
                  (cp.id === cloudProducts[1]?.id ||
                    (cp.linkLabel || '').toLowerCase().includes('drip') ||
                    (cp.title || '').toLowerCase().includes('drip'))
              )
            : undefined;

          const applyCardMediaPatches = (p: Product): Product => {
            if (phantomTarget && p.id === phantomTarget.id && !p.thumbnailUrl) {
              const currentSecret = secretsMap[p.id];
              const rawLink = (currentSecret?.setupLink || p.setupLink || '').trim();
              const needsPhantomLink = !rawLink || rawLink === INITIAL_META_AI_URL;
              return {
                ...p,
                linkLabel:
                  !p.linkLabel || p.linkLabel === 'Meta AI' ? 'PHANTOM' : p.linkLabel,
                setupLink: needsPhantomLink ? 'https://ph4nt0m.lol' : rawLink,
                setupKey: currentSecret?.setupKey || p.setupKey || 'PHTM-ACCESS-KEY',
                extraLinks: currentSecret?.extraLinks ?? p.extraLinks ?? [],
                thumbnailUrl: '/assets/aistudio/Screenshot_20261125-145746_e190fa85.jpg',
                hideBannerText: true,
                thumbFit: 'cover',
                thumbPosX: 50,
                thumbPosY: 45,
                thumbZoom: 100,
                thumbScrim: 15,
              };
            }
            if (dripTarget && p.id === dripTarget.id && !p.thumbnailUrl) {
              const currentSecret = secretsMap[p.id];
              const rawLink = (currentSecret?.setupLink || p.setupLink || '').trim();
              const needsDripLink = !rawLink || rawLink === INITIAL_META_AI_URL;
              return {
                ...p,
                linkLabel:
                  !p.linkLabel || p.linkLabel === 'Meta AI' ? 'DRIP WIRE' : p.linkLabel,
                setupLink: needsDripLink ? 'https://app.dripwire.cc/' : rawLink,
                setupKey: currentSecret?.setupKey || p.setupKey || 'DRIP-WIRE-KEY',
                extraLinks: currentSecret?.extraLinks ?? p.extraLinks ?? [],
                thumbnailUrl: '/assets/aistudio/1795499080846_1d40df6d.jpg',
                hideBannerText: true,
                thumbFit: 'cover',
                thumbPosX: 50,
                thumbPosY: 50,
                thumbZoom: 100,
                thumbScrim: 10,
              };
            }
            return p;
          };

          cloudProducts.forEach((cp, idx) => {
            const initMatch = INITIAL_PRODUCTS.find((ip) => ip.id === cp.id);
            const secret = secretsMap[cp.id];
            const currentLink = (secret?.setupLink || '').trim();
            const isUntouchedPlaceholder =
              !currentLink ||
              currentLink === INITIAL_META_AI_URL ||
              (cp.id === 'music-song-app' && currentLink === 'https://open.spotify.com');

            if (initMatch && initMatch.setupLink !== INITIAL_META_AI_URL && isUntouchedPlaceholder) {
              const merged = applyCardMediaPatches({
                ...cp,
                linkLabel:
                  cp.linkLabel === 'Meta AI' || (cp.id === 'music-song-app' && cp.linkLabel === 'গান অ্যাপস')
                    ? initMatch.linkLabel
                    : cp.linkLabel,
                setupLink: initMatch.setupLink,
                setupKey: secret?.setupKey || initMatch.setupKey,
                extraLinks:
                  (secret?.extraLinks ?? []).length > 0
                    ? secret.extraLinks
                    : initMatch.extraLinks ?? [],
              });
              usedUrls.add(initMatch.setupLink);
              batch.set(
                doc(db, 'products', cp.id),
                buildPublicProductDoc(merged, typeof cp.sortOrder === 'number' ? cp.sortOrder : idx + 1)
              );
              batch.set(doc(db, 'productSecrets', cp.id), buildProductSecretDoc(merged));
              updatedProductIds.add(cp.id);
              hasWrites = true;
            } else if (!initMatch && isUntouchedPlaceholder) {
              const preset =
                UNIQUE_APP_LINK_PRESETS.find((item) => !usedUrls.has(item.url)) ??
                UNIQUE_APP_LINK_PRESETS[idx % UNIQUE_APP_LINK_PRESETS.length];
              usedUrls.add(preset.url);
              const merged = applyCardMediaPatches({
                ...cp,
                linkLabel:
                  !cp.linkLabel || cp.linkLabel === 'Meta AI' ? preset.label : cp.linkLabel,
                setupLink: preset.url,
                setupKey: secret?.setupKey || `KEY-${cp.id}`,
                extraLinks: secret?.extraLinks ?? [],
              });
              batch.set(
                doc(db, 'products', cp.id),
                buildPublicProductDoc(merged, typeof cp.sortOrder === 'number' ? cp.sortOrder : idx + 1)
              );
              batch.set(doc(db, 'productSecrets', cp.id), buildProductSecretDoc(merged));
              updatedProductIds.add(cp.id);
              hasWrites = true;
            }
          });

          cloudProducts.forEach((cp, idx) => {
            const needDurationBackfill = !durationsUpgraded && !Array.isArray(cp.durationOptions);
            const isPhantomTarget = Boolean(phantomTarget && cp.id === phantomTarget.id);
            const isDripTarget = Boolean(dripTarget && cp.id === dripTarget.id);
            const isAccidentalNumericTitle =
              !numericTitleHealed && /^\d{6,}$/.test((cp.title || '').trim());
            const healedTitle = isAccidentalNumericTitle
              ? cp.id === 'ff-diamond-100'
                ? 'PHANTOM'
                : cp.id === 'netflix-1m'
                ? 'DRIP WIRE'
                : INITIAL_PRODUCTS.find((ip) => ip.id === cp.id)?.title || cp.title
              : cp.title;

            if (
              (needDurationBackfill || isPhantomTarget || isDripTarget || isAccidentalNumericTitle) &&
              !updatedProductIds.has(cp.id)
            ) {
              const initMatch = INITIAL_PRODUCTS.find((ip) => ip.id === cp.id);
              const nextProduct = applyCardMediaPatches({
                ...cp,
                title: healedTitle,
                durationOptions: needDurationBackfill
                  ? initMatch?.durationOptions ?? createDefaultDurationOptions(cp.price)
                  : cp.durationOptions,
              });
              batch.set(
                doc(db, 'products', cp.id),
                buildPublicProductDoc(
                  nextProduct,
                  typeof cp.sortOrder === 'number' ? cp.sortOrder : idx + 1
                )
              );
              if (isPhantomTarget || isDripTarget) {
                const rawSecretUrl = (secretsMap[cp.id]?.setupLink || '').trim();
                if (!rawSecretUrl || rawSecretUrl === INITIAL_META_AI_URL) {
                  batch.set(doc(db, 'productSecrets', cp.id), buildProductSecretDoc(nextProduct));
                }
              }
              updatedProductIds.add(cp.id);
              hasWrites = true;
            }
          });

          if (
            shortcuts.length === 1 &&
            shortcuts[0]?.id === 'meta-ai-main'
          ) {
            batch.update(doc(db, 'storeConfig', 'main'), {
              shortcuts: INITIAL_SHORTCUTS,
              updatedAt: serverTimestamp(),
            });
            hasWrites = true;
          }

          if (hasWrites) {
            await batch.commit();
            showToast(
              !dripThumbUpgraded
                ? '২ নাম্বার অ্যাপে DRIP WIRE ছবি বসানো ও চালু করা হয়েছে!'
                : !phantomThumbUpgraded
                ? '১ নাম্বার PHANTOM অ্যাপে আপনার নতুন ছবি চালু করা হয়েছে!'
                : 'সব অ্যাপ ও নাম আপডেট করা হয়েছে!',
              'success',
              true
            );
          }
          try {
            localStorage.setItem('panelbazar_unique_links_v3', 'done');
            localStorage.setItem('panelbazar_duration_options_v4', 'done');
            localStorage.setItem('panelbazar_phantom_thumb_v6', 'done');
            localStorage.setItem('panelbazar_dripwire_thumb_v7', 'done');
            localStorage.setItem('panelbazar_numeric_title_heal_v8', 'done');
          } catch {
            // Ignore storage errors
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'products/storeConfig');
        } finally {
          seedingRef.current = false;
        }
      };

      void upgradeUntouchedLinks();
      return;
    }

    seedingRef.current = true;

    const seedCloudDatabase = async () => {
      try {
        const batch = writeBatch(db);

        if (needConfig) {
          const localBkash = readStorage<string>(STORAGE_KEYS.bkashNumber, DEFAULT_BKASH_NUMBER);
          const validBkash = /^01[3-9]\d{8}$/.test(localBkash)
            ? localBkash
            : DEFAULT_BKASH_NUMBER;
          const localBanner = readStorage<number>(STORAGE_KEYS.bannerHeight, 152);
          const localAutoName = readStorage<boolean>(STORAGE_KEYS.autoName, true);
          const localMeta = readStorage<string>(STORAGE_KEYS.metaUrl, INITIAL_META_AI_URL);
          const localShortcuts = sanitizeShortcuts(
            readStorage<unknown>(STORAGE_KEYS.shortcuts, INITIAL_SHORTCUTS)
          ).items.slice(0, 20);

          batch.set(doc(db, 'storeConfig', 'main'), {
            bkashNumber: validBkash,
            whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
            bannerHeight: Math.min(240, Math.max(115, Number(localBanner) || 152)),
            autoNameFromThumbnail: Boolean(localAutoName),
            metaAiUrl: normalizeUrl(localMeta).slice(0, 500),
            shortcuts: localShortcuts.map((s) => ({
              id: s.id.slice(0, 128),
              title: s.title.slice(0, 120),
              url: s.url.slice(0, 500),
            })),
            updatedAt: serverTimestamp(),
          });
        }

        if (needProducts) {
          const localProds = sanitizeProducts(
            readStorage<unknown>(STORAGE_KEYS.products, INITIAL_PRODUCTS)
          ).items;
          localProds.forEach((p, idx) => {
            batch.set(doc(db, 'products', p.id), buildPublicProductDoc(p, idx));
            batch.set(doc(db, 'productSecrets', p.id), buildProductSecretDoc(p));
          });
        }

        await batch.commit();
        try {
          localStorage.setItem('panelbazar_music_upgrade_v1', 'done');
        } catch {
          // Ignore storage errors
        }
        showToast('স্টোরের সব প্রোডাক্ট ও সেটিংস ক্লাউডে সিঙ্ক করা হয়েছে!', 'success', true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeConfig/products');
      } finally {
        seedingRef.current = false;
      }
    };

    void seedCloudDatabase();
  }, [
    authReady,
    isCloudAdmin,
    cloudProductsLoaded,
    storeConfigLoaded,
    storeConfigExists,
    cloudProducts,
    secretsLoaded,
    secretsMap,
    shortcuts,
    showToast,
  ]);

  // 6. Authenticated Wallet Listener (creates wallet doc if missing)
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    const walletRef = doc(db, 'wallets', authUser.uid);
    const unsub = onSnapshot(
      walletRef,
      (snap) => {
        if (!snap.exists()) {
          if (walletCreateInFlightRef.current !== authUser.uid) {
            walletCreateInFlightRef.current = authUser.uid;
            void setDoc(walletRef, {
              userId: authUser.uid,
              balance: 0,
              email: (authUser.email || '').slice(0, 200),
              displayName: (authUser.displayName || '').slice(0, 120),
              updatedAt: serverTimestamp(),
            })
              .catch((err) => {
                reportWriteError(
                  err,
                  OperationType.CREATE,
                  `wallets/${authUser.uid}`,
                  'ওয়ালেট প্রোফাইল তৈরি করা যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।'
                );
              })
              .finally(() => {
                walletCreateInFlightRef.current = null;
              });
          }
          setWalletBalance(0);
          return;
        }
        const data = snap.data();
        setWalletBalance(typeof data.balance === 'number' ? data.balance : 0);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `wallets/${authUser.uid}`);
      }
    );

    return () => unsub();
  }, [authReady, authUser, reportWriteError]);

  // 7. Authenticated Orders Listener
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    const ordersQuery = isCloudAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', authUser.uid));

    const unsub = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const mapped = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              sortMillis: toTimeMillis(data.createdAt),
              item: {
                id: String(data.id || d.id),
                userId: typeof data.userId === 'string' ? data.userId : undefined,
                userEmail: typeof data.userEmail === 'string' ? data.userEmail : undefined,
                productId: String(data.productId || ''),
                productTitle: String(data.productTitle || ''),
                productSubtitle: String(data.productSubtitle || ''),
                price: typeof data.price === 'number' ? data.price : 0,
                durationIndex:
                  typeof data.durationIndex === 'number' ? data.durationIndex : undefined,
                durationLabel:
                  typeof data.durationLabel === 'string' ? data.durationLabel : undefined,
                createdAt: String(data.createdAtLabel || 'সম্পন্ন'),
                setupLink: String(data.setupLink || ''),
                setupKey: String(data.setupKey || ''),
                extraLinks: Array.isArray(data.extraLinks)
                  ? (data.extraLinks as ProductExtraLink[])
                  : [],
                thumbnailUrl:
                  typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : undefined,
                paymentMethod: data.paymentMethod as OrderItem['paymentMethod'],
                trxId: typeof data.trxId === 'string' ? data.trxId : undefined,
                senderNumber:
                  typeof data.senderNumber === 'string' ? data.senderNumber : undefined,
                screenshotUrl:
                  typeof data.screenshotUrl === 'string' ? data.screenshotUrl : undefined,
                aiVerified:
                  typeof data.aiVerified === 'boolean' ? data.aiVerified : undefined,
                aiSummary:
                  typeof data.aiSummary === 'string' ? data.aiSummary : undefined,
                status: (data.status as OrderItem['status']) || 'pending',
              } satisfies OrderItem,
            };
          })
          .sort((a, b) => b.sortMillis - a.sortMillis)
          .map((entry) => entry.item);

        setOrders(mapped);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => unsub();
  }, [authReady, authUser, isCloudAdmin]);

  // 8. Authenticated Deposits Listener
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    const depositsQuery = isCloudAdmin
      ? collection(db, 'deposits')
      : query(collection(db, 'deposits'), where('userId', '==', authUser.uid));

    const unsub = onSnapshot(
      depositsQuery,
      (snapshot) => {
        const mapped = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              sortMillis: toTimeMillis(data.createdAt),
              item: {
                id: String(data.id || d.id),
                userId: typeof data.userId === 'string' ? data.userId : undefined,
                userEmail: typeof data.userEmail === 'string' ? data.userEmail : undefined,
                amount: typeof data.amount === 'number' ? data.amount : 0,
                trxId: String(data.trxId || ''),
                senderNumber:
                  typeof data.senderNumber === 'string' ? data.senderNumber : undefined,
                screenshotUrl:
                  typeof data.screenshotUrl === 'string' ? data.screenshotUrl : undefined,
                createdAt: String(data.createdAtLabel || 'এখনই'),
                status: (data.status as DepositRequest['status']) || 'pending',
              } satisfies DepositRequest,
            };
          })
          .sort((a, b) => b.sortMillis - a.sortMillis)
          .map((entry) => entry.item);

        setDeposits(mapped);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'deposits');
      }
    );

    return () => unsub();
  }, [authReady, authUser, isCloudAdmin]);

  // 9. Authenticated Support Messages Listener
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    const supportQuery = isCloudAdmin
      ? collection(db, 'supportMessages')
      : query(collection(db, 'supportMessages'), where('userId', '==', authUser.uid));

    const unsub = onSnapshot(
      supportQuery,
      (snapshot) => {
        const mapped = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              sortMillis: toTimeMillis(data.createdAt),
              item: {
                id: String(data.id || d.id),
                userId: typeof data.userId === 'string' ? data.userId : undefined,
                userEmail: typeof data.userEmail === 'string' ? data.userEmail : undefined,
                sender: (data.sender as SupportMessage['sender']) || 'user',
                text: String(data.text || ''),
                photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
                topic: typeof data.topic === 'string' ? data.topic : undefined,
                createdAt: String(data.createdAtLabel || 'এখনই'),
              } satisfies SupportMessage,
            };
          })
          .sort((a, b) => a.sortMillis - b.sortMillis)
          .map((entry) => entry.item);

        if (mapped.length === 0) {
          setSupportMessages([
            {
              id: 'welcome-auto',
              sender: 'auto',
              text: INITIAL_SUPPORT_MESSAGE_TEXT,
              createdAt: 'এখনই',
            },
          ]);
        } else {
          setSupportMessages(mapped);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'supportMessages');
      }
    );

    return () => unsub();
  }, [authReady, authUser, isCloudAdmin]);

  // Merge public products with admin secrets OR customer's approved orders
  const displayProducts = useMemo(() => {
    const baseList =
      cloudProducts.length > 0
        ? cloudProducts
        : INITIAL_PRODUCTS.map((p, idx) => ({
            ...p,
            sortOrder: idx,
            extraLinksCount: (p.extraLinks ?? []).length,
            setupLink: '',
            setupKey: '',
            extraLinks: [],
          }));

    return baseList.map((p) => {
      if (isCloudAdmin) {
        const secret = secretsMap[p.id];
        const fallbackInit = INITIAL_PRODUCTS.find((ip) => ip.id === p.id);
        return {
          ...p,
          setupLink: secret?.setupLink || fallbackInit?.setupLink || INITIAL_META_AI_URL,
          setupKey: secret?.setupKey || fallbackInit?.setupKey || `KEY-${p.id}`,
          extraLinks: secret?.extraLinks ?? [],
          keyPool: secret?.keyPool ?? [],
        };
      }
      const approvedOrder = orders.find(
        (o) => o.productId === p.id && o.status === 'approved'
      );
      if (approvedOrder) {
        return {
          ...p,
          setupLink: approvedOrder.setupLink,
          setupKey: approvedOrder.setupKey,
          extraLinks: approvedOrder.extraLinks ?? [],
        };
      }
      return p;
    });
  }, [cloudProducts, isCloudAdmin, secretsMap, orders]);

  const effectiveAdminUnlocked = isCloudAdmin && isAdminUnlocked;

  const handleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (isAdminAuthUser(result.user)) {
        setIsAdminUnlocked(true);
        showToast('Owner Google অ্যাকাউন্ট লগইন সফল হয়েছে!', 'success', true);
      } else {
        showToast('Google লগইন সফল হয়েছে!', 'success', true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || '');
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) return;
      if (msg.includes('popup-blocked')) {
        showToast(
          'ব্রাউজার পপআপ ব্লক করেছে! Chrome ব্রাউজারে খুলে বা পপআপ অনুমতি দিয়ে লগইন করুন।',
          'error',
          true
        );
        return;
      }
      if (msg.includes('network-request-failed')) {
        showToast('ইন্টারনেট সংযোগ দুর্বল! নেট চেক করে আবার চেষ্টা করুন।', 'error', true);
        return;
      }
      showToast(
        'Google লগইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।',
        'error',
        true
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('অ্যাকাউন্ট থেকে লগআউট করা হয়েছে।', 'info', true);
    } catch {
      showToast('লগআউট করতে সমস্যা হয়েছে।', 'error', true);
    }
  };

  const saveStoreConfig = async (
    overrides: {
      bkashNumber?: string;
      whatsappNumber?: string;
      bannerHeight?: number;
      autoNameFromThumbnail?: boolean;
      metaAiUrl?: string;
      shortcuts?: ShortcutLink[];
    },
    successToastText?: string
  ) => {
    if (!isCloudAdmin) {
      showToast('ক্লাউড সেটিংস বদলাতে Owner Google অ্যাকাউন্ট দিয়ে লগইন করুন।', 'error', true);
      return;
    }

    const nextBkash = overrides.bkashNumber ?? bkashNumber;
    const validBkash = /^01[3-9]\d{8}$/.test(nextBkash) ? nextBkash : DEFAULT_BKASH_NUMBER;
    const rawWa = (overrides.whatsappNumber ?? whatsappNumber).trim().replace(/[^0-9+\-\s]/g, '');
    const validWhatsapp = /^[0-9+\-\s]{10,20}$/.test(rawWa) ? rawWa : DEFAULT_WHATSAPP_NUMBER;
    const nextHeight = Math.min(240, Math.max(115, overrides.bannerHeight ?? bannerHeight));
    const nextAutoName = overrides.autoNameFromThumbnail ?? autoNameFromThumbnail;
    const nextMeta = normalizeUrl(overrides.metaAiUrl ?? metaAiUrl).slice(0, 500);
    const nextShortcuts = sanitizeShortcuts(overrides.shortcuts ?? shortcuts).items
      .slice(0, 20)
      .map((s) => ({
        id: s.id.slice(0, 128),
        title: s.title.slice(0, 120),
        url: s.url.slice(0, 500),
      }));

    try {
      await setDoc(doc(db, 'storeConfig', 'main'), {
        bkashNumber: validBkash,
        whatsappNumber: validWhatsapp,
        bannerHeight: nextHeight,
        autoNameFromThumbnail: nextAutoName,
        metaAiUrl: nextMeta,
        shortcuts: nextShortcuts,
        updatedAt: serverTimestamp(),
      });
      if (successToastText) {
        showToast(successToastText);
      }
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'storeConfig/main',
        'স্টোর সেটিংস ক্লাউডে সেভ করা যায়নি। তথ্য সঠিক আছে কিনা দেখুন।'
      );
    }
  };

  const handleRunAutoHeal = (silent = false): AutoHealResult => {
    const result = runSystemHealthCheckAndHeal({
      products: displayProducts,
      orders,
      deposits,
      shortcuts,
      supportMessages,
      walletBalance,
      bkashNumber,
      bannerHeight,
      metaAiUrl,
      adminPasscode,
    });

    if (!silent) {
      if (result.fixedIssues.length > 0) {
        showToast(
          `${toBengaliNumber(result.fixedIssues.length)}টি সমস্যা অটো সমাধান করা হয়েছে!`,
          'success',
          true
        );
      } else {
        showToast('অটো চেক সম্পন্ন: ক্লাউড ডাটা ও অ্যাপ পুরোপুরি সুস্থ আছে!', 'success', true);
      }
    }

    return result;
  };

  useEffect(() => {
    const shouldIgnoreNoise = (reasonText: string) => {
      const lower = reasonText.toLowerCase();
      return (
        lower.includes('websocket') ||
        lower.includes('vite') ||
        lower.includes('hmr') ||
        lower.includes('resizeobserver') ||
        lower.includes('loading chunk')
      );
    };

    const onWindowError = (event: ErrorEvent) => {
      const msg = `${event.message || ''} ${event.filename || ''}`;
      if (shouldIgnoreNoise(msg)) return;
      showToast(
        'অ্যাপসে একটি সাময়িক সমস্যা শনাক্ত হয়েছে। প্রয়োজনে ফটোসহ সাপোর্টে জানান।',
        'error',
        true
      );
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error ? event.reason.message : String(event.reason || '');
      if (shouldIgnoreNoise(reason)) return;
      showToast(
        'অ্যাপসে একটি সাময়িক সমস্যা শনাক্ত হয়েছে। প্রয়োজনে ফটোসহ সাপোর্টে জানান।',
        'error',
        true
      );
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, [showToast]);

  const handleSendSupportMessage = async (payload: {
    text: string;
    photoUrl?: string;
    topic?: string;
  }) => {
    const timeStr = nowTimeLabel();
    let replyText = buildAutoSupportReply(
      payload.text,
      Boolean(payload.photoUrl),
      bkashNumber
    );

    if (payload.photoUrl) {
      const aiRes = await analyzeSupportPhoto({
        imageDataUrl: payload.photoUrl,
        userText: payload.text,
        bkashNumber,
        whatsappNumber,
      });
      if (aiRes.ok && aiRes.aiUsed && aiRes.result?.replyBn) {
        replyText = `🤖 AI রোবট ফটো বিশ্লেষণ (${aiRes.result.detectedTopic}):\n${aiRes.result.replyBn}`;
      }
    }

    if (!authUser || !authUser.emailVerified) {
      const guestUserMsg: SupportMessage = {
        id: `USR-${Date.now()}`,
        sender: 'user',
        text: payload.text,
        photoUrl: payload.photoUrl,
        topic: payload.topic,
        createdAt: timeStr,
      };
      const guestAutoMsg: SupportMessage = {
        id: `AUTO-${Date.now() + 1}`,
        sender: 'auto',
        text: replyText,
        createdAt: timeStr,
      };
      setSupportMessages((prev) => [...prev, guestUserMsg, guestAutoMsg]);
      showToast('অটো সাপোর্ট উত্তর দেখানো হয়েছে!', 'info');
      return;
    }

    const userMsgId = `USR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const autoMsgId = `AUTO-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`;

    const userDoc: Record<string, unknown> = {
      id: userMsgId,
      userId: authUser.uid,
      userEmail: (authUser.email || '').slice(0, 200),
      sender: 'user',
      text: payload.text.slice(0, 1500),
      createdAtLabel: timeStr,
      createdAt: serverTimestamp(),
    };
    if (payload.photoUrl && payload.photoUrl.length <= 200000) {
      userDoc.photoUrl = payload.photoUrl;
    }
    if (payload.topic) {
      userDoc.topic = payload.topic.slice(0, 120);
    }

    const autoDoc: Record<string, unknown> = {
      id: autoMsgId,
      userId: authUser.uid,
      userEmail: (authUser.email || '').slice(0, 200),
      sender: 'auto',
      text: replyText.slice(0, 1500),
      createdAtLabel: timeStr,
      createdAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'supportMessages', userMsgId), userDoc);
      batch.set(doc(db, 'supportMessages', autoMsgId), autoDoc);
      await batch.commit();
      showToast('অ্যাডমিনের কাছে ফটো/মেসেজ ও অটো উত্তর পাঠানো হয়েছে!', 'info');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'supportMessages',
        'সাপোর্ট মেসেজ পাঠানো যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleAdminReplySupport = async (text: string, targetUserId?: string) => {
    if (!isCloudAdmin || !authUser) return;
    const recipientUid = targetUserId || authUser.uid;
    const msgId = `ADM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const timeStr = nowTimeLabel();
    try {
      await setDoc(doc(db, 'supportMessages', msgId), {
        id: msgId,
        userId: recipientUid,
        userEmail: 'Admin',
        sender: 'admin',
        text: text.slice(0, 1500),
        createdAtLabel: timeStr,
        createdAt: serverTimestamp(),
      });
      showToast('কাস্টমারকে ক্লাউডে অ্যাডমিন রিপ্লাই পাঠানো হয়েছে!');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.CREATE,
        `supportMessages/${msgId}`,
        'অ্যাডমিন রিপ্লাই পাঠানো যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} কপি করা হয়েছে!`, 'success', true);
    } catch {
      showToast(`${label}: ${text}`, 'info', true);
    }
  };

  const usedTrxIds = [
    ...orders
      .filter((o) => o.status !== 'rejected' && o.trxId)
      .map((o) => o.trxId as string),
    ...deposits
      .filter((d) => d.status !== 'rejected' && d.trxId)
      .map((d) => d.trxId),
  ];

  const approvedProductIds = orders
    .filter((o) => o.status === 'approved')
    .map((o) => o.productId);

  const handleSubmitDeposit = async (payload: {
    amount: number;
    trxId: string;
    senderNumber?: string;
    screenshotUrl?: string;
  }): Promise<boolean> => {
    if (!authUser || !authUser.emailVerified) {
      showToast('ডিপোজিট সাবমিট করতে Google লগইন করুন।', 'error', true);
      return false;
    }

    const normalizedTrx = payload.trxId.trim().toUpperCase();
    try {
      const trxSnap = await getDoc(doc(db, 'usedTrxIds', normalizedTrx));
      if (trxSnap.exists()) {
        showToast('এই TrxID ইতোমধ্যে ব্যবহার করা হয়েছে! নতুন পেমেন্টের TrxID দিন।', 'error', true);
        return false;
      }

      const depId = `DEP-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`;
      const timeStr = nowTimeLabel();
      const depDoc: Record<string, unknown> = {
        id: depId,
        userId: authUser.uid,
        userEmail: (authUser.email || '').slice(0, 200),
        amount: Math.max(1, Math.min(50000, payload.amount)),
        trxId: normalizedTrx,
        status: 'pending',
        createdAtLabel: timeStr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.senderNumber) {
        depDoc.senderNumber = payload.senderNumber.slice(0, 20);
      }
      if (payload.screenshotUrl && payload.screenshotUrl.length <= 200000) {
        depDoc.screenshotUrl = payload.screenshotUrl;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'usedTrxIds', normalizedTrx), {
        trxId: normalizedTrx,
        userId: authUser.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'deposits', depId), depDoc);
      await batch.commit();

      showToast(
        `ডিপোজিট রিকোয়েস্ট (${toBengaliNumber(payload.amount)}৳ • ${normalizedTrx}) অ্যাডমিনের কাছে পাঠানো হয়েছে!`
      );
      return true;
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'deposits',
        'ডিপোজিট রিকোয়েস্ট পাঠানো যায়নি। TrxID ও তথ্য চেক করুন।'
      );
      return false;
    }
  };

  const handleApproveOrder = async (orderId: string) => {
    if (!isCloudAdmin) return;
    const ord = orders.find((o) => o.id === orderId);
    if (!ord || ord.status === 'approved') return;

    const secret = secretsMap[ord.productId];
    const fallback = INITIAL_PRODUCTS.find((p) => p.id === ord.productId);
    const setupLink = normalizeUrl(
      secret?.setupLink || fallback?.setupLink || INITIAL_META_AI_URL
    ).slice(0, 500);
    const extraLinks = (secret?.extraLinks ?? []).slice(0, 15).map((l, idx) => ({
      id: (l.id || `lnk-${idx}`).slice(0, 128),
      label: (l.label || `লিংক ${idx + 1}`).slice(0, 80),
      url: normalizeUrl(l.url || '').slice(0, 500),
    }));

    const existingPool = secret?.keyPool ?? [];
    const { matchedItem, updatedPool, remainingCount } = pickNextAutoStockKey(
      existingPool,
      ord.durationLabel
    );

    const setupKey = (
      matchedItem?.key ||
      secret?.setupKey ||
      fallback?.setupKey ||
      `KEY-${ord.productId}`
    ).slice(0, 200);

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        status: 'approved',
        setupLink,
        setupKey,
        extraLinks,
        updatedAt: serverTimestamp(),
      });

      if (matchedItem && secret) {
        const markedPool = updatedPool.map((k) =>
          k.id === matchedItem.id ? { ...k, usedByOrderId: orderId } : k
        );
        batch.update(doc(db, 'productSecrets', ord.productId), {
          keyPool: serializeKeyPool(markedPool),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      showToast(
        matchedItem
          ? `অর্ডার অ্যাপ্রুভ হয়েছে! স্টক থেকে অটো Key (${setupKey}) বসানো হয়েছে • বাকি স্টক: ${toBengaliNumber(remainingCount)}টি`
          : 'অর্ডারটি অ্যাপ্রুভ করা হয়েছে! কাস্টমারের ফোনে সেটআপ কি আনলক হয়েছে।'
      );
    } catch (error) {
      reportWriteError(
        error,
        OperationType.UPDATE,
        `orders/${orderId}`,
        'অর্ডার অ্যাপ্রুভ করা যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    if (!isCloudAdmin) return;
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      if (ord.trxId) {
        batch.delete(doc(db, 'usedTrxIds', ord.trxId));
      }
      await batch.commit();
      showToast('অর্ডারটি বাতিল করা হয়েছে।', 'info');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.UPDATE,
        `orders/${orderId}`,
        'অর্ডার বাতিল করা যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleApproveDeposit = async (depositId: string) => {
    if (!isCloudAdmin) return;
    const target = deposits.find((d) => d.id === depositId);
    if (!target || target.status === 'approved' || !target.userId) return;

    try {
      const walletRef = doc(db, 'wallets', target.userId);
      const walletSnap = await getDoc(walletRef);
      const currentBal = walletSnap.exists()
        ? Number(walletSnap.data().balance) || 0
        : 0;

      const batch = writeBatch(db);
      batch.update(doc(db, 'deposits', depositId), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      if (walletSnap.exists()) {
        batch.update(walletRef, {
          balance: Math.min(500000, currentBal + target.amount),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(walletRef, {
          userId: target.userId,
          balance: Math.min(500000, target.amount),
          email: target.userEmail || '',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();

      showToast(`ডিপোজিট অ্যাপ্রুভ হয়েছে! কাস্টমারের ওয়ালেটে +${toBengaliNumber(target.amount)}৳ যোগ হয়েছে।`);
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        `deposits/${depositId}`,
        'ডিপোজিট অ্যাপ্রুভ করা যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleRejectDeposit = async (depositId: string) => {
    if (!isCloudAdmin) return;
    const target = deposits.find((d) => d.id === depositId);
    if (!target) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'deposits', depositId), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      if (target.trxId) {
        batch.delete(doc(db, 'usedTrxIds', target.trxId));
      }
      await batch.commit();
      showToast('ডিপোজিট রিকোয়েস্ট বাতিল করা হয়েছে।', 'info');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.UPDATE,
        `deposits/${depositId}`,
        'ডিপোজিট বাতিল করা যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleAdjustWallet = async (delta: number) => {
    if (!isCloudAdmin || !authUser) return;
    const nextBalance = Math.max(0, Math.min(500000, walletBalance + delta));
    try {
      await updateDoc(doc(db, 'wallets', authUser.uid), {
        balance: nextBalance,
        updatedAt: serverTimestamp(),
      });
      showToast(
        delta >= 0
          ? `ওয়ালেটে +${toBengaliNumber(delta)}৳ বাড়ানো হয়েছে`
          : `ওয়ালেট থেকে ${toBengaliNumber(Math.abs(delta))}৳ কমানো হয়েছে`
      );
    } catch (error) {
      reportWriteError(
        error,
        OperationType.UPDATE,
        `wallets/${authUser.uid}`,
        'ওয়ালেট ব্যালেন্স পরিবর্তন করা যায়নি।'
      );
    }
  };

  const handleConfirmPurchase = async (
    product: Product,
    proof: {
      paymentMethod: 'bKash Send Money' | 'Wallet';
      trxId?: string;
      senderNumber?: string;
      screenshotUrl?: string;
      aiVerified?: boolean;
      aiSummary?: string;
      durationIndex?: number;
      durationLabel?: string;
    }
  ): Promise<boolean> => {
    if (!authUser || !authUser.emailVerified) {
      showToast('অর্ডার করতে অনুগ্রহ করে Google দিয়ে লগইন করুন।', 'error', true);
      return false;
    }

    if (cloudProducts.length === 0) {
      showToast(
        'স্টোর ডাটা এখনো ক্লাউডে সিঙ্ক হয়নি। ওনার একবার লগইন করলে অটো চালু হয়ে যাবে।',
        'error',
        true
      );
      return false;
    }

    const liveProduct = displayProducts.find((p) => p.id === product.id) ?? product;
    const validDurationIdx =
      typeof proof.durationIndex === 'number' &&
      Array.isArray(liveProduct.durationOptions) &&
      proof.durationIndex >= 0 &&
      proof.durationIndex < liveProduct.durationOptions.length
        ? proof.durationIndex
        : undefined;
    const selectedDuration =
      typeof validDurationIdx === 'number' && liveProduct.durationOptions
        ? liveProduct.durationOptions[validDurationIdx]
        : undefined;
    const effectivePrice = selectedDuration ? selectedDuration.price : liveProduct.price;
    const safeProductTitle = (liveProduct.title.trim() || 'ডিজিটাল প্রোডাক্ট').slice(0, 120);

    const orderId = `ORD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`;
    const timeStr = nowTimeLabel();
    const isWallet = proof.paymentMethod === 'Wallet';

    try {
      if (isWallet) {
        const walletRef = doc(db, 'wallets', authUser.uid);
        const walletSnap = await getDoc(walletRef);
        const serverBalance = walletSnap.exists()
          ? Math.max(0, Number(walletSnap.data().balance) || 0)
          : walletBalance;

        if (!walletSnap.exists() || serverBalance < effectivePrice) {
          showToast('ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই।', 'error', true);
          return false;
        }

        const orderDoc: Record<string, unknown> = {
          id: orderId,
          userId: authUser.uid,
          userEmail: (authUser.email || '').slice(0, 200),
          productId: liveProduct.id,
          productTitle: safeProductTitle,
          productSubtitle: (liveProduct.subtitle || '').slice(0, 160),
          price: effectivePrice,
          paymentMethod: 'Wallet',
          status: isCloudAdmin ? 'approved' : 'pending',
          createdAtLabel: timeStr,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof validDurationIdx === 'number' && selectedDuration) {
          orderDoc.durationIndex = validDurationIdx;
          orderDoc.durationLabel = selectedDuration.label.slice(0, 80);
        }
        if (liveProduct.thumbnailUrl && liveProduct.thumbnailUrl.length <= 200000) {
          orderDoc.thumbnailUrl = liveProduct.thumbnailUrl;
        }
        let usedStockItem: ProductKeyStockItem | null = null;
        let nextPoolForAdmin: ProductKeyStockItem[] | null = null;
        if (isCloudAdmin) {
          const adminSecret = secretsMap[liveProduct.id];
          const picked = pickNextAutoStockKey(
            adminSecret?.keyPool ?? [],
            selectedDuration?.label
          );
          usedStockItem = picked.matchedItem;
          nextPoolForAdmin = picked.updatedPool;
          orderDoc.setupLink = normalizeUrl(liveProduct.setupLink).slice(0, 500);
          orderDoc.setupKey = (
            usedStockItem?.key ||
            liveProduct.setupKey ||
            `KEY-${liveProduct.id}`
          ).slice(0, 200);
          orderDoc.extraLinks = (liveProduct.extraLinks ?? []).slice(0, 15).map((l, idx) => ({
            id: (l.id || `lnk-${idx}`).slice(0, 128),
            label: (l.label || `লিংক ${idx + 1}`).slice(0, 80),
            url: normalizeUrl(l.url || '').slice(0, 500),
          }));
        }

        const batch = writeBatch(db);
        batch.update(walletRef, {
          balance: Math.max(0, serverBalance - effectivePrice),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'orders', orderId), orderDoc);
        if (isCloudAdmin && usedStockItem && nextPoolForAdmin) {
          const marked = nextPoolForAdmin.map((k) =>
            k.id === usedStockItem!.id ? { ...k, usedByOrderId: orderId } : k
          );
          batch.update(doc(db, 'productSecrets', liveProduct.id), {
            keyPool: serializeKeyPool(marked),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();

        showToast(
          isCloudAdmin
            ? `${safeProductTitle}${selectedDuration ? ` (${selectedDuration.label})` : ''} অর্ডার সম্পন্ন হয়েছে!`
            : `${safeProductTitle}${selectedDuration ? ` (${selectedDuration.label})` : ''} ওয়ালেট পেমেন্ট সম্পন্ন! অ্যাডমিন কি ও লিংক আনলক করে দেবেন।`
        );
      } else {
        const normalizedTrx = (proof.trxId || '').trim().toUpperCase();
        const trxSnap = await getDoc(doc(db, 'usedTrxIds', normalizedTrx));
        if (trxSnap.exists()) {
          showToast('এই TrxID ইতোমধ্যে ব্যবহার করা হয়েছে! নতুন পেমেন্টের TrxID দিন।', 'error', true);
          return false;
        }

        const orderDoc: Record<string, unknown> = {
          id: orderId,
          userId: authUser.uid,
          userEmail: (authUser.email || '').slice(0, 200),
          productId: liveProduct.id,
          productTitle: safeProductTitle,
          productSubtitle: (liveProduct.subtitle || '').slice(0, 160),
          price: effectivePrice,
          paymentMethod: 'bKash Send Money',
          trxId: normalizedTrx,
          status: 'pending',
          createdAtLabel: timeStr,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof validDurationIdx === 'number' && selectedDuration) {
          orderDoc.durationIndex = validDurationIdx;
          orderDoc.durationLabel = selectedDuration.label.slice(0, 80);
        }
        if (proof.senderNumber) {
          orderDoc.senderNumber = proof.senderNumber.slice(0, 20);
        }
        if (proof.screenshotUrl && proof.screenshotUrl.length <= 200000) {
          orderDoc.screenshotUrl = proof.screenshotUrl;
        }
        if (typeof proof.aiVerified === 'boolean') {
          orderDoc.aiVerified = proof.aiVerified;
        }
        if (proof.aiSummary && proof.aiSummary.trim()) {
          orderDoc.aiSummary = proof.aiSummary.trim().slice(0, 300);
        }
        if (liveProduct.thumbnailUrl && liveProduct.thumbnailUrl.length <= 200000) {
          orderDoc.thumbnailUrl = liveProduct.thumbnailUrl;
        }

        const batch = writeBatch(db);
        batch.set(doc(db, 'usedTrxIds', normalizedTrx), {
          trxId: normalizedTrx,
          userId: authUser.uid,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'orders', orderId), orderDoc);
        await batch.commit();

        showToast(
          `TrxID (${normalizedTrx}) অ্যাডমিনের কাছে পাঠানো হয়েছে! অ্যাপ্রুভালের পর সেটআপ কি আনলক হবে।`
        );
      }

      setBuyNowProduct(null);
      setActiveTab('orders');
      return true;
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'orders',
        'অর্ডার সাবমিট করা যায়নি। TrxID ও প্রোডাক্ট তথ্য যাচাই করে আবার চেষ্টা করুন।'
      );
      return false;
    }
  };

  const handleUnlockAdmin = (entered: string) => {
    if (!isCloudAdmin) return false;
    const valid =
      entered === adminPasscode ||
      (adminPasscode === DEFAULT_ADMIN_PASSCODE &&
        (entered.toLowerCase() === 'admin' || entered.toLowerCase() === 'admin123'));
    if (valid) {
      setIsAdminUnlocked(true);
      showToast('অ্যাডমিন প্যানেল আনলক হয়েছে!', 'success', true);
      return true;
    }
    return false;
  };

  const handleUpdateProduct = async (updated: Product) => {
    if (!isCloudAdmin) return;
    const idx = displayProducts.findIndex((p) => p.id === updated.id);
    const sortOrder = typeof updated.sortOrder === 'number' ? updated.sortOrder : Math.max(0, idx);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'products', updated.id), buildPublicProductDoc(updated, sortOrder));
      batch.set(doc(db, 'productSecrets', updated.id), buildProductSecretDoc(updated));
      await batch.commit();
      showToast(`${updated.title} ক্লাউডে আপডেট হয়েছে!`);
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        `products/${updated.id}`,
        'প্রোডাক্ট আপডেট সেভ করা যায়নি। তথ্য ও ইন্টারনেট চেক করুন।'
      );
    }
  };

  const handleBulkUpdateProductLinks = async (updatedProducts: Product[]) => {
    if (!isCloudAdmin || updatedProducts.length === 0) return;
    try {
      const chunkSize = 200;
      for (let start = 0; start < updatedProducts.length; start += chunkSize) {
        const chunk = updatedProducts.slice(start, start + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach((prod, offset) => {
          const idx = start + offset;
          const sortOrder = typeof prod.sortOrder === 'number' ? prod.sortOrder : idx;
          batch.set(doc(db, 'products', prod.id), buildPublicProductDoc(prod, sortOrder));
          batch.set(doc(db, 'productSecrets', prod.id), buildProductSecretDoc(prod));
        });
        await batch.commit();
      }
      showToast(
        `${toBengaliNumber(updatedProducts.length)}টি অ্যাপের সব লিংক একসাথে ক্লাউডে সেভ হয়েছে!`
      );
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'products/productSecrets',
        'সব অ্যাপের লিংক সেভ করা যায়নি। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleBulkAutoAssignLinks = async () => {
    if (!isCloudAdmin) {
      showToast('সব অ্যাপে লিংক সেটআপ করতে Owner Google অ্যাকাউন্ট দিয়ে লগইন করুন।', 'error', true);
      return;
    }

    const usedUrls = new Set<string>();
    displayProducts.forEach((p) => {
      const currentUrl = (p.setupLink || '').trim();
      if (
        currentUrl &&
        currentUrl !== INITIAL_META_AI_URL &&
        !(p.id === 'music-song-app' && currentUrl === 'https://open.spotify.com')
      ) {
        usedUrls.add(currentUrl);
      }
    });

    const updates: Product[] = [];
    displayProducts.forEach((p, idx) => {
      const initMatch = INITIAL_PRODUCTS.find((ip) => ip.id === p.id);
      const currentLink = (p.setupLink || '').trim();
      const isUntouchedPlaceholder =
        !currentLink ||
        currentLink === INITIAL_META_AI_URL ||
        (p.id === 'music-song-app' && currentLink === 'https://open.spotify.com');

      if (!isUntouchedPlaceholder) return;

      if (initMatch && initMatch.setupLink !== INITIAL_META_AI_URL) {
        usedUrls.add(initMatch.setupLink);
        updates.push({
          ...p,
          linkLabel:
            !p.linkLabel ||
            p.linkLabel === 'Meta AI' ||
            (p.id === 'music-song-app' && p.linkLabel === 'গান অ্যাপস')
              ? initMatch.linkLabel
              : p.linkLabel,
          setupLink: initMatch.setupLink,
          setupKey: p.setupKey || initMatch.setupKey,
          extraLinks:
            (p.extraLinks ?? []).length > 0 ? p.extraLinks : initMatch.extraLinks ?? [],
        });
      } else {
        const preset =
          UNIQUE_APP_LINK_PRESETS.find((item) => !usedUrls.has(item.url)) ??
          UNIQUE_APP_LINK_PRESETS[idx % UNIQUE_APP_LINK_PRESETS.length];
        usedUrls.add(preset.url);
        updates.push({
          ...p,
          linkLabel: !p.linkLabel || p.linkLabel === 'Meta AI' ? preset.label : p.linkLabel,
          setupLink: preset.url,
          setupKey: p.setupKey || `KEY-${p.id}`,
          extraLinks: p.extraLinks ?? [],
        });
      }
    });

    if (updates.length === 0) {
      showToast('সব অ্যাপে ইতোমধ্যেই আলাদা লিংক সেট করা আছে!', 'info', true);
      return;
    }

    await handleBulkUpdateProductLinks(updates);
  };

  const handleMoveProduct = async (index: number, direction: -1 | 1) => {
    if (!isCloudAdmin) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= displayProducts.length) return;

    const copy = [...displayProducts];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    try {
      const batch = writeBatch(db);
      copy.forEach((p, idx) => {
        batch.update(doc(db, 'products', p.id), {
          sortOrder: idx,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      reportWriteError(
        error,
        OperationType.UPDATE,
        'products',
        'প্রোডাক্টের ক্রম পরিবর্তন করা যায়নি।'
      );
    }
  };

  const handleBatchUploadThumbnails = async (items: BatchThumbnailPayload[]) => {
    if (!isCloudAdmin) return;
    try {
      const batch = writeBatch(db);
      const count = Math.min(items.length, displayProducts.length);
      const updatedCards: Product[] = [];
      for (let i = 0; i < count; i += 1) {
        const prod = displayProducts[i];
        const nextProd: Product = {
          ...prod,
          thumbnailUrl: items[i].dataUrl,
          title: items[i].autoTitle || prod.title,
        };
        updatedCards.push(nextProd);
        batch.set(doc(db, 'products', prod.id), buildPublicProductDoc(nextProd, i));
      }
      await batch.commit();
      showToast(
        `একসাথে ${toBengaliNumber(count)}টি অ্যাপে থাম্বনেইল ও অটো নাম ক্লাউডে সেভ হয়েছে!`
      );

      if (autoNameFromThumbnail) {
        for (const card of updatedCards) {
          if (card.thumbnailUrl?.startsWith('data:')) {
            const aiRes = await analyzeThumbnailPhoto({ imageDataUrl: card.thumbnailUrl });
            if (aiRes.ok && aiRes.aiUsed && aiRes.result?.title) {
              await handleUpdateProduct({
                ...card,
                title: aiRes.result.title,
                subtitle: aiRes.result.subtitle || card.subtitle,
                badge: aiRes.result.badge || card.badge,
                category: aiRes.result.category || card.category,
              });
            }
          }
        }
      }
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'products',
        'থাম্বনেইলগুলো ক্লাউডে সেভ করা যায়নি।'
      );
    }
  };

  const handleQuickThumbnailDrop = async (
    product: Product,
    dataUrl: string,
    autoTitle?: string
  ) => {
    const initialTitle = autoNameFromThumbnail && autoTitle ? autoTitle : product.title;
    const baseNext: Product = {
      ...product,
      thumbnailUrl: dataUrl,
      title: initialTitle,
    };
    await handleUpdateProduct(baseNext);

    if (autoNameFromThumbnail && dataUrl.startsWith('data:')) {
      const aiRes = await analyzeThumbnailPhoto({ imageDataUrl: dataUrl });
      if (aiRes.ok && aiRes.aiUsed && aiRes.result?.title) {
        await handleUpdateProduct({
          ...baseNext,
          title: aiRes.result.title,
          subtitle: aiRes.result.subtitle || baseNext.subtitle,
          badge: aiRes.result.badge || baseNext.badge,
          category: aiRes.result.category || baseNext.category,
        });
      }
    }
  };

  const handleAddProduct = async (newProduct: Product) => {
    if (!isCloudAdmin) return;
    try {
      const sortOrder = displayProducts.length;
      const batch = writeBatch(db);
      batch.set(doc(db, 'products', newProduct.id), buildPublicProductDoc(newProduct, sortOrder));
      batch.set(doc(db, 'productSecrets', newProduct.id), buildProductSecretDoc(newProduct));
      await batch.commit();
      showToast('নতুন অ্যাপ কার্ড ক্লাউডে যোগ করা হয়েছে!');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.CREATE,
        `products/${newProduct.id}`,
        'নতুন অ্যাপ কার্ড যোগ করা যায়নি।'
      );
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!isCloudAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'products', id));
      batch.delete(doc(db, 'productSecrets', id));
      await batch.commit();
      showToast('প্রোডাক্ট ক্লাউড থেকে ডিলিট করা হয়েছে।', 'info');
    } catch (error) {
      reportWriteError(
        error,
        OperationType.DELETE,
        `products/${id}`,
        'প্রোডাক্ট ডিলিট করা যায়নি।'
      );
    }
  };

  const handleResetAllData = async () => {
    if (!isCloudAdmin) return;
    try {
      const batch = writeBatch(db);
      displayProducts.forEach((existing) => {
        if (!INITIAL_PRODUCTS.some((ip) => ip.id === existing.id)) {
          batch.delete(doc(db, 'products', existing.id));
          batch.delete(doc(db, 'productSecrets', existing.id));
        }
      });
      INITIAL_PRODUCTS.forEach((p, idx) => {
        batch.set(doc(db, 'products', p.id), buildPublicProductDoc(p, idx));
        batch.set(doc(db, 'productSecrets', p.id), buildProductSecretDoc(p));
      });
      batch.set(doc(db, 'storeConfig', 'main'), {
        bkashNumber: DEFAULT_BKASH_NUMBER,
        whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
        bannerHeight: 152,
        autoNameFromThumbnail: true,
        metaAiUrl: INITIAL_META_AI_URL,
        shortcuts: INITIAL_SHORTCUTS,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setAdminPasscode(DEFAULT_ADMIN_PASSCODE);
      showToast('স্টোরের প্রোডাক্ট ও সেটিংস ডিফল্ট অবস্থায় রিসেট হয়েছে।', 'info', true);
    } catch (error) {
      reportWriteError(
        error,
        OperationType.WRITE,
        'storeConfig/products',
        'স্টোর রিসেট করা যায়নি।'
      );
    }
  };

  const userInitials = authUser
    ? (authUser.displayName || authUser.email || 'PB').slice(0, 2).toUpperCase()
    : null;

  return (
    <div className="min-h-screen bg-[#060B16] text-white flex flex-col">
      {/* Top Sticky Header */}
      <TopBar
        walletBalance={walletBalance}
        userInitials={userInitials}
        userPhotoUrl={authUser?.photoURL}
        onNavigate={setActiveTab}
        onOpenAddMoney={() => setIsAddMoneyOpen(true)}
        onSignIn={handleSignIn}
      />

      {/* Auto-Message & Problem Alert Banner */}
      {toast && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md pointer-events-auto">
          <div
            className={`rounded-2xl px-3.5 py-3 shadow-2xl border flex items-start gap-2.5 ${
              toast.type === 'error'
                ? 'bg-gradient-to-r from-[#2D0A18] to-[#1A0D24] border-rose-500/55 text-rose-100'
                : toast.type === 'info'
                ? 'bg-gradient-to-r from-[#0B1D3A] to-[#0E1629] border-sky-500/45 text-sky-100'
                : 'bg-gradient-to-r from-[#09231E] to-[#0E1A33] border-emerald-500/45 text-emerald-100'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              ) : toast.type === 'info' ? (
                <BellRing className="w-4 h-4 text-[#38BDF8]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-85">
                {toast.type === 'error'
                  ? 'অটো সতর্কতা বার্তা'
                  : toast.type === 'info'
                  ? 'অটো সিস্টেম মেসেজ'
                  : 'অটো কনফার্মেশন'}
              </div>
              <p className="text-xs font-bold leading-snug">{toast.text}</p>
              {toast.type === 'error' && (
                <button
                  type="button"
                  onClick={() => {
                    setToast(null);
                    setIsSupportOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/40 text-[10.5px] font-extrabold text-white cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  <span>ফটোসহ সমস্যা জানান</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="বার্তা বন্ধ করুন"
              className="p-1 rounded-lg hover:bg-white/10 text-slate-300 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 pt-3.5 pb-28">
        {activeTab === 'home' && (
          <HomeView
            products={displayProducts}
            bannerHeight={bannerHeight}
            isAdminUnlocked={effectiveAdminUnlocked}
            approvedProductIds={approvedProductIds}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onNavigate={setActiveTab}
            onOpenFileSetup={setFileSetupProduct}
            onOpenBuyNow={(prod, durIdx) => {
              setBuyNowDurationIndex(typeof durIdx === 'number' ? durIdx : 0);
              setBuyNowProduct(prod);
            }}
            onOpenThumbnailEditor={(prod) => {
              setThumbnailInitialTab('thumbnail');
              setThumbnailProduct(prod);
            }}
            onOpenLinkSetup={(prod) => {
              setThumbnailInitialTab('controls');
              setThumbnailProduct(prod);
            }}
            onQuickThumbnailDrop={handleQuickThumbnailDrop}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            onNavigate={setActiveTab}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === 'links' && (
          <LinksHubView
            products={displayProducts}
            approvedProductIds={approvedProductIds}
            isAdminUnlocked={effectiveAdminUnlocked}
            isSignedIn={Boolean(authUser && authUser.emailVerified)}
            isCloudAdmin={isCloudAdmin}
            metaAiUrl={metaAiUrl}
            whatsappNumber={whatsappNumber}
            shortcuts={shortcuts}
            onSignIn={handleSignIn}
            onCopyText={handleCopyText}
            onOpenFileSetup={setFileSetupProduct}
            onOpenBuyNow={(prod) => {
              setBuyNowDurationIndex(0);
              setBuyNowProduct(prod);
            }}
            onSaveProduct={handleUpdateProduct}
            onBulkAutoAssignLinks={handleBulkAutoAssignLinks}
          />
        )}

        {activeTab === 'account' && (
          <AccountView
            authUser={
              authUser
                ? {
                    uid: authUser.uid,
                    email: authUser.email,
                    displayName: authUser.displayName,
                    photoURL: authUser.photoURL,
                  }
                : null
            }
            isCloudAdmin={isCloudAdmin}
            walletBalance={walletBalance}
            bkashNumber={bkashNumber}
            whatsappNumber={whatsappNumber}
            bannerHeight={bannerHeight}
            autoNameFromThumbnail={autoNameFromThumbnail}
            products={displayProducts}
            orders={orders}
            deposits={deposits}
            metaAiUrl={metaAiUrl}
            shortcuts={shortcuts}
            supportMessages={supportMessages}
            isAdminUnlocked={effectiveAdminUnlocked}
            adminPasscode={adminPasscode}
            notificationsEnabled={notificationsEnabled}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCopyText={handleCopyText}
            onUpdateBkashNumber={(num) => {
              void saveStoreConfig(
                { bkashNumber: num },
                `বিকাশ নাম্বার ক্লাউডে আপডেট হয়েছে: ${num}`
              );
            }}
            onUpdateWhatsappNumber={(num) => {
              void saveStoreConfig(
                { whatsappNumber: num },
                `WhatsApp নাম্বার ক্লাউডে আপডেট হয়েছে: ${num}`
              );
            }}
            onApproveOrder={handleApproveOrder}
            onRejectOrder={handleRejectOrder}
            onApproveDeposit={handleApproveDeposit}
            onRejectDeposit={handleRejectDeposit}
            onAdminReplySupport={handleAdminReplySupport}
            onToggleAutoName={() => {
              void saveStoreConfig({ autoNameFromThumbnail: !autoNameFromThumbnail });
            }}
            onChangeBannerHeight={(height) => {
              setBannerHeight(height);
              void saveStoreConfig({ bannerHeight: height });
            }}
            onAdjustWallet={handleAdjustWallet}
            onOpenAddMoney={() => setIsAddMoneyOpen(true)}
            onOpenSupport={() => setIsSupportOpen(true)}
            onUnlockAdmin={handleUnlockAdmin}
            onLockAdmin={() => {
              setIsAdminUnlocked(false);
              showToast('অ্যাডমিন প্যানেল লক করা হয়েছে।', 'info', true);
            }}
            onChangePasscode={(pin) => {
              setAdminPasscode(pin);
              showToast('নতুন অ্যাডমিন পাসওয়ার্ড সেভ হয়েছে!', 'success', true);
            }}
            onUpdateProduct={handleUpdateProduct}
            onBulkUpdateProductLinks={handleBulkUpdateProductLinks}
            onMoveProduct={handleMoveProduct}
            onBatchUploadThumbnails={handleBatchUploadThumbnails}
            onAddProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onOpenThumbnailEditor={(prod) => {
              setThumbnailInitialTab('thumbnail');
              setThumbnailProduct(prod);
            }}
            onUpdateMetaAiUrl={(url) => {
              void saveStoreConfig({ metaAiUrl: url });
            }}
            onUpdateShortcuts={(links) => {
              void saveStoreConfig({ shortcuts: links });
            }}
            onToggleNotifications={() => {
              setNotificationsEnabled((prev) => !prev);
            }}
            onTestAlert={() =>
              showToast('বিডি ইয়াসিন ৯৯: ক্লাউড সিঙ্ক ও অটো-সাপোর্ট সিস্টেম সচল আছে!', 'info', true)
            }
            onRunAutoHeal={() => handleRunAutoHeal(false)}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      {/* Floating WhatsApp & Support Buttons */}
      <div className="fixed bottom-[72px] right-3 sm:right-6 z-30 flex items-center gap-2">
        <a
          href={buildWhatsAppUrl(
            whatsappNumber,
            'আসসালামু আলাইকুম! বিডি ইয়াসিন ৯৯ থেকে যোগাযোগ করছি।'
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#16A34A] hover:bg-[#15803D] active:scale-[0.98] transition text-white text-[11.5px] font-extrabold px-3 py-2.5 rounded-xl shadow-lg shadow-emerald-950/60 flex items-center gap-1.5"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => setIsSupportOpen(true)}
          className="bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] transition text-white text-[11.5px] font-extrabold px-3.5 py-2.5 rounded-xl shadow-lg shadow-blue-950/60 flex items-center gap-1.5 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5 fill-white/15" />
          <span>সাহায্য লাগবে?</span>
        </button>
      </div>

      {/* Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        orderCount={orders.length}
      />

      {/* Modals */}
      <FileSetupModal
        key={`filesetup-${fileSetupProduct?.id ?? 'closed'}`}
        product={
          fileSetupProduct
            ? displayProducts.find((p) => p.id === fileSetupProduct.id) ?? fileSetupProduct
            : null
        }
        isUnlocked={Boolean(
          fileSetupProduct &&
            (effectiveAdminUnlocked || approvedProductIds.includes(fileSetupProduct.id))
        )}
        isAdminUnlocked={effectiveAdminUnlocked}
        onClose={() => setFileSetupProduct(null)}
        onCopyText={handleCopyText}
        onGoToBuy={(prod) => {
          setBuyNowDurationIndex(0);
          setBuyNowProduct(prod);
        }}
        onSaveProduct={handleUpdateProduct}
        onEditProductLinks={(prod) => {
          setFileSetupProduct(null);
          setThumbnailInitialTab('controls');
          setThumbnailProduct(prod);
        }}
      />

      <BuyNowModal
        key={`buy-${buyNowProduct?.id ?? 'closed'}-${buyNowDurationIndex}`}
        product={
          buyNowProduct
            ? displayProducts.find((p) => p.id === buyNowProduct.id) ?? buyNowProduct
            : null
        }
        initialDurationIndex={buyNowDurationIndex}
        walletBalance={walletBalance}
        bkashNumber={bkashNumber}
        usedTrxIds={usedTrxIds}
        isAdminUnlocked={effectiveAdminUnlocked}
        isSignedIn={Boolean(authUser && authUser.emailVerified)}
        onSignIn={handleSignIn}
        onCopyText={handleCopyText}
        onClose={() => setBuyNowProduct(null)}
        onConfirmPurchase={handleConfirmPurchase}
      />

      <AddMoneyModal
        isOpen={isAddMoneyOpen}
        bkashNumber={bkashNumber}
        usedTrxIds={usedTrxIds}
        isAdminUnlocked={effectiveAdminUnlocked}
        isSignedIn={Boolean(authUser && authUser.emailVerified)}
        onSignIn={handleSignIn}
        onCopyText={handleCopyText}
        onClose={() => setIsAddMoneyOpen(false)}
        onSubmitDeposit={handleSubmitDeposit}
      />

      <ThumbnailEditorModal
        key={`thumb-${thumbnailProduct?.id ?? 'closed'}-${thumbnailInitialTab}`}
        product={
          thumbnailProduct
            ? displayProducts.find((p) => p.id === thumbnailProduct.id) ?? thumbnailProduct
            : null
        }
        products={displayProducts}
        autoNameFromThumbnail={autoNameFromThumbnail}
        initialTab={thumbnailInitialTab}
        onToggleAutoName={() => {
          void saveStoreConfig({ autoNameFromThumbnail: !autoNameFromThumbnail });
        }}
        onSelectProduct={setThumbnailProduct}
        onClose={() => setThumbnailProduct(null)}
        onSaveProduct={handleUpdateProduct}
      />

      <SupportModal
        isOpen={isSupportOpen}
        metaAiUrl={metaAiUrl}
        whatsappNumber={whatsappNumber}
        messages={supportMessages}
        isSignedIn={Boolean(authUser && authUser.emailVerified)}
        onSignIn={handleSignIn}
        onClose={() => setIsSupportOpen(false)}
        onSendMessage={handleSendSupportMessage}
        onRunAutoHeal={() => handleRunAutoHeal(false)}
      />
    </div>
  );
}
