import { useEffect, useState } from 'react';
import { auth } from './firebase';
import { apiFetch } from './api';
import AddBookModal from './AddBookModal';

interface DashboardProps {
  onLoginClick?: () => void;
}

export default function Dashboard({ onLoginClick }: DashboardProps) {
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const user = auth.currentUser;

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
      // Refresh the books list after requesting (should remove it from AVAILABLE)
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
          await apiFetch('/api/users/sync', {
            method: 'POST',
            body: JSON.stringify({
              username: user?.displayName,
            })
          });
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

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <header className="max-w-6xl mx-auto flex justify-between items-center py-6 mb-10 border-b border-gray-200">
        <h1 className="text-3xl font-extrabold text-indigo-600 tracking-tight">LitLink</h1>
        
        <nav className="hidden md:flex gap-8 items-center">
          <a href="#" className="text-sm font-semibold text-gray-600 hover:text-indigo-600 transition">Home</a>
          <a href="#" className="text-sm font-semibold text-indigo-600 border-b-2 border-indigo-600 pb-1">Discover Books</a>
          <a href="#" className="text-sm font-semibold text-gray-600 hover:text-indigo-600 transition">Notifications</a>
          <a href="#" className="text-sm font-semibold text-gray-600 hover:text-indigo-600 transition">About Us</a>
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <button className="text-sm font-medium text-gray-700 hover:text-indigo-600 transition hidden sm:block">My Profile</button>
              <button 
                onClick={handleSignOut}
                className="text-sm text-indigo-600 hover:text-indigo-800 font-semibold transition bg-indigo-50 px-4 py-2 rounded-full"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button 
              onClick={onLoginClick}
              className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-full shadow hover:bg-indigo-700 transition"
            >
              Login
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Available in your community</h2>
          <button 
            onClick={handleAddBookClick}
            className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-full shadow hover:bg-indigo-700 hover:shadow-lg transition-all transform hover:-translate-y-0.5"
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
              <div key={book.book_id} className="bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-100 overflow-hidden transition-all duration-300 transform hover:-translate-y-1">
                <div className="h-48 bg-gradient-to-br from-indigo-100 to-purple-50 flex flex-col items-center justify-center p-4 text-center">
                   <h3 className="font-bold text-lg text-gray-800 line-clamp-2">{book.title}</h3>
                   <p className="text-sm text-gray-500 mt-2">by {book.author}</p>
                </div>
                <div className="p-5">
                  <div className="flex justify-between items-center mb-4">
                    <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full">
                      {book.genre}
                    </span>
                    <span className="text-xs text-gray-500">{book.condition} condition</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    <span className="font-medium text-gray-900">Owner:</span> {book.owner?.username || 'Anonymous'} <br/>
                    <span className="font-medium text-gray-900">Location:</span> {book.owner?.neighborhood || 'Unknown'}
                  </p>
                  <button 
                    onClick={() => handleBorrowRequest(book.book_id)}
                    disabled={requestingId === book.book_id}
                    className="w-full bg-gray-50 text-indigo-600 border border-indigo-200 font-semibold py-2 px-4 rounded-lg hover:bg-indigo-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                  >
                    {requestingId === book.book_id ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
                        Requesting...
                      </>
                    ) : 'Request Borrow'}
                  </button>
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
      </main>

      <AddBookModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSuccess={fetchBooks}
      />

      <footer className="max-w-6xl mx-auto mt-20 pt-8 pb-12 border-t border-gray-200 text-center text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} LitLink. All rights reserved.</p>
        <div className="mt-4 flex justify-center gap-6">
          <a href="#" className="hover:text-indigo-600 transition">Privacy Policy</a>
          <a href="#" className="hover:text-indigo-600 transition">Terms of Service</a>
          <a href="#" className="hover:text-indigo-600 transition">Contact</a>
        </div>
      </footer>
    </div>
  );
}
