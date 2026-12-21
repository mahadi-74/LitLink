import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export default function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 6000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 sm:max-w-md animate-scale-in"
    >
      <div
        className={`flex items-start gap-3 p-3.5 rounded-xl shadow-overlay border ${
          isError
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-gray-900 border-gray-800 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="flex-1 text-sm leading-snug">
          <p className="font-medium">{toast.message}</p>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                onDismiss();
              }}
              className={`mt-2 text-xs font-bold underline underline-offset-4 ${
                isError ? 'text-red-800 hover:text-red-950' : 'text-blue-300 hover:text-white'
              }`}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={`p-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg transition-colors ${
            isError ? 'text-red-700 hover:bg-red-100' : 'text-gray-300 hover:text-white hover:bg-gray-800'
          }`}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
