import { memo, useState } from 'react';
import { BookOpen, MapPin, MessageCircle } from 'lucide-react';
import { formatCondition, formatRequestVerb, formatTransactionBadge } from '../lib/format';
import PhotoGalleryModal from './PhotoGalleryModal';

export interface BookItem {
  book_id: string;
  owner_id: string;
  title: string;
  author: string;
  isbn?: string | null;
  genre: string;
  condition: string;
  status: string;
  transaction_type: string;
  is_approved?: boolean;
  price?: number | null;
  cover_url?: string | null;
  cover_urls?: string[];
  added_at?: string;
  distance_km?: number | null;
  owner?: {
    username?: string;
    neighborhood?: string;
    firebase_uid?: string;
  };
}

interface BookCardProps {
  book: BookItem;
  isOwner: boolean;
  requesting?: boolean;
  compact?: boolean;
  onRequest: (book: BookItem) => void;
  onMessageOwner?: (firebaseUid: string, username: string) => void;
}

function BookCardComponent({
  book,
  isOwner,
  requesting = false,
  compact = false,
  onRequest,
  onMessageOwner,
}: BookCardProps) {
  const actionLabel = formatRequestVerb(book.transaction_type);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const allPhotos =
    Array.isArray(book.cover_urls) && book.cover_urls.length > 0
      ? book.cover_urls
      : book.cover_url
        ? [book.cover_url]
        : [];
  const primaryPhoto = allPhotos[0] ?? null;
  const showCover = Boolean(primaryPhoto && !imgError);

  return (
    <article className="bg-white rounded-xl border border-gray-200 shadow-resting hover:shadow-lift hover:border-gray-300 overflow-hidden transition-all duration-200 flex flex-col h-full">
      {showCover ? (
        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          aria-label={
            allPhotos.length > 1
              ? `Inspect ${allPhotos.length} photos of ${book.title}`
              : `View cover photo of ${book.title}`
          }
          className={`group relative ${compact ? 'h-40' : 'h-44'} w-full bg-gray-100 flex items-center justify-center p-3 border-b border-gray-200/80 cursor-zoom-in focus-visible:ring-inset`}
        >
          {!imgLoaded && (
            <div className="absolute inset-3 rounded-lg bg-gray-200/70 animate-pulse" aria-hidden="true" />
          )}
          <img
            src={primaryPhoto!}
            alt={`Cover of ${book.title} by ${book.author}`}
            loading="lazy"
            decoding="async"
            className={`relative z-10 max-w-full max-h-full object-contain drop-shadow-sm transition-all duration-300 group-hover:scale-[1.02] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
          {allPhotos.length > 1 && (
            <span className="absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-full bg-gray-900/75 text-white text-xs font-semibold tabular-nums backdrop-blur-sm">
              {allPhotos.length} photos
            </span>
          )}
        </button>
      ) : (
        <div className={`${compact ? 'h-40' : 'h-44'} bg-gray-100 flex flex-col items-center justify-center p-4 text-center border-b border-gray-200/80`}>
          <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 text-blue-600 flex items-center justify-center mb-2 shadow-resting">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-xs font-semibold text-gray-600">No cover photo</span>
        </div>
      )}

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="inline-flex items-center px-2.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full tabular-nums">
            {formatTransactionBadge(book.transaction_type, book.price)}
          </span>
          <span className="text-xs font-medium text-gray-600 truncate max-w-[130px]">
            {book.genre}
          </span>
        </div>

        <h3 className="font-serif font-bold text-base text-gray-900 line-clamp-2 leading-snug">
          {book.title}
        </h3>
        <p className="text-sm text-gray-600 mt-0.5 truncate">by {book.author}</p>

        {!compact && (
          <dl className="text-xs text-gray-600 mt-3 space-y-1 border-t border-gray-200/80 pt-2.5">
            <div className="flex justify-between gap-2">
              <dt className="text-gray-600">Owner</dt>
              <dd className="font-semibold text-gray-900 truncate">{book.owner?.username || 'Community Member'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-gray-600">Neighborhood</dt>
              <dd className="font-semibold text-gray-900 truncate">
                {book.owner?.neighborhood && book.owner.neighborhood !== 'Unknown'
                  ? book.owner.neighborhood
                  : 'Coordinate via chat'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-gray-600">Condition</dt>
              <dd className="font-semibold text-gray-900">{formatCondition(book.condition)}</dd>
            </div>
            {book.distance_km != null && (
              <div className="flex justify-between gap-2">
                <dt className="text-gray-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  Distance
                </dt>
                <dd className="font-semibold text-blue-700 tabular-nums">{book.distance_km} km away</dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-auto pt-3.5">
          {!isOwner ? (
            <div className="flex gap-2.5 w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequest(book);
                }}
                disabled={requesting}
                className="flex-1 bg-blue-600 text-white font-semibold py-2.5 px-3.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center text-sm shadow-resting"
              >
                {requesting ? 'Sending...' : actionLabel}
              </button>
              {book.owner?.firebase_uid && onMessageOwner && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMessageOwner(book.owner!.firebase_uid!, book.owner!.username || 'Book Owner');
                  }}
                  className="bg-white text-gray-900 border border-gray-300 font-semibold py-2.5 px-3.5 rounded-lg hover:bg-gray-50 hover:border-gray-400 active:scale-[0.98] transition flex justify-center items-center gap-1.5 text-sm shadow-resting"
                  aria-label={`Message ${book.owner.username || 'book owner'} about ${book.title}`}
                >
                  <MessageCircle className="w-4 h-4 text-gray-700" aria-hidden="true" />
                  <span>Message</span>
                </button>
              )}
            </div>
          ) : (
            <div className="w-full text-center font-semibold py-2.5 px-4 text-gray-600 bg-gray-100 rounded-lg text-sm">
              Your Listing
            </div>
          )}
        </div>
      </div>

      {galleryOpen && (
        <PhotoGalleryModal
          isOpen={galleryOpen}
          photos={allPhotos}
          title={book.title}
          subtitle={`by ${book.author}`}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </article>
  );
}

export default memo(BookCardComponent);
