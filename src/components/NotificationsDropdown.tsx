import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, Trash2, BookOpen, MessageCircle, AlertCircle } from 'lucide-react';
import { getNotifications, markNotificationRead, deleteNotification, updateRequestStatus } from '../lib/api';

interface NotificationsDropdownProps {
  onOpenExchanges?: () => void;
  onRequestUpdated?: () => void;
}

export function NotificationsDropdown({ onOpenExchanges, onRequestUpdated }: NotificationsDropdownProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [resolvedIds, setResolvedIds] = useState<Record<string, 'APPROVED' | 'REJECTED'>>({});
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      setError(null);
      const data = await getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((n: any) => !n.is_read).length);
    } catch (err: any) {
      setError(err?.message || 'Could not load notifications.');
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleMarkRead = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      setError(null);
      await markNotificationRead(id);
      fetchNotifications();
    } catch (err: any) {
      setError(err?.message || 'Could not update notification.');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setError(null);
      await deleteNotification(id);
      fetchNotifications();
    } catch (err: any) {
      setError(err?.message || 'Could not delete notification.');
    }
  };

  const handleRequestAction = async (notification: any, status: 'APPROVED' | 'REJECTED', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!notification.reference_id) return;
    setActionLoading(notification.id);
    setError(null);
    try {
      await updateRequestStatus(notification.reference_id, status);
      setResolvedIds((prev) => ({ ...prev, [notification.id]: status }));
      await markNotificationRead(notification.id);
      await fetchNotifications();
      onRequestUpdated?.();
    } catch (err: any) {
      setError(err?.message || 'Could not process this request. Try managing it in My Profile → Exchanges.');
    } finally {
      setActionLoading(null);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'MESSAGE':
        return <MessageCircle className="h-5 w-5 text-indigo-600" aria-hidden="true" />;
      case 'BOOK_REQUEST':
      case 'REQUEST_APPROVED':
      case 'REQUEST_REJECTED':
      case 'BOOK_RECEIVED':
      case 'RETURN_REMINDER':
      case 'RETURNED':
        return <BookOpen className="h-5 w-5 text-indigo-600" aria-hidden="true" />;
      default:
        return <Bell className="h-5 w-5 text-zinc-600" aria-hidden="true" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="relative p-2 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold leading-none text-white bg-indigo-600 rounded-full tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-white rounded-2xl shadow-overlay overflow-hidden z-50 border border-zinc-200">
          <div className="flex justify-between items-center px-4 py-3 bg-zinc-50 border-b border-zinc-100">
            <h3 className="font-bold text-zinc-900 text-sm">Notifications</h3>
            <div className="flex items-center gap-3">
              {onOpenExchanges && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenExchanges();
                  }}
                  className="text-xs text-zinc-700 hover:text-zinc-900 font-semibold underline underline-offset-2"
                >
                  Exchanges
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleMarkRead('all')}
                  className="text-xs text-indigo-700 hover:text-indigo-900 font-semibold"
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="px-4 py-2.5 bg-red-50 border-b border-red-100 text-xs text-red-800 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                {error}
              </span>
              <button type="button" onClick={fetchNotifications} className="font-bold underline flex-shrink-0">
                Retry
              </button>
            </div>
          )}

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 && !error ? (
              <div className="p-6 text-center text-zinc-600 text-sm">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {notifications.map((notification) => {
                  const resolved = resolvedIds[notification.id];
                  const isBookRequest = notification.type === 'BOOK_REQUEST';
                  return (
                    <div
                      key={notification.id}
                      className={`p-4 flex gap-3 hover:bg-zinc-50 transition-colors ${!notification.is_read ? 'bg-indigo-50/40' : ''}`}
                    >
                      <div className="flex-shrink-0 mt-0.5">{getIcon(notification.type)}</div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!notification.is_read ? 'font-bold text-zinc-900' : 'font-semibold text-zinc-800'}`}>
                          {notification.title}
                        </p>
                        <p className="text-sm text-zinc-600 mt-1 leading-snug">{notification.message}</p>

                        {isBookRequest && !resolved && notification.reference_id && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button
                              type="button"
                              disabled={actionLoading === notification.id}
                              onClick={(e) => handleRequestAction(notification, 'APPROVED', e)}
                              className="bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {actionLoading === notification.id ? 'Saving...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading === notification.id}
                              onClick={(e) => handleRequestAction(notification, 'REJECTED', e)}
                              className="bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200 text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}

                        {resolved && (
                          <p className="text-xs font-semibold text-emerald-700 mt-2">
                            {resolved === 'APPROVED' ? 'Approved — manage returns in My Profile → Exchanges.' : 'Request rejected.'}
                          </p>
                        )}

                        <p className="text-xs text-zinc-600 mt-2">
                          {new Date(notification.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0">
                        {!notification.is_read && !isBookRequest && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkRead(notification.id, e)}
                            className="p-2 rounded-lg text-zinc-600 hover:text-indigo-700 hover:bg-zinc-100 transition-colors"
                            aria-label="Mark notification as read"
                            title="Mark as read"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(notification.id, e)}
                          className="p-2 rounded-lg text-zinc-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="Delete notification"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
