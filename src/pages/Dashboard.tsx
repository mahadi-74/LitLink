import { useEffect, useState, useCallback, useRef } from 'react';
import { auth } from '../lib/firebase';
import { apiFetch } from '../lib/api';
import { formatRequestVerb, formatTransactionBadge } from '../lib/format';
import AddBookModal from '../components/AddBookModal';
import BookCard, { BookItem } from '../components/BookCard';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast, { ToastMessage } from '../components/Toast';
import Messages from './Messages';
import ReadingJourney from './ReadingJourney';
import SearchBooks from './SearchBooks';
import ProfileModal from '../components/ProfileModal';
import AdminPanel from './AdminPanel';
import { NotificationsDropdown } from '../components/NotificationsDropdown';
import { Footer } from '../components/Footer';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Menu,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';

type TabKey = 'home' | 'search' | 'messages' | 'journey' | 'admin';

const VALID_TABS: TabKey[] = ['home', 'search', 'messages', 'journey', 'admin'];

function readTabFromHash(): TabKey {
  const hash = window.location.hash.replace('#', '') as TabKey;
  return VALID_TABS.includes(hash) ? hash : 'home';
}

interface DashboardProps {
  onLoginClick?: () => void;
}

export default function Dashboard({ onLoginClick }: DashboardProps) {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [pendingRequestBook, setPendingRequestBook] = useState<BookItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState<TabKey>(readTabFromHash);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const [chatTargetUid, setChatTargetUid] = useState<string | null>(null);
  const [chatTargetName, setChatTargetName] = useState<string | null>(null);
  const user = auth.currentUser;

  const navigateTab = useCallback((tab: TabKey) => {
    setCurrentTab(tab);
    if (window.location.hash !== `#${tab}`) {
      window.history.pushState(null, '', `#${tab}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentTab(readTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleMessageOwner = (firebaseUid: string, username: string) => {
    if (!user) {
      onLoginClick?.();
      return;
    }
    setChatTargetUid(firebaseUid);
    setChatTargetName(username);
    navigateTab('messages');
  };

  const fetchBooks = useCallback(async () => {
    try {
      setBooksError(null);
      const fetchedBooks = await apiFetch('/api/books');
      setBooks(Array.isArray(fetchedBooks) ? fetchedBooks : []);
    } catch (error: any) {
      console.error('Error fetching books', error);
      setBooksError(error?.message || 'Could not load community books right now.');
    }
  }, []);

  const syncUserProfile = useCallback(async () => {
    if (!user) return;
    try {
      const profile = await apiFetch('/api/users/sync', {
        method: 'POST',
        body: JSON.stringify({ username: user.displayName }),
      });
      setUserProfile(profile);
    } catch (error) {
      console.error('Error syncing user profile', error);
    }
  }, [user]);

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

  // Auto-slide featured books (respects pause on hover/focus and prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isCarouselPaused || currentTab !== 'home' || loading || books.length <= 1) {
      return;
    }
    const numFeatured = Math.min(6, books.length);
    const intervalId = setInterval(() => {
      setActiveFeaturedIndex((prev) => (prev + 1) % numFeatured);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [currentTab, loading, books.length, isCarouselPaused]);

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

  const scrollToSection = (sectionId: string) => {
    setCurrentTab('home');
    setIsMobileMenuOpen(false);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const scrollFeatured = (direction: 'left' | 'right') => {
    const numFeatured = Math.min(6, books.length);
    if (numFeatured === 0) return;
    setActiveFeaturedIndex((prev) =>
      direction === 'left' ? (prev - 1 + numFeatured) % numFeatured : (prev + 1) % numFeatured
    );
  };

  const howItWorksSteps = [
    {
      title: 'Discover Books',
      desc: 'Browse nearby books by title, genre, price, or neighborhood distance.',
      Icon: Search,
    },
    {
      title: 'Send Request',
      desc: 'Request to borrow, buy, or claim an approved community listing.',
      Icon: Send,
    },
    {
      title: 'Chat with Owner',
      desc: 'Coordinate pickup timing and details through real-time 1-to-1 chat.',
      Icon: MessageSquare,
    },
    {
      title: 'Owner Approves',
      desc: 'The book owner reviews and accepts your request from their exchanges.',
      Icon: CheckCircle2,
    },
    {
      title: 'Meet & Exchange',
      desc: 'Meet locally in person to exchange the book and settle any fee.',
      Icon: Handshake,
    },
    {
      title: 'Return on Time',
      desc: 'Bring borrowed books back so the owner can confirm return and relist.',
      Icon: RotateCcw,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 flex flex-col">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/85 border-b border-zinc-200/80 shadow-resting">
        <div className="max-w-6xl mx-auto flex justify-between items-center py-3.5 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 text-left rounded-lg"
            aria-label="LitLink Home"
          >
            <div className="bg-zinc-900 text-white p-2 rounded-lg">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-900">LitLink</span>
          </button>

          <nav className="hidden md:flex gap-7 items-center" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigateTab('home')}
              aria-current={currentTab === 'home' ? 'page' : undefined}
              className={`text-sm font-semibold transition ${
                currentTab === 'home' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateTab('search')}
              aria-current={currentTab === 'search' ? 'page' : undefined}
              className={`text-sm font-semibold transition ${
                currentTab === 'search' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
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
                  className={`text-sm font-semibold transition ${
                    currentTab === 'messages' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Messages
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('journey')}
                  aria-current={currentTab === 'journey' ? 'page' : undefined}
                  className={`text-sm font-semibold transition ${
                    currentTab === 'journey' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Reading Journey
                </button>
                {userProfile?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => navigateTab('admin')}
                    aria-current={currentTab === 'admin' ? 'page' : undefined}
                    className={`text-sm font-semibold transition ${
                      currentTab === 'admin' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Admin Panel
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => scrollToSection('about-us')}
              className="text-sm font-semibold text-zinc-600 hover:text-zinc-900 transition"
            >
              About Us
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <NotificationsDropdown
                  onOpenExchanges={() => setIsProfileModalOpen(true)}
                  onRequestUpdated={() => {
                    fetchBooks();
                    syncUserProfile();
                  }}
                />
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="text-sm font-semibold text-zinc-700 hover:text-zinc-900 transition hidden sm:inline-flex px-3 py-2 rounded-lg hover:bg-zinc-100"
                >
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden md:inline-flex text-sm text-zinc-900 font-semibold transition hover:bg-zinc-100 px-4 py-2 rounded-full border border-zinc-200"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onLoginClick}
                className="bg-zinc-900 text-white text-sm font-semibold py-2 px-4 sm:px-6 rounded-full shadow-resting hover:bg-zinc-800 active:scale-[0.98] transition"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden p-2 rounded-lg text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 transition"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-zinc-200 shadow-overlay py-4 px-5 flex flex-col gap-3 z-50"
          >
            <button
              type="button"
              onClick={() => {
                navigateTab('home');
                setIsMobileMenuOpen(false);
              }}
              className={`text-base font-semibold text-left py-1.5 ${
                currentTab === 'home' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                navigateTab('search');
                setIsMobileMenuOpen(false);
              }}
              className={`text-base font-semibold text-left py-1.5 ${
                currentTab === 'search' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Search &amp; Discover
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigateTab('messages');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`text-base font-semibold text-left py-1.5 ${
                    currentTab === 'messages' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Messages
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateTab('journey');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`text-base font-semibold text-left py-1.5 ${
                    currentTab === 'journey' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Reading Journey
                </button>
                {userProfile?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTab('admin');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`text-base font-semibold text-left py-1.5 ${
                      currentTab === 'admin' ? 'text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Admin Panel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-base font-semibold text-zinc-600 hover:text-zinc-900 text-left py-1.5"
                >
                  My Profile &amp; Exchanges
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSignOut();
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-base font-semibold text-zinc-600 hover:text-zinc-900 text-left py-1.5"
                >
                  Sign Out
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => scrollToSection('about-us')}
              className="text-base font-semibold text-zinc-600 hover:text-zinc-900 text-left py-1.5"
            >
              About Us
            </button>
          </nav>
        )}
      </header>

      <div className="flex-1">
        {currentTab === 'home' && (
          <main className="max-w-6xl mx-auto px-4 sm:px-6 animate-fade-in">
            {/* Hero Section */}
            <section className="py-12 md:py-20 text-center">
              <h1 className="text-4xl md:text-5xl font-extrabold text-zinc-900 mb-6 tracking-tight text-balance">
                Turn Your Network Into a <span className="text-indigo-600">Shared Library</span>
              </h1>
              <p className="text-lg md:text-xl text-zinc-600 max-w-2xl mx-auto mb-10 leading-relaxed [text-wrap:pretty]">
                Borrow books from neighbors nearby, share what you&apos;ve finished, and grow together—saving money, reducing waste, and keeping great reads moving.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigateTab('search')}
                  className="bg-zinc-900 text-white font-semibold py-3 px-8 rounded-full shadow-resting hover:bg-zinc-800 active:scale-[0.98] transition"
                >
                  Search Nearby Books
                </button>
                <button
                  type="button"
                  onClick={handleAddBookClick}
                  className="bg-white text-zinc-900 font-semibold py-3 px-8 rounded-full shadow-resting border border-zinc-200 hover:bg-zinc-100 hover:border-zinc-300 active:scale-[0.98] transition"
                >
                  List a Book
                </button>
              </div>
            </section>

            {/* Featured Slider */}
            {!loading && !booksError && books.length > 0 && (() => {
              const featuredBooks = books.slice(0, Math.min(6, books.length));
              const numFeatured = featuredBooks.length;
              const safeActiveIndex = activeFeaturedIndex % numFeatured;

              return (
                <section
                  className="mb-16"
                  aria-label="Featured books"
                  aria-roledescription="carousel"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      scrollFeatured('left');
                    } else if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      scrollFeatured('right');
                    }
                  }}
                  onMouseEnter={() => setIsCarouselPaused(true)}
                  onMouseLeave={() => setIsCarouselPaused(false)}
                  onFocus={() => setIsCarouselPaused(true)}
                  onBlur={() => setIsCarouselPaused(false)}
                >
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Featured Books</h2>
                      <p className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                        Showing {safeActiveIndex + 1} of {numFeatured} community picks
                      </p>
                    </div>
                    {numFeatured > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => scrollFeatured('left')}
                          aria-label="Previous featured book"
                          className="p-2.5 rounded-full bg-white border border-zinc-200 shadow-resting hover:bg-zinc-100 hover:border-zinc-300 active:scale-[0.98] transition text-zinc-700"
                        >
                          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollFeatured('right')}
                          aria-label="Next featured book"
                          className="p-2.5 rounded-full bg-white border border-zinc-200 shadow-resting hover:bg-zinc-100 hover:border-zinc-300 active:scale-[0.98] transition text-zinc-700"
                        >
                          <ChevronRight className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div
                    className="relative w-full h-[440px] flex justify-center items-center overflow-hidden select-none"
                    onTouchStart={(e) => {
                      touchStartXRef.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(e) => {
                      if (touchStartXRef.current === null) return;
                      const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                      const delta = endX - touchStartXRef.current;
                      touchStartXRef.current = null;
                      if (Math.abs(delta) > 40) {
                        scrollFeatured(delta > 0 ? 'left' : 'right');
                      }
                    }}
                  >
                    {featuredBooks.map((book, index) => {
                      let offset = index - safeActiveIndex;
                      if (numFeatured >= 3) {
                        if (offset > numFeatured / 2) offset -= numFeatured;
                        if (offset < -numFeatured / 2) offset += numFeatured;
                        // Keep even-count opposite card hidden cleanly on the right
                        if (numFeatured % 2 === 0 && offset === -(numFeatured / 2)) {
                          offset = numFeatured / 2;
                        }
                      }

                      const isActive = offset === 0;
                      const isAdjacent = Math.abs(offset) === 1;
                      const isVisible = isActive || isAdjacent;

                      const translateX = isActive ? 0 : isAdjacent ? offset * 106 : offset > 0 ? 185 : -185;
                      const scale = isActive ? 1 : isAdjacent ? 0.9 : 0.8;
                      const zIndex = isActive ? 20 : isAdjacent ? 10 : 0;
                      const opacity = isActive ? 1 : isAdjacent ? 0.72 : 0;

                      return (
                        <div
                          key={`featured-${book.book_id}`}
                          aria-hidden={!isActive}
                          className={`absolute transition-all duration-500 ease-out w-[280px] sm:w-[320px] h-[396px] ${
                            isAdjacent ? 'cursor-pointer hover:opacity-95' : ''
                          } ${!isVisible ? 'pointer-events-none' : ''}`}
                          style={{
                            transform: `translateX(${translateX}%) scale(${scale})`,
                            zIndex,
                            opacity,
                          }}
                          onClick={() => {
                            if (isAdjacent) setActiveFeaturedIndex(index);
                          }}
                        >
                          <div className={`h-full ${isActive ? '' : 'pointer-events-none'}`}>
                            <BookCard
                              book={book}
                              compact
                              isOwner={userProfile?.user_id === book.owner_id}
                              requesting={requestingId === book.book_id}
                              onRequest={initiateBookRequest}
                              onMessageOwner={handleMessageOwner}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {numFeatured > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-2" role="tablist" aria-label="Featured book slides">
                      {featuredBooks.map((book, idx) => (
                        <button
                          key={book.book_id}
                          type="button"
                          role="tab"
                          aria-selected={idx === safeActiveIndex}
                          onClick={() => setActiveFeaturedIndex(idx)}
                          aria-label={`Show featured book ${idx + 1}: ${book.title}`}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            idx === safeActiveIndex
                              ? 'bg-zinc-900 w-6'
                              : 'bg-zinc-300 w-2 hover:bg-zinc-400'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Community Catalog */}
            <section id="discover-books" className="pt-4">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Available in your community</h2>
                <button
                  type="button"
                  onClick={handleAddBookClick}
                  className="bg-zinc-900 text-white font-semibold py-2.5 px-5 rounded-full shadow-sm hover:bg-zinc-800 transition-colors text-sm"
                >
                  + List a Book
                </button>
              </div>

              {loading ? (
                <div className="flex justify-center py-20" role="status" aria-label="Loading available books">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                </div>
              ) : booksError ? (
                <div
                  role="alert"
                  className="bg-white rounded-2xl border border-red-200 p-10 text-center max-w-xl mx-auto"
                >
                  <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-900 mb-2">Unable to load community books</h3>
                  <p className="text-sm text-zinc-600 mb-6 [text-wrap:pretty]">{booksError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      fetchBooks().finally(() => setLoading(false));
                    }}
                    className="bg-zinc-900 text-white font-semibold py-2.5 px-6 rounded-full hover:bg-zinc-800 transition text-sm"
                  >
                    Try Again
                  </button>
                </div>
              ) : books.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {books.map((book) => (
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
              ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 p-12 text-center">
                  <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-2">No books available yet</h3>
                  <p className="text-zinc-600 mb-6 max-w-md mx-auto [text-wrap:pretty]">
                    Be the first neighbor to list a book for your community.
                  </p>
                  <button
                    type="button"
                    onClick={handleAddBookClick}
                    className="bg-zinc-900 text-white font-semibold py-2.5 px-6 rounded-full shadow-sm hover:bg-zinc-800 transition"
                  >
                    List the first book
                  </button>
                </div>
              )}
            </section>

            {/* How It Works Section */}
            <section id="how-it-works" className="mt-24 mb-12">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-extrabold text-zinc-900 tracking-tight">How It Works</h2>
                <p className="text-zinc-600 mt-3 max-w-xl mx-auto [text-wrap:pretty]">
                  From finding a title nearby to handing it back safely, every step stays clear and local.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {howItWorksSteps.map(({ title, desc, Icon }, index) => (
                  <div
                    key={title}
                    className="bg-white rounded-2xl p-6 border border-zinc-200 shadow-resting hover:shadow-lift hover:border-zinc-300 transition-all duration-200 flex flex-col items-start text-left"
                  >
                    <div className="flex items-center justify-between w-full mb-4">
                      <div className="w-11 h-11 bg-zinc-100 text-zinc-900 rounded-xl flex items-center justify-center border border-zinc-200/70">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-bold text-zinc-600 tracking-wider uppercase tabular-nums">
                        Step {index + 1}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-zinc-900 mb-1.5">{title}</h3>
                    <p className="text-sm text-zinc-600 leading-relaxed [text-wrap:pretty]">{desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* About Us Section */}
            <section id="about-us" className="mt-24 mb-12 bg-white rounded-[2rem] p-8 sm:p-12 md:p-14 border border-zinc-200/80 shadow-sm">
              <div className="max-w-3xl mx-auto text-center">
                <h2 className="text-3xl md:text-4xl font-extrabold text-zinc-900 mb-6 tracking-tight">
                  Our Story &amp; Core Beliefs
                </h2>
                <div className="space-y-6 text-zinc-600">
                  <p className="font-bold text-zinc-900 text-xl md:text-2xl leading-snug max-w-2xl mx-auto text-balance">
                    &ldquo;Books are meant to be shared, not stored. Knowledge grows when it moves.&rdquo;
                  </p>
                  <p className="text-base md:text-lg leading-relaxed max-w-2xl mx-auto [text-wrap:pretty]">
                    LitLink transforms personal bookshelves into a shared neighborhood library. Instead of letting finished books collect dust—or buying duplicate copies your neighbors and classmates already own—LitLink helps you lend, borrow, and discover books close to home.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-zinc-200 pt-8 mt-8 border-t border-zinc-100 text-center">
                    <div className="md:px-6">
                      <h3 className="font-bold text-zinc-900 mb-1.5">Save Money</h3>
                      <p className="text-sm text-zinc-600 [text-wrap:pretty]">Read more books locally without paying retail prices.</p>
                    </div>
                    <div className="md:px-6">
                      <h3 className="font-bold text-zinc-900 mb-1.5">Reduce Waste</h3>
                      <p className="text-sm text-zinc-600 [text-wrap:pretty]">Give every finished copy a second life in your community.</p>
                    </div>
                    <div className="md:px-6">
                      <h3 className="font-bold text-zinc-900 mb-1.5">Grow Together</h3>
                      <p className="text-sm text-zinc-600 [text-wrap:pretty]">Circulating knowledge connects readers across neighborhoods.</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>
        )}

        {currentTab === 'search' && (
          <div className="animate-fade-in flex-1">
            <SearchBooks
              userProfile={userProfile}
              onRequestBook={initiateBookRequest}
              requestingId={requestingId}
              onMessageOwner={handleMessageOwner}
            />
          </div>
        )}
        {currentTab === 'messages' && (
          <div className="animate-fade-in flex-1">
            <Messages
              user={user}
              targetUserUid={chatTargetUid}
              targetUserName={chatTargetName}
              onLoginClick={onLoginClick}
            />
          </div>
        )}
        {currentTab === 'journey' && (
          <div className="animate-fade-in flex-1">
            <ReadingJourney />
          </div>
        )}
        {currentTab === 'admin' && (
          <div className="animate-fade-in flex-1">
            <AdminPanel />
          </div>
        )}
      </div>

      {/* Pre-request confirmation modal with offline-handoff disclosure */}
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
                You are requesting <strong className="text-zinc-900">{pendingRequestBook.title}</strong> by{' '}
                {pendingRequestBook.author} from{' '}
                <strong className="text-zinc-900">{pendingRequestBook.owner?.username || 'Community Member'}</strong>.
              </p>
              <div className="pt-3 border-t border-zinc-200 text-xs space-y-1.5">
                <p>
                  <span className="text-zinc-600">Terms:</span>{' '}
                  <strong className="text-zinc-900">
                    {formatTransactionBadge(pendingRequestBook.transaction_type, pendingRequestBook.price)}
                  </strong>
                </p>
                <p>
                  <span className="text-zinc-600">Neighborhood:</span>{' '}
                  <strong className="text-zinc-900">
                    {pendingRequestBook.owner?.neighborhood && pendingRequestBook.owner.neighborhood !== 'Unknown'
                      ? pendingRequestBook.owner.neighborhood
                      : 'Coordinate via chat'}
                  </strong>
                </p>
              </div>
              <p className="text-xs text-zinc-600">
                Book handoffs and any borrow or sale fees happen <strong>offline in person</strong>—LitLink never charges you online.
              </p>
            </div>
          )
        }
        confirmLabel={
          pendingRequestBook ? `Send ${formatRequestVerb(pendingRequestBook.transaction_type)} Request` : 'Send Request'
        }
        loading={Boolean(requestingId)}
        onConfirm={confirmBookRequest}
        onCancel={() => setPendingRequestBook(null)}
      />

      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(message) => {
          fetchBooks();
          syncUserProfile();
          if (message) {
            setToast({ type: 'success', message });
          }
        }}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSuccess={syncUserProfile}
        onBooksChanged={fetchBooks}
        onMessageUser={handleMessageOwner}
        userProfile={userProfile}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <Footer
        onNavigate={(target) => {
          if (target === 'home') navigateTab('home');
          else if (target === 'search') navigateTab('search');
          else scrollToSection(target);
        }}
      />
    </div>
  );
}
