import {
  Box,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Lock,
  XCircle,
} from 'lucide-react';
import { normalizeUrl, toBengaliNumber } from '../data/initialData';
import { OrderItem, TabId } from '../types';

interface OrdersViewProps {
  orders: OrderItem[];
  onNavigate: (tab: TabId) => void;
  onCopyText: (text: string, label: string) => void;
}

export function OrdersView({ orders, onNavigate, onCopyText }: OrdersViewProps) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <p className="text-[10px] font-extrabold tracking-wider text-[#F43F5E] uppercase">
          ORDER HISTORY
        </p>
        <h1 className="text-[20px] sm:text-[22px] font-extrabold text-white tracking-tight mt-0.5">
          আমার অর্ডারসমূহ
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/90 px-5 py-10 flex flex-col items-center justify-center text-center shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-[#162038] border border-slate-700/70 flex items-center justify-center text-slate-400 mb-3.5">
            <Box className="w-6 h-6" />
          </div>
          <h2 className="text-[15px] font-extrabold text-white">
            এখনো কোনো অর্ডার নেই
          </h2>
          <p className="text-[12px] text-slate-400 max-w-xs leading-relaxed mt-1.5">
            হোম থেকে প্রোডাক্ট বাছাই করে BUY NOW বাটনে ক্লিক করলে আপনার অর্ডারটি এখানে সেভ থাকবে।
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 active:scale-[0.98] transition text-white text-xs font-extrabold shadow-md shadow-rose-900/30 cursor-pointer"
          >
            প্রোডাক্ট দেখুন
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const status = order.status ?? 'approved';
            const isApproved = status === 'approved';
            const isPending = status === 'pending';

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-4 space-y-3 shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {order.thumbnailUrl ? (
                      <img
                        src={order.thumbnailUrl}
                        alt={order.productTitle}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-xl bg-[#162038] border border-slate-700 flex items-center justify-center shrink-0 ${
                          isApproved
                            ? 'text-emerald-400'
                            : isPending
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {isApproved ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isPending ? (
                          <Clock className="w-5 h-5" />
                        ) : (
                          <XCircle className="w-5 h-5" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-extrabold text-white truncate">
                          {order.productTitle}
                        </h3>
                        {order.durationLabel && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-extrabold text-cyan-200 shrink-0">
                            মেয়াদ: {order.durationLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">
                        {order.productSubtitle} • {order.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-extrabold text-[#22D3EE] tabular-nums">
                      {toBengaliNumber(order.price)}৳
                    </span>
                    <div
                      className={`text-[10px] font-bold mt-0.5 ${
                        isApproved
                          ? 'text-emerald-400'
                          : isPending
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {isApproved
                        ? `সম্পন্ন${order.paymentMethod ? ` • ${order.paymentMethod}` : ''}`
                        : isPending
                        ? 'যাচাই চলছে (Pending)'
                        : 'বাতিল (Rejected)'}
                    </div>
                  </div>
                </div>

                {(order.trxId || order.screenshotUrl) && (
                  <div className="rounded-xl bg-[#080E1C] border border-pink-500/25 p-2.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      {order.trxId && (
                        <div className="text-[11px] font-bold text-pink-200 truncate">
                          TrxID: <span className="font-mono text-white">{order.trxId}</span>
                        </div>
                      )}
                      {order.senderNumber && (
                        <div className="text-[10.5px] text-slate-400 tabular-nums">
                          প্রেরক: {order.senderNumber}
                        </div>
                      )}
                    </div>
                    {order.screenshotUrl && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <ImageIcon className="w-3.5 h-3.5 text-pink-300" />
                        <img
                          src={order.screenshotUrl}
                          alt="বিকাশ স্ক্রিনশট"
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-pink-500/40"
                        />
                      </div>
                    )}
                  </div>
                )}

                {isApproved ? (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-[#080E1C] border border-emerald-500/30 p-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <KeyRound className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-xs font-mono text-white truncate">
                          {order.setupKey}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onCopyText(order.setupKey, 'সেটআপ কি')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#152036] hover:bg-[#1E2C49] text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>কপি</span>
                        </button>
                        <a
                          href={normalizeUrl(order.setupLink)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <span>ফাইল</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {(order.extraLinks ?? []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(order.extraLinks ?? []).map((lnk) => (
                          <div key={lnk.id} className="inline-flex items-center rounded-lg bg-[#102749] border border-blue-500/30 overflow-hidden">
                            <a
                              href={normalizeUrl(lnk.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 hover:bg-blue-500/15 text-[#38BDF8] text-[11px] font-bold flex items-center gap-1"
                            >
                              <span>{lnk.label || 'অতিরিক্ত লিংক'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onCopyText(normalizeUrl(lnk.url), lnk.label || 'লিংক')}
                              aria-label="লিংক কপি"
                              className="px-2 py-1.5 border-l border-blue-500/25 hover:bg-blue-500/15 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : isPending ? (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-2.5 flex items-center gap-2 text-[11px] font-semibold text-amber-200">
                    <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      বিকাশ TrxID ও স্ক্রিনশট অ্যাডমিন যাচাইয়ের পর আপনার সেটআপ কি ও ফাইল আনলক হবে।
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-2.5 flex items-center gap-2 text-[11px] font-semibold text-rose-200">
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>
                      পেমেন্ট ভেরিফিকেশন বাতিল হয়েছে। সঠিক TrxID ও স্ক্রিনশট দিয়ে আবার চেষ্টা করুন।
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
