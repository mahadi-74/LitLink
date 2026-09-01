import React, { useState, useEffect } from 'react';
import { apiFetch, geocodeAddress } from '../lib/api';

interface SearchBooksProps {
  userProfile?: any;
  onBorrowRequest: (bookId: string) => void;
  requestingId: string | null;
  onMessageOwner?: (uid: string, name: string) => void;
}

export default function SearchBooks({ userProfile, onBorrowRequest, requestingId, onMessageOwner }: SearchBooksProps) {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [radius, setRadius] = useState('10');
  const [locationAddress, setLocationAddress] = useState('');

  // Default location to user profile
  useEffect(() => {
    if (userProfile?.neighborhood && userProfile.neighborhood !== 'Unknown') {
      setLocationAddress(userProfile.neighborhood);
    }
  }, [userProfile]);

  // Fetch initial books
  useEffect(() => {
    const fetchInitialBooks = async () => {
      setLoading(true);
      try {
        const data = await apiFetch('/api/books');
        setResults(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialBooks();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    
    try {
      let lat, lng;
      // If location is provided and not 'Unknown', geocode it
      if (locationAddress && locationAddress.trim() !== 'Unknown' && radius) {
        if (userProfile?.neighborhood === locationAddress && userProfile?.latitude && userProfile?.longitude) {
          lat = userProfile.latitude;
          lng = userProfile.longitude;
        } else {
          const coords = await geocodeAddress(locationAddress);
          if (coords) {
            lat = coords.lat;
            lng = coords.lng;
          }
        }
      }

      const queryParams = new URLSearchParams();
      if (title) queryParams.append('title', title);
      if (genre) queryParams.append('genre', genre);
      if (transactionType) queryParams.append('transaction_type', transactionType);
      if (maxPrice) queryParams.append('maxPrice', maxPrice);
      if (lat && lng) {
        queryParams.append('lat', lat.toString());
        queryParams.append('lng', lng.toString());
        queryParams.append('radius', radius);
      }

      const data = await apiFetch(`/api/books?${queryParams.toString()}`);
      setResults(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 md:py-12 px-4">
      <div className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-100 mb-12">
        <h2 className="text-3xl font-extrabold text-zinc-900 mb-8 tracking-tight">Advanced Search</h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Title or Keyword</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" placeholder="Harry Potter..." />
          </div>
          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Genre</label>
            <select value={genre} onChange={e => setGenre(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors appearance-none">
              <option value="">Any Genre</option>
              <option value="Fiction">Fiction</option>
              <option value="Non-Fiction">Non-Fiction</option>
              <option value="Science Fiction">Science Fiction</option>
              <option value="Fantasy">Fantasy</option>
              <option value="Romance">Romance</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Transaction Type</label>
            <select value={transactionType} onChange={e => setTransactionType(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors appearance-none">
              <option value="">Any Type</option>
              <option value="FREE_LEND">Free to Borrow</option>
              <option value="PAID_LEND">Paid to Borrow</option>
              <option value="SELL">Buy</option>
              <option value="GIVE">Free Gift</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Max Price ($)</label>
            <input type="number" min="0" step="0.01" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" placeholder="Any price" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Near Location (Address/Zip)</label>
            <input type="text" value={locationAddress} onChange={e => setLocationAddress(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" placeholder="e.g. 10001, NY" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Radius (km): {radius}km</label>
            <input type="range" min="1" max="100" value={radius} onChange={e => setRadius(e.target.value)} className="w-full mt-4 accent-zinc-900" />
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex justify-end mt-6">
            <button type="submit" disabled={loading} className="px-10 py-3 bg-zinc-900 text-white font-bold rounded-xl shadow-md hover:bg-zinc-800 transition disabled:opacity-50">
              {loading ? 'Searching...' : 'Search Books'}
            </button>
          </div>
        </form>
      </div>

      <div className="animate-fade-in">
        <h3 className="text-2xl font-bold text-zinc-900 mb-8 tracking-tight">
          {searched ? `Search Results (${results.length})` : `Available in your community (${results.length})`}
        </h3>
          {results.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {results.map((book, index) => (
              <div key={book.book_id} className="bg-white rounded-2xl shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-zinc-100 overflow-hidden transition-all duration-300 transform hover:-translate-y-1 animate-slide-up" style={{ animationDelay: `${index * 0.05}s` }}>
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
                    <span className="block"><strong className="text-zinc-900 font-semibold">Owner:</strong> {book.owner?.username || 'Anonymous'}</span>
                    <span className="block"><strong className="text-zinc-900 font-semibold">Location:</strong> {book.owner?.neighborhood || 'Unknown'}</span>
                    <span className="block"><strong className="text-zinc-900 font-semibold">Condition:</strong> {book.condition}</span>
                  </p>
                  {userProfile?.user_id !== book.owner_id ? (
                    <div className="flex gap-2 w-full mt-2">
                      <button 
                        onClick={() => onBorrowRequest(book.book_id)}
                        disabled={requestingId === book.book_id}
                        className="flex-1 bg-white text-zinc-900 border-2 border-zinc-200 font-bold py-2 px-2 rounded-xl hover:border-zinc-900 transition-colors disabled:opacity-50 flex justify-center items-center text-sm"
                      >
                        {requestingId === book.book_id ? 'Wait...' : book.transaction_type === 'SELL' ? 'Buy' : book.transaction_type === 'GIVE' ? 'Claim' : 'Borrow'}
                      </button>
                      {book.owner?.firebase_uid && onMessageOwner && (
                        <button 
                          onClick={() => onMessageOwner(book.owner.firebase_uid, book.owner.username)}
                          className="flex-1 bg-zinc-900 text-white font-bold py-2 px-2 rounded-xl hover:bg-zinc-800 transition-colors flex justify-center items-center text-sm"
                        >
                          Message
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="w-full text-center py-2.5 text-zinc-500 font-semibold border-2 border-transparent">
                      Your Book
                    </div>
                  )}
                </div>
              </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-16 text-center text-zinc-500">
              No books found matching your criteria. Try expanding your search radius!
            </div>
          )}
        </div>
      </div>
  );
}
