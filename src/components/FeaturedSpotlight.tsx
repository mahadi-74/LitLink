import { memo, useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, MessageCircle, Pause, Play } from 'lucide-react';
import { formatCondition, formatRequestVerb, formatTransactionBadge } from '../lib/format';
import type { BookItem } from './BookCard';
import PhotoGalleryModal from './PhotoGalleryModal';

interface FeaturedSpotlightProps {
  books: BookItem[];
  currentUserId?: string;
  requestingId: string | null;
  pausedExternally: boolean;
  onRequest: (book: BookItem) => void;
  onMessageOwner: (firebaseUid: string, username: string) => void;
}

function FeaturedSpotlightComponent({
  books,
  currentUserId,
  requestingId,
  pausedExternally,
  onRequest,
  onMessageOwner,
}: FeaturedSpotlightProps) {
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});
  const [loadedCoverIds, setLoadedCoverIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (
      prefersReduced ||
      isHoverPaused ||
      isUserPaused ||
      galleryOpen ||
      pausedExternally ||
      books.length <= 1
    ) {
      return;
    }
    const intervalId = setInterval(() => {
      setActiveFeaturedIndex((prev) => (prev + 1) % books.length);
    }, 6500);
    return () => clearInterval(intervalId);
  }, [books.length, isHoverPaused, isUserPaused, galleryOpen, pausedExternally]);

  if (books.length === 0) return null;

  const safeFeaturedIdx = activeFeaturedIndex % books.length;
  const activeFeaturedBook = books[safeFeaturedIdx];
  const featuredPhotos: string[] =
    Array.isArray(activeFeaturedBook.cover_urls) && activeFeaturedBook.cover_urls.length > 0
      ? activeFeaturedBook.cover_urls
      : activeFeaturedBook.cover_url
        ? [activeFeaturedBook.cover_url]
        : [];

  const stepFeatured = (direction: 'left' | 'right') => {
    setActiveFeaturedIndex((prev) =>
      direction === 'left'
        ? (prev - 1 + books.length) % books.length
        : (prev + 1) % books.length
    );
  };

  return (
    <section
      className="bg-gray-50 border-y border-gray-200 py-14 sm:py-16 px-4 sm:px-6"
      aria-label="Featured community picks"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepFeatured('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepFeatured('right');
        }
      }}
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onFocusCapture={() => setIsHoverPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsHoverPaused(false);
        }
      }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-gray-900 tracking-tight">
              Featured Community Picks
            </h2>
            <p className="text-sm text-gray-600 mt-1 tabular-nums [text-wrap:pretty]">
              Pick {safeFeaturedIdx + 1} of {books.length} · Approved neighborhood copies ready for local&nbsp;handoff
            </p>
          </div>
          {books.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-pressed={isUserPaused}
                aria-label={
                  isUserPaused
                    ? 'Play featured picks rotation'
                    : 'Pause featured picks rotation'
                }
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
              >
                {isUserPaused ? (
                  <Play className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Pause className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => stepFeatured('left')}
                aria-label="Previous featured pick"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepFeatured('right')}
                aria-label="Next featured pick"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Single Flat Editorial Feature Spread (no nested cards) */}
        <article
          id="featured-pick-panel"
          role="tabpanel"
          aria-labelledby={`pick-tab-${activeFeaturedBook.book_id}`}
          className="bg-white rounded-xl border border-gray-200 shadow-resting overflow-hidden grid grid-cols-1 md:grid-cols-12"
        >
          {featuredPhotos.length > 0 && !brokenCoverIds[activeFeaturedBook.book_id] ? (
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              aria-label={
                featuredPhotos.length > 1
                  ? `Inspect ${featuredPhotos.length} photos of ${activeFeaturedBook.title}`
                  : `View cover photo of ${activeFeaturedBook.title}`
              }
              className="group relative md:col-span-4 lg:col-span-4 bg-gray-100 border-b md:border-b-0 md:border-r border-gray-200 flex items-center justify-center p-6 min-h-[240px] sm:min-h-[280px] cursor-zoom-in focus-visible:ring-inset"
            >
              {!loadedCoverIds[activeFeaturedBook.book_id] && (
                <div
                  className="absolute inset-6 rounded-lg bg-gray-200/70 animate-pulse"
                  aria-hidden="true"
                />
              )}
              <img
                src={featuredPhotos[0]}
                alt={`Cover of ${activeFeaturedBook.title} by ${activeFeaturedBook.author}`}
                loading="lazy"
                decoding="async"
                className={`relative z-10 max-h-60 w-auto object-contain drop-shadow-sm transition-all duration-300 group-hover:scale-[1.02] ${
                  loadedCoverIds[activeFeaturedBook.book_id] ? 'opacity-100' : 'opacity-0'
                }`}
                onLoad={() =>
                  setLoadedCoverIds((prev) => ({ ...prev, [activeFeaturedBook.book_id]: true }))
                }
                onError={() =>
                  setBrokenCoverIds((prev) => ({ ...prev, [activeFeaturedBook.book_id]: true }))
                }
              />
              {featuredPhotos.length > 1 && (
                <span className="absolute bottom-3 right-3 z-20 px-2.5 py-0.5 rounded-full bg-gray-900/75 text-white text-xs font-semibold tabular-nums backdrop-blur-sm">
                  {featuredPhotos.length} photos
                </span>
              )}
            </button>
          ) : (
            <div className="relative md:col-span-4 lg:col-span-4 bg-gray-100 border-b md:border-b-0 md:border-r border-gray-200 flex items-center justify-center p-6 min-h-[240px] sm:min-h-[280px]">
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-xl bg-white border border-gray-200 text-blue-600 flex items-center justify-center mb-3 shadow-resting">
                  <BookOpen className="w-7 h-7" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-gray-600">No cover photo</span>
              </div>
            </div>
          )}

          <div className="md:col-span-8 lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full tabular-nums">
                  {formatTransactionBadge(
                    activeFeaturedBook.transaction_type,
                    activeFeaturedBook.price
                  )}
                </span>
                <span className="text-xs font-semibold text-gray-600">
                  {activeFeaturedBook.genre}
                </span>
              </div>

              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 leading-snug">
                {activeFeaturedBook.title}
              </h3>
              <p className="text-base text-gray-600 mt-1">by {activeFeaturedBook.author}</p>

              <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-gray-200 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-gray-600">Owner</dt>
                  <dd className="font-semibold text-gray-900 mt-0.5 truncate">
                    {activeFeaturedBook.owner?.username || 'Community Member'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-gray-600">Neighborhood</dt>
                  <dd className="font-semibold text-gray-900 mt-0.5 truncate">
                    {activeFeaturedBook.owner?.neighborhood &&
                    activeFeaturedBook.owner.neighborhood !== 'Unknown'
                      ? activeFeaturedBook.owner.neighborhood
                      : 'Coordinate via chat'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-gray-600">Condition</dt>
                  <dd className="font-semibold text-gray-900 mt-0.5">
                    {formatCondition(activeFeaturedBook.condition)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {currentUserId !== activeFeaturedBook.owner_id ? (
                <>
                  <button
                    type="button"
                    onClick={() => onRequest(activeFeaturedBook)}
                    disabled={requestingId === activeFeaturedBook.book_id}
                    className="bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition shadow-resting text-sm disabled:opacity-50"
                  >
                    {requestingId === activeFeaturedBook.book_id
                      ? 'Sending...'
                      : formatRequestVerb(activeFeaturedBook.transaction_type)}
                  </button>
                  {activeFeaturedBook.owner?.firebase_uid && (
                    <button
                      type="button"
                      onClick={() =>
                        onMessageOwner(
                          activeFeaturedBook.owner!.firebase_uid!,
                          activeFeaturedBook.owner!.username || 'Book Owner'
                        )
                      }
                      className="bg-white text-gray-900 border border-gray-300 font-semibold px-5 py-2.5 rounded-lg hover:bg-gray-50 active:scale-[0.98] transition shadow-resting text-sm inline-flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4 text-gray-700" aria-hidden="true" />
                      Message Owner
                    </button>
                  )}
                  <span className="text-xs text-gray-600 sm:ml-auto">
                    Exchanged offline in person · No online checkout
                  </span>
                </>
              ) : (
                <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-4 py-2 rounded-lg">
                  Your Listing
                </span>
              )}
            </div>
          </div>
        </article>

        {/* Direct Pick Selector Strip */}
        {books.length > 1 && (
          <div
            className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
            role="tablist"
            aria-label="Select a featured book"
          >
            {books.map((book, idx) => {
              const isActive = idx === safeFeaturedIdx;
              return (
                <button
                  key={`pick-tab-${book.book_id}`}
                  id={`pick-tab-${book.book_id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="featured-pick-panel"
                  onClick={() => setActiveFeaturedIndex(idx)}
                  className={`text-left p-2.5 rounded-lg border transition flex items-center gap-2.5 ${
                    isActive
                      ? 'bg-white border-blue-600 ring-1 ring-blue-600 shadow-resting'
                      : 'bg-white/70 border-gray-200 hover:bg-white hover:border-gray-300'
                  }`}
                >
                  {book.cover_url && !brokenCoverIds[book.book_id] ? (
                    <img
                      src={book.cover_url}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="w-8 h-10 object-cover rounded border border-gray-200 flex-shrink-0"
                      onError={() =>
                        setBrokenCoverIds((prev) => ({ ...prev, [book.book_id]: true }))
                      }
                    />
                  ) : (
                    <div className="w-8 h-10 rounded bg-gray-100 border border-gray-200 flex items-center justify-center text-blue-600 flex-shrink-0">
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{book.title}</p>
                    <p className="text-xs text-gray-600 truncate">{book.author}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {galleryOpen && featuredPhotos.length > 0 && (
        <PhotoGalleryModal
          isOpen={galleryOpen}
          photos={featuredPhotos}
          title={activeFeaturedBook.title}
          subtitle={`by ${activeFeaturedBook.author}`}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </section>
  );
}

export default memo(FeaturedSpotlightComponent);
