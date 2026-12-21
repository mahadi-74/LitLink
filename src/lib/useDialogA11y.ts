import { useEffect, useRef, RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let openDialogCount = 0;
let savedBodyOverflow = '';

interface UseDialogA11yOptions {
  isOpen: boolean;
  onClose: () => void;
  disabled?: boolean;
  dialogRef: RefObject<HTMLElement>;
  initialFocusRef?: RefObject<HTMLElement>;
}

/**
 * Shared accessible dialog lifecycle hook:
 * - Reference-counted body scroll lock (safe for nested dialogs)
 * - Focus arrival and restoration on close
 * - Cyclic Tab focus trap inside the dialog
 * - Escape key dismissal (when not disabled)
 *
 * Depends strictly on `isOpen` (reads `onClose` and `disabled` via refs) so
 * parent re-renders never steal focus back to the initial element.
 */
export function useDialogA11y({
  isOpen,
  onClose,
  disabled = false,
  dialogRef,
  initialFocusRef,
}: UseDialogA11yOptions) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;

    openDialogCount += 1;
    if (openDialogCount === 1) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    const getFocusableElements = (): HTMLElement[] => {
      const container = dialogRef.current;
      if (!container) return [];
      return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
    };

    const focusTimer = window.setTimeout(() => {
      const preferred = initialFocusRef?.current;
      if (preferred && !preferred.hasAttribute('disabled')) {
        preferred.focus();
        return;
      }
      const focusables = getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        dialogRef.current?.focus();
      }
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      const container = dialogRef.current;
      if (!container) return;

      // Only handle key events for the topmost open dialog
      const openDialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      const topmost = openDialogs[openDialogs.length - 1];
      if (topmost && !topmost.contains(container) && topmost !== container) {
        return;
      }

      if (e.key === 'Escape') {
        if (!disabledRef.current) {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusableElements();
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !container.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown, true);
      openDialogCount = Math.max(0, openDialogCount - 1);
      if (openDialogCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);
}
