import { useEffect, useState, useCallback } from 'react';
import { getPendingBooks, approveBook, deleteBook } from '../lib/api';
import { formatCondition, formatSafeDate, formatTransactionBadge } from '../lib/format';
import ConfirmDialog from '../components/ConfirmDialog';
import { Check, X, ShieldAlert, BookOpen, AlertCircle } from 'lucide-react';

export default function AdminPanel() {
  const [pendingBooks, setPendingBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [bookToReject, setBookToReject] = useState<any | null>(null);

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
      <div className="flex justify-center items-center py-20" role="status" aria-label="Loading pending approvals">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-red-800 mb-2">Access Denied</h1>
          <p className="text-red-700 text-sm mb-5">{error}</p>
          <button
            type="button"
            onClick={fetchPending}
            className="px-5 py-2 bg-zinc-900 text-white rounded-full text-sm font-semibold hover:bg-zinc-800 transition"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto py-10 px-4 sm:px-6 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Admin Approval Panel</h1>
        <p className="text-zinc-600 mt-2 text-sm">
          Verify cover photo, sharing terms, condition, and owner details before publishing listings to the community.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {pendingBooks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-12 text-center shadow-sm">
          <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <Check className="w-7 h-7 text-emerald-600" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 mb-1.5">All caught up!</h2>
          <p className="text-sm text-zinc-600">There are no pending books waiting for approval.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pendingBooks.map((book) => {
            const isBusy = processingId === book.book_id;
            return (
              <article
                key={book.book_id}
                className="bg-white rounded-2xl border border-zinc-200 shadow-resting hover:shadow-lift hover:border-zinc-300 transition-all duration-200 overflow-hidden flex flex-col"
              >
                {book.cover_url ? (
                  <div className="h-48 w-full bg-zinc-50 border-b border-zinc-100 flex items-center justify-center p-3">
                    <img
                      src={book.cover_url}
                      alt={`Cover of ${book.title}`}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-32 w-full bg-zinc-100 border-b border-zinc-200/80 flex flex-col items-center justify-center text-zinc-600">
                    <BookOpen className="w-6 h-6 mb-1" aria-hidden="true" />
                    <span className="text-xs font-medium">No cover uploaded</span>
                  </div>
                )}

                <div className="p-5 flex-1 border-b border-zinc-100">
                  <div className="flex justify-between items-center mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                      Pending Review
                    </span>
                    <span className="text-xs text-zinc-600">{formatSafeDate(book.added_at)}</span>
                  </div>

                  <h2 className="font-serif text-lg font-bold text-gray-900 mb-0.5 line-clamp-2">{book.title}</h2>
                  <p className="text-sm text-zinc-600 mb-4">by {book.author}</p>

                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-600">Owner</dt>
                      <dd className="font-medium text-zinc-900 truncate">{book.owner?.username || 'Unknown'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-600">Neighborhood</dt>
                      <dd className="font-medium text-zinc-900 truncate">
                        {book.owner?.neighborhood && book.owner.neighborhood !== 'Unknown'
                          ? book.owner.neighborhood
                          : 'Not set'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-600">Genre</dt>
                      <dd className="font-medium text-zinc-900">{book.genre}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-600">Condition</dt>
                      <dd className="font-medium text-zinc-900">{formatCondition(book.condition)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-600">Terms</dt>
                      <dd className="font-semibold text-zinc-900 tabular-nums">
                        {formatTransactionBadge(book.transaction_type, book.price)}
                      </dd>
                    </div>
                    {book.isbn && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-zinc-600">ISBN</dt>
                        <dd className="font-mono text-xs text-zinc-800">{book.isbn}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="p-4 bg-zinc-50 flex gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleApprove(book.book_id)}
                    className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-1.5 text-sm disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{isBusy ? 'Saving...' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setBookToReject(book)}
                    className="flex-1 bg-white hover:bg-red-50 text-red-700 border border-red-200 font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-1.5 text-sm disabled:opacity-50"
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
              This will permanently remove <strong className="text-zinc-900">{bookToReject.title}</strong> submitted by{' '}
              <strong className="text-zinc-900">{bookToReject.owner?.username || 'this user'}</strong>. This action cannot be undone.
            </p>
          )
        }
        confirmLabel="Reject & Delete"
        variant="danger"
        loading={Boolean(bookToReject && processingId === bookToReject.book_id)}
        onConfirm={confirmReject}
        onCancel={() => setBookToReject(null)}
      />
    </main>
  );
}
