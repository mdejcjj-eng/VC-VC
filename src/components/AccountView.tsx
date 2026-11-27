import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Images,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Unlock,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  buildAutoSupportReply,
  buildWhatsAppUrl,
  createDefaultDurationOptions,
  GRADIENT_PRESETS,
  normalizeUrl,
  toBengaliNumber,
  UNIQUE_APP_LINK_PRESETS,
} from '../data/initialData';
import {
  CategoryType,
  DepositRequest,
  OrderItem,
  Product,
  ProductKeyStockItem,
  ShortcutLink,
  SupportMessage,
} from '../types';
import { extractTitleFromFilename, readAndCompressImage } from '../utils/imageUtils';
import { AutoHealResult } from '../utils/autoHeal';
import {
  analyzePaymentPhoto,
  analyzeSupportPhoto,
  PaymentPhotoAnalysis,
  SupportPhotoAnalysis,
} from '../utils/aiRobot';
import { ProductIcon } from './ProductIcon';

export interface BatchThumbnailPayload {
  dataUrl: string;
  autoTitle: string;
}

export interface AuthProfileSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface AccountViewProps {
  authUser: AuthProfileSummary | null;
  isCloudAdmin: boolean;
  walletBalance: number;
  bkashNumber: string;
  whatsappNumber: string;
  bannerHeight: number;
  autoNameFromThumbnail: boolean;
  products: Product[];
  orders: OrderItem[];
  deposits: DepositRequest[];
  metaAiUrl: string;
  shortcuts: ShortcutLink[];
  supportMessages: SupportMessage[];
  isAdminUnlocked: boolean;
  adminPasscode: string;
  notificationsEnabled: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onCopyText: (text: string, label: string) => void;
  onUpdateBkashNumber: (num: string) => void;
  onUpdateWhatsappNumber: (num: string) => void;
  onApproveOrder: (orderId: string) => void;
  onRejectOrder: (orderId: string) => void;
  onApproveDeposit: (depositId: string) => void;
  onRejectDeposit: (depositId: string) => void;
  onAdminReplySupport: (text: string, targetUserId?: string) => void;
  onToggleAutoName: () => void;
  onChangeBannerHeight: (height: number) => void;
  onAdjustWallet: (delta: number) => void;
  onOpenAddMoney: () => void;
  onOpenSupport: () => void;
  onUnlockAdmin: (passcode: string) => boolean;
  onLockAdmin: () => void;
  onChangePasscode: (newPasscode: string) => void;
  onUpdateProduct: (updated: Product) => void;
  onBulkUpdateProductLinks: (updatedProducts: Product[]) => void;
  onMoveProduct: (index: number, direction: -1 | 1) => void;
  onBatchUploadThumbnails: (items: BatchThumbnailPayload[]) => void;
  onAddProduct: (newProduct: Product) => void;
  onDeleteProduct: (id: string) => void;
  onOpenThumbnailEditor: (product: Product) => void;
  onUpdateMetaAiUrl: (url: string) => void;
  onUpdateShortcuts: (links: ShortcutLink[]) => void;
  onToggleNotifications: () => void;
  onTestAlert: () => void;
  onRunAutoHeal: () => AutoHealResult;
  onResetAllData: () => void;
}

