import { memo, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

export interface HeroBannerItem {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
}

interface HeroBannerCarouselProps {
  banners: HeroBannerItem[];
  pausedExternally: boolean;
}

function HeroBannerCarouselComponent({ banners, pausedExternally }: HeroBannerCarouselProps) {
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isHoverPaused || isUserPaused || pausedExternally || banners.length <= 1) {
      return;
    }
    const intervalId = setInterval(() => {
      setActiveBannerIndex((prev) => (prev + 1) % banners.length);
    }, 7000);
    return () => clearInterval(intervalId);
  }, [banners.length, isHoverPaused, isUserPaused, pausedExternally]);

  if (banners.length === 0) return null;

  const safeIndex = activeBannerIndex % banners.length;
  const activeBanner = banners[safeIndex];

  const stepBanner = (direction: 'left' | 'right') => {
    setActiveBannerIndex((prev) =>
      direction === 'left'
        ? (prev - 1 + banners.length) % banners.length
        : (prev + 1) % banners.length
    );
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="LitLink highlights"
      className="relative rounded-xl overflow-hidden bg-gray-900 border border-gray-200 shadow-lift min-h-[268px] sm:min-h-[304px] lg:min-h-[316px] flex flex-col justify-between touch-pan-y"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onFocusCapture={() => setIsHoverPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsHoverPaused(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepBanner('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepBanner('right');
        }
      }}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchCancel={() => {
        touchStartXRef.current = null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return;
        const delta =
          (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(delta) > 40) {
          stepBanner(delta > 0 ? 'left' : 'right');
        }
      }}
    >
      {/* Pre-mounted crossfading editorial photography layers */}
      {banners.map((banner, idx) => (
        <img
          key={banner.id}
          src={banner.image}
          alt={banner.imageAlt}
          loading={idx === 0 ? 'eager' : 'lazy'}
          decoding="async"
          {...({ fetchpriority: idx === 0 ? 'high' : 'low' } as Record<string, string>)}
          aria-hidden={idx !== safeIndex}
          className={`absolute inset-0 w-full h-full object-cover object-right transition-opacity duration-500 ${
            idx === safeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      ))}

      {/* High-contrast scrim: full-width readability on mobile, left-to-right fade on desktop */}
      <div
        className="absolute inset-0 bg-gray-950/75 sm:bg-transparent sm:bg-gradient-to-r sm:from-gray-950/92 sm:via-gray-950/62 sm:to-transparent"
        aria-hidden="true"
      />

      {/* Active Banner Content */}
      <div
        id="hero-banner-panel"
        role="tabpanel"
        aria-labelledby={`hero-tab-${activeBanner.id}`}
        className="relative z-10 p-6 sm:p-9 lg:px-11 lg:pt-10 lg:pb-5 max-w-2xl"
      >
        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-[1.15]">
          {activeBanner.title}
        </h1>
        <p className="text-sm sm:text-base text-gray-100 mt-3 leading-relaxed max-w-xl [text-wrap:pretty]">
          {activeBanner.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={activeBanner.onPrimary}
            className="bg-blue-600 text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-blue-500 active:scale-[0.98] transition shadow-resting"
          >
            {activeBanner.primaryLabel}
          </button>
          <button
            type="button"
            onClick={activeBanner.onSecondary}
            className="bg-gray-950/50 sm:bg-white/15 text-white border border-white/35 backdrop-blur-sm font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-white/25 active:scale-[0.98] transition"
          >
            {activeBanner.secondaryLabel}
          </button>
        </div>
      </div>

      {/* Bottom Carousel Indicator & Controls */}
      <div className="relative z-10 px-4 sm:px-9 lg:px-11 pb-3 pt-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-0" role="tablist" aria-label="Choose a hero banner">
          {banners.map((banner, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={`hero-dot-${banner.id}`}
                id={`hero-tab-${banner.id}`}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-controls="hero-banner-panel"
                aria-label={`Slide ${idx + 1}: ${banner.title}`}
                onClick={() => setActiveBannerIndex(idx)}
                className="min-w-[36px] min-h-[40px] inline-flex items-center justify-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isCurrent ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white bg-gray-950/55 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 rounded-lg tabular-nums">
            {safeIndex + 1} / {banners.length}
          </span>
          <button
            type="button"
            onClick={() => setIsUserPaused((prev) => !prev)}
            aria-pressed={isUserPaused}
            aria-label={
              isUserPaused ? 'Play hero banner rotation' : 'Pause hero banner rotation'
            }
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
          >
            {isUserPaused ? (
              <Play className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => stepBanner('left')}
            aria-label="Previous hero banner"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => stepBanner('right')}
            aria-label="Next hero banner"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(HeroBannerCarouselComponent);
