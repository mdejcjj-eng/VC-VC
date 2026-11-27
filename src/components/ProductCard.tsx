import { useState } from 'react';
import { Camera, Clock, ExternalLink, Link2, ShoppingCart, SlidersHorizontal, Star } from 'lucide-react';
import { Product } from '../types';
import { normalizeUrl, toBengaliNumber } from '../data/initialData';
import { extractTitleFromFilename, readAndCompressImage } from '../utils/imageUtils';
import { ProductIcon } from './ProductIcon';

interface ProductCardProps {
  product: Product;
  bannerHeight: number;
  isAdminUnlocked: boolean;
  isUnlocked?: boolean;
  onOpenFileSetup: (product: Product) => void;
  onOpenBuyNow: (product: Product, durationIndex?: number) => void;
  onOpenThumbnailEditor: (product: Product) => void;
  onOpenLinkSetup?: (product: Product) => void;
  onQuickThumbnailDrop: (product: Product, dataUrl: string, autoTitle?: string) => void;
}

export function ProductCard({
  product,
  bannerHeight,
  isAdminUnlocked,
  isUnlocked,
  onOpenFileSetup,
  onOpenBuyNow,
  onOpenThumbnailEditor,
  onOpenLinkSetup,
  onQuickThumbnailDrop,
}: ProductCardProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const durationOptions = product.durationOptions ?? [];
  const activeDuration = durationOptions[0];
  const displayPrice = activeDuration ? activeDuration.price : product.price;
  const hasThumbnail = Boolean(product.thumbnailUrl && product.thumbnailUrl !== brokenSrc);
  const zoom = (product.thumbZoom ?? 100) / 100;
  const posX = product.thumbPosX ?? 50;
  const posY = product.thumbPosY ?? 50;
  const scrimAlpha = (product.thumbScrim ?? (product.hideBannerText ? 25 : 65)) / 100;
  const fitMode = product.thumbFit ?? 'cover';

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      try {
        const compressed = await readAndCompressImage(file);
        const autoTitle = extractTitleFromFilename(file.name);
        onQuickThumbnailDrop(product, compressed, autoTitle);
      } catch {
        // Ignore invalid drops
      }
    }
  };

  return (
    <article className="rounded-2xl overflow-hidden bg-[#0E1629] border border-slate-800/90 flex flex-col shadow-lg shadow-black/30">
      {/* Top Visual / Thumbnail Section */}
      <div
        onClick={() => {
          if (isAdminUnlocked) onOpenThumbnailEditor(product);
        }}
        onDragOver={(e) => {
          if (!isAdminUnlocked) return;
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          if (!isAdminUnlocked) return;
          handleDrop(e);
        }}
        style={{ height: `${bannerHeight}px` }}
        className={`relative p-2.5 flex flex-col justify-between bg-gradient-to-br ${product.gradient} overflow-hidden ${
          isAdminUnlocked ? 'cursor-pointer group' : ''
        } ${isDragOver ? 'ring-2 ring-[#22D3EE] ring-inset' : ''}`}
      >
        {hasThumbnail && (
          <>
            <img
              src={product.thumbnailUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              onError={() => setBrokenSrc(product.thumbnailUrl ?? null)}
              style={{
                objectFit: fitMode,
                objectPosition: `${posX}% ${posY}%`,
                transform: `scale(${zoom})`,
              }}
              className="absolute inset-0 w-full h-full transition-transform duration-150"
            />
            <div
              style={{
                background: `linear-gradient(to top, rgba(0,0,0,${scrimAlpha}), rgba(0,0,0,${
                  scrimAlpha * 0.45
                }), rgba(0,0,0,${scrimAlpha * 0.65}))`,
              }}
              className="absolute inset-0"
            />
          </>
        )}

        {/* Top Row: Badge + Star Rating (+ Camera Upload in Admin Mode) */}
        <div className="relative z-10 flex items-center justify-between gap-1">
          <span className="bg-black/50 text-white text-[9.5px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md whitespace-nowrap">
            {product.badge}
          </span>

          <div className="flex items-center gap-1.5">
            {isAdminUnlocked && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenThumbnailEditor(product);
                }}
                title="থাম্বনেইল ছবি ও সাইজ কন্ট্রোল"
                aria-label={`${product.title} থাম্বনেইল ছবি বসান`}
                className="h-6 px-1.5 rounded-md bg-black/55 hover:bg-black/80 text-white flex items-center justify-center gap-1 border border-white/25 transition cursor-pointer"
              >
                <Camera className="w-3 h-3" />
                <span className="text-[9px] font-bold">{hasThumbnail ? 'বদলান' : 'ছবি'}</span>
              </button>
            )}
            <div className="flex items-center gap-0.5 text-white text-[11px] font-extrabold drop-shadow">
              <Star className="w-3 h-3 fill-[#FACC15] text-[#FACC15]" />
              <span className="tabular-nums">{product.rating.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Center Icon (only when no custom thumbnail image is placed) */}
        {!hasThumbnail && (
          <div className="relative z-10 flex items-center justify-center my-auto">
            <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/20 flex items-center justify-center text-white shadow-inner">
              <ProductIcon iconKey={product.iconKey} className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* Title & Subtitle inside Banner */}
        {(!hasThumbnail || !product.hideBannerText) && (
          <div className={`relative z-10 text-center ${hasThumbnail ? 'mt-auto' : ''}`}>
            <h3 className="text-white font-extrabold text-[13.5px] sm:text-[14.5px] leading-tight line-clamp-1 drop-shadow-sm">
              {product.title}
            </h3>
            <p className="text-white/90 text-[10.5px] sm:text-[11px] font-medium mt-0.5 line-clamp-1 drop-shadow-sm">
              {product.subtitle}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Info & Action Section */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col items-center justify-between gap-2 bg-[#0E1629]">
        <div className="w-full flex flex-col items-center gap-1.5">
          {/* White Pill Product Title Tag */}
          <div className="w-full bg-white text-[#0F172A] font-extrabold text-[11px] sm:text-[11.5px] py-1.5 px-2.5 rounded-full text-center truncate shadow-sm">
            {product.title}
          </div>

          {/* Instant • Category Meta Line */}
          <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 whitespace-nowrap">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>তাৎক্ষণিক • {product.category}</span>
          </div>

          {/* Active App Link Chip when unlocked */}
          {isUnlocked && product.setupLink && (
            <div className="w-full flex items-center gap-1 rounded-lg bg-[#080E1C] border border-blue-500/30 px-2 py-1">
              <a
                href={normalizeUrl(product.setupLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-0 flex items-center gap-1 text-[10px] font-bold text-[#38BDF8] hover:text-cyan-200 truncate"
              >
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">
                  {product.linkLabel || product.setupLink.replace(/^https?:\/\/(www\.)?/i, '')}
                </span>
              </a>
              {isAdminUnlocked && onOpenLinkSetup && (
                <button
                  type="button"
                  onClick={() => onOpenLinkSetup(product)}
                  title="লিংক সেটআপ করুন"
                  className="px-1.5 py-0.5 rounded bg-blue-500/20 hover:bg-blue-500/35 text-[9.5px] font-extrabold text-cyan-200 flex items-center gap-0.5 shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-2.5 h-2.5" />
                  <span>সেটআপ</span>
                </button>
              )}
            </div>
          )}

          {/* Price Line */}
          <div className="flex items-baseline justify-center gap-1.5 py-0.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
              PRICE
            </span>
            <span className="text-[16px] font-extrabold text-[#22D3EE] tabular-nums">
              {toBengaliNumber(displayPrice)}৳
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onOpenFileSetup(product)}
            className="w-full py-2 px-3 rounded-full bg-[#1D4ED8] hover:bg-[#2563EB] active:scale-[0.98] transition text-white text-[11.5px] font-extrabold tracking-wide flex items-center justify-center gap-1.5 shadow-md shadow-blue-950/50 cursor-pointer whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>FILE &amp; SETUP</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBuyNow(product, durationOptions.length > 0 ? 0 : undefined)}
            className="w-full py-2 px-3 rounded-full bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:brightness-110 active:scale-[0.98] transition text-white text-[11.5px] font-extrabold tracking-wide flex items-center justify-center gap-1.5 shadow-md shadow-rose-950/50 cursor-pointer whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>BUY NOW</span>
          </button>
        </div>
      </div>
    </article>
  );
}
