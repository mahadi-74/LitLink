import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch, geocodeAddress, getMyRequests, updateRequestStatus } from '../lib/api';
import {
  formatBookStatus,
  formatRequestStatus,
  formatSafeDate,
  formatTransactionType,
} from '../lib/format';
import { useDialogA11y } from '../lib/useDialogA11y';
import PhotoGalleryModal from './PhotoGalleryModal';
import { X, CheckCircle2, AlertCircle, RotateCcw, MessageCircle, BookOpen } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  initialTab?: 'books' | 'exchanges';
  onClose: () => void;
  onSuccess: () => void;
  userProfile?: any;
  onMessageUser?: (firebaseUid: string, username: string) => void;
  onBooksChanged?: () => void;
}

export default function ProfileModal({
  isOpen,
  initialTab = 'books',
  onClose,
  onSuccess,
  userProfile,
  onMessageUser,
  onBooksChanged,
}: ProfileModalProps) {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);
  const [activeSection, setActiveSection] = useState<'books' | 'exchanges'>(initialTab);

  useEffect(() => {
    if (isOpen) setActiveSection(initialTab);
  }, [isOpen, initialTab]);

  const [requestsData, setRequestsData] = useState<{ incoming: any[]; outgoing: any[] }>({ incoming: [], outgoing: [] });
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [galleryBook, setGalleryBook] = useState<{ photos: string[]; title: string; subtitle?: string } | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const booksTabRef = useRef<HTMLButtonElement>(null);
  const exchangesTabRef = useRef<HTMLButtonElement>(null);
  const backdropMouseDownRef = useRef(false);

  useDialogA11y({
    isOpen,
    onClose,
    disabled: loading,
    dialogRef,
  });

  useEffect(() => {
    if (userProfile?.neighborhood && userProfile.neighborhood !== 'Unknown') {
      setAddress(userProfile.neighborhood);
    }
  }, [userProfile]);

  const fetchRequests = useCallback(async () => {
    setRequestsLoading(true);
    setRequestsError(null);
    try {
      const data = await getMyRequests();
      setRequestsData({
        incoming: Array.isArray(data?.incoming) ? data.incoming : [],
        outgoing: Array.isArray(data?.outgoing) ? data.outgoing : [],
      });
    } catch (err: any) {
      setRequestsError(err?.message || 'Could not load your exchanges.');
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setStatusMessage(null);
    fetchRequests();
  }, [isOpen, fetchRequests]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    try {
      const trimmed = address.trim();
      const coords = await geocodeAddress(trimmed);
      const payload: Record<string, any> = { neighborhood: trimmed };
      if (coords) {
        payload.latitude = coords.lat;
        payload.longitude = coords.lng;
      }

      await apiFetch('/api/users/sync', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      onSuccess();
      if (coords) {
        setStatusMessage({
          type: 'success',
          text: `Saved location "${trimmed}" with map coordinates for radius search.`,
        });
      } else {
        setStatusMessage({
          type: 'warning',
          text: `Saved "${trimmed}", but we couldn't locate exact coordinates. Try an area or city name (e.g. "Dhanmondi, Dhaka") for distance search.`,
        });
      }
    } catch (error: any) {
      setStatusMessage({
        type: 'error',
        text: error?.message || 'Failed to update profile location. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (requestId: string, status: 'APPROVED' | 'REJECTED' | 'RETURNED') => {
    setProcessingRequestId(requestId);
    setRequestsError(null);
    try {
      await updateRequestStatus(requestId, status);
      await fetchRequests();
      onSuccess();
      onBooksChanged?.();
    } catch (err: any) {
      setRequestsError(err?.message || 'Could not update request status.');
    } finally {
      setProcessingRequestId(null);
    }
  };

  const actionableIncomingCount = requestsData.incoming.filter(
    (r) => r.status === 'PENDING' || (r.status === 'APPROVED' && r.type === 'BORROW')
  ).length;

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = activeSection === 'books' ? 'exchanges' : 'books';
      setActiveSection(next);
      (next === 'books' ? booksTabRef : exchangesTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveSection('books');
      booksTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveSection('exchanges');
      exchangesTabRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/45 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget && !loading) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-white rounded-xl border border-gray-200 max-w-2xl w-full p-6 sm:p-8 shadow-overlay max-h-[90vh] overflow-y-auto animate-scale-in focus:outline-none"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 id="profile-modal-title" className="font-serif text-2xl font-bold text-gray-900 tracking-tight">
            My Profile &amp; Exchanges
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-6 pb-6 border-b border-gray-200 flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold shadow-resting flex-shrink-0">
            {userProfile?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-gray-900 truncate">{userProfile?.username || 'Community Member'}</h3>
            <p className="text-gray-600 text-sm">Member since {formatSafeDate(userProfile?.created_at)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mb-7">
          <label htmlFor="profile-location-input" className="block text-sm font-semibold text-gray-900 mb-1.5">
            Your Neighborhood (Area, City, or Post Code)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="profile-location-input"
              required
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-300 hover:border-gray-400 rounded-lg focus:bg-white focus:border-blue-600 transition-colors text-gray-900 placeholder:text-gray-500"
              placeholder="e.g. Dhanmondi, Dhaka"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg font-semibold text-sm text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 shadow-resting transition"
            >
              {loading ? 'Saving...' : 'Save Location'}
            </button>
          </div>
          <p className="text-xs text-gray-600 mt-1.5">
            Used to calculate proximity and help neighbors find books near them.
          </p>

          {statusMessage && (
            <div
              role="status"
              className={`mt-3 p-3 rounded-lg text-xs font-medium flex items-start gap-2 border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : statusMessage.type === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}
        </form>

        {/* Sub-navigation: My Books vs Exchanges */}
        <div
          className="flex gap-2 border-b border-gray-200 mb-5"
          role="tablist"
          aria-label="Profile sections"
          onKeyDown={handleTabKeyDown}
        >
          <button
            ref={booksTabRef}
            id="profile-tab-books"
            type="button"
            role="tab"
            aria-selected={activeSection === 'books'}
            aria-controls="profile-panel-books"
            tabIndex={activeSection === 'books' ? 0 : -1}
            onClick={() => setActiveSection('books')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeSection === 'books'
                ? 'border-blue-600 text-gray-900'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            My Books ({userProfile?.books?.length || 0})
          </button>
          <button
            ref={exchangesTabRef}
            id="profile-tab-exchanges"
            type="button"
            role="tab"
            aria-selected={activeSection === 'exchanges'}
            aria-controls="profile-panel-exchanges"
            tabIndex={activeSection === 'exchanges' ? 0 : -1}
            onClick={() => setActiveSection('exchanges')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors inline-flex items-center gap-2 ${
              activeSection === 'exchanges'
                ? 'border-blue-600 text-gray-900'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>Exchanges &amp; Requests</span>
            {actionableIncomingCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-blue-600 text-white tabular-nums">
                {actionableIncomingCount}
              </span>
            )}
          </button>
        </div>

        {activeSection === 'books' ? (
          <div id="profile-panel-books" role="tabpanel" aria-labelledby="profile-tab-books">
          {userProfile?.books && userProfile.books.length > 0 ? (
            <div className="divide-y divide-gray-200 border-b border-gray-200">
              {userProfile.books.map((book: any) => {
                const bookPhotos: string[] =
                  Array.isArray(book.cover_urls) && book.cover_urls.length > 0
                    ? book.cover_urls
                    : book.cover_url
                      ? [book.cover_url]
                      : [];
                return (
                <div
                  key={book.book_id}
                  className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 py-4 px-2 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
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
                        aria-label={`View ${bookPhotos.length} ${bookPhotos.length === 1 ? 'photo' : 'photos'} of ${book.title}`}
                        className="relative flex-shrink-0 rounded-lg overflow-hidden border border-gray-200 hover:border-blue-600 transition-colors cursor-zoom-in"
                      >
                        <img
                          src={bookPhotos[0]}
                          alt={book.title}
                          loading="lazy"
                          decoding="async"
                          className="w-12 h-14 object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-12 h-14 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center flex-shrink-0 text-blue-600">
                        <BookOpen className="w-5 h-5" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-bold text-gray-900 truncate">{book.title}</h4>
                      <p className="text-xs text-gray-600 mt-0.5 truncate">
                        {book.author} · {formatTransactionType(book.transaction_type)}
                        {book.price ? ` (৳${book.price})` : ''}
                        {bookPhotos.length > 1 ? ` · ${bookPhotos.length} photos` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {book.is_approved === false && (
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700">
                        Pending Approval
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                        book.status === 'AVAILABLE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {formatBookStatus(book.status)}
                    </span>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-600 py-4">You haven&apos;t listed any books yet.</p>
          )}
          </div>
        ) : (
          <div id="profile-panel-exchanges" role="tabpanel" aria-labelledby="profile-tab-exchanges" className="space-y-6">
            {requestsError && (
              <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3">
                <span>{requestsError}</span>
                <button
                  type="button"
                  onClick={fetchRequests}
                  className="text-xs font-bold underline underline-offset-2 flex-shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {requestsLoading ? (
              <div className="py-8 flex justify-center" role="status" aria-label="Loading exchanges">
                <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600" />
              </div>
            ) : (
              <>
                <div>
                  <h4 className="text-sm font-bold text-gray-900 mb-3">
                    Incoming Requests for Your Books ({requestsData.incoming.length})
                  </h4>
                  {requestsData.incoming.length === 0 ? (
                    <p className="text-sm text-gray-600">No incoming requests yet.</p>
                  ) : (
                    <div className="divide-y divide-gray-200 border-t border-b border-gray-200">
                      {requestsData.incoming.map((req) => (
                        <div key={req.request_id} className="py-4 px-2 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 text-sm">{req.book?.title || 'Book'}</p>
                              <p className="text-xs text-gray-600 mt-0.5">
                                Requested by <strong className="text-gray-900">{req.requester?.username || 'Neighbor'}</strong>
                                {req.requester?.neighborhood && req.requester.neighborhood !== 'Unknown'
                                  ? ` · ${req.requester.neighborhood}`
                                  : ''}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                                req.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : req.status === 'APPROVED'
                                    ? 'bg-blue-50 text-blue-700'
                                    : req.status === 'RETURNED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {formatRequestStatus(req.status)}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {req.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  disabled={processingRequestId === req.request_id}
                                  onClick={() => handleRequestAction(req.request_id, 'APPROVED')}
                                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-resting active:scale-[0.98] transition disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={processingRequestId === req.request_id}
                                  onClick={() => handleRequestAction(req.request_id, 'REJECTED')}
                                  className="px-3.5 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 text-xs font-semibold shadow-resting transition-colors disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {req.status === 'APPROVED' && req.type === 'BORROW' && (
                              <button
                                type="button"
                                disabled={processingRequestId === req.request_id}
                                onClick={() => handleRequestAction(req.request_id, 'RETURNED')}
                                className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-resting transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                Confirm Return
                              </button>
                            )}

                            {req.requester?.firebase_uid && onMessageUser && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onMessageUser(req.requester.firebase_uid, req.requester.username || 'Neighbor');
                                }}
                                className="px-3.5 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 text-xs font-semibold shadow-resting transition-colors inline-flex items-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                Message
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <h4 className="text-sm font-bold text-gray-900 mb-3">
                    My Outgoing Requests ({requestsData.outgoing.length})
                  </h4>
                  {requestsData.outgoing.length === 0 ? (
                    <p className="text-sm text-gray-600">You haven&apos;t requested any books yet.</p>
                  ) : (
                    <div className="divide-y divide-gray-200 border-t border-b border-gray-200">
                      {requestsData.outgoing.map((req) => (
                        <div key={req.request_id} className="py-4 px-2 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-sm">{req.book?.title || 'Book'}</p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              Owner: {req.book?.owner?.username || 'Community Member'}
                              {req.book?.owner?.neighborhood && req.book.owner.neighborhood !== 'Unknown'
                                ? ` · ${req.book.owner.neighborhood}`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                                req.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : req.status === 'APPROVED'
                                    ? 'bg-blue-50 text-blue-700'
                                    : req.status === 'RETURNED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {formatRequestStatus(req.status)}
                            </span>
                            {req.book?.owner?.firebase_uid && onMessageUser && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onMessageUser(req.book.owner.firebase_uid, req.book.owner.username || 'Book Owner');
                                }}
                                className="px-3.5 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 text-xs font-semibold shadow-resting transition-colors"
                              >
                                Message
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {galleryBook && (
        <PhotoGalleryModal
          isOpen={Boolean(galleryBook)}
          photos={galleryBook.photos}
          title={galleryBook.title}
          subtitle={galleryBook.subtitle}
          onClose={() => setGalleryBook(null)}
        />
      )}
    </div>
  );
}
