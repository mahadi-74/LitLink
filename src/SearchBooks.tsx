import React, { useState, useEffect } from 'react';
import { apiFetch, geocodeAddress } from './api';

interface SearchBooksProps {
  userProfile?: any;
  onBorrowRequest: (bookId: string) => void;
  requestingId: string | null;
}

export default function SearchBooks({ userProfile, onBorrowRequest, requestingId }: SearchBooksProps) {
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
    <div className="max-w-6xl mx-auto py-12 px-4">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-8">Advanced Search</h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Title or Keyword</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Harry Potter..." />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Genre</label>
            <select value={genre} onChange={e => setGenre(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
              <option value="">Any Genre</option>
              <option value="Fiction">Fiction</option>
              <option value="Non-Fiction">Non-Fiction</option>
              <option value="Science Fiction">Science Fiction</option>
              <option value="Fantasy">Fantasy</option>
              <option value="Romance">Romance</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Transaction Type</label>
            <select value={transactionType} onChange={e => setTransactionType(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
              <option value="">Any Type</option>
              <option value="FREE_LEND">Free to Borrow</option>
              <option value="PAID_LEND">Paid to Borrow</option>
              <option value="SELL">Buy</option>
              <option value="GIVE">Free Gift</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Max Price ($)</label>
            <input type="number" min="0" step="0.01" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Any price" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Near Location (Address/Zip)</label>
            <input type="text" value={locationAddress} onChange={e => setLocationAddress(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 10001, NY" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Radius (km): {radius}km</label>
            <input type="range" min="1" max="100" value={radius} onChange={e => setRadius(e.target.value)} className="w-full mt-3" />
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex justify-end mt-4">
            <button type="submit" disabled={loading} className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-lg shadow hover:bg-indigo-700 transition disabled:opacity-50">
              {loading ? 'Searching...' : 'Search Books'}
            </button>
          </div>
        </form>
      </div>

      {searched && (
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Search Results ({results.length})</h3>
          {results.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {results.map((book) => (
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
                    <span className="text-xs font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded-md">
                      {book.transaction_type === 'PAID_LEND' ? `$${book.price} to borrow` : 
                       book.transaction_type === 'SELL' ? `$${book.price} to buy` :
                       book.transaction_type === 'GIVE' ? 'Free Gift' : 'Free Borrow'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    <span className="font-medium text-gray-900">Owner:</span> {book.owner?.username || 'Anonymous'} <br/>
                    <span className="font-medium text-gray-900">Location:</span> {book.owner?.neighborhood || 'Unknown'}<br/>
                    <span className="font-medium text-gray-900">Condition:</span> {book.condition}
                  </p>
                  <button 
                    onClick={() => onBorrowRequest(book.book_id)}
                    disabled={requestingId === book.book_id}
                    className="w-full bg-gray-50 text-indigo-600 border border-indigo-200 font-semibold py-2 px-4 rounded-lg hover:bg-indigo-50 transition-colors disabled:opacity-50 flex justify-center items-center"
                  >
                    {requestingId === book.book_id ? 'Requesting...' : book.transaction_type === 'SELL' ? 'Buy' : book.transaction_type === 'GIVE' ? 'Claim' : 'Borrow'}
                  </button>
                </div>
              </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-500">
              No books found matching your criteria. Try expanding your search radius!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
