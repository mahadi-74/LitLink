export const BOOK_GENRES = [
  'Fiction',
  'Non-Fiction',
  'Academic / Textbooks',
  'Science Fiction',
  'Fantasy',
  'Mystery & Thriller',
  'Biography & Memoir',
  'History',
  'Self-Help',
  'Romance',
  'Other',
] as const;

export function formatTransactionType(type?: string): string {
  switch (type) {
    case 'FREE_LEND':
      return 'Free Borrow';
    case 'PAID_LEND':
      return 'Paid Borrow';
    case 'SELL':
      return 'For Sale';
    case 'GIVE':
      return 'Free Gift';
    default:
      return type || 'Free Borrow';
  }
}

export function formatTransactionBadge(type?: string, price?: number | null): string {
  if (type === 'PAID_LEND') return `$${price ?? 0} to borrow`;
  if (type === 'SELL') return `$${price ?? 0} to buy`;
  if (type === 'GIVE') return 'Free Gift';
  return 'Free Borrow';
}

export function formatRequestVerb(type?: string): string {
  if (type === 'SELL') return 'Buy';
  if (type === 'GIVE') return 'Claim';
  return 'Borrow';
}

export function formatCondition(condition?: string): string {
  switch (condition) {
    case 'NEW':
      return 'New';
    case 'GOOD':
      return 'Good';
    case 'FAIR':
      return 'Fair';
    case 'POOR':
      return 'Well-worn';
    default:
      return condition || 'Good';
  }
}

export function formatBookStatus(status?: string): string {
  switch (status) {
    case 'AVAILABLE':
      return 'Available';
    case 'REQUESTED':
      return 'Requested';
    case 'BORROWED':
      return 'Borrowed';
    case 'SOLD':
      return 'Sold';
    case 'GIVEN':
      return 'Given';
    default:
      return status || 'Available';
  }
}

export function formatRequestStatus(status?: string): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'APPROVED':
      return 'Approved';
    case 'REJECTED':
      return 'Rejected';
    case 'RETURNED':
      return 'Returned';
    default:
      return status || 'Pending';
  }
}

export function formatSafeDate(value?: string | number | Date | null): string {
  if (!value) return 'Recently joined';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Recently joined';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatCalendarDate(value?: string | Date | null): string {
  if (!value) return '—';
  const str = typeof value === 'string' ? value : value.toISOString();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const localDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return localDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      if (typeof err?.message === 'string' && !err.message.startsWith('Firebase:')) {
        return err.message;
      }
      return 'Authentication failed. Please try again.';
  }
}
