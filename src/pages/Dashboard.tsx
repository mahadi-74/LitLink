import { lazy, Suspense, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { auth } from '../lib/firebase';
import { apiFetch } from '../lib/api';
import { formatCondition, formatRequestVerb, formatTransactionBadge } from '../lib/format';
import BookCard, { BookItem } from '../components/BookCard';
import ConfirmDialog from '../components/ConfirmDialog';
import PhotoGalleryModal from '../components/PhotoGalleryModal';
import Toast, { ToastMessage } from '../components/Toast';
import { NotificationsDropdown } from '../components/NotificationsDropdown';
import { Footer } from '../components/Footer';

const AddBookModal = lazy(() => import('../components/AddBookModal'));
const ProfileModal = lazy(() => import('../components/ProfileModal'));
const Messages = lazy(() => import('./Messages'));
const ReadingJourney = lazy(() => import('./ReadingJourney'));
const SearchBooks = lazy(() => import('./SearchBooks'));
const AdminPanel = lazy(() => import('./AdminPanel'));
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Leaf,
  Menu,
  MessageCircle,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Users,
  Wallet,
  X,
} from 'lucide-react';

interface DashboardProps {
  user?: any;
  onLoginClick?: () => void;
}

type TabId = 'home' | 'search' | 'messages' | 'journey' | 'admin';
type ModeFilter = '' | 'FREE_LEND' | 'PAID_LEND' | 'SELL' | 'GIVE';

function getTabFromHash(isAuthed: boolean): TabId {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'search') return 'search';
  if (isAuthed && (hash === 'messages' || hash === 'journey' || hash === 'admin')) {
    return hash;
  }
  return 'home';
}

