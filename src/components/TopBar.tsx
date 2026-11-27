import { LogIn, User, Wallet } from 'lucide-react';
import { TabId } from '../types';
import { toBengaliNumber } from '../data/initialData';

interface TopBarProps {
  walletBalance: number;
  userInitials: string | null;
  userPhotoUrl?: string | null;
  onNavigate: (tab: TabId) => void;
  onOpenAddMoney: () => void;
  onSignIn: () => void;
}

export function TopBar({
  walletBalance,
  userInitials,
  userPhotoUrl,
  onNavigate,
  onOpenAddMoney,
  onSignIn,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#070C18]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 h-[60px] flex items-center justify-between gap-2">
        {/* Left: Account Circle + Brand Logo & Wordmark */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('account')}
            aria-label="অ্যাকাউন্টে যান"
            className="w-9 h-9 rounded-full bg-[#10192D] border border-slate-700/80 flex items-center justify-center text-slate-300 hover:text-white hover:border-slate-500 transition-colors shrink-0 cursor-pointer"
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            {/* Brand Circular Emblem */}
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#EC4899] p-[1.5px] shrink-0 shadow-sm shadow-blue-500/20 overflow-hidden">
              <div className="w-full h-full rounded-full bg-[#0A1328] overflow-hidden flex items-center justify-center">
                <img
                  src="/assets/aistudio/Screenshot_20261101-190036_a948491c.jpg"
                  alt="বিডি ইয়াসিন ৯৯ লোগো"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            <div className="min-w-0 leading-none">
              <div className="text-[14px] sm:text-[15px] font-extrabold tracking-tight whitespace-nowrap truncate">
                <span className="text-white">বিডি ইয়াসিন </span>
                <span className="text-[#38BDF8]">৯৯</span>
              </div>
              <div className="text-[8.5px] sm:text-[9px] font-bold tracking-[0.14em] text-slate-400 uppercase mt-0.5 whitespace-nowrap truncate">
                DIGITAL BAZAR • FAST &amp; TRUSTED
              </div>
            </div>
          </button>
        </div>

        {/* Right: Wallet Balance Pill + Profile/Sign-In Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddMoney}
            aria-label="ওয়ালেট ব্যালেন্স"
            className="h-9 px-2.5 rounded-xl bg-[#111A2E] border border-slate-700/80 hover:border-slate-500 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5 text-[#F43F5E]" />
            <span className="text-xs font-extrabold text-white tabular-nums">
              {toBengaliNumber(walletBalance)}৳
            </span>
          </button>

          {userInitials ? (
            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label="প্রোফাইল"
              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#06B6D4] to-[#10B981] text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer shrink-0 overflow-hidden"
            >
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userInitials}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                userInitials
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              aria-label="Google লগইন"
              className="h-9 px-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-extrabold flex items-center gap-1 shadow-md shadow-blue-900/30 transition cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>লগইন</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
