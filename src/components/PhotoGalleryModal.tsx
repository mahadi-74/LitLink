import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useDialogA11y } from '../lib/useDialogA11y';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  photos: string[];
  title: string;
  subtitle?: string;
  initialIndex?: number;
  onClose: () => void;
}

export default function PhotoGalleryModal({
  isOpen,
  photos,
  title,
  subtitle,
  initialIndex = 0,
  onClose,
}: PhotoGalleryModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const backdropMouseDownRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, photos.length - 1)));
      setActiveIndex(clamped);
    }
  }, [isOpen, initialIndex, photos.length]);

  useDialogA11y({
    isOpen,
    onClose,
    dialogRef,
    initialFocusRef: closeBtnRef,
  });

  useEffect(() => {
    if (!isOpen || photos.length <= 1) return;
    const onArrowKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % photos.length);
      }
    };
    document.addEventListener('keydown', onArrowKey);
    return () => document.removeEventListener('keydown', onArrowKey);
  }, [isOpen, photos.length]);

  if (!isOpen || photos.length === 0) return null;

  const safeIdx = activeIndex < photos.length ? activeIndex : 0;
  const activePhoto = photos[safeIdx];
  const hasMultiple = photos.length > 1;

  const stepPhoto = (direction: 'prev' | 'next') => {
    setActiveIndex((prev) =>
      direction === 'prev'
        ? (prev - 1 + photos.length) % photos.length
        : (prev + 1) % photos.length
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-gallery-title"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-white rounded-xl border border-gray-200 shadow-overlay max-w-3xl w-full overflow-hidden flex flex-col animate-scale-in focus:outline-none"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="photo-gallery-title"
              className="font-serif text-lg font-bold text-gray-900 truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-gray-600 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-2.5 py-1 rounded-lg tabular-nums">
              {safeIdx + 1} / {photos.length}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close photo gallery"
              className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-gray-700 hover:text-gray-900 hover:bg-gray-200/70 transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Photo Stage */}
        <div
          className="relative bg-gray-100 h-[55vh] max-h-[520px] min-h-[280px] flex items-center justify-center p-4 touch-pan-y select-none"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchCancel={() => {
            touchStartXRef.current = null;
          }}
          onTouchEnd={(e) => {
            if (!hasMultiple || touchStartXRef.current === null) return;
            const delta =
              (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(delta) > 40) {
              stepPhoto(delta > 0 ? 'prev' : 'next');
            }
          }}
        >
          <img
            src={activePhoto}
            alt={`Photo ${safeIdx + 1} of ${photos.length} for ${title}`}
            decoding="async"
            className="max-w-full max-h-full object-contain rounded-lg drop-shadow-sm"
          />

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={() => stepPhoto('prev')}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/95 hover:bg-white text-gray-900 border border-gray-300 shadow-resting transition"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepPhoto('next')}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/95 hover:bg-white text-gray-900 border border-gray-300 shadow-resting transition"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnail Strip */}
        {hasMultiple && (
          <div className="px-4 py-3 bg-white border-t border-gray-200 flex items-center justify-center gap-2 overflow-x-auto">
            {photos.map((url, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={isSelected ? 'true' : undefined}
                  aria-label={`Show photo ${idx + 1} of ${photos.length}`}
                  className={`relative w-14 h-14 flex-shrink-0 rounded-lg overflow-hidden border bg-gray-100 transition ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-600 ring-offset-1'
                      : 'border-gray-200 opacity-75 hover:opacity-100 hover:border-gray-400'
                  }`}
                >
                  <img
                    src={url}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
