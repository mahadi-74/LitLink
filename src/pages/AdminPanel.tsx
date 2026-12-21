import { useEffect, useState, useCallback } from 'react';
import { getPendingBooks, approveBook, deleteBook } from '../lib/api';
import { formatCondition, formatSafeDate, formatTransactionBadge } from '../lib/format';
import ConfirmDialog from '../components/ConfirmDialog';
import PhotoGalleryModal from '../components/PhotoGalleryModal';
import { Check, X, ShieldAlert, BookOpen, AlertCircle } from 'lucide-react';

export default function AdminPanel() {
  const [pendingBooks, setPendingBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [bookToReject, setBookToReject] = useState<any | null>(null);
  const [galleryBook, setGalleryBook] = useState<{ photos: string[]; title: string; subtitle?: string } | null>(null);

  const fetchPending = useCallback(async () => {
    try {
      setLoading(true);
      const books = await getPendingBooks();
      setPendingBooks(Array.isArray(books) ? books : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch pending books. You might not have Admin privileges.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    setActionError(null);
    try {
      await approveBook(id);
      setPendingBooks((prev) => prev.filter((b) => b.book_id !== id));
    } catch (err: any) {
      setActionError(err?.message || 'Could not approve book. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const confirmReject = async () => {
    if (!bookToReject) return;
    const id = bookToReject.book_id;
    setProcessingId(id);
    setActionError(null);
    try {
      await deleteBook(id);
      setPendingBooks((prev) => prev.filter((b) => b.book_id !== id));
      setBookToReject(null);
    } catch (err: any) {
      setActionError(err?.message || 'Could not reject book. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <main
        className="w-full max-w-6xl mx-auto py-20 px-4 sm:px-6 flex justify-center items-center"
        role="status"
        aria-label="Loading pending approvals"
      >
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="w-full max-w-4xl mx-auto py-12 px-4 sm:px-6">
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-8 text-center shadow-resting">
          <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-4" aria-hidden="true" />
          <h1 className="font-serif text-2xl font-bold text-red-800 mb-2">Access Denied</h1>
          <p className="text-red-700 text-sm mb-5">{error}</p>
          <button
            type="button"
            onClick={fetchPending}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-lg shadow-resting text-sm font-semibold hover:bg-blue-700 active:scale-[0.98] transition"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full max-w-6xl mx-auto py-10 px-4 sm:px-6 animate-fade-in">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-gray-900 tracking-tight">Admin Approval Panel</h1>
        <p className="text-gray-600 mt-2 text-sm">
          Verify cover photo, sharing terms, condition, and owner details before publishing listings to the community.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {pendingBooks.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-resting">
          <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <Check className="w-7 h-7 text-emerald-600" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-xl font-bold text-gray-900 mb-1.5">All caught up!</h2>
          <p className="text-sm text-gray-600">There are no pending books waiting for approval.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pendingBooks.map((book) => {
            const isBusy = processingId === book.book_id;
            const bookPhotos: string[] =
              Array.isArray(book.cover_urls) && book.cover_urls.length > 0
                ? book.cover_urls
                : book.cover_url
                  ? [book.cover_url]
                  : [];
            return (
              <article
                key={book.book_id}
                className="bg-white rounded-xl border border-gray-200 shadow-resting hover:shadow-lift hover:border-gray-300 transition-all duration-200 overflow-hidden flex flex-col"
              >
                {bookPhotos.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryBook({
                        photos: bookPhotos,
                        title: book.title,
                        subtitle: `by ${book.author}`,
                      })
                    }
                    aria-label={`Inspect ${bookPhotos.length} ${bookPhotos.length === 1 ? 'photo' : 'photos'} of ${book.title}`}
                    className="group relative h-48 w-full bg-gray-100 border-b border-gray-200/80 flex items-center justify-center p-3 cursor-zoom-in focus-visible:ring-inset"
                  >
                    <img
                      src={bookPhotos[0]}
                      alt={`Cover of ${book.title}`}
                      loading="lazy"
                      decoding="async"
                      className="max-w-full max-h-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                    {bookPhotos.length > 1 && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-gray-900/75 text-white text-xs font-semibold tabular-nums backdrop-blur-sm">
                        {bookPhotos.length} photos
                      </span>
                    )}
                  </button>
                ) : (
                  <div className="h-32 w-full bg-gray-100 border-b border-gray-200/80 flex flex-col items-center justify-center text-gray-600">
                    <BookOpen className="w-6 h-6 mb-1 text-blue-600" aria-hidden="true" />
                    <span className="text-xs font-medium">No cover uploaded</span>
                  </div>
                )}

                <div className="p-5 flex-1 border-b border-gray-200/80">
                  <div className="flex justify-between items-center mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                      Pending Review
                    </span>
                    <span className="text-xs text-gray-600">{formatSafeDate(book.added_at)}</span>
                  </div>

                  <h2 className="font-serif text-lg font-bold text-gray-900 mb-0.5 line-clamp-2">{book.title}</h2>
                  <p className="text-sm text-gray-600 mb-4">by {book.author}</p>

                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-600">Owner</dt>
                      <dd className="font-medium text-gray-900 truncate">{book.owner?.username || 'Unknown'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-600">Neighborhood</dt>
                      <dd className="font-medium text-gray-900 truncate">
                        {book.owner?.neighborhood && book.owner.neighborhood !== 'Unknown'
                          ? book.owner.neighborhood
                          : 'Coordinate via chat'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-600">Genre</dt>
                      <dd className="font-medium text-gray-900">{book.genre}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-600">Condition</dt>
                      <dd className="font-medium text-gray-900">{formatCondition(book.condition)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-600">Terms</dt>
                      <dd className="font-semibold text-gray-900 tabular-nums">
                        {formatTransactionBadge(book.transaction_type, book.price)}
                      </dd>
                    </div>
                    {book.isbn && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-gray-600">ISBN</dt>
                        <dd className="font-mono text-xs text-gray-800">{book.isbn}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="p-4 bg-gray-50 flex gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleApprove(book.book_id)}
                    className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-4 rounded-lg shadow-resting active:scale-[0.98] transition flex items-center justify-center gap-1.5 text-sm disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{isBusy ? 'Saving...' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setBookToReject(book)}
                    className="flex-1 bg-white hover:bg-red-50 text-red-700 border border-red-200 font-semibold py-2.5 px-4 rounded-lg active:scale-[0.98] transition flex items-center justify-center gap-1.5 text-sm disabled:opacity-50"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(bookToReject)}
        title="Reject and delete listing?"
        description={
          bookToReject && (
            <p>
              This will permanently remove <strong className="text-gray-900">{bookToReject.title}</strong> submitted by{' '}
              <strong className="text-gray-900">{bookToReject.owner?.username || 'this user'}</strong>. This action cannot be undone.
            </p>
          )
        }
        confirmLabel="Reject & Delete"
        variant="danger"
        loading={Boolean(bookToReject && processingId === bookToReject.book_id)}
        onConfirm={confirmReject}
        onCancel={() => setBookToReject(null)}
      />

      {galleryBook && (
        <PhotoGalleryModal
          isOpen={Boolean(galleryBook)}
          photos={galleryBook.photos}
          title={galleryBook.title}
          subtitle={galleryBook.subtitle}
          onClose={() => setGalleryBook(null)}
        />
      )}
    </main>
  );
}
