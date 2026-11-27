import { useRef, useState } from 'react';
import {
  Bot,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Link2,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  createDefaultDurationOptions,
  GRADIENT_PRESETS,
  generateAutoTrxId,
  isValidBdPhone,
  normalizeUrl,
  toBengaliNumber,
  verifyBkashTrxId,
} from '../data/initialData';
import { CategoryType, Product, ProductKeyStockItem, SupportMessage } from '../types';
import {
  extractTitleFromFilename,
  extractTitleFromUrl,
  readAndCompressImage,
} from '../utils/imageUtils';
import { AutoHealResult } from '../utils/autoHeal';
import { analyzePaymentPhoto, analyzeThumbnailPhoto } from '../utils/aiRobot';
import { ProductIcon } from './ProductIcon';

interface FileSetupModalProps {
  product: Product | null;
  isUnlocked: boolean;
  isAdminUnlocked?: boolean;
  onClose: () => void;
  onCopyText: (text: string, label: string) => void;
  onGoToBuy: (product: Product) => void;
  onSaveProduct?: (updated: Product) => void;
  onEditProductLinks?: (product: Product) => void;
}

export function FileSetupModal({
  product,
  isUnlocked,
  isAdminUnlocked,
  onClose,
  onCopyText,
  onGoToBuy,
  onSaveProduct,
  onEditProductLinks,
}: FileSetupModalProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Product | null>(product);

  if (!product) return null;

  const activeDraft = editing && draft?.id === product.id ? draft : product;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1629] border border-slate-800 p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${product.gradient} flex items-center justify-center text-white shrink-0 overflow-hidden`}>
              {product.thumbnailUrl ? (
                <img src={product.thumbnailUrl} alt={product.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <ProductIcon iconKey={product.iconKey} className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-white truncate">{product.title}</h3>
              <p className="text-[11px] text-slate-400">FILE &amp; SETUP অ্যাক্সেস</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed bg-[#080E1C] border border-slate-800 rounded-xl p-3">
          {product.setupGuide}
        </p>

        {isUnlocked ? (
          <>
            <div className="rounded-xl bg-[#080E1C] border border-emerald-500/35 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold text-emerald-300 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>অ্যাক্সেস Key (অটো ডেলিভারি রেডি)</span>
                </span>
                {isAdminUnlocked && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 tabular-nums">
                    স্টক বাকি:{' '}
                    {toBengaliNumber((product.keyPool ?? []).filter((k) => !k.used).length)}টি
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <KeyRound className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <span className="text-xs font-mono text-white truncate">{product.setupKey}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyText(product.setupKey, 'সেটআপ কি')}
                  className="px-3 py-1.5 rounded-lg bg-[#142038] hover:bg-[#1C2D4F] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>কপি কি</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-mono text-cyan-300/90 bg-[#080E1C] border border-slate-800 rounded-lg px-2.5 py-1.5 truncate">
                {normalizeUrl(product.setupLink)}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={normalizeUrl(product.setupLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{product.linkLabel ? `${product.linkLabel} ওপেন করুন` : 'সেটআপ ফাইল ওপেন করুন'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(
                      normalizeUrl(product.setupLink),
                      product.linkLabel || 'সেটআপ লিংক'
                    )
                  }
                  aria-label="প্রধান লিংক কপি"
                  className="py-2.5 px-3 rounded-xl bg-[#142038] hover:bg-[#1C2D4F] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>কপি</span>
                </button>
              </div>

              {(product.extraLinks ?? []).length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[10.5px] font-bold text-slate-400">
                    অতিরিক্ত ফাইল ও সেটআপ লিংক ({toBengaliNumber((product.extraLinks ?? []).length)}টি)
                  </div>
                  {(product.extraLinks ?? []).map((lnk) => (
                    <div
                      key={lnk.id}
                      className="rounded-xl bg-[#080E1C] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {lnk.label || 'অতিরিক্ত লিংক'}
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {lnk.url}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onCopyText(normalizeUrl(lnk.url), lnk.label || 'লিংক')}
                          aria-label="লিংক কপি"
                          className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <a
                          href={normalizeUrl(lnk.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <span>ওপেন</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isAdminUnlocked && (
                <div className="pt-1 space-y-2">
                  <div className="flex gap-2">
                    {onSaveProduct && (
                      <button
                        type="button"
                        onClick={() => {
                          if (editing) {
                            setEditing(false);
                          } else {
                            setDraft({
                              ...product,
                              extraLinks: (product.extraLinks ?? []).map((l) => ({ ...l })),
                            });
                            setEditing(true);
                          }
                        }}
                        className={`flex-1 py-2 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                          editing
                            ? 'bg-[#F43F5E]/20 border-rose-400/50 text-rose-200'
                            : 'bg-[#13223E] hover:bg-[#1A2F54] border-cyan-500/35 text-cyan-200'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{editing ? 'সেটআপ বন্ধ করুন' : 'এখানেই লিংক সেটআপ করুন'}</span>
                      </button>
                    )}
                    {onEditProductLinks && (
                      <button
                        type="button"
                        onClick={() => onEditProductLinks(product)}
                        className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        ফুল স্টুডিও
                      </button>
                    )}
                  </div>

                  {editing && onSaveProduct && (
                    <div className="rounded-xl bg-[#080E1C] border border-blue-500/35 p-3 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">
                            লিংকের নাম
                          </label>
                          <input
                            type="text"
                            value={activeDraft.linkLabel}
                            onChange={(e) =>
                              setDraft({ ...activeDraft, linkLabel: e.target.value })
                            }
                            className="w-full h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">
                            সেটআপ কি (Key)
                          </label>
                          <input
                            type="text"
                            value={activeDraft.setupKey}
                            onChange={(e) =>
                              setDraft({ ...activeDraft, setupKey: e.target.value })
                            }
                            className="w-full h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs font-mono text-white focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          অ্যাপের মূল লিংক (URL)
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={activeDraft.setupLink}
                            onChange={(e) =>
                              setDraft({ ...activeDraft, setupLink: e.target.value })
                            }
                            placeholder="https://..."
                            className="flex-1 h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                          />
                          <a
                            href={normalizeUrl(activeDraft.setupLink)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-9 h-9 rounded-lg bg-[#16274B] border border-blue-500/30 text-[#38BDF8] flex items-center justify-center shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          সেটআপ গাইড
                        </label>
                        <input
                          type="text"
                          value={activeDraft.setupGuide}
                          onChange={(e) =>
                            setDraft({ ...activeDraft, setupGuide: e.target.value })
                          }
                          className="w-full h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSaveProduct(activeDraft);
                          setEditing(false);
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>লিংক সেভ ও চালু করুন</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 flex items-start gap-2.5 text-xs text-amber-200">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                সেটআপ কি এবং ফাইল লিংক সুরক্ষিত আছে। <strong>BUY NOW</strong> থেকে পেমেন্ট করে অ্যাডমিন ভেরিফিকেশনের পর এটি আনলক হবে।
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToBuy(product);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                BUY NOW (
                {toBengaliNumber(product.durationOptions?.[0]?.price ?? product.price)}৳)
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface BkashPaymentProof {
  paymentMethod: 'bKash Send Money' | 'Wallet';
  trxId?: string;
  senderNumber?: string;
  screenshotUrl?: string;
  aiVerified?: boolean;
  aiSummary?: string;
  durationIndex?: number;
  durationLabel?: string;
}

interface BuyNowModalProps {
  product: Product | null;
  initialDurationIndex?: number;
  walletBalance: number;
  bkashNumber: string;
  usedTrxIds: string[];
  isAdminUnlocked: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onCopyText: (text: string, label: string) => void;
  onClose: () => void;
  onConfirmPurchase: (product: Product, proof: BkashPaymentProof) => Promise<boolean> | boolean | void;
}

export function BuyNowModal({
  product,
  initialDurationIndex = 0,
  walletBalance,
  bkashNumber,
  usedTrxIds,
  isAdminUnlocked,
  isSignedIn,
  onSignIn,
  onCopyText,
  onClose,
  onConfirmPurchase,
}: BuyNowModalProps) {
  const screenshotRef = useRef<HTMLInputElement>(null);
  const [payMode, setPayMode] = useState<'bkash' | 'wallet'>('bkash');
  const [selectedDurationIdx, setSelectedDurationIdx] = useState<number>(initialDurationIndex);
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiScanNote, setAiScanNote] = useState('');
  const [aiVerified, setAiVerified] = useState<boolean | undefined>(undefined);
  const [formError, setFormError] = useState('');

  if (!product) return null;
  const durationOptions = product.durationOptions ?? [];
  const safeDurationIdx =
    durationOptions.length > 0 && selectedDurationIdx < durationOptions.length
      ? Math.max(0, selectedDurationIdx)
      : 0;
  const activeDuration = durationOptions[safeDurationIdx];
  const effectivePrice = activeDuration ? activeDuration.price : product.price;
  const hasEnough = walletBalance >= effectivePrice;
  const trxCheck = verifyBkashTrxId(trxId, usedTrxIds);
  const isPhoneValid = isValidBdPhone(senderNumber);

  const handleScreenshotPick = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setFormError('');
    setAiVerified(undefined);
    setAiScanNote('AI রোবট স্ক্রিনশট পড়ছে...');
    try {
      const compressed = await readAndCompressImage(file);
      setScreenshotUrl(compressed);
      const aiRes = await analyzePaymentPhoto({
        imageDataUrl: compressed,
        expectedAmount: effectivePrice,
        expectedTrxId: trxId || undefined,
        bkashNumber,
      });
      if (aiRes.ok && aiRes.aiUsed && aiRes.result) {
        if (aiRes.result.detectedTrxId && !trxId.trim()) {
          setTrxId(aiRes.result.detectedTrxId.trim().toUpperCase());
        }
        if (aiRes.result.detectedNumber && !senderNumber.trim()) {
          setSenderNumber(aiRes.result.detectedNumber.trim());
        }
        setAiVerified(Boolean(aiRes.result.matchesClaim));
        setAiScanNote(aiRes.result.summaryBn || 'AI রোবট স্ক্রিনশট যাচাই করেছে');
      } else {
        setAiScanNote('');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'স্ক্রিনশট আপলোড ব্যর্থ হয়েছে।');
      setAiScanNote('');
    } finally {
      setUploading(false);
    }
  };

  const handleBkashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading || submitting) return;
    if (!trxCheck.isValid) {
      setFormError(trxCheck.message);
      return;
    }
    if (!isPhoneValid) {
      setFormError('সঠিক ১১ সংখ্যার বাংলাদেশি বিকাশ নাম্বার দিন (01XXXXXXXXX)।');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onConfirmPurchase(product, {
        paymentMethod: 'bKash Send Money',
        trxId: trxCheck.normalized,
        senderNumber: senderNumber.trim() || undefined,
        screenshotUrl: screenshotUrl || undefined,
        aiVerified,
        aiSummary: aiScanNote ? aiScanNote.slice(0, 300) : undefined,
        durationIndex: activeDuration ? safeDurationIdx : undefined,
        durationLabel: activeDuration ? activeDuration.label : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWalletPurchase = async () => {
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      await onConfirmPurchase(product, {
        paymentMethod: 'Wallet',
        durationIndex: activeDuration ? safeDurationIdx : undefined,
        durationLabel: activeDuration ? activeDuration.label : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1629] border border-slate-800 p-5 space-y-3.5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${product.gradient} flex items-center justify-center text-white shrink-0 overflow-hidden`}>
              {product.thumbnailUrl ? (
                <img src={product.thumbnailUrl} alt={product.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <ProductIcon iconKey={product.iconKey} className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-white truncate">{product.title}</h3>
              <p className="text-[11px] text-slate-400">
                {activeDuration ? `${activeDuration.label}` : product.subtitle} • মূল্য:{' '}
                <span className="text-[#22D3EE] font-extrabold tabular-nums">
                  {toBengaliNumber(effectivePrice)}৳
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Duration / Hour Selector */}
        {durationOptions.length > 0 && (
          <div className="rounded-xl bg-[#080E1C] border border-cyan-500/30 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#22D3EE] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>কয় ঘন্টা / মেয়াদ বেছে নিন</span>
              </span>
              {activeDuration && (
                <span className="text-[10.5px] font-extrabold text-white bg-cyan-500/15 border border-cyan-400/35 px-2 py-0.5 rounded-md tabular-nums">
                  {activeDuration.label} • {toBengaliNumber(activeDuration.price)}৳
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {durationOptions.map((opt, idx) => {
                const active = idx === safeDurationIdx;
                return (
                  <button
                    key={opt.id || `${idx}`}
                    type="button"
                    onClick={() => setSelectedDurationIdx(idx)}
                    className={`py-2 px-2 rounded-xl border text-center transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#EC4899] to-[#F43F5E] border-rose-400 text-white shadow-md shadow-rose-950/50'
                        : 'bg-[#0D1629] border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-[11.5px] font-extrabold leading-tight truncate">
                      {opt.label}
                    </div>
                    <div
                      className={`text-[10.5px] font-extrabold mt-0.5 tabular-nums ${
                        active ? 'text-white/95' : 'text-[#22D3EE]'
                      }`}
                    >
                      {toBengaliNumber(opt.price)}৳
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment Method Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080E1C] border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setPayMode('bkash');
              setFormError('');
            }}
            className={`py-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
              payMode === 'bkash'
                ? 'bg-[#E2136E] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            বিকাশ Send Money
          </button>
          <button
            type="button"
            onClick={() => {
              setPayMode('wallet');
              setFormError('');
            }}
            className={`py-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer tabular-nums ${
              payMode === 'wallet'
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ওয়ালেট ({toBengaliNumber(walletBalance)}৳)
          </button>
        </div>

        {payMode === 'bkash' ? (
          <form onSubmit={handleBkashSubmit} className="space-y-3">
            {/* bKash Send Money Number Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-[#3B0A24] via-[#260C22] to-[#130D24] border border-pink-500/35 p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-extrabold text-pink-200 uppercase">
                <span>বিকাশ সেন্ড মানি (Send Money)</span>
                <span className="text-emerald-300">Personal</span>
              </div>

              <div className="rounded-xl bg-black/35 border border-pink-500/25 px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-pink-200/80">
                    এই নাম্বারে <span className="font-extrabold text-white">{toBengaliNumber(effectivePrice)}৳</span> সেন্ড মানি করুন
                  </div>
                  <div className="text-base font-extrabold text-white tracking-wider tabular-nums">
                    {bkashNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyText(bkashNumber, 'বিকাশ নাম্বার')}
                  className="px-3 py-1.5 rounded-lg bg-[#E2136E] hover:brightness-110 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>কপি</span>
                </button>
              </div>
            </div>

            {/* TrxID & Sender Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-300">
                    ট্রানজেকশন আইডি (TrxID) *
                  </label>
                  {isAdminUnlocked && (
                    <button
                      type="button"
                      onClick={() => setTrxId(generateAutoTrxId())}
                      className="text-[10px] font-extrabold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 cursor-pointer"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>ডেমো</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => {
                    setTrxId(e.target.value.toUpperCase());
                    if (formError) setFormError('');
                  }}
                  placeholder="যেমন: BKA84X2P9Q"
                  className={`w-full h-10 rounded-xl bg-[#080E1C] border focus:outline-none px-3 text-xs font-mono font-bold uppercase ${
                    !trxId
                      ? 'border-slate-800 text-white focus:border-pink-500'
                      : trxCheck.isValid
                      ? 'border-emerald-500/60 text-emerald-300'
                      : 'border-rose-500/70 text-rose-300'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  আপনার বিকাশ নাম্বার
                </label>
                <input
                  type="tel"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className={`w-full h-10 rounded-xl bg-[#080E1C] border focus:outline-none px-3 text-xs font-bold tabular-nums ${
                    isPhoneValid
                      ? 'border-slate-800 focus:border-pink-500 text-white'
                      : 'border-rose-500/70 text-rose-300'
                  }`}
                />
              </div>
            </div>

            {/* Real-time Auto TrxID Checker Status */}
            <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-2.5 space-y-1.5 text-[10.5px]">
              <div className="flex items-center gap-1.5 font-extrabold text-[#38BDF8]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>অটো ট্রানজেকশন আইডি চেকার</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div
                  className={`rounded-lg px-2 py-1 text-center font-bold border ${
                    trxCheck.isFormatValid
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {trxCheck.isFormatValid ? '✓ ফরম্যাট ঠিক' : 'ফরম্যাট চেক'}
                </div>
                <div
                  className={`rounded-lg px-2 py-1 text-center font-bold border ${
                    trxId.trim() && trxCheck.isUnique
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : !trxCheck.isUnique
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {!trxCheck.isUnique
                    ? '✕ ব্যবহৃত TrxID'
                    : trxId.trim()
                    ? '✓ ইউনিক TrxID'
                    : 'ডুপ্লিকেট চেক'}
                </div>
                <div
                  className={`rounded-lg px-2 py-1 text-center font-bold border ${
                    screenshotUrl
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {screenshotUrl ? '✓ স্ক্রিনশট ঠিক' : 'স্ক্রিনশট চেক'}
                </div>
              </div>
              {trxId.trim() && !trxCheck.isValid && (
                <div className="text-rose-400 font-semibold flex items-center gap-1 pt-0.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{trxCheck.message}</span>
                </div>
              )}
            </div>

            {/* bKash Screenshot Photo Upload */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-300">
                বিকাশ পেমেন্ট স্ক্রিনশট ফটো (ঐচ্ছিক, দিলে দ্রুত অ্যাপ্রুভ হবে)
              </label>
              <input
                ref={screenshotRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleScreenshotPick(e.target.files?.[0])}
              />

              {screenshotUrl ? (
                <div className="rounded-xl bg-[#080E1C] border border-emerald-500/40 p-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={screenshotUrl}
                      alt="বিকাশ স্ক্রিনশট প্রিভিউ"
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-emerald-400">
                        স্ক্রিনশট যুক্ত হয়েছে
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        {aiScanNote || 'বিকাশ পেমেন্ট প্রুফ রেডি'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => screenshotRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      বদলান
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreenshotUrl('')}
                      aria-label="স্ক্রিনশট মুছুন"
                      className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => screenshotRef.current?.click()}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#080E1C] hover:bg-[#0F1930] border border-dashed border-pink-500/50 text-pink-200 text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-pink-400" />
                  <span>
                    {uploading
                      ? 'স্ক্রিনশট প্রসেস হচ্ছে...'
                      : 'বিকাশ স্ক্রিনশট ফটো আপলোড করুন'}
                  </span>
                </button>
              )}
            </div>

            {formError && (
              <p className="text-[11px] font-bold text-rose-400">{formError}</p>
            )}

            {!isSignedIn ? (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-blue-950/40 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Google দিয়ে লগইন করে অর্ডার কনফার্ম করুন</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={uploading || submitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#E2136E] to-[#F43F5E] hover:brightness-110 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {uploading
                    ? 'স্ক্রিনশট প্রসেস হচ্ছে...'
                    : submitting
                    ? 'অর্ডার পাঠানো হচ্ছে...'
                    : `Send Money কনফার্ম ও অর্ডার করুন (${toBengaliNumber(effectivePrice)}৳)`}
                </span>
              </button>
            )}
          </form>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3.5 space-y-2 text-xs">
              {activeDuration && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">নির্বাচিত সময়</span>
                  <span className="font-extrabold text-cyan-200">{activeDuration.label}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">প্রোডাক্ট মূল্য</span>
                <span className="font-extrabold text-[#22D3EE] tabular-nums">
                  {toBengaliNumber(effectivePrice)}৳
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">আপনার ওয়ালেট ব্যালেন্স</span>
                <span
                  className={`font-extrabold tabular-nums ${
                    hasEnough ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {toBengaliNumber(walletBalance)}৳
                </span>
              </div>
            </div>

            {!isSignedIn ? (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Google দিয়ে লগইন করে ওয়ালেট ব্যবহার করুন</span>
              </button>
            ) : !hasEnough ? (
              <div className="space-y-2">
                <p className="text-[11.5px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
                  ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। উপরের &quot;বিকাশ Send Money&quot; ট্যাব থেকে সরাসরি পেমেন্ট করে কিনতে পারবেন।
                </p>
                <button
                  type="button"
                  onClick={() => setPayMode('bkash')}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#E2136E] hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wallet className="w-4 h-4" />
                  <span>বিকাশ Send Money দিয়ে কিনুন</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleWalletPurchase()}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'অর্ডার প্রসেস হচ্ছে...'
                    : `ওয়ালেট থেকে ${toBengaliNumber(effectivePrice)}৳ দিয়ে কিনুন`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface AddMoneyModalProps {
  isOpen: boolean;
  bkashNumber: string;
  usedTrxIds: string[];
  isAdminUnlocked: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onCopyText: (text: string, label: string) => void;
  onClose: () => void;
  onSubmitDeposit: (payload: {
    amount: number;
    trxId: string;
    senderNumber?: string;
    screenshotUrl?: string;
  }) => Promise<boolean> | boolean | void;
}

export function AddMoneyModal({
  isOpen,
  bkashNumber,
  usedTrxIds,
  isAdminUnlocked,
  isSignedIn,
  onSignIn,
  onCopyText,
  onClose,
  onSubmitDeposit,
}: AddMoneyModalProps) {
  const depositFileRef = useRef<HTMLInputElement>(null);
  const [amount, setAmount] = useState('50');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const presets = [10, 20, 50, 100, 200];
  const trxCheck = verifyBkashTrxId(trxId, usedTrxIds);
  const isPhoneValid = isValidBdPhone(senderNumber);

  const handleDepositScreenshot = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setFormError('');
    try {
      const compressed = await readAndCompressImage(file);
      setScreenshotUrl(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'স্ক্রিনশট আপলোড করা যায়নি।');
    } finally {
      setUploading(false);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading || submitting) return;
    const num = Math.max(1, Number(amount) || 0);
    if (!trxCheck.isValid) {
      setFormError(trxCheck.message);
      return;
    }
    if (!isPhoneValid) {
      setFormError('সঠিক ১১ সংখ্যার বিকাশ নাম্বার দিন (01XXXXXXXXX)।');
      return;
    }
    if (!screenshotUrl) {
      setFormError('বিকাশ সেন্ড মানির স্ক্রিনশট ফটো আপলোড করুন।');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const ok = await onSubmitDeposit({
        amount: num,
        trxId: trxCheck.normalized,
        senderNumber: senderNumber.trim() || undefined,
        screenshotUrl,
      });
      if (ok !== false) {
        setTrxId('');
        setSenderNumber('');
        setScreenshotUrl('');
        setFormError('');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleDepositSubmit}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1629] border border-slate-800 p-5 space-y-3.5 shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white">বিকাশ ডিপোজিট (Send Money)</h3>
            <p className="text-[11px] text-slate-400">TrxID অটো-চেক ও অ্যাডমিন ভেরিফিকেশনের পর ব্যালেন্স যোগ হবে</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* bKash Send Money Number Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#3B0A24] via-[#260C22] to-[#130D24] border border-pink-500/35 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-extrabold tracking-wide text-pink-300 uppercase">
              বিকাশ ডিপোজিট • SEND MONEY
            </span>
            <span className="text-[10px] font-bold text-emerald-300">Personal</span>
          </div>

          <div className="rounded-xl bg-black/35 border border-pink-500/25 px-3 py-2 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-pink-200/80 font-semibold">
                বিকাশ ওয়ালেট ও ডিপোজিট নাম্বার
              </div>
              <div className="text-lg font-extrabold text-white tracking-wider tabular-nums">
                {bkashNumber}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onCopyText(bkashNumber, 'বিকাশ নাম্বার')}
              className="px-3 py-2 rounded-xl bg-[#E2136E] hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>কপি</span>
            </button>
          </div>
        </div>

        {/* Amount Presets */}
        <div className="grid grid-cols-5 gap-1.5">
          {presets.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAmount(String(val))}
              className={`py-2 rounded-xl text-xs font-extrabold border tabular-nums cursor-pointer ${
                Number(amount) === val
                  ? 'bg-[#E2136E]/25 border-[#E2136E] text-white'
                  : 'bg-[#080E1C] border-slate-800 text-slate-300'
              }`}
            >
              {toBengaliNumber(val)}৳
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              ডিপোজিট পরিমাণ (৳)
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 rounded-xl bg-[#080E1C] border border-slate-800 focus:border-pink-500 focus:outline-none px-3 text-sm font-bold text-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              আপনার বিকাশ নাম্বার
            </label>
            <input
              type="tel"
              value={senderNumber}
              onChange={(e) => setSenderNumber(e.target.value)}
              placeholder="017XXXXXXXX"
              className={`w-full h-10 rounded-xl bg-[#080E1C] border focus:outline-none px-3 text-xs font-bold tabular-nums ${
                isPhoneValid
                  ? 'border-slate-800 focus:border-pink-500 text-white'
                  : 'border-rose-500/70 text-rose-300'
              }`}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-400">
              ট্রানজেকশন আইডি (TrxID) *
            </label>
            {isAdminUnlocked && (
              <button
                type="button"
                onClick={() => setTrxId(generateAutoTrxId())}
                className="text-[10px] font-extrabold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>ডেমো</span>
              </button>
            )}
          </div>
          <input
            type="text"
            value={trxId}
            onChange={(e) => {
              setTrxId(e.target.value.toUpperCase());
              if (formError) setFormError('');
            }}
            placeholder="যেমন: BKA84X2P9Q"
            className={`w-full h-10 rounded-xl bg-[#080E1C] border focus:outline-none px-3 text-xs font-mono font-bold uppercase ${
              !trxId
                ? 'border-slate-800 text-white focus:border-pink-500'
                : trxCheck.isValid
                ? 'border-emerald-500/60 text-emerald-300'
                : 'border-rose-500/70 text-rose-300'
            }`}
          />
        </div>

        {/* Real-time Auto TrxID Checker Status */}
        <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-2.5 space-y-1.5 text-[10.5px]">
          <div className="flex items-center gap-1.5 font-extrabold text-[#38BDF8]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>অটো ট্রানজেকশন আইডি চেকার</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div
              className={`rounded-lg px-2 py-1 text-center font-bold border ${
                trxCheck.isFormatValid
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {trxCheck.isFormatValid ? '✓ ফরম্যাট ঠিক' : 'ফরম্যাট চেক'}
            </div>
            <div
              className={`rounded-lg px-2 py-1 text-center font-bold border ${
                trxId.trim() && trxCheck.isUnique
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : !trxCheck.isUnique
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {!trxCheck.isUnique
                ? '✕ ব্যবহৃত TrxID'
                : trxId.trim()
                ? '✓ ইউনিক TrxID'
                : 'ডুপ্লিকেট চেক'}
            </div>
            <div
              className={`rounded-lg px-2 py-1 text-center font-bold border ${
                screenshotUrl
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {screenshotUrl ? '✓ স্ক্রিনশট ঠিক' : 'স্ক্রিনশট চেক'}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-1">
            বিকাশের স্ক্রিনশট ফটো *
          </label>
          <input
            ref={depositFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleDepositScreenshot(e.target.files?.[0])}
          />
          {screenshotUrl ? (
            <div className="rounded-xl bg-[#080E1C] border border-emerald-500/40 p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img
                  src={screenshotUrl}
                  alt="ডিপোজিট স্ক্রিনশট"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-lg object-cover border border-slate-700"
                />
                <span className="text-xs font-bold text-emerald-400">স্ক্রিনশট যুক্ত হয়েছে</span>
              </div>
              <button
                type="button"
                onClick={() => setScreenshotUrl('')}
                className="text-xs font-bold text-rose-400 px-2 cursor-pointer"
              >
                মুছুন
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploading}
              onClick={() => depositFileRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-xl bg-[#080E1C] hover:bg-[#10192D] disabled:opacity-60 border border-dashed border-pink-500/45 text-pink-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-pink-400" />
              <span>{uploading ? 'স্ক্রিনশট প্রসেস হচ্ছে...' : 'স্ক্রিনশট ফটো আপলোড করুন'}</span>
            </button>
          )}
        </div>

        {formError && (
          <p className="text-[11px] font-bold text-rose-400">{formError}</p>
        )}

        {!isSignedIn ? (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Google দিয়ে লগইন করে ডিপোজিট পাঠান</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={uploading || submitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#E2136E] to-[#F43F5E] hover:brightness-110 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {uploading
                ? 'স্ক্রিনশট প্রসেস হচ্ছে...'
                : submitting
                ? 'ডিপোজিট পাঠানো হচ্ছে...'
                : `বিকাশ ডিপোজিট সাবমিট (${toBengaliNumber(Number(amount) || 0)}৳)`}
            </span>
          </button>
        )}
      </form>
    </div>
  );
}

interface ThumbnailEditorModalProps {
  product: Product | null;
  products: Product[];
  autoNameFromThumbnail: boolean;
  initialTab?: 'thumbnail' | 'controls';
  onToggleAutoName: () => void;
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
  onSaveProduct: (updated: Product) => void;
}

export function ThumbnailEditorModal({
  product,
  products,
  autoNameFromThumbnail,
  initialTab = 'thumbnail',
  onToggleAutoName,
  onSelectProduct,
  onClose,
  onSaveProduct,
}: ThumbnailEditorModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'thumbnail' | 'controls'>(initialTab);
  const [draft, setDraft] = useState<Product | null>(product);
  const [urlInput, setUrlInput] = useState<string>(
    product?.thumbnailUrl && !product.thumbnailUrl.startsWith('data:')
      ? product.thumbnailUrl
      : ''
  );
  const [loading, setLoading] = useState(false);
  const [aiReading, setAiReading] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState('');
  const [bulkKeysInput, setBulkKeysInput] = useState('');
  const [stockDurationFilter, setStockDurationFilter] = useState('ALL');

  if (!product || !draft) return null;

  const zoom = draft.thumbZoom ?? 100;
  const posX = draft.thumbPosX ?? 50;
  const posY = draft.thumbPosY ?? 50;
  const scrim = draft.thumbScrim ?? (draft.hideBannerText ? 25 : 65);
  const fit = draft.thumbFit ?? 'cover';

  const runAiThumbnailInspect = async (imageDataUrl: string) => {
    setAiReading(true);
    setAiStatusMsg('AI রোবট ছবি পড়ে অ্যাপের নাম বের করছে...');
    const res = await analyzeThumbnailPhoto({ imageDataUrl });
    setAiReading(false);
    if (res.ok && res.aiUsed && res.result) {
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              title: res.result?.title || prev.title,
              subtitle: res.result?.subtitle || prev.subtitle,
              badge: res.result?.badge || prev.badge,
              category: res.result?.category || prev.category,
            }
          : prev
      );
      setAiStatusMsg(`🤖 AI রোবট: ${res.result.summaryBn}`);
    } else if (res.needsApiKey) {
      setAiStatusMsg('AI রোবট সক্রিয় করতে Settings > Secrets-এ GEMINI_API_KEY প্রয়োজন।');
    } else {
      setAiStatusMsg(res.error || 'AI রোবট ছবি বিশ্লেষণ করতে পারেনি।');
    }
  };

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const compressed = await readAndCompressImage(file);
      const autoTitle = autoNameFromThumbnail ? extractTitleFromFilename(file.name) : '';
      setDraft({
        ...draft,
        thumbnailUrl: compressed,
        title: autoTitle || draft.title,
      });
      setUrlInput('');
      if (autoNameFromThumbnail) {
        void runAiThumbnailInspect(compressed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const resetThumbnailAdjustments = () => {
    setDraft({
      ...draft,
      thumbZoom: 100,
      thumbPosX: 50,
      thumbPosY: 50,
      thumbScrim: 65,
      thumbFit: 'cover',
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#0D1629] border border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-[#38BDF8]" />
              <span>থাম্বনেইল ও কন্ট্রোল স্টুডিও</span>
            </h3>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">{draft.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* All Apps Quick Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {products.map((item) => {
            const active = item.id === product.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item)}
                className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#2563EB] border-blue-400 text-white'
                    : 'bg-[#080E1C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {item.thumbnailUrl && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                )}
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Live Card Thumbnail Preview (supports Drop) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            handleFileChange(e.dataTransfer.files?.[0]);
          }}
          className={`relative h-40 rounded-2xl overflow-hidden bg-gradient-to-br ${draft.gradient} border flex flex-col justify-between p-3 ${
            isDragOver ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/50' : 'border-slate-700'
          }`}
        >
          {draft.thumbnailUrl ? (
            <>
              <img
                src={draft.thumbnailUrl}
                alt={draft.title}
                referrerPolicy="no-referrer"
                style={{
                  objectFit: fit,
                  objectPosition: `${posX}% ${posY}%`,
                  transform: `scale(${zoom / 100})`,
                }}
                className="absolute inset-0 w-full h-full"
              />
              <div
                style={{
                  background: `linear-gradient(to top, rgba(0,0,0,${scrim / 100}), rgba(0,0,0,${
                    (scrim / 100) * 0.45
                  }), rgba(0,0,0,${(scrim / 100) * 0.65}))`,
                }}
                className="absolute inset-0"
              />
            </>
          ) : (
            <div className="relative z-10 m-auto text-center text-white/90 text-xs font-bold px-3">
              এখানে ছবি ড্র্যাগ করুন অথবা নিচে থেকে ছবি সিলেক্ট করুন
            </div>
          )}

          <div className="relative z-10 flex items-center justify-between">
            <span className="bg-black/40 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
              {draft.badge}
            </span>
            <span className="text-xs font-bold text-white">★ {draft.rating.toFixed(1)}</span>
          </div>

          {(!draft.thumbnailUrl || !draft.hideBannerText) && (
            <div className="relative z-10 text-center">
              <div className="text-sm font-extrabold text-white">{draft.title}</div>
              <div className="text-[11px] text-white/85">{draft.subtitle}</div>
            </div>
          )}
        </div>

        {/* Mode Switcher Tabs: Thumbnail & Size vs All Controls */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080E1C] border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('thumbnail')}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'thumbnail' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>থাম্বনেইল ও সাইজ</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('controls')}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'controls' ? 'bg-[#F43F5E] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>লিংক, দাম ও কন্ট্রোল</span>
          </button>
        </div>

        {tab === 'thumbnail' ? (
          <div className="space-y-3">
            {/* Upload + Delete Row */}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => fileRef.current?.click()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{loading ? 'প্রসেস হচ্ছে...' : 'গ্যালারি / ফাইল থেকে ছবি নিন'}</span>
              </button>

              {draft.thumbnailUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ ...draft, thumbnailUrl: undefined });
                    setUrlInput('');
                  }}
                  aria-label="থাম্বনেইল মুছুন"
                  className="py-2.5 px-3 rounded-xl bg-rose-950/70 border border-rose-500/30 hover:bg-rose-900/60 text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Direct URL Input */}
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="অথবা ছবির ডাইরেক্ট লিংক (URL) দিন..."
                className="flex-1 h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (urlInput.trim()) {
                    const autoTitle = autoNameFromThumbnail
                      ? extractTitleFromUrl(urlInput)
                      : '';
                    setDraft({
                      ...draft,
                      thumbnailUrl: urlInput.trim(),
                      title: autoTitle || draft.title,
                    });
                  }
                }}
                className="px-3 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
              >
                বসান
              </button>
            </div>

            {/* Auto-Name From Thumbnail Input + Toggle + AI Robot */}
            <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-300">
                  অ্যাপের নাম (থাম্বনেইল বসালে অটো আসবে)
                </span>
                <div className="flex items-center gap-1.5">
                  {draft.thumbnailUrl?.startsWith('data:') && (
                    <button
                      type="button"
                      disabled={aiReading}
                      onClick={() => draft.thumbnailUrl && void runAiThumbnailInspect(draft.thumbnailUrl)}
                      className="px-2 py-0.5 rounded-md bg-blue-600/25 border border-blue-500/40 hover:bg-blue-600/40 text-cyan-200 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Bot className="w-3 h-3" />
                      <span>{aiReading ? 'পড়ছে...' : 'AI রোবট নাম'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleAutoName}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer transition ${
                      autoNameFromThumbnail
                        ? 'bg-emerald-600/25 border border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border border-slate-700 text-slate-400'
                    }`}
                  >
                    {autoNameFromThumbnail ? 'অটো নাম: চালু' : 'অটো নাম: বন্ধ'}
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="অ্যাপের নাম লিখুন..."
                className="w-full h-9 rounded-lg bg-[#0D1629] border border-slate-700 px-3 text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
              />
              {aiStatusMsg && (
                <p className="text-[10.5px] font-semibold text-cyan-300">{aiStatusMsg}</p>
              )}
            </div>

            {/* Adjustable Sliders (কমানো-বাড়ানো) */}
            {draft.thumbnailUrl && (
              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-[#38BDF8]">
                    ছবির জুম, পজিশন ও শেড কমানো-বাড়ানো
                  </span>
                  <button
                    type="button"
                    onClick={resetThumbnailAdjustments}
                    className="text-[10.5px] font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>রিসেট</span>
                  </button>
                </div>

                {/* Zoom */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">জুম (Zoom)</span>
                    <span className="text-[#22D3EE] font-bold tabular-nums">{zoom}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, thumbZoom: Math.max(50, zoom - 10) })
                      }
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={50}
                      max={200}
                      step={5}
                      value={zoom}
                      onChange={(e) =>
                        setDraft({ ...draft, thumbZoom: Number(e.target.value) })
                      }
                      className="flex-1 accent-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, thumbZoom: Math.min(200, zoom + 10) })
                      }
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Vertical Position Y & Horizontal Position X */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[10.5px] text-slate-400 mb-1">
                      <span>ডানে-বামে</span>
                      <span className="tabular-nums text-white">{posX}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={posX}
                      onChange={(e) =>
                        setDraft({ ...draft, thumbPosX: Number(e.target.value) })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10.5px] text-slate-400 mb-1">
                      <span>উপরে-নিচে</span>
                      <span className="tabular-nums text-white">{posY}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={posY}
                      onChange={(e) =>
                        setDraft({ ...draft, thumbPosY: Number(e.target.value) })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                </div>

                {/* Darkness / Scrim */}
                <div>
                  <div className="flex justify-between text-[10.5px] text-slate-400 mb-1">
                    <span>কালো শেড (Darkness)</span>
                    <span className="tabular-nums text-white">{scrim}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={scrim}
                    onChange={(e) =>
                      setDraft({ ...draft, thumbScrim: Number(e.target.value) })
                    }
                    className="w-full accent-[#F43F5E]"
                  />
                </div>

                {/* Fit mode */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-300">ছবির ফিট মোড</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, thumbFit: 'cover' })}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                        fit === 'cover'
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      পূর্ণ ফ্রেম
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, thumbFit: 'contain' })}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                        fit === 'contain'
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      সম্পূর্ণ ছবি
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Toggle Text Overlay */}
            <label className="flex items-center justify-between rounded-xl bg-[#080E1C] border border-slate-800 px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-bold text-slate-200">
                থাম্বনেইলের ওপর কার্ডের লেখা লুকান
              </span>
              <input
                type="checkbox"
                checked={Boolean(draft.hideBannerText)}
                onChange={(e) =>
                  setDraft({ ...draft, hideBannerText: e.target.checked })
                }
                className="w-4 h-4 accent-[#F43F5E]"
              />
            </label>
          </div>
        ) : (
          /* Tab 2: Price, Rating & All Card Controls (কমানো-বাড়ানো) */
          <div className="space-y-3">
            {/* Price & Rating Steppers */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-2.5 space-y-1.5">
                <div className="text-[10.5px] font-bold text-slate-400">
                  দাম কমানো-বাড়ানো (৳)
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, price: Math.max(0, draft.price - 1) })
                    }
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={draft.price}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        price: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-16 h-8 rounded-lg bg-[#0D1629] border border-slate-700 text-center text-xs font-extrabold text-[#22D3EE] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, price: draft.price + 1 })}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-2.5 space-y-1.5">
                <div className="text-[10.5px] font-bold text-slate-400">
                  রেটিং কমানো-বাড়ানো (★)
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        rating: Math.max(1, Number((draft.rating - 0.1).toFixed(1))),
                      })
                    }
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold text-[#FACC15] tabular-nums">
                    ★ {draft.rating.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        rating: Math.min(5, Number((draft.rating + 0.1).toFixed(1))),
                      })
                    }
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  অ্যাপ / প্রোডাক্টের নাম
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  সাবটাইটেল
                </label>
                <input
                  type="text"
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  ব্যাজ ট্যাগ
                </label>
                <input
                  type="text"
                  value={draft.badge}
                  onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  ক্যাটাগরি
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as CategoryType })
                  }
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="TOP-UP">TOP-UP</option>
                  <option value="SUBSCRIPTION">SUBSCRIPTION</option>
                  <option value="PANEL">PANEL</option>
                  <option value="TOOLS">TOOLS</option>
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  কার্ড কালার থিম
                </label>
                <select
                  value={draft.gradient}
                  onChange={(e) => setDraft({ ...draft, gradient: e.target.value })}
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  {GRADIENT_PRESETS.map((g) => (
                    <option key={g.id} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  প্রধান লিংকের নাম
                </label>
                <input
                  type="text"
                  value={draft.linkLabel}
                  onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })}
                  placeholder="যেমন: Meta AI / Download"
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  FILE &amp; SETUP প্রধান লিংক
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={draft.setupLink}
                    onChange={(e) => setDraft({ ...draft, setupLink: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                  <a
                    href={normalizeUrl(draft.setupLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="লিংক টেস্ট করুন"
                    className="w-9 h-9 rounded-lg bg-[#16274B] border border-blue-500/30 hover:border-blue-400 text-[#38BDF8] flex items-center justify-center shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 mb-1">
                  সেটআপ কি (Key)
                </label>
                <input
                  type="text"
                  value={draft.setupKey}
                  onChange={(e) => setDraft({ ...draft, setupKey: e.target.value })}
                  placeholder="KEY-..."
                  className="w-full h-9 rounded-lg bg-[#080E1C] border border-slate-800 px-2.5 text-xs font-mono text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Multiple Extra Links Inside App */}
            <div className="rounded-xl bg-[#080E1C] border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#38BDF8] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>অ্যাপের অতিরিক্ত লিংকসমূহ ({toBengaliNumber((draft.extraLinks ?? []).length)}টি)</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const current = draft.extraLinks ?? [];
                    setDraft({
                      ...draft,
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
                  <span>নতুন লিংক</span>
                </button>
              </div>

              {(draft.extraLinks ?? []).length === 0 ? (
                <p className="text-[10.5px] text-slate-400">
                  চাইলে এই অ্যাপের ভেতরে আরও একাধিক ডাউনলোড, সেটআপ বা টেলিগ্রাম লিংক যোগ করতে পারবেন।
                </p>
              ) : (
                <div className="space-y-2">
                  {(draft.extraLinks ?? []).map((lnk, index) => (
                    <div key={lnk.id} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={lnk.label}
                        onChange={(e) => {
                          const next = (draft.extraLinks ?? []).map((item, i) =>
                            i === index ? { ...item, label: e.target.value } : item
                          );
                          setDraft({ ...draft, extraLinks: next });
                        }}
                        placeholder="নাম (যেমন: File 2)"
                        className="w-24 sm:w-28 h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={lnk.url}
                        onChange={(e) => {
                          const next = (draft.extraLinks ?? []).map((item, i) =>
                            i === index ? { ...item, url: e.target.value } : item
                          );
                          setDraft({ ...draft, extraLinks: next });
                        }}
                        placeholder="https://..."
                        className="flex-1 h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2 text-[11px] text-white focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (draft.extraLinks ?? []).filter((_, i) => i !== index);
                          setDraft({ ...draft, extraLinks: next });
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

            {/* Editable Duration / Hour Packages */}
            <div className="rounded-xl bg-[#080E1C] border border-cyan-500/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold text-[#22D3EE] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>কয় ঘন্টা / মেয়াদ ও দাম ({toBengaliNumber((draft.durationOptions ?? []).length)}টি)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        durationOptions: createDefaultDurationOptions(draft.price),
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-cyan-500/30 text-cyan-200 text-[10px] font-extrabold cursor-pointer"
                  >
                    ৬/১২/২৪ ঘন্টা
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const current = draft.durationOptions ?? [];
                      if (current.length >= 10) return;
                      setDraft({
                        ...draft,
                        durationOptions: [
                          ...current,
                          {
                            id: `dur-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            label: `${(current.length + 1) * 12} ঘন্টা`,
                            price: Math.max(0, draft.price + current.length),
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

              {(draft.durationOptions ?? []).length === 0 ? (
                <p className="text-[10.5px] text-slate-400">
                  ঘন্টা ও দাম প্যাক যোগ করলে কাস্টমার BUY NOW চাপলেই সময় বেছে নিতে পারবে (পরে যেকোনো সময় বদলাতে পারবেন)।
                </p>
              ) : (
                <div className="space-y-2">
                  {(draft.durationOptions ?? []).map((opt, index) => (
                    <div key={opt.id || `${index}`} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const next = (draft.durationOptions ?? []).map((item, i) =>
                            i === index ? { ...item, label: e.target.value } : item
                          );
                          setDraft({ ...draft, durationOptions: next });
                        }}
                        placeholder="যেমন: ৬ ঘন্টা"
                        className="flex-1 h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 text-[11px] font-bold text-white focus:border-cyan-500 focus:outline-none"
                      />
                      <div className="flex items-center gap-1 bg-[#0D1629] border border-slate-700 rounded-lg px-1 h-8">
                        <button
                          type="button"
                          onClick={() => {
                            const next = (draft.durationOptions ?? []).map((item, i) =>
                              i === index ? { ...item, price: Math.max(0, item.price - 1) } : item
                            );
                            setDraft({ ...draft, durationOptions: next });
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
                            const next = (draft.durationOptions ?? []).map((item, i) =>
                              i === index ? { ...item, price: val } : item
                            );
                            setDraft({ ...draft, durationOptions: next });
                          }}
                          className="w-12 h-6 bg-transparent text-center text-[11px] font-extrabold text-[#22D3EE] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = (draft.durationOptions ?? []).map((item, i) =>
                              i === index ? { ...item, price: item.price + 1 } : item
                            );
                            setDraft({ ...draft, durationOptions: next });
                          }}
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (draft.durationOptions ?? []).filter((_, i) => i !== index);
                          setDraft({ ...draft, durationOptions: next });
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

            {/* Auto-Key Stock Pool (বিকাশে টাকা পাঠানোর পর অটো Key ডেলিভারি) */}
            <div className="rounded-xl bg-[#080E1C] border border-emerald-500/35 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>অটো Key স্টক পুল</span>
                </span>
                <span className="text-[10.5px] font-extrabold text-white bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-md tabular-nums">
                  বাকি {toBengaliNumber((draft.keyPool ?? []).filter((k) => !k.used).length)}টি • ব্যবহৃত{' '}
                  {toBengaliNumber((draft.keyPool ?? []).filter((k) => k.used).length)}টি
                </span>
              </div>

              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                প্রতি লাইনে ১টি করে আপনার আসল Key বসিয়ে রাখুন। অর্ডার অ্যাপ্রুভ করলেই সিস্টেম এখান থেকে অটোমেটিক ১টি নতুন Key কাস্টমারের FILE &amp; SETUP-এ বসিয়ে দেবে।
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <select
                  value={stockDurationFilter}
                  onChange={(e) => setStockDurationFilter(e.target.value)}
                  className="h-8 rounded-lg bg-[#0D1629] border border-slate-700 px-2 text-[11px] font-bold text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="ALL">সব মেয়াদ (যেকোনো)</option>
                  {(draft.durationOptions ?? []).map((opt) => (
                    <option key={opt.id} value={opt.label}>
                      শুধু: {opt.label}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={bulkKeysInput}
                  onChange={(e) => setBulkKeysInput(e.target.value)}
                  placeholder="প্রতি লাইনে ১টি করে Key পেস্ট করুন (যেমন: PHTM-1111-2222)"
                  className="sm:col-span-2 rounded-lg bg-[#0D1629] border border-slate-700 px-2.5 py-1.5 text-[11px] font-mono text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const lines = bulkKeysInput
                      .split(/\r?\n/)
                      .map((l) => l.trim())
                      .filter(Boolean);
                    if (lines.length === 0) return;
                    const currentPool = draft.keyPool ?? [];
                    const newItems: ProductKeyStockItem[] = lines
                      .slice(0, Math.max(0, 100 - currentPool.length))
                      .map((kStr, i) => ({
                        id: `key-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
                        key: kStr.slice(0, 200),
                        durationLabel:
                          stockDurationFilter === 'ALL' ? undefined : stockDurationFilter,
                        used: false,
                      }));
                    setDraft({ ...draft, keyPool: [...currentPool, ...newItems] });
                    setBulkKeysInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>স্টকে যোগ করুন</span>
                </button>

                {(draft.keyPool ?? []).some((k) => k.used) && (
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = (draft.keyPool ?? []).filter((k) => !k.used);
                      setDraft({ ...draft, keyPool: remaining });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] font-bold cursor-pointer"
                  >
                    ব্যবহৃত Key মুছুন
                  </button>
                )}
              </div>

              {(draft.keyPool ?? []).length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto pt-1">
                  {(draft.keyPool ?? []).map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border text-[10.5px] ${
                        item.used
                          ? 'bg-slate-900/50 border-slate-800 text-slate-500 line-through'
                          : 'bg-[#0D1629] border-emerald-500/25 text-white'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-1.5 truncate">
                        <span className="font-mono truncate">{item.key}</span>
                        {item.durationLabel && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9.5px] font-bold shrink-0 no-underline">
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
                            setDraft({
                              ...draft,
                              keyPool: (draft.keyPool ?? []).filter((k) => k.id !== item.id),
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
          </div>
        )}

        {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

        <button
          type="button"
          onClick={() => {
            onSaveProduct(draft);
            onClose();
          }}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>সব পরিবর্তন সেভ করুন</span>
        </button>
      </div>
    </div>
  );
}

interface SupportModalProps {
  isOpen: boolean;
  metaAiUrl: string;
  whatsappNumber: string;
  messages: SupportMessage[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
  onSendMessage: (payload: { text: string; photoUrl?: string; topic?: string }) => Promise<void> | void;
  onRunAutoHeal: () => AutoHealResult;
}

const QUICK_ISSUE_TOPICS = [
  'বিকাশ পেমেন্ট / TrxID সমস্যা',
  'অর্ডার এখনো পেন্ডিং',
  'লিংক বা ফাইল খুলছে না',
  'থাম্বনেইল বা ছবি আপলোড সমস্যা',
];

export function SupportModal({
  isOpen,
  metaAiUrl,
  whatsappNumber,
  messages,
  isSignedIn,
  onSignIn,
  onClose,
  onSendMessage,
  onRunAutoHeal,
}: SupportModalProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [sending, setSending] = useState(false);
  const [healReport, setHealReport] = useState<AutoHealResult | null>(null);

  if (!isOpen) return null;

  const handlePhotoPick = async (file?: File) => {
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoError('');
    try {
      const compressed = await readAndCompressImage(file);
      setPhotoUrl(compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'ফটো আপলোড করা যায়নি।');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || uploadingPhoto) return;
    const cleaned = text.trim();
    if (!cleaned && !photoUrl) return;
    setSending(true);
    try {
      await onSendMessage({
        text: cleaned || 'সমস্যার স্ক্রিনশট/ফটো পাঠানো হয়েছে।',
        photoUrl: photoUrl || undefined,
      });
      setText('');
      setPhotoUrl('');
      setPhotoError('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1629] border border-slate-800 p-4 sm:p-5 space-y-3 shadow-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#06B6D4] flex items-center justify-center text-white shrink-0 shadow-md">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-extrabold text-white truncate">
                  অটো সাপোর্ট ও ফটো মেসেজ
                </h3>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[9px] font-extrabold text-emerald-300 whitespace-nowrap">
                  অটো চালু
                </span>
              </div>
              <p className="text-[10.5px] text-slate-400 truncate">
                সমস্যা হলে ফটোসহ মেসেজ দিন, সাথে সাথে অটো সমাধান পাবেন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={normalizeUrl(metaAiUrl)}
              target="_blank"
              rel="noopener noreferrer"
              title="Meta AI ওপেন করুন"
              className="px-2 py-1.5 rounded-lg bg-[#16274B] border border-blue-500/30 text-[#38BDF8] text-[10.5px] font-bold flex items-center gap-1"
            >
              <span>Meta AI</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Direct WhatsApp Contact Strip */}
        <a
          href={buildWhatsAppUrl(
            whatsappNumber,
            'আসসালামু আলাইকুম! বিডি ইয়াসিন ৯৯ সাপোর্ট থেকে সাহায্য দরকার।'
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-gradient-to-r from-[#064E3B] to-[#065F46] hover:brightness-110 border border-emerald-400/40 px-3 py-2.5 flex items-center justify-between gap-2 shrink-0 transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#25D366] text-[#052E16] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] font-extrabold text-white truncate">
                WhatsApp-এ সরাসরি কথা বলুন
              </div>
              <div className="text-[10px] text-emerald-200/90 tabular-nums truncate">
                {whatsappNumber} • তাৎক্ষণিক অ্যাডমিন সাপোর্ট
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#25D366] text-[#052E16] text-[10.5px] font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1">
            <span>চ্যাট করুন</span>
            <ExternalLink className="w-3 h-3" />
          </span>
        </a>

        {/* 1-Click Auto Diagnostic & Self-Heal Strip */}
        <div className="rounded-xl bg-[#080E1C] border border-emerald-500/30 p-2.5 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>অ্যাপের অটো সমস্যা চেক ও সমাধান</span>
            </div>
            <button
              type="button"
              onClick={() => setHealReport(onRunAutoHeal())}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>অটো ঠিক করুন</span>
            </button>
          </div>

          {healReport && (
            <div className="rounded-lg bg-[#0D1629] border border-slate-800 p-2 text-[10.5px] space-y-1">
              <div className="font-bold text-emerald-300">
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
        </div>

        {/* Quick-Tap Issue Topics */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
          {QUICK_ISSUE_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => onSendMessage({ text: topic, topic })}
              className="px-2.5 py-1.5 rounded-xl bg-[#080E1C] hover:bg-[#13203A] border border-slate-700/80 hover:border-blue-500/50 text-[10.5px] font-bold text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              {topic}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="flex-1 min-h-[210px] max-h-[340px] overflow-y-auto space-y-2.5 rounded-2xl bg-[#070C18] border border-slate-800/90 p-3">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isAdmin = msg.sender === 'admin';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3 py-2 space-y-1.5 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-[#2563EB] text-white rounded-br-sm'
                      : isAdmin
                      ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-100 rounded-bl-sm'
                      : 'bg-[#111B33] border border-blue-500/30 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[#38BDF8]">
                      <Bot className="w-3 h-3" />
                      <span>{isAdmin ? 'অ্যাডমিন রিপ্লাই' : 'অটো সাপোর্ট মেসেজ'}</span>
                      <span className="text-slate-400 font-normal ml-auto">{msg.createdAt}</span>
                    </div>
                  )}

                  {msg.photoUrl && (
                    <img
                      src={msg.photoUrl}
                      alt="সমস্যার ফটো"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-44 rounded-xl object-cover border border-white/15"
                    />
                  )}

                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>

                  {isUser && (
                    <div className="text-[9.5px] text-blue-100/80 text-right">
                      {msg.createdAt}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Composer with Photo Attachment */}
        {!isSignedIn ? (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>অ্যাডমিনকে ফটো বা মেসেজ পাঠাতে Google দিয়ে লগইন করুন</span>
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2 shrink-0">
            {photoUrl && (
              <div className="rounded-xl bg-[#080E1C] border border-emerald-500/40 p-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={photoUrl}
                    alt="ফটো প্রিভিউ"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                  <span className="text-[11px] font-bold text-emerald-300 truncate">
                    সমস্যার ফটো যুক্ত হয়েছে
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  aria-label="ফটো সরান"
                  className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoPick(e.target.files?.[0])}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                title="সমস্যার ফটো / স্ক্রিনশট দিন"
                aria-label="সমস্যার ফটো যুক্ত করুন"
                className="h-10 px-3 rounded-xl bg-[#111D38] hover:bg-[#192A4F] border border-blue-500/35 text-[#38BDF8] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">ফটো দিন</span>
              </button>

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="আপনার সমস্যার কথা লিখুন..."
                className="flex-1 h-10 rounded-xl bg-[#080E1C] border border-slate-800 focus:border-blue-500 focus:outline-none px-3 text-xs text-white"
              />

              <button
                type="submit"
                disabled={(!text.trim() && !photoUrl) || uploadingPhoto || sending}
                aria-label="মেসেজ পাঠান"
                className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'পাঠাচ্ছে...' : 'পাঠান'}</span>
              </button>
            </div>
            {photoError && (
              <p className="text-[11px] font-bold text-rose-400">{photoError}</p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
