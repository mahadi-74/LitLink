import { BookOpen, MapPin, MessageCircle } from 'lucide-react';
import { formatCondition, formatRequestVerb, formatTransactionBadge } from '../lib/format';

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

export default function BookCard({
  book,
  isOwner,
  requesting = false,
  compact = false,
  onRequest,
  onMessageOwner,
}: BookCardProps) {
  const actionLabel = formatRequestVerb(book.transaction_type);

  return (
    <article className="bg-white rounded-2xl shadow-resting hover:shadow-lift hover:border-zinc-300 border border-zinc-200 overflow-hidden transition-all duration-200 flex flex-col h-full">
      {book.cover_url ? (
        <div className={`${compact ? 'h-48' : 'h-56'} w-full bg-zinc-50 flex items-center justify-center p-3 border-b border-zinc-200/70`}>
          <img
            src={book.cover_url}
            alt={`Cover of ${book.title} by ${book.author}`}
            className="max-w-full max-h-full object-contain drop-shadow-sm"
            loading="lazy"
          />
        </div>
      ) : (
        <div className={`${compact ? 'h-48' : 'h-56'} bg-zinc-100 flex flex-col items-center justify-center p-5 text-center border-b border-zinc-200/80`}>
          <div className="w-11 h-11 rounded-xl bg-white border border-zinc-200 text-zinc-600 flex items-center justify-center mb-3 shadow-resting">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-xs font-semibold text-zinc-600">No cover photo</span>
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <span className="inline-block px-2.5 py-1 bg-zinc-100 text-zinc-700 text-xs font-semibold rounded-full truncate max-w-[140px]">
            {book.genre}
          </span>
          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full tabular-nums">
            {formatTransactionBadge(book.transaction_type, book.price)}
          </span>
        </div>

        <h3 className="font-bold text-base text-zinc-900 line-clamp-2 leading-snug">
          {book.title}
        </h3>
        <p className="text-sm text-zinc-600 mt-1 truncate">by {book.author}</p>

        {!compact && (
          <dl className="text-xs text-zinc-600 mt-4 space-y-1.5 border-t border-zinc-200/70 pt-3">
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-600">Owner</dt>
              <dd className="font-medium text-zinc-900 truncate">{book.owner?.username || 'Community Member'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-600">Neighborhood</dt>
              <dd className="font-medium text-zinc-900 truncate flex items-center gap-1">
                {book.owner?.neighborhood && book.owner.neighborhood !== 'Unknown' ? book.owner.neighborhood : 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-600">Condition</dt>
              <dd className="font-medium text-zinc-900">{formatCondition(book.condition)}</dd>
            </div>
            {book.distance_km != null && (
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                  Distance
                </dt>
                <dd className="font-semibold text-indigo-600 tabular-nums">{book.distance_km} km away</dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-auto pt-4">
          {!isOwner ? (
            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequest(book);
                }}
                disabled={requesting}
                className="flex-1 bg-zinc-900 text-white font-semibold py-2.5 px-3 rounded-xl hover:bg-zinc-800 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center text-sm"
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
                  className="bg-white text-zinc-900 border border-zinc-200 font-semibold py-2.5 px-3 rounded-xl hover:bg-zinc-100 hover:border-zinc-300 active:scale-[0.98] transition flex justify-center items-center gap-1.5 text-sm shadow-resting"
                  aria-label={`Message ${book.owner.username || 'book owner'} about ${book.title}`}
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Message</span>
                </button>
              )}
            </div>
          ) : (
            <div className="w-full text-center font-semibold py-2.5 px-4 text-zinc-600 bg-zinc-100 rounded-xl text-sm">
              Your Listing
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
