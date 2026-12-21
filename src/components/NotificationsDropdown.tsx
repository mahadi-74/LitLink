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
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchNotifications();
      }
    }, 30000);
    const onVisibilityChange = () => {
      if (!document.hidden) {
        fetchNotifications();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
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
        return <MessageCircle className="h-5 w-5 text-blue-600" aria-hidden="true" />;
      case 'BOOK_REQUEST':
      case 'REQUEST_APPROVED':
      case 'REQUEST_REJECTED':
      case 'BOOK_RECEIVED':
      case 'RETURN_REMINDER':
      case 'RETURNED':
        return <BookOpen className="h-5 w-5 text-blue-600" aria-hidden="true" />;
      default:
        return <Bell className="h-5 w-5 text-gray-600" aria-hidden="true" />;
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
        className="relative p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold leading-none text-white bg-blue-600 rounded-full tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 sm:max-w-sm bg-white rounded-xl shadow-overlay overflow-hidden z-50 border border-gray-200">
          <div className="flex justify-between items-center px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
            <div className="flex items-center gap-3">
              {onOpenExchanges && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenExchanges();
                  }}
                  className="text-xs text-gray-700 hover:text-gray-900 font-semibold underline underline-offset-2"
                >
                  Exchanges
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleMarkRead('all')}
                  className="text-xs text-blue-700 hover:text-blue-900 font-semibold"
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
              <div className="p-6 text-center text-gray-600 text-sm">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-200/80">
                {notifications.map((notification) => {
                  const resolved = resolvedIds[notification.id];
                  const isBookRequest = notification.type === 'BOOK_REQUEST';
                  return (
                    <div
                      key={notification.id}
                      className={`p-4 flex gap-3 hover:bg-gray-50 transition-colors ${!notification.is_read ? 'bg-blue-50/40' : ''}`}
                    >
                      <div className="flex-shrink-0 mt-0.5">{getIcon(notification.type)}</div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!notification.is_read ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-600 mt-1 leading-snug">{notification.message}</p>

                        {isBookRequest && !resolved && notification.reference_id && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button
                              type="button"
                              disabled={actionLoading === notification.id}
                              onClick={(e) => handleRequestAction(notification, 'APPROVED', e)}
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 px-3 rounded-lg shadow-resting active:scale-[0.98] transition disabled:opacity-50"
                            >
                              {actionLoading === notification.id ? 'Saving...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading === notification.id}
                              onClick={(e) => handleRequestAction(notification, 'REJECTED', e)}
                              className="bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 text-xs font-semibold py-2 px-3 rounded-lg shadow-resting transition-colors disabled:opacity-50"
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

                        <p className="text-xs text-gray-600 mt-2">
                          {new Date(notification.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0">
                        {!notification.is_read && !isBookRequest && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkRead(notification.id, e)}
                            className="p-2 rounded-lg text-gray-600 hover:text-blue-700 hover:bg-gray-100 transition-colors"
                            aria-label="Mark notification as read"
                            title="Mark as read"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(notification.id, e)}
                          className="p-2 rounded-lg text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors"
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
