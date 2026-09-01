import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { apiFetch } from '../lib/api';
import AddBookModal from '../components/AddBookModal';
import Messages from './Messages';
import ReadingJourney from './ReadingJourney';
import SearchBooks from './SearchBooks';
import ProfileModal from '../components/ProfileModal';
import AdminPanel from './AdminPanel';
import { NotificationsDropdown } from '../components/NotificationsDropdown';
import { Footer } from '../components/Footer';
import { BookOpen, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';

interface DashboardProps {
  onLoginClick?: () => void;
}

export default function Dashboard({ onLoginClick }: DashboardProps) {
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState<'home' | 'search' | 'messages' | 'journey' | 'admin'>('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [chatTargetUid, setChatTargetUid] = useState<string | null>(null);
  const [chatTargetName, setChatTargetName] = useState<string | null>(null);
  const user = auth.currentUser;

  const handleMessageOwner = (firebaseUid: string, username: string) => {
    setChatTargetUid(firebaseUid);
    setChatTargetName(username);
    setCurrentTab('messages');
  };

  const fetchBooks = async () => {
    try {
      const fetchedBooks = await apiFetch('/api/books');
      setBooks(fetchedBooks);
    } catch (error) {
      console.error("Error fetching books", error);
    }
  };

  const handleBorrowRequest = async (bookId: string) => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }
    try {
      setRequestingId(bookId);
      await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({ book_id: bookId })
      });
      // Refresh the books list after requesting (should remove it from AVAILABLE)//
      await fetchBooks();
    } catch (error) {
      console.error("Error requesting book", error);
      alert("Failed to request book. Please try again.");
    } finally {
      setRequestingId(null);
    }
  };

  useEffect(() => {
    const syncAndFetch = async () => {
      try {
        if (user) {
          // Sync user with PostgreSQL backend
          const profile = await apiFetch('/api/users/sync', {
            method: 'POST',
            body: JSON.stringify({
              username: user?.displayName,
            })
          });
          setUserProfile(profile);
        }

        // Fetch available books
        await fetchBooks();
      } catch (error) {
        console.error("Error syncing or fetching data", error);
      } finally {
        setLoading(false);
      }
    };

    syncAndFetch();
  }, [user]);

  // Auto-slide effect for featured books
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (currentTab === 'home' && !loading && books.length > 0) {
      const numFeatured = Math.min(6, books.length);
      intervalId = setInterval(() => {
        setActiveFeaturedIndex((prev) => (prev + 1) % numFeatured);
      }, 3000);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [currentTab, loading, books.length]);

  const handleSignOut = () => {
    auth.signOut();
  };

  const handleAddBookClick = () => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }
    setIsAddModalOpen(true);
  };

  const scrollFeatured = (direction: 'left' | 'right') => {
    const numFeatured = Math.min(6, books.length);
    if (numFeatured === 0) return;

    if (direction === 'left') {
      setActiveFeaturedIndex((prev) => (prev - 1 + numFeatured) % numFeatured);
    } else {
      setActiveFeaturedIndex((prev) => (prev + 1) % numFeatured);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 flex flex-col">
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/70 border-b border-zinc-200 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center py-4 px-6 md:px-2">
          <div className="flex items-center gap-2">
            <div className="bg-zinc-900 text-white p-2 rounded-lg">
              <BookOpen className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">LitLink</h1>
          </div>

          <nav className="hidden md:flex gap-8 items-center">
            <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`text-sm font-semibold transition ${currentTab === 'home' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Home</a>
            <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('search'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`text-sm font-semibold transition ${currentTab === 'search' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Search & Discover</a>
            {user && (
              <>
                <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('messages'); }} className={`text-sm font-semibold transition ${currentTab === 'messages' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Messages</a>
                <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('journey'); }} className={`text-sm font-semibold transition ${currentTab === 'journey' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Reading Journey</a>
                {userProfile?.role === 'ADMIN' && (
                  <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('admin'); }} className={`text-sm font-semibold transition flex items-center gap-1 ${currentTab === 'admin' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>
                    Admin Panel
                  </a>
                )}
              </>
            )}
            <a
              href="#about-us"
              onClick={(e) => {
                e.preventDefault();
                setCurrentTab('home');
                setTimeout(() => document.getElementById('about-us')?.scrollIntoView({ behavior: 'smooth' }), 50);
              }}
              className="text-sm font-semibold text-zinc-500 hover:text-zinc-900 transition"
            >
              About Us
            </a>
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <>
                <NotificationsDropdown />
                <button onClick={() => setIsProfileModalOpen(true)} className="text-sm font-medium text-zinc-700 hover:text-zinc-900 transition hidden sm:block">My Profile</button>
                <button
                  onClick={handleSignOut}
                  className="hidden md:block text-sm text-zinc-900 font-semibold transition hover:bg-zinc-100 px-4 py-2 rounded-full border border-zinc-200"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={onLoginClick}
                className="hidden md:block bg-zinc-900 text-white font-semibold py-2 px-6 rounded-full shadow-md hover:bg-zinc-800 transition"
              >
                Login
              </button>
            )}

            <button
              className="md:hidden p-2 -mr-2 text-zinc-600 hover:text-zinc-900 transition"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-zinc-200 shadow-xl py-4 px-6 flex flex-col gap-4 z-50">
            <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('home'); setIsMobileMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`text-base font-semibold transition ${currentTab === 'home' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Home</a>
            <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('search'); setIsMobileMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`text-base font-semibold transition ${currentTab === 'search' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Search & Discover</a>
            {user && (
              <>
                <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('messages'); setIsMobileMenuOpen(false); }} className={`text-base font-semibold transition ${currentTab === 'messages' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Messages</a>
                <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('journey'); setIsMobileMenuOpen(false); }} className={`text-base font-semibold transition ${currentTab === 'journey' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Reading Journey</a>
                {userProfile?.role === 'ADMIN' && (
                  <a href="#" onClick={(e) => { e.preventDefault(); setCurrentTab('admin'); setIsMobileMenuOpen(false); }} className={`text-base font-semibold transition ${currentTab === 'admin' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>Admin Panel</a>
                )}
                <button onClick={() => { setIsProfileModalOpen(true); setIsMobileMenuOpen(false); }} className="text-base font-semibold text-zinc-500 hover:text-zinc-900 transition text-left">My Profile</button>
                <button
                  onClick={() => { handleSignOut(); setIsMobileMenuOpen(false); }}
                  className="text-base font-semibold text-zinc-500 hover:text-zinc-900 transition text-left"
                >
                  Sign Out
                </button>
              </>
            )}
            {!user && (
              <button
                onClick={() => { if (onLoginClick) onLoginClick(); setIsMobileMenuOpen(false); }}
                className="text-base font-semibold text-zinc-500 hover:text-zinc-900 transition text-left"
              >
                Login
              </button>
            )}
            <a
              href="#about-us"
              onClick={(e) => {
                e.preventDefault();
                setCurrentTab('home');
                setIsMobileMenuOpen(false);
                setTimeout(() => document.getElementById('about-us')?.scrollIntoView({ behavior: 'smooth' }), 50);
              }}
              className="text-base font-semibold text-zinc-500 hover:text-zinc-900 transition"
            >
              About Us
            </a>
          </div>
        )}
      </header>

      <div className="flex-1">
        {currentTab === 'home' && (
          <main className="max-w-6xl mx-auto animate-fade-in">
            {/* Hero Section */}
            <div className="py-12 md:py-20 text-center px-4">
              <h2 className="text-4xl md:text-5xl font-extrabold text-zinc-900 mb-6 tracking-tight animate-slide-up">
                Turn Your Network Into a <span className="text-indigo-600">Shared Library</span>
              </h2>
              <p className="text-lg md:text-xl text-zinc-600 max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                Borrow books from your community, share what you've finished, and grow together—saving money, reducing waste, and spreading knowledge.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
                <button
                  onClick={() => {
                    const el = document.getElementById('discover-books');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-zinc-900 text-white font-semibold py-3 px-8 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:bg-zinc-800 transition"
                >
                  Discover Books
                </button>
                <button
                  onClick={handleAddBookClick}
                  className="bg-white text-zinc-900 font-semibold py-3 px-8 rounded-full shadow-sm border border-zinc-200 hover:bg-zinc-50 transition"
                >
                  List a Book
                </button>
              </div>
            </div>

            {/* Featured Slider */}
            {!loading && books.length > 0 && (
              <div className="mb-20">
                <div className="flex justify-between items-center mb-8 px-2">
                  <h3 className="text-2xl font-bold text-gray-900">Featured Books</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => scrollFeatured('left')}
                      className="p-2 rounded-full bg-white border border-zinc-200 hover:bg-zinc-50 hover:shadow-sm transition-all text-zinc-600"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => scrollFeatured('right')}
                      className="p-2 rounded-full bg-white border border-zinc-200 hover:bg-zinc-50 hover:shadow-sm transition-all text-zinc-600"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="relative w-full h-[420px] flex justify-center items-center overflow-hidden">
                  {books.slice(0, Math.min(6, books.length)).map((book, index) => {
                    const isActive = index === activeFeaturedIndex;
                    const offset = index - activeFeaturedIndex;
                    const absOffset = Math.abs(offset);

                    const translateX = offset * 105; // Spacing between cards
                    const scale = Math.max(0.7, 1 - (absOffset * 0.15));
                    const zIndex = 10 - absOffset;
                    const opacity = Math.max(0, 1 - (absOffset * 0.35));

                    return (
                      <div
                        key={`featured-${book.book_id}`}
                        className="absolute transition-all duration-500 ease-in-out"
                        style={{
                          transform: `translateX(${translateX}%) scale(${scale})`,
                          zIndex: zIndex,
                          opacity: opacity,
                        }}
                        onClick={() => !isActive && setActiveFeaturedIndex(index)}
                      >
                        <div className={`w-[280px] sm:w-[320px] bg-white rounded-2xl border border-zinc-100 overflow-hidden transition-all duration-500 cursor-pointer ${isActive ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'shadow-sm'}`}>
                          {book.cover_url ? (
                            <div className="h-64 w-full bg-zinc-50 flex items-center justify-center p-2">
                              <img src={book.cover_url} alt={book.title} className="max-w-full max-h-full object-contain drop-shadow-md" />
                            </div>
                          ) : (
                            <div className="h-48 bg-gradient-to-br from-zinc-100 to-zinc-50 flex flex-col items-center justify-center p-4 text-center">
                              <h4 className="font-bold text-lg text-zinc-800 line-clamp-2">{book.title}</h4>
                              <p className="text-sm text-zinc-500 mt-1">by {book.author}</p>
                            </div>
                          )}
                          <div className="p-5 flex justify-between items-center bg-white border-t border-zinc-50">
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-zinc-700 bg-zinc-100 px-3 py-1 rounded-full w-fit mb-1">{book.genre}</span>
                              <span className="text-xs font-bold text-zinc-900">
                                {book.transaction_type === 'PAID_LEND' ? `Borrow: $${book.price}` :
                                  book.transaction_type === 'SELL' ? `Buy: $${book.price}` :
                                    book.transaction_type === 'GIVE' ? 'Free Gift' : 'Free Borrow'}
                              </span>
                            </div>
                            {userProfile?.user_id !== book.owner_id ? (
                              <div className="flex gap-2 mt-3 w-full">
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleBorrowRequest(book.book_id); }}
                                  disabled={requestingId === book.book_id}
                                  className="flex-1 text-sm font-semibold text-zinc-900 border border-zinc-200 py-1.5 rounded-full hover:bg-zinc-50 transition disabled:opacity-50 flex justify-center items-center"
                                >
                                  {requestingId === book.book_id ? '...' :
                                    book.transaction_type === 'SELL' ? 'Buy' :
                                      book.transaction_type === 'GIVE' ? 'Claim' : 'Borrow'}
                                </button>
                                {book.owner?.firebase_uid && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleMessageOwner(book.owner.firebase_uid, book.owner.username); }}
                                    className="flex-1 text-sm font-semibold text-white bg-zinc-900 py-1.5 rounded-full hover:bg-zinc-800 transition flex justify-center items-center"
                                  >
                                    Message
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm font-semibold text-zinc-500 px-2 py-1.5">Your Book</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Pagination Dots */}
                <div className="flex justify-center gap-2 mt-4">
                  {books.slice(0, Math.min(6, books.length)).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveFeaturedIndex(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${idx === activeFeaturedIndex ? 'bg-zinc-800 w-6' : 'bg-zinc-300 w-2 hover:bg-zinc-400'}`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}

            <div id="discover-books" className="flex justify-between items-center mb-8 pt-8">
              <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Available in your community</h2>
              <button
                onClick={handleAddBookClick}
                className="bg-zinc-900 text-white font-bold py-2 px-6 rounded-full shadow hover:bg-zinc-800 hover:shadow-lg transition-all transform hover:-translate-y-0.5"
              >
                + Add Book
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              </div>
            ) : books.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {books.map((book) => (
                  <div key={book.book_id} className="bg-white rounded-2xl shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-zinc-100 overflow-hidden transition-all duration-300 transform hover:-translate-y-1">
                    {book.cover_url ? (
                      <div className="h-64 w-full bg-zinc-50 flex items-center justify-center p-2 border-b border-zinc-100">
                        <img src={book.cover_url} alt={book.title} className="max-w-full max-h-full object-contain drop-shadow-md" />
                      </div>
                    ) : (
                      <div className="h-48 bg-gradient-to-br from-zinc-100 to-zinc-50 flex flex-col items-center justify-center p-4 text-center">
                        <h3 className="font-bold text-lg text-zinc-800 line-clamp-2">{book.title}</h3>
                        <p className="text-sm text-zinc-500 mt-2">by {book.author}</p>
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex justify-between items-center mb-5">
                        <span className="inline-block px-3 py-1 bg-zinc-100 text-zinc-700 text-xs font-semibold rounded-full">
                          {book.genre}
                        </span>
                        <span className="text-xs font-bold text-white bg-zinc-900 px-3 py-1 rounded-full">
                          {book.transaction_type === 'PAID_LEND' ? `$${book.price} to borrow` :
                            book.transaction_type === 'SELL' ? `$${book.price} to buy` :
                              book.transaction_type === 'GIVE' ? 'Free Gift' : 'Free Borrow'}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-600 mb-6 space-y-1">
                        <span className="font-medium text-zinc-900">Owner:</span> {book.owner?.username || 'Anonymous'} <br />
                        <span className="font-medium text-zinc-900">Location:</span> {book.owner?.neighborhood || 'Unknown'}<br />
                        <span className="font-medium text-zinc-900">Condition:</span> {book.condition}
                      </p>
                      {userProfile?.user_id !== book.owner_id ? (
                        <div className="flex gap-2 w-full mt-2">
                          <button
                            onClick={() => handleBorrowRequest(book.book_id)}
                            disabled={requestingId === book.book_id}
                            className="flex-1 bg-zinc-100 text-zinc-900 font-bold py-3 px-2 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center text-sm"
                          >
                            {requestingId === book.book_id ? (
                              <>
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-zinc-900" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
                                Wait...
                              </>
                            ) : book.transaction_type === 'SELL' ? 'Buy' :
                              book.transaction_type === 'GIVE' ? 'Claim' : 'Borrow'}
                          </button>
                          {book.owner?.firebase_uid && (
                            <button
                              onClick={() => handleMessageOwner(book.owner.firebase_uid, book.owner.username)}
                              className="flex-1 bg-zinc-900 text-white font-bold py-3 px-2 rounded-xl hover:bg-zinc-800 transition-colors flex justify-center items-center text-sm"
                            >
                              Message
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="w-full text-center font-bold py-3 px-4 text-zinc-500 bg-zinc-50 rounded-xl">
                          Your Book
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-10 h-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">No books available yet</h3>
                <p className="text-gray-500 mb-6">Be the first to share a book with your community!</p>
                <button
                  onClick={handleAddBookClick}
                  className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-full shadow hover:bg-indigo-700 transition"
                >
                  Add the first book
                </button>
              </div>
            )}

            {/* How It Works Section */}
            <section className="mt-24 mb-12">
              <div className="text-center mb-12">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200">
                  <span>Process</span>
                </div>
                <h2 className="text-3xl md:text-5xl font-black text-gray-900 tracking-tight">How It Works</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {[
                  { title: "Discover Books", desc: "Browse our shared library to find your next great read.", icon: "🔍" },
                  { title: "Send Request", desc: "Request to borrow or buy a book you want.", icon: "✉️" },
                  { title: "Chat with Owner", desc: "Discuss the details through our secure messaging.", icon: "💬" },
                  { title: "Owner Approves", desc: "The owner accepts your request to lend or sell.", icon: "✅" },
                  { title: "Meet & Exchange", desc: "Meet up locally to exchange the book safely.", icon: "🤝" },
                  { title: "Return on Time", desc: "Bring the book back when you're finished reading.", icon: "⏳" }
                ].map((step, index) => (
                  <div key={index} className="bg-white rounded-2xl p-6 border border-zinc-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center">
                    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center text-2xl mb-4 shadow-sm border border-indigo-100">
                      {step.icon}
                    </div>
                    <div className="text-xs font-black text-zinc-400 mb-1 tracking-widest uppercase">Step {index + 1}</div>
                    <h4 className="font-bold text-lg text-zinc-900 mb-2">{step.title}</h4>
                    <p className="text-sm text-zinc-500">{step.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* About Us Section */}
            <section id="about-us" className="mt-24 mb-12 bg-white rounded-[2.5rem] p-10 md:p-16 border border-gray-100 shadow-sm">
              <div className="max-w-3xl mx-auto text-center">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200">
                  <span>About LitLink</span>
                </div>
                <h2 className="text-3xl md:text-5xl font-black text-gray-900 mb-8 tracking-tight">Our Story & Core Beliefs</h2>
                <div className="space-y-6 text-lg text-gray-600 leading-relaxed">
                  <p className="font-extrabold text-gray-900 text-xl md:text-2xl leading-tight">
                    "LitLink was created with a simple but powerful belief: <br /> Books are meant to be shared, not stored. Knowledge grows when it moves."
                  </p>
                  <p>
                    We are a community-driven platform that transforms personal bookshelves into a shared library within your own network. Instead of letting finished books gather dust—or buying duplicate copies that friends and classmates already own—LitLink helps you borrow, lend, and discover books effortlessly.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-8 text-center">
                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:shadow-md transition duration-300">
                      <h4 className="font-bold text-gray-900 mb-2">Save Money</h4>
                      <p className="text-sm text-gray-500">Read more without spending more.</p>
                    </div>
                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:shadow-md transition duration-300">
                      <h4 className="font-bold text-gray-900 mb-2">Reduce Waste</h4>
                      <p className="text-sm text-gray-500">Every finished book gets a second life.</p>
                    </div>
                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:shadow-md transition duration-300">
                      <h4 className="font-bold text-gray-900 mb-2">Grow Together</h4>
                      <p className="text-sm text-gray-500">Sharing knowledge helps everyone.</p>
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
              onBorrowRequest={handleBorrowRequest}
              requestingId={requestingId}
              onMessageOwner={handleMessageOwner}
            />
          </div>
        )}
        {currentTab === 'messages' && (
          <div className="animate-fade-in flex-1">
            <Messages user={user} targetUserUid={chatTargetUid} targetUserName={chatTargetName} />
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

      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchBooks}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSuccess={async () => {
          if (user) {
            const profile = await apiFetch('/api/users/sync', { method: 'POST', body: JSON.stringify({ username: user?.displayName }) });
            setUserProfile(profile);
          }
        }}
        userProfile={userProfile}
      />

      <Footer />
    </div>
  );
}
