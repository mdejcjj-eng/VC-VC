import { ArrowRight } from 'lucide-react';
import { CATEGORIES, toBengaliNumber } from '../data/initialData';
import { CategoryType, Product, TabId } from '../types';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  products: Product[];
  bannerHeight: number;
  isAdminUnlocked: boolean;
  approvedProductIds: string[];
  selectedCategory: 'ALL' | CategoryType;
  onSelectCategory: (cat: 'ALL' | CategoryType) => void;
  onNavigate: (tab: TabId) => void;
  onOpenFileSetup: (product: Product) => void;
  onOpenBuyNow: (product: Product, durationIndex?: number) => void;
  onOpenThumbnailEditor: (product: Product) => void;
  onOpenLinkSetup: (product: Product) => void;
  onQuickThumbnailDrop: (product: Product, dataUrl: string, autoTitle?: string) => void;
}

export function HomeView({
  products,
  bannerHeight,
  isAdminUnlocked,
  approvedProductIds,
  selectedCategory,
  onSelectCategory,
  onNavigate,
  onOpenFileSetup,
  onOpenBuyNow,
  onOpenThumbnailEditor,
  onOpenLinkSetup,
  onQuickThumbnailDrop,
}: HomeViewProps) {
  const filteredProducts =
    selectedCategory === 'ALL'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-4">
      {/* Hero Promo Banner Card */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0C1730] via-[#112040] to-[#16284F] border border-blue-500/20 p-3.5 sm:p-5 flex items-center justify-between gap-3 shadow-lg shadow-black/25">
        <div className="min-w-0">
          <h1 className="text-[14px] sm:text-[17px] font-extrabold text-white leading-snug">
            বিডি ইয়াসিন ৯৯ - বিশ্বস্ত ডিজিটাল স্টোর
          </h1>
          <p className="text-[11px] sm:text-[12.5px] text-slate-300/90 leading-relaxed mt-1">
            প্রোডাক্ট টপ-আপ, প্যানেল ও সাবস্ক্রিপশন মুহূর্তেই কিনুন ও সাথে সাথে অ্যাক্সেস ফাইল নিন
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('links')}
          className="bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] transition text-white text-[11.5px] sm:text-xs font-bold px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl whitespace-nowrap shrink-0 flex items-center gap-1 shadow-md shadow-blue-600/25 cursor-pointer"
        >
          <span>সব লিংক দেখুন</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Top Products Header */}
      <div className="flex items-end justify-between gap-2 pt-0.5">
        <div>
          <p className="text-[10px] font-extrabold tracking-wider text-blue-400 uppercase">
            POPULAR • জনপ্রিয়
          </p>
          <h2 className="text-[20px] sm:text-[22px] font-extrabold text-white tracking-tight leading-tight mt-0.5">
            Top Products
          </h2>
        </div>

        <span className="text-[11.5px] font-semibold text-slate-400 tabular-nums whitespace-nowrap">
          {toBengaliNumber(filteredProducts.length)}টি প্রোডাক্ট
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          const label = cat === 'ALL' ? `সব (${products.length})` : cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-[11.5px] font-extrabold tracking-wide whitespace-nowrap shrink-0 transition cursor-pointer ${
                isActive
                  ? 'bg-[#F43F5E] text-white shadow-md shadow-rose-600/25'
                  : 'bg-[#10182B] text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl bg-[#0E1629] border border-slate-800 p-8 text-center">
          <p className="text-sm font-bold text-slate-300">এই ক্যাটাগরিতে কোনো প্রোডাক্ট নেই।</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              bannerHeight={bannerHeight}
              isAdminUnlocked={isAdminUnlocked}
              isUnlocked={isAdminUnlocked || approvedProductIds.includes(product.id)}
              onOpenFileSetup={onOpenFileSetup}
              onOpenBuyNow={onOpenBuyNow}
              onOpenThumbnailEditor={onOpenThumbnailEditor}
              onOpenLinkSetup={onOpenLinkSetup}
              onQuickThumbnailDrop={onQuickThumbnailDrop}
            />
          ))}
        </div>
      )}
    </div>
  );
}