export default function Dashboard({ user, onLoginClick }: DashboardProps) {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<'books' | 'exchanges'>('books');
  const [userProfile, setUserProfile] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState<TabId>(() => getTabFromHash(Boolean(user)));
  const [activeChatUser, setActiveChatUser] = useState<{ uid: string; username: string } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isFeaturedUserPaused, setIsFeaturedUserPaused] = useState(false);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [isBannerPaused, setIsBannerPaused] = useState(false);
  const [isBannerUserPaused, setIsBannerUserPaused] = useState(false);
  const [featuredGalleryOpen, setFeaturedGalleryOpen] = useState(false);
  const bannerTouchStartX = useRef<number | null>(null);

  // Live inline discovery filters on the Home page
  const [homeQuery, setHomeQuery] = useState('');
  const [homeMode, setHomeMode] = useState<ModeFilter>('');

  // Exchange confirmation & feedback state
  const [pendingRequestBook, setPendingRequestBook] = useState<BookItem | null>(null);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const navigateTab = useCallback((tab: TabId) => {
    setCurrentTab(tab);
    setIsMobileMenuOpen(false);
    if (window.location.hash !== `#${tab}`) {
      window.history.replaceState(null, '', `#${tab}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentTab(getTabFromHash(Boolean(user)));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [user]);

  const fetchBooks = useCallback(async () => {
    try {
      setBooksError(null);
      const data = await apiFetch('/api/books');
      setBooks(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Failed to fetch books:', error);
      setBooksError(error?.message || 'Could not load available books right now.');
    }
  }, []);

  const syncUserProfile = useCallback(async () => {
    if (!user) {
      setUserProfile(null);
      return;
    }
    try {
      const profile = await apiFetch('/api/users/sync', {
        method: 'POST',
        body: JSON.stringify({
          username: user.displayName || user.email?.split('@')[0],
          neighborhood: 'Unknown',
        }),
      });
      setUserProfile(profile);
    } catch (error) {
      console.error('Failed to sync profile:', error);
    }
  }, [user]);

  const handleMessageOwner = useCallback(
    (firebaseUid: string, username: string) => {
      if (!user) {
        onLoginClick?.();
        return;
      }
      setActiveChatUser({ uid: firebaseUid, username });
      navigateTab('messages');
    },
    [user, onLoginClick, navigateTab]
  );

  const initiateBookRequest = (book: BookItem) => {
    if (!user) {
      onLoginClick?.();
      return;
    }
    setPendingRequestBook(book);
  };

  const confirmBookRequest = async () => {
    if (!pendingRequestBook) return;
    const targetBook = pendingRequestBook;
    try {
      setRequestingId(targetBook.book_id);
      await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({ book_id: targetBook.book_id }),
      });
      setPendingRequestBook(null);
      await fetchBooks();
      setToast({
        type: 'success',
        message: `Request sent for "${targetBook.title}". The owner will review it shortly.`,
        actionLabel: targetBook.owner?.firebase_uid ? 'Message owner' : undefined,
        onAction: targetBook.owner?.firebase_uid
          ? () => handleMessageOwner(targetBook.owner!.firebase_uid!, targetBook.owner!.username || 'Book Owner')
          : undefined,
      });
    } catch (error: any) {
      setPendingRequestBook(null);
      setToast({
        type: 'error',
        message: error?.message || 'Failed to send request. Please try again.',
      });
    } finally {
      setRequestingId(null);
    }
  };

  useEffect(() => {
    const syncAndFetch = async () => {
      setLoading(true);
      await Promise.all([syncUserProfile(), fetchBooks()]);
      setLoading(false);
    };
    syncAndFetch();
  }, [syncUserProfile, fetchBooks]);

  const anyModalOpen =
    isAddModalOpen || isProfileModalOpen || Boolean(pendingRequestBook) || featuredGalleryOpen;

  // Auto-advance curated featured spotlight (pauses on hover/focus, manual pause, open modal, & prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (
      prefersReduced ||
      isCarouselPaused ||
      isFeaturedUserPaused ||
      anyModalOpen ||
      currentTab !== 'home' ||
      loading ||
      books.length <= 1
    ) {
      return;
    }
    const numFeatured = Math.min(6, books.length);
    const intervalId = setInterval(() => {
      setActiveFeaturedIndex((prev) => (prev + 1) % numFeatured);
    }, 6500);
    return () => clearInterval(intervalId);
  }, [currentTab, loading, books.length, isCarouselPaused, isFeaturedUserPaused, anyModalOpen]);

  // Auto-advance hero editorial banners (pauses on hover/focus, manual pause, open modal, & prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (
      prefersReduced ||
      isBannerPaused ||
      isBannerUserPaused ||
      anyModalOpen ||
      currentTab !== 'home'
    ) {
      return;
    }
    const intervalId = setInterval(() => {
      setActiveBannerIndex((prev) => (prev + 1) % 3);
    }, 7000);
    return () => clearInterval(intervalId);
  }, [currentTab, isBannerPaused, isBannerUserPaused, anyModalOpen]);

  const handleSignOut = () => {
    auth.signOut();
    if (currentTab === 'messages' || currentTab === 'journey' || currentTab === 'admin') {
      navigateTab('home');
    }
  };

  const handleAddBookClick = () => {
    if (!user) {
      onLoginClick?.();
      return;
    }
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = useCallback(() => setIsAddModalOpen(false), []);
  const handleCloseProfileModal = useCallback(() => setIsProfileModalOpen(false), []);
  const handleCancelRequest = useCallback(() => setPendingRequestBook(null), []);
  const handleDismissToast = useCallback(() => setToast(null), []);

  const scrollToSection = (sectionId: string) => {
    setCurrentTab('home');
    setIsMobileMenuOpen(false);
    if (window.location.hash !== '#home') {
      window.history.replaceState(null, '', '#home');
    }
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const stepFeatured = (direction: 'left' | 'right') => {
    const numFeatured = Math.min(6, books.length);
    if (numFeatured === 0) return;
    setActiveFeaturedIndex((prev) =>
      direction === 'left' ? (prev - 1 + numFeatured) % numFeatured : (prev + 1) % numFeatured
    );
  };

  // Live client-side filter for instant first-viewport discovery
  const filteredBooks = useMemo(() => {
    const q = homeQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (homeMode && book.transaction_type !== homeMode) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.genre.toLowerCase().includes(q) ||
        (book.owner?.neighborhood || '').toLowerCase().includes(q) ||
        (book.owner?.username || '').toLowerCase().includes(q)
      );
    });
  }, [books, homeQuery, homeMode]);

  const hasHomeFilters = Boolean(homeQuery.trim() || homeMode);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    document.getElementById('discover-books')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const modePills: { value: ModeFilter; label: string }[] = [
    { value: '', label: 'All Books' },
    { value: 'FREE_LEND', label: 'Free Lend' },
    { value: 'PAID_LEND', label: 'Paid Lend' },
    { value: 'SELL', label: 'For Sale' },
    { value: 'GIVE', label: 'Giveaway' },
  ];

  const heroBanners = [
    {
      id: 'shared-library',
      title: 'Turn Your Network Into a Shared Library',
      description:
        'Books are meant to be shared, not stored. Knowledge grows when it moves. Browse admin-approved neighborhood copies and exchange locally in person.',
      image: '/banners/hero-shared-library.webp',
      imageAlt: 'Sunlit community reading room table stacked with clothbound books',
      primaryLabel: 'Explore Nearby Books',
      onPrimary: () =>
        document.getElementById('discover-books')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      secondaryLabel: 'List a Book',
      onSecondary: handleAddBookClick,
    },
    {
      id: 'share-shelf',
      title: 'Give Finished Books a Second Life Nearby',
      description:
        'Share copies sitting idle on your shelf—lend for free, lend for a small fee, sell locally, or gift directly to neighbors with zero shipping waste.',
      image: '/banners/hero-share-shelf.webp',
      imageAlt: 'Two neighbors exchanging a blue clothbound book across an oak table',
      primaryLabel: 'List a Book',
      onPrimary: handleAddBookClick,
      secondaryLabel: 'How It Works',
      onSecondary: () => scrollToSection('how-it-works'),
    },
    {
      id: 'reading-journey',
      title: 'Build Your Personal Reading Journey',
      description:
        'Set book goals by target date, track every completed read in one calm space, and keep physical books circulating across your community.',
      image: '/banners/hero-reading-journey.webp',
      imageAlt: 'Sunlit reading desk with an open hardcover book, cobalt bookmark, and stacked books',
      primaryLabel: user ? 'Open Reading Journey' : 'Start Your Journey',
      onPrimary: () => {
        if (user) navigateTab('journey');
        else onLoginClick?.();
      },
      secondaryLabel: 'Browse Free Lends',
      onSecondary: () => {
        setHomeMode('FREE_LEND');
        document.getElementById('discover-books')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
  ];

  const activeBanner = heroBanners[activeBannerIndex] || heroBanners[0];

  const stepHeroBanner = (direction: 'left' | 'right') => {
    setActiveBannerIndex((prev) =>
      direction === 'left'
        ? (prev - 1 + heroBanners.length) % heroBanners.length
        : (prev + 1) % heroBanners.length
    );
  };

  const howItWorksSteps = [
    {
      title: 'Discover Nearby Books',
      desc: 'Browse admin-approved community listings by title, genre, sharing mode, or distance.',
      Icon: Search,
    },
    {
      title: 'Send a Request',
      desc: 'Request to borrow, buy, or claim an available copy with clear upfront terms.',
      Icon: Send,
    },
    {
      title: 'Chat with the Owner',
      desc: 'Use real-time 1-to-1 messaging to agree on a convenient local meeting spot and time.',
      Icon: MessageSquare,
    },
    {
      title: 'Owner Approves',
      desc: 'The book owner reviews and accepts your request right from their Exchanges panel.',
      Icon: CheckCircle2,
    },
    {
      title: 'Meet & Exchange',
      desc: 'Hand off the physical book offline in person and settle any lending or sale fee directly.',
      Icon: Handshake,
    },
    {
      title: 'Return & Relist',
      desc: 'Return borrowed books on time so the owner can confirm return and circulate the copy again.',
      Icon: RotateCcw,
    },
  ];

  const featuredBooks = useMemo(() => {
    return [...books]
      .sort((a, b) => Number(Boolean(b.cover_url)) - Number(Boolean(a.cover_url)))
      .slice(0, Math.min(6, books.length));
  }, [books]);
  const safeFeaturedIdx = featuredBooks.length > 0 ? activeFeaturedIndex % featuredBooks.length : 0;
  const activeFeaturedBook = featuredBooks[safeFeaturedIdx] || null;
  const featuredPhotos: string[] = activeFeaturedBook
    ? Array.isArray(activeFeaturedBook.cover_urls) && activeFeaturedBook.cover_urls.length > 0
      ? activeFeaturedBook.cover_urls
      : activeFeaturedBook.cover_url
        ? [activeFeaturedBook.cover_url]
        : []
    : [];
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});
  const [loadedCoverIds, setLoadedCoverIds] = useState<Record<string, boolean>>({});

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 flex flex-col">
      {/* Sticky Single-Row Library Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-resting">
        <div className="max-w-6xl mx-auto h-[68px] flex justify-between items-center px-4 sm:px-6 gap-4">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigateTab('home');
            }}
            aria-current={currentTab === 'home' ? 'page' : undefined}
            aria-label="LitLink Home"
            className="flex items-center gap-2.5 text-left rounded-lg flex-shrink-0 group cursor-pointer"
          >
            <div className="bg-blue-600 text-white p-1.5 rounded-lg shadow-resting group-hover:bg-blue-700 transition-colors">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900 group-hover:text-blue-700 transition-colors">
              LitLink
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 lg:gap-7 h-full" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => navigateTab('search')}
              aria-current={currentTab === 'search' ? 'page' : undefined}
              className={`h-full inline-flex items-center text-sm transition-colors border-b-2 ${
                currentTab === 'search'
                  ? 'border-blue-600 text-gray-900 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900 font-medium'
              }`}
            >
              Search &amp; Discover
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => navigateTab('messages')}
                  aria-current={currentTab === 'messages' ? 'page' : undefined}
                  className={`h-full inline-flex items-center text-sm transition-colors border-b-2 ${
                    currentTab === 'messages'
                      ? 'border-blue-600 text-gray-900 font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900 font-medium'
                  }`}
                >
                  Messages
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('journey')}
                  aria-current={currentTab === 'journey' ? 'page' : undefined}
                  className={`h-full inline-flex items-center text-sm transition-colors border-b-2 ${
                    currentTab === 'journey'
                      ? 'border-blue-600 text-gray-900 font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900 font-medium'
                  }`}
                >
                  Reading Journey
                </button>
                {userProfile?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => navigateTab('admin')}
                    aria-current={currentTab === 'admin' ? 'page' : undefined}
                    className={`h-full inline-flex items-center text-sm transition-colors border-b-2 ${
                      currentTab === 'admin'
                        ? 'border-blue-600 text-blue-700 font-semibold'
                        : 'border-transparent text-blue-600 hover:text-blue-700 font-medium'
                    }`}
                  >
                    Admin
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="h-full inline-flex items-center text-sm text-gray-600 hover:text-gray-900 font-medium border-b-2 border-transparent transition-colors"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-us')}
              className="h-full inline-flex items-center text-sm text-gray-600 hover:text-gray-900 font-medium border-b-2 border-transparent transition-colors"
            >
              About Us
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleAddBookClick}
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  List a Book
                </button>
                <NotificationsDropdown
                  onRequestUpdated={() => {
                    fetchBooks();
                    syncUserProfile();
                  }}
                  onOpenExchanges={() => {
                    setProfileInitialTab('exchanges');
                    setIsProfileModalOpen(true);
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setProfileInitialTab('books');
                    setIsProfileModalOpen(true);
                  }}
                  aria-label="Open my profile and exchanges"
                  className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 rounded-lg transition-colors border border-gray-200"
                >
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {(userProfile?.username || user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden lg:inline text-sm font-semibold text-gray-900 max-w-[110px] truncate">
                    {userProfile?.username || user.displayName || user.email?.split('@')[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden md:inline-flex text-sm text-gray-700 font-semibold transition hover:bg-gray-100 px-3.5 py-2 rounded-lg border border-gray-300"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleAddBookClick}
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900 hover:bg-gray-100 px-3.5 py-2 rounded-lg transition-colors"
                >
                  List a Book
                </button>
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="bg-blue-600 text-white text-sm font-semibold py-2 px-4 sm:px-5 rounded-lg shadow-resting hover:bg-blue-700 active:scale-[0.98] transition"
                >
                  Sign In
                </button>
              </>
            )}

            <button
              type="button"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden p-2 rounded-lg text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 shadow-overlay py-4 px-5 flex flex-col gap-2.5 z-50"
          >
            <button
              type="button"
              onClick={() => navigateTab('search')}
              className={`text-base font-semibold text-left py-1.5 ${
                currentTab === 'search' ? 'text-blue-700' : 'text-gray-700'
              }`}
            >
              Search &amp; Discover
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-base font-semibold text-left py-1.5 text-gray-700"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-us')}
              className="text-base font-semibold text-left py-1.5 text-gray-700"
            >
              About Us
            </button>

            {user ? (
              <div className="pt-2.5 mt-1 border-t border-gray-200 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleAddBookClick();
                  }}
                  className="text-base font-semibold text-left py-1.5 text-blue-700"
                >
                  + List a Book
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('messages')}
                  className={`text-base font-semibold text-left py-1.5 ${
                    currentTab === 'messages' ? 'text-blue-700' : 'text-gray-700'
                  }`}
                >
                  Messages
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('journey')}
                  className={`text-base font-semibold text-left py-1.5 ${
                    currentTab === 'journey' ? 'text-blue-700' : 'text-gray-700'
                  }`}
                >
                  Reading Journey
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileInitialTab('exchanges');
                    setIsProfileModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-base font-semibold text-left py-1.5 text-gray-700"
                >
                  My Profile &amp; Exchanges
                </button>
                {userProfile?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => navigateTab('admin')}
                    className={`text-base font-semibold text-left py-1.5 ${
                      currentTab === 'admin' ? 'text-blue-700 font-bold' : 'text-blue-600'
                    }`}
                  >
                    Admin Panel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleSignOut();
                    setIsMobileMenuOpen(false);
                  }}
                  className="mt-1 bg-gray-100 text-gray-900 font-semibold py-2.5 rounded-lg text-center border border-gray-200"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="pt-2.5 mt-1 border-t border-gray-200 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleAddBookClick();
                  }}
                  className="bg-gray-100 text-gray-900 font-semibold py-2.5 rounded-lg text-center border border-gray-200"
                >
                  List a Book
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onLoginClick?.();
                  }}
                  className="bg-blue-600 text-white font-semibold py-2.5 rounded-lg text-center"
                >
                  Sign In
                </button>
              </div>
            )}
          </nav>
        )}
      </header>

      {currentTab === 'home' ? (
        <main className="flex-1">
          {/* Opening Editorial Hero Banner Carousel + Integrated Live Search Dock */}
          <section className="bg-gray-50 border-b border-gray-200 pt-5 pb-6 sm:pt-6 sm:pb-7 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
              {/* Rotating Editorial Banner Carousel */}
              <div
                role="region"
                aria-roledescription="carousel"
                aria-label="LitLink highlights"
                className="relative rounded-xl overflow-hidden bg-gray-900 border border-gray-200 shadow-lift min-h-[268px] sm:min-h-[304px] lg:min-h-[316px] flex flex-col justify-between touch-pan-y"
                onMouseEnter={() => setIsBannerPaused(true)}
                onMouseLeave={() => setIsBannerPaused(false)}
                onFocusCapture={() => setIsBannerPaused(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsBannerPaused(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    stepHeroBanner('left');
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    stepHeroBanner('right');
                  }
                }}
                onTouchStart={(e) => {
                  bannerTouchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchCancel={() => {
                  bannerTouchStartX.current = null;
                }}
                onTouchEnd={(e) => {
                  if (bannerTouchStartX.current === null) return;
                  const delta = (e.changedTouches[0]?.clientX ?? bannerTouchStartX.current) - bannerTouchStartX.current;
                  bannerTouchStartX.current = null;
                  if (Math.abs(delta) > 40) {
                    stepHeroBanner(delta > 0 ? 'left' : 'right');
                  }
                }}
              >
                {/* Pre-mounted crossfading editorial photography layers */}
                {heroBanners.map((banner, idx) => (
                  <img
                    key={banner.id}
                    src={banner.image}
                    alt={banner.imageAlt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    {...({ fetchpriority: idx === 0 ? 'high' : 'low' } as Record<string, string>)}
                    aria-hidden={idx !== activeBannerIndex}
                    className={`absolute inset-0 w-full h-full object-cover object-right transition-opacity duration-500 ${
                      idx === activeBannerIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  />
                ))}

                {/* High-contrast scrim: full-width readability on mobile, left-to-right fade on desktop so sunlit books shine */}
                <div
                  className="absolute inset-0 bg-gray-950/75 sm:bg-transparent sm:bg-gradient-to-r sm:from-gray-950/92 sm:via-gray-950/62 sm:to-transparent"
                  aria-hidden="true"
                />

                {/* Active Banner Content */}
                <div
                  id="hero-banner-panel"
                  role="tabpanel"
                  aria-labelledby={`hero-tab-${activeBanner.id}`}
                  className="relative z-10 p-6 sm:p-9 lg:px-11 lg:pt-10 lg:pb-5 max-w-2xl"
                >
                  <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-[1.15]">
                    {activeBanner.title}
                  </h1>
                  <p className="text-sm sm:text-base text-gray-100 mt-3 leading-relaxed max-w-xl [text-wrap:pretty]">
                    {activeBanner.description}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={activeBanner.onPrimary}
                      className="bg-blue-600 text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-blue-500 active:scale-[0.98] transition shadow-resting"
                    >
                      {activeBanner.primaryLabel}
                    </button>
                    <button
                      type="button"
                      onClick={activeBanner.onSecondary}
                      className="bg-gray-950/50 sm:bg-white/15 text-white border border-white/35 backdrop-blur-sm font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-white/25 active:scale-[0.98] transition"
                    >
                      {activeBanner.secondaryLabel}
                    </button>
                  </div>
                </div>

                {/* Bottom Carousel Indicator & Prev/Next Bar */}
                <div className="relative z-10 px-6 sm:px-9 lg:px-11 pb-4 pt-2 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-0.5" role="tablist" aria-label="Choose a hero banner">
                    {heroBanners.map((banner, idx) => {
                      const isCurrent = idx === activeBannerIndex;
                      return (
                        <button
                          key={`hero-dot-${banner.id}`}
                          id={`hero-tab-${banner.id}`}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-controls="hero-banner-panel"
                          aria-label={`Slide ${idx + 1}: ${banner.title}`}
                          onClick={() => setActiveBannerIndex(idx)}
                          className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-full"
                        >
                          <span
                            aria-hidden="true"
                            className={`h-2 rounded-full transition-all duration-300 ${
                              isCurrent ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white bg-gray-950/55 border border-white/15 backdrop-blur-sm px-2.5 py-1 rounded-lg tabular-nums">
                      {activeBannerIndex + 1} / {heroBanners.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsBannerUserPaused((prev) => !prev)}
                      aria-pressed={isBannerUserPaused}
                      aria-label={
                        isBannerUserPaused
                          ? 'Play hero banner rotation'
                          : 'Pause hero banner rotation'
                      }
                      className="p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
                    >
                      {isBannerUserPaused ? (
                        <Play className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Pause className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => stepHeroBanner('left')}
                      aria-label="Previous hero banner"
                      className="p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepHeroBanner('right')}
                      aria-label="Next hero banner"
                      className="p-2 rounded-lg bg-gray-950/55 hover:bg-gray-950/80 text-white border border-white/20 backdrop-blur-sm transition"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Integrated Live Search & Sharing-Mode Filter Dock (single flat surface, no nested bordered box) */}
              <div className="mt-4 bg-white border border-gray-200 rounded-xl p-2.5 sm:p-3 shadow-resting flex flex-col lg:flex-row lg:items-center gap-3">
                <form
                  onSubmit={handleHeroSearchSubmit}
                  className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:pr-3 lg:border-r lg:border-gray-200"
                  role="search"
                  aria-label="Search community books"
                >
                  <label htmlFor="home-quick-search" className="sr-only">
                    Search books by title, author, genre, or neighborhood
                  </label>
                  <div className="flex-1 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-gray-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-600/20 transition">
                    <Search className="w-4 h-4 text-gray-500 flex-shrink-0" aria-hidden="true" />
                    <input
                      id="home-quick-search"
                      type="text"
                      value={homeQuery}
                      onChange={(e) => setHomeQuery(e.target.value)}
                      placeholder="Search by title, author, genre, or neighborhood..."
                      className="w-full py-1.5 bg-transparent text-sm sm:text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                    {homeQuery && (
                      <button
                        type="button"
                        onClick={() => setHomeQuery('')}
                        aria-label="Clear search query"
                        className="p-1.5 text-gray-500 hover:text-gray-900 rounded"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="bg-blue-600 text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition shadow-resting flex-shrink-0"
                  >
                    Search Books
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5 lg:flex-shrink-0">
                  {modePills.map((pill) => {
                    const isSelected = homeMode === pill.value;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={() => setHomeMode(pill.value)}
                        aria-pressed={isSelected}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-resting'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => navigateTab('search')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline underline-offset-4"
                  >
                    More filters
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Section 1: Immediate Live Community Shelf (Starts above the fold at 1440x900) */}
          <section id="discover-books" className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
            <div className="flex flex-wrap justify-between items-end gap-4 mb-5">
              <div>
                <h2 className="font-serif text-2xl font-bold text-gray-900 tracking-tight">
                  Available in your community
                  {!loading && !booksError && (
                    <span className="ml-2 font-sans text-base font-semibold text-gray-600 tabular-nums">
                      ({filteredBooks.length})
                    </span>
                  )}
                </h2>
                {hasHomeFilters && !loading && !booksError && (
                  <p className="text-sm text-gray-600 mt-1">
                    Showing matches for{' '}
                    {homeQuery.trim() ? `"${homeQuery.trim()}"` : 'all titles'}
                    {homeMode ? ` in ${modePills.find((p) => p.value === homeMode)?.label}` : ''}.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {hasHomeFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setHomeQuery('');
                      setHomeMode('');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddBookClick}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  List a Book
                </button>
              </div>
            </div>

            {loading ? (
              <div aria-label="Loading available books" aria-busy="true">
                <p className="text-sm text-gray-600 mb-4">Loading approved books in your community…</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[0, 1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className={`bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse ${
                        skeleton > 0 ? 'hidden sm:block' : ''
                      } ${skeleton > 1 ? 'sm:hidden lg:block' : ''}`}
                    >
                      <div className="h-36 bg-gray-100 border-b border-gray-200" />
                      <div className="p-5 space-y-2.5">
                        <div className="h-4 w-24 bg-blue-50 rounded-full" />
                        <div className="h-5 w-3/4 bg-gray-200 rounded" />
                        <div className="h-4 w-1/2 bg-gray-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : booksError ? (
              <div
                role="alert"
                className="bg-white rounded-xl border border-red-200 p-10 text-center max-w-xl mx-auto"
              >
                <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                  <AlertCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-serif text-lg font-bold text-gray-900">Unable to load community books</h3>
                <p className="text-sm text-gray-600 mt-1.5 mb-5 [text-wrap:pretty]">{booksError}</p>
                <button
                  type="button"
                  onClick={async () => {
                    setLoading(true);
                    await fetchBooks();
                    setLoading(false);
                  }}
                  className="bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition"
                >
                  Try Again
                </button>
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="bg-gray-50 rounded-xl border border-gray-200 p-12 text-center">
                <div className="w-12 h-12 rounded-lg bg-white border border-gray-200 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-resting">
                  <BookOpen className="w-6 h-6" aria-hidden="true" />
                </div>
                {hasHomeFilters ? (
                  <>
                    <h3 className="font-serif text-lg font-bold text-gray-900">No matching books on the shelf</h3>
                    <p className="text-sm text-gray-600 mt-1.5 mb-5 max-w-md mx-auto [text-wrap:pretty]">
                      Try clearing your search or broadening your sharing mode filter—or open full radius search to look further out.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setHomeQuery('');
                          setHomeMode('');
                        }}
                        className="bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
                      >
                        Show All Community Books
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('search')}
                        className="bg-white text-gray-900 border border-gray-300 text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-gray-100 transition"
                      >
                        Open Radius Search
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="font-serif text-lg font-bold text-gray-900">No books listed yet</h3>
                    <p className="text-sm text-gray-600 mt-1.5 mb-5 max-w-md mx-auto [text-wrap:pretty]">
                      Be the first in your neighborhood to share a book from your shelf.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddBookClick}
                      className="bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
                    >
                      List Your First Book
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBooks.map((book) => (
                  <BookCard
                    key={book.book_id}
                    book={book}
                    isOwner={userProfile?.user_id === book.owner_id}
                    requesting={requestingId === book.book_id}
                    onRequest={initiateBookRequest}
                    onMessageOwner={handleMessageOwner}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Curated Featured Spotlight (Bookshop.org / Libby Editorial Ribbon) */}
          {!loading && !booksError && activeFeaturedBook && (
            <section
              className="bg-gray-50 border-y border-gray-200 py-14 sm:py-16 px-4 sm:px-6"
              aria-label="Featured community picks"
              aria-roledescription="carousel"
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  stepFeatured('left');
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  stepFeatured('right');
                }
              }}
              onMouseEnter={() => setIsCarouselPaused(true)}
              onMouseLeave={() => setIsCarouselPaused(false)}
              onFocusCapture={() => setIsCarouselPaused(true)}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsCarouselPaused(false);
                }
              }}
            >
              <div className="max-w-6xl mx-auto">
                <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-gray-900 tracking-tight">
                      Featured Community Picks
                    </h2>
                    <p className="text-sm text-gray-600 mt-1 tabular-nums [text-wrap:pretty]">
                      Pick {safeFeaturedIdx + 1} of {featuredBooks.length} · Approved neighborhood copies ready for local&nbsp;handoff
                    </p>
                  </div>
                  {featuredBooks.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsFeaturedUserPaused((prev) => !prev)}
                        aria-pressed={isFeaturedUserPaused}
                        aria-label={
                          isFeaturedUserPaused
                            ? 'Play featured picks rotation'
                            : 'Pause featured picks rotation'
                        }
                        className="p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
                      >
                        {isFeaturedUserPaused ? (
                          <Play className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <Pause className="w-5 h-5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => stepFeatured('left')}
                        aria-label="Previous featured pick"
                        className="p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
                      >
                        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepFeatured('right')}
                        aria-label="Next featured pick"
                        className="p-2 rounded-lg bg-white border border-gray-300 shadow-resting hover:bg-gray-100 active:scale-[0.98] transition text-gray-700"
                      >
                        <ChevronRight className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Single Flat Editorial Feature Spread (no nested cards) */}
                <article
                  id="featured-pick-panel"
                  role="tabpanel"
                  aria-labelledby={`pick-tab-${activeFeaturedBook.book_id}`}
                  className="bg-white rounded-xl border border-gray-200 shadow-resting overflow-hidden grid grid-cols-1 md:grid-cols-12"
                >
                  {featuredPhotos.length > 0 && !brokenCoverIds[activeFeaturedBook.book_id] ? (
                    <button
                      type="button"
                      onClick={() => setFeaturedGalleryOpen(true)}
                      aria-label={
                        featuredPhotos.length > 1
                          ? `Inspect ${featuredPhotos.length} photos of ${activeFeaturedBook.title}`
                          : `View cover photo of ${activeFeaturedBook.title}`
                      }
                      className="group relative md:col-span-4 lg:col-span-4 bg-gray-100 border-b md:border-b-0 md:border-r border-gray-200 flex items-center justify-center p-6 min-h-[240px] sm:min-h-[280px] cursor-zoom-in focus-visible:ring-inset"
                    >
                      {!loadedCoverIds[activeFeaturedBook.book_id] && (
                        <div className="absolute inset-6 rounded-lg bg-gray-200/70 animate-pulse" aria-hidden="true" />
                      )}
                      <img
                        src={featuredPhotos[0]}
                        alt={`Cover of ${activeFeaturedBook.title} by ${activeFeaturedBook.author}`}
                        loading="lazy"
                        decoding="async"
                        className={`relative z-10 max-h-60 w-auto object-contain drop-shadow-sm transition-all duration-300 group-hover:scale-[1.02] ${
                          loadedCoverIds[activeFeaturedBook.book_id] ? 'opacity-100' : 'opacity-0'
                        }`}
                        onLoad={() =>
                          setLoadedCoverIds((prev) => ({ ...prev, [activeFeaturedBook.book_id]: true }))
                        }
                        onError={() =>
                          setBrokenCoverIds((prev) => ({ ...prev, [activeFeaturedBook.book_id]: true }))
                        }
                      />
                      {featuredPhotos.length > 1 && (
                        <span className="absolute bottom-3 right-3 z-20 px-2.5 py-0.5 rounded-full bg-gray-900/75 text-white text-xs font-semibold tabular-nums backdrop-blur-sm">
                          {featuredPhotos.length} photos
                        </span>
                      )}
                    </button>
                  ) : (
                    <div className="relative md:col-span-4 lg:col-span-4 bg-gray-100 border-b md:border-b-0 md:border-r border-gray-200 flex items-center justify-center p-6 min-h-[240px] sm:min-h-[280px]">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-14 h-14 rounded-xl bg-white border border-gray-200 text-blue-600 flex items-center justify-center mb-3 shadow-resting">
                          <BookOpen className="w-7 h-7" aria-hidden="true" />
                        </div>
                        <span className="text-xs font-semibold text-gray-600">No cover photo</span>
                      </div>
                    </div>
                  )}

                  <div className="md:col-span-8 lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 mb-3">
                        <span className="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full tabular-nums">
                          {formatTransactionBadge(activeFeaturedBook.transaction_type, activeFeaturedBook.price)}
                        </span>
                        <span className="text-xs font-semibold text-gray-600">
                          {activeFeaturedBook.genre}
                        </span>
                      </div>

                      <h3 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 leading-snug">
                        {activeFeaturedBook.title}
                      </h3>
                      <p className="text-base text-gray-600 mt-1">by {activeFeaturedBook.author}</p>

                      <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-gray-200 text-sm">
                        <div>
                          <dt className="text-xs font-semibold text-gray-600">Owner</dt>
                          <dd className="font-semibold text-gray-900 mt-0.5 truncate">
                            {activeFeaturedBook.owner?.username || 'Community Member'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold text-gray-600">Neighborhood</dt>
                          <dd className="font-semibold text-gray-900 mt-0.5 truncate">
                            {activeFeaturedBook.owner?.neighborhood && activeFeaturedBook.owner.neighborhood !== 'Unknown'
                              ? activeFeaturedBook.owner.neighborhood
                              : 'Coordinate via chat'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold text-gray-600">Condition</dt>
                          <dd className="font-semibold text-gray-900 mt-0.5">
                            {formatCondition(activeFeaturedBook.condition)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      {userProfile?.user_id !== activeFeaturedBook.owner_id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => initiateBookRequest(activeFeaturedBook)}
                            disabled={requestingId === activeFeaturedBook.book_id}
                            className="bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition shadow-resting text-sm disabled:opacity-50"
                          >
                            {requestingId === activeFeaturedBook.book_id
                              ? 'Sending...'
                              : formatRequestVerb(activeFeaturedBook.transaction_type)}
                          </button>
                          {activeFeaturedBook.owner?.firebase_uid && (
                            <button
                              type="button"
                              onClick={() =>
                                handleMessageOwner(
                                  activeFeaturedBook.owner!.firebase_uid!,
                                  activeFeaturedBook.owner!.username || 'Book Owner'
                                )
                              }
                              className="bg-white text-gray-900 border border-gray-300 font-semibold px-5 py-2.5 rounded-lg hover:bg-gray-50 active:scale-[0.98] transition shadow-resting text-sm inline-flex items-center gap-2"
                            >
                              <MessageCircle className="w-4 h-4 text-gray-700" aria-hidden="true" />
                              Message Owner
                            </button>
                          )}
                          <span className="text-xs text-gray-600 sm:ml-auto">
                            Exchanged offline in person · No online checkout
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-4 py-2 rounded-lg">
                          Your Listing
                        </span>
                      )}
                    </div>
                  </div>
                </article>

                {/* Direct Pick Selector Strip */}
                {featuredBooks.length > 1 && (
                  <div
                    className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
                    role="tablist"
                    aria-label="Select a featured book"
                  >
                    {featuredBooks.map((book, idx) => {
                      const isActive = idx === safeFeaturedIdx;
                      return (
                        <button
                          key={`pick-tab-${book.book_id}`}
                          id={`pick-tab-${book.book_id}`}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-controls="featured-pick-panel"
                          onClick={() => setActiveFeaturedIndex(idx)}
                          className={`text-left p-2.5 rounded-lg border transition flex items-center gap-2.5 ${
                            isActive
                              ? 'bg-white border-blue-600 ring-1 ring-blue-600 shadow-resting'
                              : 'bg-white/70 border-gray-200 hover:bg-white hover:border-gray-300'
                          }`}
                        >
                          {book.cover_url && !brokenCoverIds[book.book_id] ? (
                            <img
                              src={book.cover_url}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="w-8 h-10 object-cover rounded border border-gray-200 flex-shrink-0"
                              onError={() =>
                                setBrokenCoverIds((prev) => ({ ...prev, [book.book_id]: true }))
                              }
                            />
                          ) : (
                            <div className="w-8 h-10 rounded bg-gray-100 border border-gray-200 flex items-center justify-center text-blue-600 flex-shrink-0">
                              <BookOpen className="w-4 h-4" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate">{book.title}</p>
                            <p className="text-xs text-gray-600 truncate">{book.author}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Section 3: How LitLink Works — Hairline-Ruled 6-Step Editorial Circulation Flow */}
          <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="max-w-2xl mb-10">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                How LitLink Works
              </h2>
              <p className="text-base text-gray-600 mt-2.5 leading-relaxed [text-wrap:pretty]">
                Every step—from finding an approved listing nearby to confirming a safe return—stays transparent, moderated, and local.
              </p>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-9 border-t border-gray-200 pt-10">
              {howItWorksSteps.map(({ title, desc, Icon }, index) => (
                <li key={title} className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-9 h-9 rounded-full bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center font-bold text-sm tabular-nums">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-blue-600 flex-shrink-0" aria-hidden="true" />
                      <h3 className="font-bold text-base text-gray-900">{title}</h3>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed [text-wrap:pretty]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Section 4: Our Story & Core Beliefs — Editorial Split Band with Prominent Motto */}
          <section id="about-us" className="bg-gray-50 border-t border-gray-200 py-16 sm:py-20 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-7">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-5">
                  Our Story &amp; Core Beliefs
                </h2>
                <blockquote className="font-serif text-xl sm:text-2xl font-bold text-gray-900 leading-snug mb-5 [text-wrap:balance]">
                  &ldquo;Books are meant to be shared, not stored. Knowledge grows when it moves.&rdquo;
                </blockquote>
                <p className="text-base text-gray-600 leading-relaxed max-w-xl [text-wrap:pretty]">
                  LitLink turns personal bookshelves into a shared neighborhood library. Instead of letting finished books collect dust—or buying duplicate copies your neighbors and classmates already own—LitLink helps you lend, borrow, and discover books close to home.
                </p>
              </div>

              <div className="lg:col-span-5 divide-y divide-gray-200 border-y border-gray-200">
                <div className="py-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Wallet className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-gray-900">Save Money</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed [text-wrap:pretty]">
                      Read more books locally without paying full retail prices or shipping fees.
                    </p>
                  </div>
                </div>
                <div className="py-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Leaf className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-gray-900">Reduce Waste</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed [text-wrap:pretty]">
                      Give every finished copy a second life circulating across your&nbsp;community.
                    </p>
                  </div>
                </div>
                <div className="py-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-gray-900">Grow Together</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed [text-wrap:pretty]">
                      Circulating physical books connects readers, students, and neighbors face to face.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <Suspense
          fallback={
            <main className="w-full max-w-6xl mx-auto py-20 px-4 sm:px-6 flex justify-center" role="status" aria-label="Loading view">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </main>
          }
        >
          {currentTab === 'search' ? (
            <SearchBooks
              userProfile={userProfile}
              onRequestBook={initiateBookRequest}
              requestingId={requestingId}
              onMessageOwner={handleMessageOwner}
            />
          ) : currentTab === 'messages' ? (
            <Messages
              user={user}
              targetUserUid={activeChatUser?.uid}
              targetUserName={activeChatUser?.username}
              onLoginClick={onLoginClick}
            />
          ) : currentTab === 'admin' && userProfile?.role === 'ADMIN' ? (
            <AdminPanel />
          ) : (
            <ReadingJourney />
          )}
        </Suspense>
      )}

      <Footer
        onNavigate={(target) => {
          if (target === 'home') navigateTab('home');
          else if (target === 'search') navigateTab('search');
          else scrollToSection(target);
        }}
      />

      {/* Pre-request Offline Handoff Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingRequestBook)}
        title={
          pendingRequestBook
            ? `Confirm ${formatRequestVerb(pendingRequestBook.transaction_type)} Request`
            : 'Confirm Request'
        }
        description={
          pendingRequestBook && (
            <div className="space-y-3">
              <p>
                You are requesting <strong className="text-gray-900">{pendingRequestBook.title}</strong> by{' '}
                {pendingRequestBook.author} from{' '}
                <strong className="text-gray-900">{pendingRequestBook.owner?.username || 'Community Member'}</strong>.
              </p>
              <div className="pt-3 border-t border-gray-200 text-xs space-y-1.5">
                <p>
                  <span className="text-gray-600">Terms:</span>{' '}
                  <strong className="text-gray-900">
                    {formatTransactionBadge(pendingRequestBook.transaction_type, pendingRequestBook.price)}
                  </strong>
                </p>
                <p>
                  <span className="text-gray-600">Neighborhood:</span>{' '}
                  <strong className="text-gray-900">
                    {pendingRequestBook.owner?.neighborhood && pendingRequestBook.owner.neighborhood !== 'Unknown'
                      ? pendingRequestBook.owner.neighborhood
                      : 'Coordinate via chat'}
                  </strong>
                </p>
              </div>
              <p className="text-xs text-gray-600">
                Book handoffs and any borrow or sale fees happen <strong>offline in person</strong>—LitLink never charges you online.
              </p>
            </div>
          )
        }
        confirmLabel={
          pendingRequestBook ? `Send ${formatRequestVerb(pendingRequestBook.transaction_type)} Request` : 'Confirm'
        }
        loading={Boolean(requestingId)}
        onConfirm={confirmBookRequest}
        onCancel={handleCancelRequest}
      />

      {isAddModalOpen && (
        <Suspense fallback={null}>
          <AddBookModal
            isOpen={isAddModalOpen}
            onClose={handleCloseAddModal}
            onSuccess={(message) => {
              fetchBooks();
              syncUserProfile();
              setToast({
                type: 'success',
                message:
                  message ||
                  'Book submitted! An admin will review and approve it before it appears in public search.',
              });
            }}
          />
        </Suspense>
      )}

      {isProfileModalOpen && (
        <Suspense fallback={null}>
          <ProfileModal
            isOpen={isProfileModalOpen}
            initialTab={profileInitialTab}
            onClose={handleCloseProfileModal}
            userProfile={userProfile}
            onSuccess={() => {
              syncUserProfile();
              fetchBooks();
            }}
            onBooksChanged={fetchBooks}
            onMessageUser={handleMessageOwner}
          />
        </Suspense>
      )}

      {featuredGalleryOpen && activeFeaturedBook && featuredPhotos.length > 0 && (
        <PhotoGalleryModal
          isOpen={featuredGalleryOpen}
          photos={featuredPhotos}
          title={activeFeaturedBook.title}
          subtitle={`by ${activeFeaturedBook.author}`}
          onClose={() => setFeaturedGalleryOpen(false)}
        />
      )}

      <Toast toast={toast} onDismiss={handleDismissToast} />
    </div>
  );
}
