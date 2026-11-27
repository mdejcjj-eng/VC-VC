import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  MessageCircle,
  Plus,
  Save,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { buildWhatsAppUrl, normalizeUrl, toBengaliNumber } from '../data/initialData';
import { Product, ShortcutLink } from '../types';

interface LinksHubViewProps {
  products: Product[];
  approvedProductIds: string[];
  isAdminUnlocked: boolean;
  isSignedIn: boolean;
  isCloudAdmin: boolean;
  metaAiUrl: string;
  whatsappNumber: string;
  shortcuts: ShortcutLink[];
  onSignIn: () => void;
  onCopyText: (text: string, label: string) => void;
  onOpenFileSetup: (product: Product) => void;
  onOpenBuyNow: (product: Product) => void;
  onSaveProduct: (updated: Product) => void;
  onBulkAutoAssignLinks: () => void;
}

export function LinksHubView({
  products,
  approvedProductIds,
  isAdminUnlocked,
  isSignedIn,
  isCloudAdmin,
  metaAiUrl,
  whatsappNumber,
  shortcuts,
  onSignIn,
  onCopyText,
  onOpenFileSetup,
  onOpenBuyNow,
  onSaveProduct,
  onBulkAutoAssignLinks,
}: LinksHubViewProps) {
  const [editingDraft, setEditingDraft] = useState<Product | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const openInlineEditor = (product: Product) => {
    if (editingDraft?.id === product.id) {
      setEditingDraft(null);
      return;
    }
    setEditingDraft({
      ...product,
      extraLinks: (product.extraLinks ?? []).map((l) => ({ ...l })),
    });
  };
  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <p className="text-[10px] font-extrabold tracking-wider text-[#F43F5E] uppercase">
          LINKS &amp; KEYS HUB
        </p>
        <h1 className="text-[19px] sm:text-[22px] font-extrabold text-white tracking-tight leading-snug mt-0.5">
          সব লিংক (FILE &amp; SETUP / BUY NOW / Meta AI) ও কি
        </h1>
        <p className="text-[11.5px] sm:text-xs text-slate-400 mt-1">
          এখান থেকে এক ক্লিকে প্রয়োজনীয় লিংক কপি ও ওপেন করতে পারবেন।
        </p>
      </div>

      {/* Card 1: Meta AI Link */}
      <section className="rounded-2xl bg-[#0D1629] border border-blue-500/25 p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#16274B] border border-blue-500/30 flex items-center justify-center text-[#38BDF8] shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[14px] font-extrabold text-white">Meta AI লিংক</h2>
            <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
              সরাসরি Meta AI বা আপনার কাস্টম AI অ্যাসিস্ট্যান্ট লিংক ওপেন করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onCopyText(normalizeUrl(metaAiUrl), 'Meta AI লিংক')}
            aria-label="Meta AI লিংক কপি করুন"
            className="w-9 h-9 rounded-xl bg-[#141F35] border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <a
            href={normalizeUrl(metaAiUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] transition text-white text-[11.5px] font-bold flex items-center gap-1.5 whitespace-nowrap shadow-md shadow-blue-900/30"
          >
            <span>ওপেন করুন</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Card 1B: Direct WhatsApp Support & Contact */}
      <section className="rounded-2xl bg-gradient-to-r from-[#07261B] via-[#0B2D22] to-[#0D1629] border border-emerald-500/35 p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#25D366]/20 border border-[#25D366]/40 flex items-center justify-center text-[#25D366] shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[14px] font-extrabold text-white">WhatsApp সরাসরি যোগাযোগ</h2>
            <p className="text-[11px] text-emerald-200/85 leading-snug mt-0.5 tabular-nums truncate">
              অর্ডার, পেমেন্ট বা সাহায্যের জন্য মেসেজ দিন: {whatsappNumber}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onCopyText(whatsappNumber, 'WhatsApp নাম্বার')}
            aria-label="WhatsApp নাম্বার কপি করুন"
            className="w-9 h-9 rounded-xl bg-[#141F35] border border-slate-700/80 hover:border-emerald-400 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <a
            href={buildWhatsAppUrl(
              whatsappNumber,
              'আসসালামু আলাইকুম! বিডি ইয়াসিন ৯৯ অ্যাপ থেকে যোগাযোগ করছি।'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] transition text-white text-[11.5px] font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-md shadow-emerald-950/50"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>মেসেজ দিন</span>
          </a>
        </div>
      </section>

      {/* Card 2: Custom Shortcut Links */}
      <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-3.5 sm:p-4 space-y-3 shadow-md">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-amber-400" />
          <h2 className="text-[13.5px] font-extrabold text-white">
            কাস্টম শর্টকাট লিংক
          </h2>
        </div>

        <div className="space-y-2">
          {shortcuts.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#080E1C] border border-slate-800/80 p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-extrabold text-white truncate">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {item.url}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onCopyText(normalizeUrl(item.url), item.title)}
                  aria-label={`${item.title} কপি করুন`}
                  className="w-8 h-8 rounded-lg bg-[#141F35] border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <a
                  href={normalizeUrl(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11.5px] font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <span>ওপেন</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Card 3: All Product Cards Links & Setup Keys */}
      <section className="rounded-2xl bg-[#0D1629] border border-slate-800/90 p-3.5 sm:p-4 space-y-3 shadow-md">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="text-[13.5px] font-extrabold text-white">
              প্রোডাক্ট কার্ডের সব লিংক ও সেটআপ কি
            </h2>
          </div>

          {isAdminUnlocked && (
            <button
              type="button"
              onClick={onBulkAutoAssignLinks}
              className="px-2.5 py-1.5 rounded-lg bg-[#16274B] hover:bg-[#1E3566] border border-blue-500/35 text-cyan-200 text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>সব অ্যাপে আলাদা লিংক বসাও</span>
            </button>
          )}
        </div>

        {!isSignedIn ? (
          <div className="rounded-xl bg-[#080E1C] border border-blue-500/30 p-3 flex items-center justify-between gap-2.5 flex-wrap">
            <p className="text-[11px] text-slate-300 leading-snug">
              প্রতিটি অ্যাপের লিংক সেটআপ বা আনলক করতে Google অ্যাকাউন্টে লগইন করুন।
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google লগইন</span>
            </button>
          </div>
        ) : !isCloudAdmin ? null : null}

        <div className="space-y-2.5">
          {products.map((product) => {
            const isUnlocked =
              isAdminUnlocked || approvedProductIds.includes(product.id);
            const extraLinks = product.extraLinks ?? [];
            const extraCount =
              extraLinks.length > 0 ? extraLinks.length : product.extraLinksCount ?? 0;
            const totalLinksCount = 1 + extraCount;
            const displayPrice = product.durationOptions?.[0]?.price ?? product.price;
            const isEditingThis = isAdminUnlocked && editingDraft?.id === product.id;

            return (
              <div
                key={product.id}
                className="rounded-xl bg-[#080E1C] border border-slate-800/80 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-extrabold text-white truncate">
                      {product.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {product.subtitle} • {toBengaliNumber(displayPrice)}৳ •{' '}
                      <span className="text-[#38BDF8] font-semibold">
                        {toBengaliNumber(totalLinksCount)}টি লিংক
                      </span>
                    </div>
                    {isUnlocked && product.setupLink && (
                      <div className="text-[10.5px] text-cyan-300/90 font-mono truncate mt-0.5">
                        {normalizeUrl(product.setupLink)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdminUnlocked && (
                      <button
                        type="button"
                        onClick={() => openInlineEditor(product)}
                        className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer border transition ${
                          isEditingThis
                            ? 'bg-[#F43F5E] border-rose-400 text-white'
                            : 'bg-[#141F35] border-blue-500/35 hover:border-blue-400 text-cyan-200'
                        }`}
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{isEditingThis ? 'বন্ধ' : 'সেটআপ'}</span>
                      </button>
                    )}
                    {product.thumbnailUrl && (
                      <img
                        src={product.thumbnailUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isUnlocked ? (
                    <>
                      <a
                        href={normalizeUrl(product.setupLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold flex items-center gap-1.5 transition"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{product.linkLabel || 'ফাইল ওপেন'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          onCopyText(
                            normalizeUrl(product.setupLink),
                            `${product.title} লিংক`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#141F35] border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>লিংক কপি</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenFileSetup(product)}
                        className="px-3 py-1.5 rounded-lg bg-[#102749] border border-blue-500/30 hover:border-blue-400 text-[#38BDF8] text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{product.linkLabel || 'FILE & SETUP'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenBuyNow(product)}
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 text-white text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer shadow-sm"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>BUY NOW ({toBengaliNumber(displayPrice)}৳)</span>
                      </button>
                    </>
                  )}

                  {isUnlocked &&
                    extraLinks.map((lnk) => (
                      <div
                        key={lnk.id}
                        className="inline-flex items-center rounded-lg bg-[#13223E] border border-cyan-500/30 overflow-hidden"
                      >
                        <a
                          href={normalizeUrl(lnk.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 hover:bg-cyan-500/15 text-cyan-200 text-[11px] font-bold flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{lnk.label || 'অতিরিক্ত লিংক'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => onCopyText(normalizeUrl(lnk.url), lnk.label || 'লিংক')}
                          aria-label="অতিরিক্ত লিংক কপি"
                          className="px-2 py-1.5 border-l border-cyan-500/25 hover:bg-cyan-500/15 text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(product.setupKey, `${product.title} কি`)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#131E33] border border-emerald-500/35 hover:border-emerald-400 text-emerald-300 text-[10.5px] font-mono flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{product.setupKey}</span>
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#131E33] border border-slate-800 text-slate-400 text-[10.5px] font-semibold flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-400" />
                      <span>কেনার পর আনলক হবে</span>
                    </span>
                  )}
                </div>

                {/* Inline Link Setup Form directly inside LinksHubView */}
                {isEditingThis && editingDraft && (
                  <div className="rounded-xl bg-[#0D1629] border border-blue-500/35 p-3 space-y-2.5">
                    <div className="text-[11px] font-extrabold text-[#38BDF8]">
                      এই অ্যাপের লিংক সেটআপ করুন ({editingDraft.title})
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          লিংকের নাম
                        </label>
                        <input
                          type="text"
                          value={editingDraft.linkLabel}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, linkLabel: e.target.value })
                          }
                          placeholder="যেমন: Download / App Link"
                          className="w-full h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          সেটআপ কি (Key)
                        </label>
                        <input
                          type="text"
                          value={editingDraft.setupKey}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, setupKey: e.target.value })
                          }
                          placeholder="KEY-..."
                          className="w-full h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-xs font-mono text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        অ্যাপের প্রধান লিংক (URL)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={editingDraft.setupLink}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, setupLink: e.target.value })
                          }
                          placeholder="https://..."
                          className="flex-1 h-9 rounded-lg bg-[#080E1C] border border-slate-700 px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                        />
                        <a
                          href={normalizeUrl(editingDraft.setupLink)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="লিংক টেস্ট করুন"
                          className="w-9 h-9 rounded-lg bg-[#16274B] border border-blue-500/30 text-[#38BDF8] flex items-center justify-center shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Extra Links inside inline editor */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold text-slate-300">
                          অতিরিক্ত লিংক ({toBengaliNumber((editingDraft.extraLinks ?? []).length)}টি)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const curr = editingDraft.extraLinks ?? [];
                            setEditingDraft({
                              ...editingDraft,
                              extraLinks: [
                                ...curr,
                                {
                                  id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                  label: `লিংক ${curr.length + 1}`,
                                  url: '',
                                },
                              ],
                            });
                          }}
                          className="px-2 py-1 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>নতুন লিংক</span>
                        </button>
                      </div>

                      {(editingDraft.extraLinks ?? []).map((lnk, idx) => (
                        <div key={lnk.id} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={lnk.label}
                            onChange={(e) => {
                              const next = (editingDraft.extraLinks ?? []).map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              );
                              setEditingDraft({ ...editingDraft, extraLinks: next });
                            }}
                            placeholder="নাম"
                            className="w-24 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] text-white"
                          />
                          <input
                            type="text"
                            value={lnk.url}
                            onChange={(e) => {
                              const next = (editingDraft.extraLinks ?? []).map((item, i) =>
                                i === idx ? { ...item, url: e.target.value } : item
                              );
                              setEditingDraft({ ...editingDraft, extraLinks: next });
                            }}
                            placeholder="https://..."
                            className="flex-1 h-8 rounded-lg bg-[#080E1C] border border-slate-700 px-2 text-[11px] text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = (editingDraft.extraLinks ?? []).filter(
                                (_, i) => i !== idx
                              );
                              setEditingDraft({ ...editingDraft, extraLinks: next });
                            }}
                            aria-label="লিংক মুছুন"
                            className="w-8 h-8 rounded-lg bg-rose-950/70 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSaveProduct(editingDraft);
                        setSavedId(editingDraft.id);
                        setTimeout(() => setSavedId(null), 1600);
                        setEditingDraft(null);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {savedId === editingDraft.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>সেভ ও চালু করুন</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
