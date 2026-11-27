import { Home, KeyRound, ShoppingBag, User } from 'lucide-react';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  orderCount: number;
}

export function BottomNav({ activeTab, onSelectTab, orderCount }: BottomNavProps) {
  const items: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'orders', label: 'অর্ডার', icon: ShoppingBag },
    { id: 'links', label: 'কি ও লিংক', icon: KeyRound },
    { id: 'account', label: 'অ্যাকাউন্ট', icon: User },
  ];

  return (
    <nav
      aria-label="প্রধান নেভিগেশন"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#070C18]/95 backdrop-blur-md border-t border-slate-800/90"
    >
      <div className="max-w-5xl mx-auto grid grid-cols-4 h-[60px]">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                isActive ? 'text-[#F43F5E]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.4 : 1.9} />
                {item.id === 'orders' && orderCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#F43F5E] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {orderCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] leading-tight whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