export function AccountView({
  authUser,
  isCloudAdmin,
  walletBalance,
  bkashNumber,
  whatsappNumber,
  bannerHeight,
  autoNameFromThumbnail,
  products,
  orders,
  deposits,
  metaAiUrl,
  shortcuts,
  supportMessages,
  isAdminUnlocked,
  notificationsEnabled,
  onSignIn,
  onSignOut,
  onCopyText,
  onUpdateBkashNumber,
  onUpdateWhatsappNumber,
  onApproveOrder,
  onRejectOrder,
  onApproveDeposit,
  onRejectDeposit,
  onAdminReplySupport,
  onToggleAutoName,
  onChangeBannerHeight,
  onAdjustWallet,
  onOpenAddMoney,
  onOpenSupport,
  onUnlockAdmin,
  onLockAdmin,
  onChangePasscode,
  onUpdateProduct,
  onBulkUpdateProductLinks,
  onMoveProduct,
  onBatchUploadThumbnails,
  onAddProduct,
  onDeleteProduct,
  onOpenThumbnailEditor,
  onUpdateMetaAiUrl,
  onUpdateShortcuts,
  onToggleNotifications,
  onTestAlert,
  onRunAutoHeal,
  onResetAllData,
}: AccountViewProps) {
  const batchFileRef = useRef<HTMLInputElement>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin panel editing state
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id ?? '');
  const [metaInput, setMetaInput] = useState(metaAiUrl);
  const [bkashInput, setBkashInput] = useState(bkashNumber);
  const [whatsappInput, setWhatsappInput] = useState(whatsappNumber);
  const [shortcutDrafts, setShortcutDrafts] = useState<ShortcutLink[]>(shortcuts);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [selectedSupportUserId, setSelectedSupportUserId] = useState<string>('');
  const [newPin, setNewPin] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [productSavedFlag, setProductSavedFlag] = useState(false);
  const [bulkLinksSavedFlag, setBulkLinksSavedFlag] = useState(false);
  const [studioBulkKeys, setStudioBulkKeys] = useState('');
  const [studioKeyDuration, setStudioKeyDuration] = useState('ALL');
  const [healReport, setHealReport] = useState<AutoHealResult | null>(null);
  const [paymentAiMap, setPaymentAiMap] = useState<
    Record<string, { loading: boolean; error?: string; result?: PaymentPhotoAnalysis }>
  >({});
  const [supportAiMap, setSupportAiMap] = useState<
    Record<string, { loading: boolean; error?: string; result?: SupportPhotoAnalysis }>
  >({});

  const handleInspectPaymentPhoto = async (params: {
    id: string;
    screenshotUrl: string;
    expectedAmount: number;
    expectedTrxId?: string;
  }) => {
    setPaymentAiMap((prev) => ({ ...prev, [params.id]: { loading: true } }));
    const res = await analyzePaymentPhoto({
      imageDataUrl: params.screenshotUrl,
      expectedAmount: params.expectedAmount,
      expectedTrxId: params.expectedTrxId,
      bkashNumber,
    });
    if (res.ok && res.aiUsed && res.result) {
      setPaymentAiMap((prev) => ({
        ...prev,
        [params.id]: { loading: false, result: res.result },
      }));
    } else {
      setPaymentAiMap((prev) => ({
        ...prev,
        [params.id]: {
          loading: false,
          error:
            res.error ||
            'AI ফটো-রিডার স্ক্রিনশট পড়তে পারেনি। ম্যানুয়ালি TrxID ও টাকা মিলিয়ে দেখুন।',
        },
      }));
    }
  };

  const handleInspectSupportPhoto = async (params: {
    id: string;
    userId?: string;
    photoUrl: string;
    userText: string;
  }) => {
    setSupportAiMap((prev) => ({ ...prev, [params.id]: { loading: true } }));
    const res = await analyzeSupportPhoto({
      imageDataUrl: params.photoUrl,
      userText: params.userText,
      bkashNumber,
      whatsappNumber,
    });
    if (res.ok && res.aiUsed && res.result) {
      setSupportAiMap((prev) => ({
        ...prev,
        [params.id]: { loading: false, result: res.result },
      }));
      if (params.userId) setSelectedSupportUserId(params.userId);
      if (res.result.replyBn) setAdminReplyText(res.result.replyBn);
    } else {
      const fallbackReply = buildAutoSupportReply(params.userText, true, bkashNumber);
      setSupportAiMap((prev) => ({
        ...prev,
        [params.id]: {
          loading: false,
          error:
            res.error ||
            'AI ফটো-রিডার ফটো পড়তে পারেনি। নিচে অটো-রিপ্লাই খসড়া দেওয়া হয়েছে।',
        },
      }));
      if (params.userId) setSelectedSupportUserId(params.userId);
      setAdminReplyText(fallbackReply);
    }
  };

  useEffect(() => {
    setMetaInput(metaAiUrl);
  }, [metaAiUrl]);

  useEffect(() => {
    setBkashInput(bkashNumber);
  }, [bkashNumber]);

  useEffect(() => {
    setWhatsappInput(whatsappNumber);
  }, [whatsappNumber]);

  useEffect(() => {
    setShortcutDrafts(shortcuts);
  }, [shortcuts]);

  const selectedProduct =
    products.find((p) => p.id === selectedProductId) ?? products[0] ?? null;

  const [productDraft, setProductDraft] = useState<Product | null>(selectedProduct);
  const [bulkLinkDrafts, setBulkLinkDrafts] = useState<Product[]>(products);
  const prevSelectedIdRef = useRef<string>(selectedProduct?.id ?? '');
  const isProductDraftDirtyRef = useRef(false);
  const isBulkLinksDirtyRef = useRef(false);
  const prevProductIdsKeyRef = useRef<string>(products.map((p) => p.id).join('|'));

  const updateProductDraft = (next: Product | null) => {
    isProductDraftDirtyRef.current = true;
    setProductDraft(next);
  };

  useEffect(() => {
    const nextId = selectedProduct?.id ?? '';
    if (prevSelectedIdRef.current !== nextId) {
      prevSelectedIdRef.current = nextId;
      isProductDraftDirtyRef.current = false;
      setProductDraft(selectedProduct);
      return;
    }
    if (!isProductDraftDirtyRef.current) {
      setProductDraft(selectedProduct);
    }
  }, [selectedProduct]);

  useEffect(() => {
    const idsKey = products.map((p) => p.id).join('|');
    if (prevProductIdsKeyRef.current !== idsKey) {
      prevProductIdsKeyRef.current = idsKey;
      isBulkLinksDirtyRef.current = false;
      setBulkLinkDrafts(products);
      return;
    }
    if (!isBulkLinksDirtyRef.current) {
      setBulkLinkDrafts(products);
    }
  }, [products]);

  const handleAutoAssignUniqueLinks = () => {
    const usedUrls = new Set(
      bulkLinkDrafts
        .map((p) => (p.setupLink || '').trim())
        .filter((u) => u && u !== 'https://www.meta.ai')
    );

    const next = bulkLinkDrafts.map((p, idx) => {
      const currUrl = (p.setupLink || '').trim();
      if (currUrl && currUrl !== 'https://www.meta.ai') {
        return p;
      }
      const unusedPreset =
        UNIQUE_APP_LINK_PRESETS.find((preset) => !usedUrls.has(preset.url)) ??
        UNIQUE_APP_LINK_PRESETS[idx % UNIQUE_APP_LINK_PRESETS.length];
      usedUrls.add(unusedPreset.url);
      return {
        ...p,
        linkLabel:
          !p.linkLabel || p.linkLabel === 'Meta AI' ? unusedPreset.label : p.linkLabel,
        setupLink: unusedPreset.url,
      };
    });

    isBulkLinksDirtyRef.current = true;
    setBulkLinkDrafts(next);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUnlockAdmin(passcodeInput.trim());
    if (!ok) {
      setLoginError('ভুল পাসওয়ার্ড! ডিফল্ট অ্যাডমিন পাসওয়ার্ড: 1234');
    } else {
      setLoginError('');
      setPasscodeInput('');
    }
  };

  const handleCreateNewProduct = () => {
    const id = `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const created: Product = {
      id,
      title: 'নতুন অ্যাপ / প্রোডাক্ট',
      subtitle: 'Instant Digital Access',
      badge: 'NEW',
      rating: 4.9,
      category: 'TOOLS',
      price: 2,
      durationOptions: createDefaultDurationOptions(2),
      gradient: GRADIENT_PRESETS[0].value,
      iconKey: 'sparkles',
      setupLink: metaAiUrl,
      setupKey: `KEY-${Math.floor(1000 + Math.random() * 9000)}`,
      setupGuide: 'সেটআপ লিংক ওপেন করে প্রোডাক্ট অ্যাক্টিভ করুন।',
      linkLabel: 'Meta AI',
    };
    onAddProduct(created);
    setSelectedProductId(id);
    onOpenThumbnailEditor(created);
  };

  const handleBatchFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;
    const items: BatchThumbnailPayload[] = [];
    for (const file of list) {
      try {
        const dataUrl = await readAndCompressImage(file);
        const autoTitle = autoNameFromThumbnail ? extractTitleFromFilename(file.name) : '';
        items.push({ dataUrl, autoTitle });
      } catch {
        // Skip invalid files
      }
    }
    if (items.length > 0) {
      onBatchUploadThumbnails(items);
    }
  };

  const handleDirectRowUpload = async (product: Product, file?: File) => {
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file);
      const autoTitle = autoNameFromThumbnail ? extractTitleFromFilename(file.name) : '';
      onUpdateProduct({
        ...product,
        thumbnailUrl: compressed,
        title: autoTitle || product.title,
      });
    } catch {
      // Ignore errors
    }
  };

  const triggerSavedFeedback = () => {
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <p className="text-[10px] font-extrabold tracking-wider text-[#38BDF8] uppercase">
          CUSTOMER ACCOUNT
        </p>
        <h1 className="text-[20px] sm:text-[22px] font-extrabold text-white tracking-tight mt-0.5">
          আমার ওয়ালেট ও অ্যাকাউন্ট
        </h1>
      </div>

      {/* Card 1: Profile & Wallet Balance + bKash Wallet & Deposit */}
      <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-4 space-y-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#06B6D4] to-[#10B981] text-white font-extrabold text-sm flex items-center justify-center shadow-md shrink-0 overflow-hidden">
              {authUser?.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                (authUser?.displayName || authUser?.email || 'PB').slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-extrabold text-white truncate">
                {authUser ? authUser.displayName || 'বিডি ইয়াসিন ৯৯ ইউজার' : 'বিডি ইয়াসিন ৯৯ গেস্ট'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {authUser
                  ? `${authUser.email || ''}${isCloudAdmin ? ' • Cloud Owner' : ''}`
                  : 'অর্ডার ও ওয়ালেট সিঙ্ক করতে Google লগইন করুন'}
              </p>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-extrabold flex items-center gap-1.5 shrink-0 shadow-md shadow-blue-950/40 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google লগইন</span>
            </button>
          )}
        </div>

        {/* Inner Balance Box */}
        <div className="rounded-xl bg-[#070D1B] border border-slate-800/90 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-slate-400">
                আমার ওয়ালেট ব্যালেন্স
              </div>
              <div className="text-[22px] font-extrabold text-white tabular-nums leading-tight mt-0.5">
                {toBengaliNumber(walletBalance)}৳
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenAddMoney}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 active:scale-[0.98] transition text-white text-xs font-extrabold whitespace-nowrap shrink-0 shadow-md shadow-rose-900/30 cursor-pointer"
            >
              + টাকা যোগ করুন
            </button>
          </div>

          {/* Quick Wallet Adjusters (- / +) ONLY when Admin is unlocked */}
          {isAdminUnlocked && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-800/80">
              <span className="text-[10.5px] font-bold text-slate-400 mr-1">অ্যাডমিন ব্যালেন্স:</span>
              {[-200, -50, -10, -1, 1, 10, 50, 200].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => onAdjustWallet(delta)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold tabular-nums cursor-pointer border ${
                    delta < 0
                      ? 'bg-rose-950/50 border-rose-500/30 text-rose-300 hover:bg-rose-900/50'
                      : 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/50'
                  }`}
                >
                  {delta > 0 ? `+${toBengaliNumber(delta)}৳` : `${toBengaliNumber(delta)}৳`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Customer Recent Deposits Status */}
        {deposits.length > 0 && (
          <div className="rounded-xl bg-[#070D1B] border border-slate-800/90 p-3 space-y-2">
            <div className="text-[11px] font-extrabold text-slate-300">
              আমার ডিপোজিট রিকোয়েস্ট ({toBengaliNumber(deposits.length)})
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {deposits.slice(0, 4).map((dep) => (
                <div
                  key={dep.id}
                  className="flex items-center justify-between gap-2 text-[11px] bg-[#0D1629] border border-slate-800 rounded-lg px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <span className="font-extrabold text-[#22D3EE] tabular-nums">
                      {toBengaliNumber(dep.amount)}৳
                    </span>{' '}
                    <span className="text-slate-400 font-mono">• {dep.trxId}</span>
                  </div>
                  <span
                    className={`font-bold shrink-0 ${
                      dep.status === 'approved'
                        ? 'text-emerald-400'
                        : dep.status === 'pending'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {dep.status === 'approved'
                      ? 'অ্যাপ্রুভড'
                      : dep.status === 'pending'
                      ? 'যাচাই চলছে'
                      : 'বাতিল'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dedicated bKash Wallet & Deposit (Send Money) Card */}
        <div className="rounded-xl bg-gradient-to-br from-[#340920] via-[#220B1F] to-[#110D22] border border-pink-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E2136E] flex items-center justify-center text-white shrink-0 shadow-sm">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-xs font-extrabold text-white">
                বিকাশ ওয়ালেট ও ডিপোজিট (Send Money)
              </span>
            </div>
            <span className="text-[10px] font-extrabold text-pink-300 uppercase">
              bKash Personal
            </span>
          </div>

          <div className="rounded-xl bg-black/35 border border-pink-500/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] text-pink-200/85 font-semibold">
                বিকাশ ওয়ালেট ও ডিপোজিট নাম্বার (Send Money)
              </div>
              <div className="text-base font-extrabold text-white tracking-wider tabular-nums mt-0.5">
                {bkashNumber}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCopyText(bkashNumber, 'বিকাশ নাম্বার')}
              className="px-3 py-1.5 rounded-lg bg-[#E2136E] hover:brightness-110 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>কপি</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddMoney}
            className="w-full py-2 px-3 rounded-xl bg-[#E2136E]/25 hover:bg-[#E2136E]/40 border border-pink-500/40 text-pink-100 text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <span>Send Money করে ডিপোজিট সাবমিট করুন</span>
          </button>
        </div>

        {/* Dedicated WhatsApp Direct Contact Card */}
        <div className="rounded-xl bg-gradient-to-br from-[#063223] via-[#092720] to-[#0B1426] border border-emerald-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#25D366] flex items-center justify-center text-[#052E16] shrink-0 shadow-sm">
                <MessageCircle className="w-4 h-4" />
              </div>
              <span className="text-xs font-extrabold text-white">
                WhatsApp-এ সরাসরি যোগাযোগ করুন
              </span>
            </div>
            <span className="text-[10px] font-extrabold text-emerald-300 uppercase">
              ২৪/৭ সাপোর্ট
            </span>
          </div>

          <div className="rounded-xl bg-black/35 border border-emerald-500/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] text-emerald-200/85 font-semibold">
                অফিসিয়াল WhatsApp নাম্বার
              </div>
              <div className="text-base font-extrabold text-white tracking-wider tabular-nums mt-0.5">
                {whatsappNumber}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCopyText(whatsappNumber, 'WhatsApp নাম্বার')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>কপি</span>
            </button>
          </div>

          <a
            href={buildWhatsAppUrl(
              whatsappNumber,
              'আসসালামু আলাইকুম! বিডি ইয়াসিন ৯৯ থেকে যোগাযোগ করছি।'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 transition shadow-md shadow-emerald-950/40"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp-এ মেসেজ পাঠান</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Support & Meta AI Assistant Button */}
        <button
          type="button"
          onClick={onOpenSupport}
          className="w-full py-2.5 px-4 rounded-xl bg-[#0A1324] hover:bg-[#101C34] border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Globe className="w-4 h-4 text-[#38BDF8]" />
          <span>সাপোর্ট ও Meta AI অ্যাসিস্ট্যান্ট</span>
        </button>
      </section>

      {/* Owner-Only: Pending bKash Payment Verification + Thumbnail & Controls Studio */}
      {isAdminUnlocked && (
        <>
          {/* Pending bKash Verification Queue */}
          <section className="rounded-2xl bg-[#0D1629] border border-amber-500/30 p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-[13.5px] font-extrabold text-white">
                    বিকাশ পেমেন্ট ও ডিপোজিট যাচাই (Admin Queue)
                  </h2>
                  <p className="text-[10.5px] text-slate-400">
                    TrxID ও স্ক্রিনশট মিলিয়ে অর্ডার বা ডিপোজিট অ্যাপ্রুভ করুন
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                {toBengaliNumber(
                  orders.filter((o) => o.status === 'pending').length +
                    deposits.filter((d) => d.status === 'pending').length
                )}
                টি পেন্ডিং
              </span>
            </div>

            {orders.filter((o) => o.status === 'pending').length === 0 &&
            deposits.filter((d) => d.status === 'pending').length === 0 ? (
              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-4 text-center text-xs text-slate-400">
                কোনো পেন্ডিং বিকাশ পেমেন্ট বা ডিপোজিট রিকোয়েস্ট নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {orders
                  .filter((o) => o.status === 'pending')
                  .map((ord) => {
                    const aiState = paymentAiMap[ord.id];
                    const targetProd = products.find((p) => p.id === ord.productId);
                    const stockPool = targetProd?.keyPool ?? [];
                    const unusedCount = stockPool.filter((k) => !k.used).length;
                    const matchingDurationCount = ord.durationLabel
                      ? stockPool.filter(
                          (k) =>
                            !k.used &&
                            ((k.durationLabel || '').trim() === ord.durationLabel?.trim() ||
                              !k.durationLabel ||
                              k.durationLabel === 'ALL')
                        ).length
                      : unusedCount;
                    return (
                      <div
                        key={ord.id}
                        className="rounded-xl bg-[#080E1C] border border-pink-500/30 p-3 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-extrabold text-white truncate">
                                অর্ডার: {ord.productTitle}
                              </span>
                              {ord.durationLabel && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-extrabold text-cyan-200 shrink-0">
                                  মেয়াদ: {ord.durationLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-pink-200 font-mono mt-0.5">
                              {ord.trxId ? `TrxID: ${ord.trxId}` : ord.paymentMethod || 'Wallet'} • {toBengaliNumber(ord.price)}৳
                            </div>
                            {ord.userEmail && (
                              <div className="text-[10.5px] text-sky-300 truncate">
                                কাস্টমার: {ord.userEmail}
                              </div>
                            )}
                            {ord.senderNumber && (
                              <div className="text-[10.5px] text-slate-400 tabular-nums">
                                প্রেরক: {ord.senderNumber}
                              </div>
                            )}
                          </div>
                          {ord.screenshotUrl && (
                            <img
                              src={ord.screenshotUrl}
                              alt="বিকাশ প্রুফ"
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover border border-pink-500/40 shrink-0"
                            />
                          )}
                        </div>

                        {/* Saved AI Scan Summary from Customer Checkout */}
                        {(ord.aiVerified !== undefined || ord.aiSummary) && !aiState?.result && (
                          <div
                            className={`rounded-lg p-2 text-[10.5px] border ${
                              ord.aiVerified
                                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                            }`}
                          >
                            <div className="font-extrabold">
                              🤖 {ord.aiVerified ? 'AI যাচাই: পেমেন্ট মিলেছে ✓' : 'AI সতর্কতা: তথ্য মিলিয়ে দেখুন'}
                            </div>
                            {ord.aiSummary && <div className="mt-0.5">{ord.aiSummary}</div>}
                          </div>
                        )}

                        {/* Auto-Key Stock Readiness Info */}
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0D1629] border border-slate-800 px-2.5 py-1.5 text-[10.5px]">
                          <span className="text-slate-300 font-bold flex items-center gap-1">
                            <KeyRound className="w-3 h-3 text-[#22D3EE]" />
                            <span>
                              {matchingDurationCount > 0
                                ? `স্টক থেকে অটো Key যাবে (${toBengaliNumber(matchingDurationCount)}টি বাকি)`
                                : 'স্টক খালি: ডিফল্ট Key যাবে'}
                            </span>
                          </span>
                        </div>

                        {ord.screenshotUrl && (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled={aiState?.loading}
                              onClick={() =>
                                ord.screenshotUrl &&
                                void handleInspectPaymentPhoto({
                                  id: ord.id,
                                  screenshotUrl: ord.screenshotUrl,
                                  expectedAmount: ord.price,
                                  expectedTrxId: ord.trxId,
                                })
                              }
                              className="w-full py-1.5 px-2.5 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-blue-500/35 text-cyan-200 text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              <span>
                                {aiState?.loading
                                  ? 'AI রোবট স্ক্রিনশট যাচাই করছে...'
                                  : 'AI রোবট দিয়ে স্ক্রিনশট যাচাই করুন'}
                              </span>
                            </button>
                            {aiState?.result && (
                              <div
                                className={`rounded-lg p-2 text-[10.5px] border space-y-0.5 ${
                                  aiState.result.matchesClaim
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                    : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                                }`}
                              >
                                <div className="font-extrabold">
                                  🤖 {aiState.result.matchesClaim ? 'স্ক্রিনশট মিলেছে ✓' : 'সতর্কতা: তথ্য মিলিয়ে দেখুন'}
                                  {aiState.result.detectedTrxId ? ` • TrxID: ${aiState.result.detectedTrxId}` : ''}
                                  {typeof aiState.result.detectedAmount === 'number'
                                    ? ` • ${toBengaliNumber(aiState.result.detectedAmount)}৳`
                                    : ''}
                                </div>
                                <div>{aiState.result.summaryBn}</div>
                              </div>
                            )}
                            {aiState?.error && (
                              <div className="text-[10.5px] text-amber-300">{aiState.error}</div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveOrder(ord.id)}
                            className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {matchingDurationCount > 0 ? 'অ্যাপ্রুভ (অটো Key)' : 'অ্যাপ্রুভ করুন'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectOrder(ord.id)}
                            className="py-2 rounded-lg bg-rose-950/70 border border-rose-500/35 hover:bg-rose-900/60 text-rose-200 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>বাতিল করুন</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {deposits
                  .filter((d) => d.status === 'pending')
                  .map((dep) => {
                    const aiState = paymentAiMap[dep.id];
                    return (
                      <div
                        key={dep.id}
                        className="rounded-xl bg-[#080E1C] border border-blue-500/30 p-3 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#38BDF8]">
                              ওয়ালেট ডিপোজিট: {toBengaliNumber(dep.amount)}৳
                            </div>
                            <div className="text-[11px] text-pink-200 font-mono mt-0.5">
                              TrxID: {dep.trxId}
                            </div>
                            {dep.userEmail && (
                              <div className="text-[10.5px] text-sky-300 truncate">
                                কাস্টমার: {dep.userEmail}
                              </div>
                            )}
                            {dep.senderNumber && (
                              <div className="text-[10.5px] text-slate-400 tabular-nums">
                                প্রেরক: {dep.senderNumber}
                              </div>
                            )}
                          </div>
                          {dep.screenshotUrl && (
                            <img
                              src={dep.screenshotUrl}
                              alt="ডিপোজিট প্রুফ"
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover border border-blue-500/40 shrink-0"
                            />
                          )}
                        </div>

                        {dep.screenshotUrl && (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled={aiState?.loading}
                              onClick={() =>
                                dep.screenshotUrl &&
                                void handleInspectPaymentPhoto({
                                  id: dep.id,
                                  screenshotUrl: dep.screenshotUrl,
                                  expectedAmount: dep.amount,
                                  expectedTrxId: dep.trxId,
                                })
                              }
                              className="w-full py-1.5 px-2.5 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-blue-500/35 text-cyan-200 text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              <span>
                                {aiState?.loading
                                  ? 'AI রোবট স্ক্রিনশট যাচাই করছে...'
                                  : 'AI রোবট দিয়ে স্ক্রিনশট যাচাই করুন'}
                              </span>
                            </button>
                            {aiState?.result && (
                              <div
                                className={`rounded-lg p-2 text-[10.5px] border space-y-0.5 ${
                                  aiState.result.matchesClaim
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                    : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                                }`}
                              >
                                <div className="font-extrabold">
                                  🤖 {aiState.result.matchesClaim ? 'স্ক্রিনশট মিলেছে ✓' : 'সতর্কতা: তথ্য মিলিয়ে দেখুন'}
                                  {aiState.result.detectedTrxId ? ` • TrxID: ${aiState.result.detectedTrxId}` : ''}
                                  {typeof aiState.result.detectedAmount === 'number'
                                    ? ` • ${toBengaliNumber(aiState.result.detectedAmount)}৳`
                                    : ''}
                                </div>
                                <div>{aiState.result.summaryBn}</div>
                              </div>
                            )}
                            {aiState?.error && (
                              <div className="text-[10.5px] text-amber-300">{aiState.error}</div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveDeposit(dep.id)}
                            className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>ব্যালেন্স যোগ করুন</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectDeposit(dep.id)}
                            className="py-2 rounded-lg bg-rose-950/70 border border-rose-500/35 hover:bg-rose-900/60 text-rose-200 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>বাতিল করুন</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>

          {/* Customer Support & Photo Problem Reports */}
          <section className="rounded-2xl bg-[#0D1629] border border-blue-500/30 p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-[#38BDF8] shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-[13.5px] font-extrabold text-white">
                    কাস্টমারের সমস্যা ও ফটো মেসেজ
                  </h2>
                  <p className="text-[10.5px] text-slate-400">
                    কাস্টমারের পাঠানো ফটো রিপোর্ট দেখুন এবং উত্তর দিন
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#38BDF8] tabular-nums">
                {toBengaliNumber(supportMessages.filter((m) => m.sender === 'user').length)}টি মেসেজ
              </span>
            </div>

            {supportMessages.filter((m) => m.sender === 'user').length === 0 ? (
              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3 text-center text-xs text-slate-400">
                এখনো কোনো কাস্টমার ফটো বা সমস্যা মেসেজ পাঠায়নি।
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {supportMessages
                  .filter((m) => m.sender === 'user')
                  .slice(-5)
                  .reverse()
                  .map((m) => {
                    const aiState = supportAiMap[m.id];
                    return (
                      <div
                        key={m.id}
                        onClick={() => m.userId && setSelectedSupportUserId(m.userId)}
                        className={`rounded-xl bg-[#080E1C] border p-2.5 space-y-2 cursor-pointer ${
                          selectedSupportUserId && selectedSupportUserId === m.userId
                            ? 'border-blue-500'
                            : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="text-[10.5px] font-bold text-[#38BDF8] truncate">
                              {m.userEmail || 'কাস্টমার রিপোর্ট'} • {m.createdAt}
                            </div>
                            <p className="text-xs text-white break-words">{m.text}</p>
                          </div>
                          {m.photoUrl && (
                            <img
                              src={m.photoUrl}
                              alt="সমস্যার ফটো"
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover border border-blue-500/40 shrink-0"
                            />
                          )}
                        </div>

                        {m.photoUrl && (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled={aiState?.loading}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (m.photoUrl) {
                                  void handleInspectSupportPhoto({
                                    id: m.id,
                                    userId: m.userId,
                                    photoUrl: m.photoUrl,
                                    userText: m.text,
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-blue-500/35 text-cyan-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              <span>
                                {aiState?.loading
                                  ? 'AI রোবট ফটো পড়ছে...'
                                  : 'AI রোবট দিয়ে ফটো পড়ুন ও উত্তর সাজান'}
                              </span>
                            </button>
                            {aiState?.result && (
                              <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/35 p-2 text-[10.5px] text-emerald-200 space-y-0.5">
                                <div className="font-extrabold">
                                  🤖 {aiState.result.detectedTopic}
                                </div>
                                <div>{aiState.result.adminSummaryBn}</div>
                              </div>
                            )}
                            {aiState?.error && (
                              <div className="text-[10.5px] text-amber-300">{aiState.error}</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!adminReplyText.trim()) return;
                const latestCustomerMsg = [...supportMessages]
                  .reverse()
                  .find((m) => m.sender === 'user' && m.userId);
                onAdminReplySupport(
                  adminReplyText.trim(),
                  selectedSupportUserId || latestCustomerMsg?.userId
                );
                setAdminReplyText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={adminReplyText}
                onChange={(e) => setAdminReplyText(e.target.value)}
                placeholder="কাস্টমারকে সমাধান মেসেজ লিখুন..."
                className="flex-1 h-9 rounded-xl bg-[#080E1C] border border-slate-700 px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>রিপ্লাই</span>
              </button>
            </form>
          </section>

          {/* Redesigned Clean 2-Column Visual Thumbnail & Controls Grid */}
          <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-3.5 sm:p-4 space-y-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#132346] border border-blue-500/30 flex items-center justify-center text-[#38BDF8] shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[13.5px] font-extrabold text-white">
                থাম্বনেইল ও কন্ট্রোল স্টুডিও
              </h2>
              <p className="text-[10.5px] text-slate-400">
                সুন্দর কার্ড ভিউ থেকে ছবি বসান, সাইজ ও দাম কমান-বাড়ান
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onToggleAutoName}
              className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                autoNameFromThumbnail
                  ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#080E1C] border-slate-700 text-slate-400'
              }`}
            >
              {autoNameFromThumbnail ? 'অটো নাম: চালু' : 'অটো নাম: বন্ধ'}
            </button>
            <input
              ref={batchFileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleBatchFiles(e.target.files)}
            />
            <button
              type="button"
              onClick={() => batchFileRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Images className="w-3.5 h-3.5" />
              <span>একসাথে সব ছবি</span>
            </button>
            <button
              type="button"
              onClick={handleCreateNewProduct}
              className="px-2.5 py-1.5 rounded-lg bg-[#F43F5E] hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন অ্যাপ</span>
            </button>
          </div>
        </div>

        {/* Global Banner Height Slider */}
        <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-300">
              সব থাম্বনেইল বক্সের উচ্চতা কমানো-বাড়ানো
            </span>
            <span className="font-extrabold text-[#22D3EE] tabular-nums">
              {toBengaliNumber(bannerHeight)}px
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeBannerHeight(Math.max(115, bannerHeight - 10))}
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={115}
              max={240}
              step={5}
              value={bannerHeight}
              onChange={(e) => onChangeBannerHeight(Number(e.target.value))}
              className="flex-1 accent-[#2563EB]"
            />
            <button
              type="button"
              onClick={() => onChangeBannerHeight(Math.min(240, bannerHeight + 10))}
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Spacious 2-Column Visual Studio Cards (Zero Cramped Truncation) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {products.map((p, idx) => (
            <div
              key={p.id}
              className="rounded-2xl overflow-hidden bg-[#080E1C] border border-slate-800/90 flex flex-col justify-between shadow-md"
            >
              {/* Top Visual Banner Preview + Quick Reorder Arrows */}
              <div
                onClick={() => onOpenThumbnailEditor(p)}
                className={`relative h-24 p-2 flex flex-col justify-between bg-gradient-to-br ${p.gradient} cursor-pointer overflow-hidden`}
              >
                {p.thumbnailUrl ? (
                  <>
                    <img
                      src={p.thumbnailUrl}
                      alt={p.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/40" />
                  </>
                ) : null}

                {/* Top Row: Category + Reorder Buttons */}
                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span className="bg-black/50 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                    {p.badge}
                  </span>

                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveProduct(idx, -1)}
                      aria-label="আগে নিন"
                      className="w-5 h-5 rounded bg-black/55 hover:bg-black/75 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === products.length - 1}
                      onClick={() => onMoveProduct(idx, 1)}
                      aria-label="পরে নিন"
                      className="w-5 h-5 rounded bg-black/55 hover:bg-black/75 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Center Icon when no thumbnail */}
                {!p.thumbnailUrl && (
                  <div className="relative z-10 flex items-center justify-center my-auto">
                    <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/20 flex items-center justify-center text-white">
                      <ProductIcon iconKey={p.iconKey} className="w-4 h-4" />
                    </div>
                  </div>
                )}
              </div>

              {/* Card Body: Full Readable Title + Price Stepper + 2 Clean Action Buttons */}
              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <div className="text-center">
                  <h3 className="text-[12px] font-extrabold text-white leading-snug line-clamp-2">
                    {p.title}
                  </h3>
                </div>

                {/* Price Stepper Pill */}
                {(() => {
                  const effectivePrice = p.durationOptions?.[0]?.price ?? p.price;
                  const applyQuickPrice = (nextVal: number) => {
                    const updatedDurations =
                      p.durationOptions && p.durationOptions.length > 0
                        ? p.durationOptions.map((d, dIdx) =>
                            dIdx === 0 ? { ...d, price: nextVal } : d
                          )
                        : p.durationOptions;
                    onUpdateProduct({
                      ...p,
                      price: nextVal,
                      durationOptions: updatedDurations,
                    });
                  };
                  return (
                    <div className="rounded-xl bg-[#0D1629] border border-slate-800 px-2 py-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => applyQuickPrice(Math.max(0, effectivePrice - 1))}
                        aria-label="দাম কমান"
                        className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-extrabold text-[#22D3EE] tabular-nums">
                        {toBengaliNumber(effectivePrice)}৳
                      </span>
                      <button
                        type="button"
                        onClick={() => applyQuickPrice(effectivePrice + 1)}
                        aria-label="দাম বাড়ান"
                        className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })()}

                {/* 2 Balanced Action Buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="h-8 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10.5px] font-extrabold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap">
                    <Camera className="w-3 h-3 shrink-0" />
                    <span>{p.thumbnailUrl ? 'বদলান' : 'ছবি দিন'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleDirectRowUpload(p, e.target.files?.[0])}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onOpenThumbnailEditor(p)}
                    className="h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10.5px] font-extrabold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    <span>কন্ট্রোল</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      </>
      )}

      {/* Card 2: Admin Login / Owner Access */}
      <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-4 space-y-3.5 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#132346] border border-blue-500/30 flex items-center justify-center text-[#38BDF8] shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold text-white">
                অ্যাডমিন লগইন (Owner Access)
              </h2>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                বিকাশ নাম্বার, লিংক, সেটআপ কি ও অ্যাডভান্সড সেটিংস পরিবর্তন করতে চাইলে অ্যাডমিন প্যানেল আনলক করুন
              </p>
            </div>
          </div>

          {isAdminUnlocked && (
            <button
              type="button"
              onClick={onLockAdmin}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>লক</span>
            </button>
          )}
        </div>

        {!isCloudAdmin ? (
          <div className="space-y-2.5">
            {!authUser ? (
              <>
                <p className="text-[11.5px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
                  ক্লাউডে লাইভ থাম্বনেইল, প্রোডাক্ট, লিংক ও অর্ডার অ্যাপ্রুভাল নিয়ন্ত্রণ করতে ওনার Google অ্যাকাউন্ট দিয়ে লগইন করুন।
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] active:scale-[0.99] transition text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md shadow-blue-950/40 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Owner Google অ্যাকাউন্টে লগইন করুন</span>
                </button>
              </>
            ) : (
              <p className="text-[11.5px] text-slate-300 bg-[#070D1B] border border-slate-800 rounded-xl p-3">
                আপনি কাস্টমার অ্যাকাউন্টে (<span className="text-[#38BDF8]">{authUser.email}</span>) লগইন আছেন। স্টোর এডিট ও অ্যাপ্রুভাল শুধু ওনার ইমেইল থেকে সচল হয়।
              </p>
            )}
          </div>
        ) : !isAdminUnlocked ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-2.5">
            <div className="relative">
              <input
                type={showPasscode ? 'text' : 'password'}
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (loginError) setLoginError('');
                }}
                placeholder="আপনার অ্যাডমিন পাসওয়ার্ড লিখুন (ডিফল্ট: 1234)"
                className="w-full h-11 rounded-xl bg-[#070D1B] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 pr-10 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label="পাসওয়ার্ড দেখুন বা লুকান"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {loginError && (
              <p className="text-[11px] font-semibold text-rose-400">{loginError}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] active:scale-[0.99] transition text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md shadow-blue-950/40 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>অ্যাডমিন কন্ট্রোল আনলক করুন</span>
            </button>
          </form>
        ) : (
          /* Unlocked Owner Studio */
          <div className="space-y-4 pt-2 border-t border-slate-800">
            {/* Bulk 1-Link-Per-App Manager */}
            <div className="rounded-xl bg-[#080E1C] border border-blue-500/30 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="text-xs font-extrabold text-[#38BDF8] flex items-center gap-1.5">
                    <Link2 className="w-4 h-4" />
                    <span>প্রতিটি অ্যাপে ১টি করে আলাদা লিংক ({toBengaliNumber(bulkLinkDrafts.length)}টি অ্যাপ)</span>
                  </h3>
                  <p className="text-[10.5px] text-slate-400 mt-0.5">
                    সব অ্যাপের লিংক একসাথে দেখে প্রতিটি অ্যাপে একটি করে আলাদা লিংক বসান ও সেভ করুন
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAutoAssignUniqueLinks}
                  className="px-2.5 py-1.5 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-blue-500/35 text-cyan-200 text-[10.5px] font-extrabold cursor-pointer shrink-0"
                >
                  অটো ইউনিক লিংক বসান
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
                {bulkLinkDrafts.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#0D1629] border border-slate-800 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-7 h-7 rounded-lg bg-gradient-to-br ${item.gradient} flex items-center justify-center text-white shrink-0`}
                          >
                            <ProductIcon iconKey={item.iconKey} className="w-3.5 h-3.5" />
                          </div>
                        )}
                        <span className="text-xs font-extrabold text-white truncate">
                          {toBengaliNumber(idx + 1)}. {item.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-[#22D3EE] tabular-nums shrink-0">
                        {toBengaliNumber(item.durationOptions?.[0]?.price ?? item.price)}৳
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.linkLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          isBulkLinksDirtyRef.current = true;
                          setBulkLinkDrafts((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, linkLabel: val } : row))
                          );
                        }}
                        placeholder="লিংকের নাম"
                        className="w-24 sm:w-28 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={item.setupLink}
                        onChange={(e) => {
                          const val = e.target.value;
                          isBulkLinksDirtyRef.current = true;
                          setBulkLinkDrafts((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, setupLink: val } : row))
                          );
                        }}
                        placeholder="https://..."
                        className="flex-1 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                      />
                      <a
                        href={normalizeUrl(item.setupLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="লিংক টেস্ট করুন"
                        className="w-8 h-8 rounded-lg bg-[#16274B] border border-blue-500/30 hover:border-blue-400 text-[#38BDF8] flex items-center justify-center shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  isBulkLinksDirtyRef.current = false;
                  onBulkUpdateProductLinks(bulkLinkDrafts);
                  setBulkLinksSavedFlag(true);
                  setTimeout(() => setBulkLinksSavedFlag(false), 1800);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                {bulkLinksSavedFlag ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                <span>
                  {bulkLinksSavedFlag
                    ? 'সব অ্যাপের লিংক ক্লাউডে সেভ হয়েছে!'
                    : 'সব অ্যাপের লিংক একসাথে সেভ করুন'}
                </span>
              </button>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#38BDF8] flex items-center gap-1.5">
                <ImagePlus className="w-4 h-4" />
                <span>বিস্তারিত এডিট করার জন্য অ্যাপ সিলেক্ট করুন</span>
              </h3>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProductId(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      p.id === selectedProduct?.id
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#080E1C] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {productDraft && (
              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white truncate">
                    এডিট: {productDraft.title}
                  </span>
                  {products.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(productDraft.id)}
                      className="text-[11px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ডিলিট</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      প্রোডাক্টের নাম
                    </label>
                    <input
                      type="text"
                      value={productDraft.title}
                      onChange={(e) =>
                        updateProductDraft({ ...productDraft, title: e.target.value })
                      }
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      সাবটাইটেল
                    </label>
                    <input
                      type="text"
                      value={productDraft.subtitle}
                      onChange={(e) =>
                        updateProductDraft({ ...productDraft, subtitle: e.target.value })
                      }
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      দাম (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={productDraft.price}
                      onChange={(e) =>
                        updateProductDraft({
                          ...productDraft,
                          price: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      ক্যাটাগরি
                    </label>
                    <select
                      value={productDraft.category}
                      onChange={(e) =>
                        updateProductDraft({
                          ...productDraft,
                          category: e.target.value as CategoryType,
                        })
                      }
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="TOP-UP">TOP-UP</option>
                      <option value="SUBSCRIPTION">SUBSCRIPTION</option>
                      <option value="PANEL">PANEL</option>
                      <option value="TOOLS">TOOLS</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      প্রধান লিংকের নাম
                    </label>
                    <input
                      type="text"
                      value={productDraft.linkLabel}
                      onChange={(e) =>
                        updateProductDraft({ ...productDraft, linkLabel: e.target.value })
                      }
                      placeholder="যেমন: Meta AI / Download"
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      FILE &amp; SETUP প্রধান লিংক
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={productDraft.setupLink}
                        onChange={(e) =>
                          updateProductDraft({ ...productDraft, setupLink: e.target.value })
                        }
                        placeholder="https://..."
                        className="flex-1 h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                      />
                      <a
                        href={normalizeUrl(productDraft.setupLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="লিংক টেস্ট করুন"
                        className="w-9 h-9 rounded-lg bg-[#16274B] border border-blue-500/30 hover:border-blue-400 text-[#38BDF8] flex items-center justify-center shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      সেটআপ কি (Key)
                    </label>
                    <input
                      type="text"
                      value={productDraft.setupKey}
                      onChange={(e) =>
                        updateProductDraft({ ...productDraft, setupKey: e.target.value })
                      }
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                      সেটআপ গাইড / নির্দেশনা
                    </label>
                    <input
                      type="text"
                      value={productDraft.setupGuide}
                      onChange={(e) =>
                        updateProductDraft({ ...productDraft, setupGuide: e.target.value })
                      }
                      placeholder="সেটআপ করার নিয়ম..."
                      className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Extra Links inside this App / Software */}
                <div className="rounded-xl bg-[#0D1629] border border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#38BDF8] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        অ্যাপের ভেতরে অতিরিক্ত লিংকসমূহ ({toBengaliNumber((productDraft.extraLinks ?? []).length)}টি)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const current = productDraft.extraLinks ?? [];
                        updateProductDraft({
                          ...productDraft,
                          extraLinks: [
                            ...current,
                            {
                              id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              label: `লিংক ${current.length + 1}`,
                              url: '',
                            },
                          ],
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>আরও লিংক</span>
                    </button>
                  </div>

                  {(productDraft.extraLinks ?? []).length === 0 ? (
                    <p className="text-[10.5px] text-slate-400">
                      এই সফটওয়্যার/অ্যাপে একাধিক লিংক (ফাইল, ভিডিও, টেলিগ্রাম) বসাতে &quot;+ আরও লিংক&quot; চাপুন।
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {(productDraft.extraLinks ?? []).map((lnk, index) => (
                        <div key={lnk.id} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={lnk.label}
                            onChange={(e) => {
                              const next = (productDraft.extraLinks ?? []).map((item, i) =>
                                i === index ? { ...item, label: e.target.value } : item
                              );
                              updateProductDraft({ ...productDraft, extraLinks: next });
                            }}
                            placeholder="লিংকের নাম"
                            className="w-24 sm:w-28 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={lnk.url}
                            onChange={(e) => {
                              const next = (productDraft.extraLinks ?? []).map((item, i) =>
                                i === index ? { ...item, url: e.target.value } : item
                              );
                              updateProductDraft({ ...productDraft, extraLinks: next });
                            }}
                            placeholder="https://..."
                            className="flex-1 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                          />
                          <a
                            href={normalizeUrl(lnk.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="ওপেন করে দেখুন"
                            className="w-8 h-8 rounded-lg bg-[#16274B] border border-blue-500/30 text-[#38BDF8] flex items-center justify-center shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const next = (productDraft.extraLinks ?? []).filter((_, i) => i !== index);
                              updateProductDraft({ ...productDraft, extraLinks: next });
                            }}
                            aria-label="লিংক মুছুন"
                            className="w-8 h-8 rounded-lg bg-rose-950/70 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Duration / Hour Packages Editor */}
                <div className="rounded-xl bg-[#0D1629] border border-cyan-500/30 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold text-[#22D3EE] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        কয় ঘন্টা / মেয়াদ ও দাম অপশন ({toBengaliNumber((productDraft.durationOptions ?? []).length)}টি)
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateProductDraft({
                            ...productDraft,
                            durationOptions: createDefaultDurationOptions(productDraft.price),
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-cyan-500/30 text-cyan-200 text-[10px] font-extrabold cursor-pointer"
                      >
                        ৬/১২/২৪ ঘন্টা
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const current = productDraft.durationOptions ?? [];
                          if (current.length >= 10) return;
                          updateProductDraft({
                            ...productDraft,
                            durationOptions: [
                              ...current,
                              {
                                id: `dur-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                label: `${(current.length + 1) * 12} ঘন্টা`,
                                price: Math.max(0, productDraft.price + current.length),
                              },
                            ],
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>নতুন সময়</span>
                      </button>
                    </div>
                  </div>

                  {(productDraft.durationOptions ?? []).length === 0 ? (
                    <p className="text-[10.5px] text-slate-400">
                      এখানে সময় ও দাম যোগ করলে কাস্টমার BUY NOW চাপলেই ৬ ঘন্টা / ১২ ঘন্টা / ২৪ ঘন্টা বেছে নিতে পারবে—পরে যেকোনো সময় এখান থেকে বদলাতে পারবেন।
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {(productDraft.durationOptions ?? []).map((opt, index) => (
                        <div key={opt.id || `${index}`} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={opt.label}
                            onChange={(e) => {
                              const next = (productDraft.durationOptions ?? []).map((item, i) =>
                                i === index ? { ...item, label: e.target.value } : item
                              );
                              updateProductDraft({ ...productDraft, durationOptions: next });
                            }}
                            placeholder="যেমন: ৬ ঘন্টা"
                            className="flex-1 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-[11px] font-bold text-white focus:border-cyan-500 focus:outline-none"
                          />
                          <div className="flex items-center gap-1 bg-[#080E1C] border border-slate-700 rounded-lg px-1 h-8">
                            <button
                              type="button"
                              onClick={() => {
                                const next = (productDraft.durationOptions ?? []).map((item, i) =>
                                  i === index ? { ...item, price: Math.max(0, item.price - 1) } : item
                                );
                                updateProductDraft({ ...productDraft, durationOptions: next });
                              }}
                              className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={opt.price}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                const next = (productDraft.durationOptions ?? []).map((item, i) =>
                                  i === index ? { ...item, price: val } : item
                                );
                                updateProductDraft({ ...productDraft, durationOptions: next });
                              }}
                              className="w-12 h-6 bg-transparent text-center text-[11px] font-extrabold text-[#22D3EE] tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = (productDraft.durationOptions ?? []).map((item, i) =>
                                  i === index ? { ...item, price: item.price + 1 } : item
                                );
                                updateProductDraft({ ...productDraft, durationOptions: next });
                              }}
                              className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = (productDraft.durationOptions ?? []).filter(
                                (_, i) => i !== index
                              );
                              updateProductDraft({ ...productDraft, durationOptions: next });
                            }}
                            aria-label="সময় মুছুন"
                            className="w-8 h-8 rounded-lg bg-rose-950/70 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Auto-Key Stock Pool Manager */}
                <div className="rounded-xl bg-[#0D1629] border border-emerald-500/35 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>অটো Key স্টক পুল (অ্যাপ্রুভেই অটো যাবে)</span>
                    </span>
                    <span className="text-[10.5px] font-extrabold text-white bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-md tabular-nums">
                      বাকি {toBengaliNumber((productDraft.keyPool ?? []).filter((k) => !k.used).length)}টি • ব্যবহৃত{' '}
                      {toBengaliNumber((productDraft.keyPool ?? []).filter((k) => k.used).length)}টি
                    </span>
                  </div>

                  <p className="text-[10.5px] text-slate-400">
                    এখানে প্রতি লাইনে ১টি করে আসল Key বসিয়ে সেভ করুন। কাস্টমার টাকা পাঠিয়ে অর্ডার করলে অ্যাপ্রুভ চাপলেই এখান থেকে ১টা করে নতুন Key কাস্টমারের FILE &amp; SETUP-এ বসে যাবে।
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    <select
                      value={studioKeyDuration}
                      onChange={(e) => setStudioKeyDuration(e.target.value)}
                      className="h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] font-bold text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="ALL">সব মেয়াদ (যেকোনো)</option>
                      {(productDraft.durationOptions ?? []).map((opt) => (
                        <option key={opt.id} value={opt.label}>
                          শুধু: {opt.label}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      value={studioBulkKeys}
                      onChange={(e) => setStudioBulkKeys(e.target.value)}
                      placeholder="প্রতি লাইনে ১টি Key লিখুন বা পেস্ট করুন..."
                      className="sm:col-span-2 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 py-1.5 text-[11px] font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const lines = studioBulkKeys
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean);
                        if (lines.length === 0) return;
                        const currentPool = productDraft.keyPool ?? [];
                        const added: ProductKeyStockItem[] = lines
                          .slice(0, Math.max(0, 100 - currentPool.length))
                          .map((kStr, i) => ({
                            id: `key-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
                            key: kStr.slice(0, 200),
                            durationLabel:
                              studioKeyDuration === 'ALL' ? undefined : studioKeyDuration,
                            used: false,
                          }));
                        updateProductDraft({
                          ...productDraft,
                          keyPool: [...currentPool, ...added],
                        });
                        setStudioBulkKeys('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>স্টকে যোগ করুন</span>
                    </button>

                    {(productDraft.keyPool ?? []).some((k) => k.used) && (
                      <button
                        type="button"
                        onClick={() => {
                          updateProductDraft({
                            ...productDraft,
                            keyPool: (productDraft.keyPool ?? []).filter((k) => !k.used),
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] font-bold cursor-pointer"
                      >
                        ব্যবহৃত Key মুছুন
                      </button>
                    )}
                  </div>

                  {(productDraft.keyPool ?? []).length > 0 && (
                    <div className="space-y-1 max-h-36 overflow-y-auto pt-1">
                      {(productDraft.keyPool ?? []).map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border text-[10.5px] ${
                            item.used
                              ? 'bg-slate-900/50 border-slate-800 text-slate-500 line-through'
                              : 'bg-[#080E1C] border-emerald-500/25 text-white'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-1.5 truncate">
                            <span className="font-mono truncate">{item.key}</span>
                            {item.durationLabel && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9.5px] font-bold shrink-0">
                                {item.durationLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[9.5px] font-extrabold ${
                                item.used ? 'text-slate-500' : 'text-emerald-400'
                              }`}
                            >
                              {item.used ? 'ব্যবহৃত' : 'রেডি'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateProductDraft({
                                  ...productDraft,
                                  keyPool: (productDraft.keyPool ?? []).filter(
                                    (k) => k.id !== item.id
                                  ),
                                })
                              }
                              aria-label="Key মুছুন"
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    isProductDraftDirtyRef.current = false;
                    onUpdateProduct(productDraft);
                    setProductSavedFlag(true);
                    setTimeout(() => setProductSavedFlag(false), 1800);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  {productSavedFlag ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  <span>
                    {productSavedFlag
                      ? 'প্রোডাক্ট ও লিংক ক্লাউডে সেভ হয়েছে!'
                      : 'প্রোডাক্ট ও সব লিংক সেভ করুন'}
                  </span>
                </button>
              </div>
            )}

            {/* bKash, Meta AI & Admin Pin Settings */}
            <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-white">
                বিকাশ নাম্বার, লিংক ও নিরাপত্তা সেটিংস
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                    বিকাশ ওয়ালেট / ডিপোজিট নাম্বার
                  </label>
                  <input
                    type="tel"
                    value={bkashInput}
                    onChange={(e) => setBkashInput(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs font-bold text-white tabular-nums focus:border-pink-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-emerald-300 mb-1">
                    WhatsApp যোগাযোগ নাম্বার
                  </label>
                  <input
                    type="tel"
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(e.target.value)}
                    placeholder="017XXXXXXXX বা +88017XXXXXXXX"
                    className="w-full h-9 rounded-lg bg-[#0D1629] border border-emerald-500/40 px-2.5 text-xs font-bold text-white tabular-nums focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                    Meta AI প্রধান লিংক
                  </label>
                  <input
                    type="text"
                    value={metaInput}
                    onChange={(e) => setMetaInput(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Multiple Custom Shortcut Links */}
                <div className="sm:col-span-2 rounded-xl bg-[#0D1629] border border-slate-800 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-amber-300">
                      কাস্টম শর্টকাট লিংকসমূহ ({toBengaliNumber(shortcutDrafts.length)}টি)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setShortcutDrafts((prev) => [
                          ...prev,
                          {
                            id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            title: `লিংক ${prev.length + 1}`,
                            url: '',
                          },
                        ])
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>নতুন শর্টকাট</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {shortcutDrafts.map((sc, idx) => (
                      <div key={sc.id} className="flex gap-1.5">
                        <input
                          type="text"
                          value={sc.title}
                          onChange={(e) =>
                            setShortcutDrafts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              )
                            )
                          }
                          placeholder="নাম"
                          className="w-24 sm:w-28 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={sc.url}
                          onChange={(e) =>
                            setShortcutDrafts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, url: e.target.value } : item
                              )
                            )
                          }
                          placeholder="URL"
                          className="flex-1 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-xs text-white"
                        />
                        {shortcutDrafts.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setShortcutDrafts((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="শর্টকাট মুছুন"
                            className="w-8 h-8 rounded-lg bg-rose-950/70 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="নতুন অ্যাডমিন পাসওয়ার্ড"
                    className="h-8 w-40 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newPin.trim().length >= 3) {
                        onChangePasscode(newPin.trim());
                        setNewPin('');
                      }
                    }}
                    className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    পিন সেট
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetAllData}
                    className="h-8 px-2.5 rounded-lg bg-rose-950/60 border border-rose-500/30 hover:bg-rose-900/60 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>ডিফল্ট রিসেট</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBkashNumber(bkashInput.trim() || '01729766134');
                      onUpdateWhatsappNumber(whatsappInput.trim() || '01729766134');
                      onUpdateMetaAiUrl(metaInput);
                      onUpdateShortcuts(
                        shortcutDrafts.filter((s) => s.title.trim() || s.url.trim())
                      );
                      triggerSavedFeedback();
                    }}
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {savedFlag ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{savedFlag ? 'সেভ হয়েছে' : 'সেটিংস সেভ'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Card 3: Data Saving Notification */}
      <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-4 space-y-3 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-extrabold text-white">
                ডাটা সংরক্ষণ নোটিফিকেশন
              </h2>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                সব প্রোডাক্ট, থাম্বনেইল, অর্ডার ও ওয়ালেট লাইভ ক্লাউড ডাটাবেসে (Firebase Cloud Sync) সুরক্ষিত থাকবে।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleNotifications}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
              notificationsEnabled
                ? 'bg-[#10B981] text-white shadow-sm shadow-emerald-900/40'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {notificationsEnabled ? 'চালু আছে' : 'বন্ধ আছে'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setHealReport(onRunAutoHeal())}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>অটো সিস্টেম চেক ও সমাধান</span>
          </button>

          <button
            type="button"
            onClick={onTestAlert}
            className="px-4 py-2 rounded-xl bg-[#070D1B] hover:bg-[#10192D] border border-slate-800 text-slate-200 text-[11.5px] font-bold transition cursor-pointer"
          >
            টেস্ট অ্যালার্ট দেখুন
          </button>
        </div>

        {healReport && (
          <div className="rounded-xl bg-[#070D1B] border border-emerald-500/35 p-3 space-y-1 text-[11px]">
            <div className="font-extrabold text-emerald-300">
              {healReport.fixedIssues.length === 0
                ? `✓ সব ঠিক আছে! (${toBengaliNumber(healReport.products.length)}টি অ্যাপ, স্টোরেজ: ${toBengaliNumber(healReport.storageUsedKb)} KB)`
                : `✓ ${toBengaliNumber(healReport.fixedIssues.length)}টি সমস্যা অটো সমাধান হয়েছে!`}
            </div>
            {healReport.fixedIssues.map((issue, idx) => (
              <div key={idx} className="text-slate-300">
                • {issue}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
