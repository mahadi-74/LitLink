import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, geocodeAddress } from '../lib/api';
import { BOOK_GENRES } from '../lib/format';
import BookCard, { BookItem } from '../components/BookCard';
import { AlertCircle, ChevronDown, RotateCcw, Search } from 'lucide-react';

interface SearchBooksProps {
  userProfile?: any;
  onRequestBook: (book: BookItem) => void;
  requestingId: string | null;
  onMessageOwner?: (uid: string, name: string) => void;
}

export default function SearchBooks({
  userProfile,
  onRequestBook,
  requestingId,
  onMessageOwner,
}: SearchBooksProps) {
  const [results, setResults] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geocodeWarning, setGeocodeWarning] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [radius, setRadius] = useState('10');
  const [locationAddress, setLocationAddress] = useState('');

  useEffect(() => {
    if (userProfile?.neighborhood && userProfile.neighborhood !== 'Unknown') {
      setLocationAddress(userProfile.neighborhood);
    }
  }, [userProfile]);

  const fetchInitialBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/api/books');
      setResults(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Could not load books right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialBooks();
  }, [fetchInitialBooks]);

  const runSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setSearched(true);
    setError(null);
    setGeocodeWarning(null);

    try {
      let lat: number | undefined;
      let lng: number | undefined;
      const trimmedLocation = locationAddress.trim();

      if (trimmedLocation && trimmedLocation.toLowerCase() !== 'unknown' && radius) {
        if (
          userProfile?.neighborhood === trimmedLocation &&
          userProfile?.latitude != null &&
          userProfile?.longitude != null
        ) {
          lat = userProfile.latitude;
          lng = userProfile.longitude;
        } else {
          const coords = await geocodeAddress(trimmedLocation);
          if (coords) {
            lat = coords.lat;
            lng = coords.lng;
          } else {
            setGeocodeWarning(
              `We couldn't find coordinates for "${trimmedLocation}". Showing matches without a distance radius—try a city or ZIP code (e.g. "10001, NY").`
            );
          }
        }
      }

      const queryParams = new URLSearchParams();
      if (title.trim()) queryParams.append('title', title.trim());
      if (genre) queryParams.append('genre', genre);
      if (transactionType) queryParams.append('transaction_type', transactionType);
      if (maxPrice) queryParams.append('maxPrice', maxPrice);
      if (lat !== undefined && lng !== undefined) {
        queryParams.append('lat', lat.toString());
        queryParams.append('lng', lng.toString());
        queryParams.append('radius', radius);
      }

      const data = await apiFetch(`/api/books?${queryParams.toString()}`);
      setResults(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const hasActiveFilters = Boolean(title || genre || transactionType || maxPrice || locationAddress.trim());

  const handleReset = () => {
    setTitle('');
    setGenre('');
    setTransactionType('');
    setMaxPrice('');
    setLocationAddress('');
    setRadius('10');
    setSearched(false);
    setGeocodeWarning(null);
    fetchInitialBooks();
  };

  const hasLocation = locationAddress.trim().length > 0 && locationAddress.trim().toLowerCase() !== 'unknown';

  return (
    <main className="max-w-6xl mx-auto py-8 md:py-12 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-200/80 mb-10">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-7">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Search &amp; Discover</h1>
            <p className="text-sm text-zinc-600 mt-1">
              Filter approved community books by title, genre, sharing mode, budget, and distance.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-700 hover:text-zinc-900 px-3.5 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>

        <form onSubmit={runSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="search-title-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Title or Keyword
            </label>
            <input
              id="search-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900"
              placeholder="e.g. The Great Gatsby"
            />
          </div>

          <div>
            <label htmlFor="search-genre-select" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Genre
            </label>
            <div className="relative">
              <select
                id="search-genre-select"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-4 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors appearance-none text-zinc-900"
              >
                <option value="">Any Genre</option>
                {BOOK_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="search-type-select" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Sharing Mode
            </label>
            <div className="relative">
              <select
                id="search-type-select"
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
                className="w-full px-4 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors appearance-none text-zinc-900"
              >
                <option value="">Any Mode</option>
                <option value="FREE_LEND">Free to Borrow</option>
                <option value="PAID_LEND">Paid to Borrow</option>
                <option value="SELL">Buy</option>
                <option value="GIVE">Free Gift</option>
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="search-max-price-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Max Price ($)
            </label>
            <input
              id="search-max-price-input"
              type="number"
              min="0"
              step="0.01"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900 tabular-nums"
              placeholder="Any price"
            />
          </div>

          <div>
            <label htmlFor="search-location-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Near Location (Address or ZIP)
            </label>
            <input
              id="search-location-input"
              type="text"
              value={locationAddress}
              onChange={(e) => setLocationAddress(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900"
              placeholder="e.g. 10001, NY"
            />
          </div>

          <div>
            <label htmlFor="search-radius-range" className="block text-sm font-semibold text-zinc-700 mb-1.5">
              Radius: <span className="tabular-nums">{radius} km</span>
            </label>
            <input
              id="search-radius-range"
              type="range"
              min="1"
              max="100"
              value={radius}
              disabled={!hasLocation}
              onChange={(e) => setRadius(e.target.value)}
              className="w-full mt-3 accent-indigo-600 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            />
            {!hasLocation && (
              <p className="text-xs text-zinc-600 mt-1">Enter a location to enable distance filtering.</p>
            )}
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-zinc-900 text-white font-bold rounded-xl shadow-resting hover:bg-zinc-800 active:scale-[0.98] transition disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'Searching...' : 'Search Books'}</span>
            </button>
          </div>
        </form>

        {geocodeWarning && (
          <div role="status" className="mt-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>{geocodeWarning}</span>
          </div>
        )}
      </div>

      <section className="animate-fade-in">
        <h2 className="text-2xl font-bold text-zinc-900 mb-6 tracking-tight tabular-nums">
          {searched ? `Search Results (${results.length})` : `Available in your community (${results.length})`}
        </h2>

        {loading ? (
          <div className="flex justify-center py-16" role="status" aria-label="Searching books">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
          </div>
        ) : error ? (
          <div role="alert" className="bg-white rounded-2xl border border-red-200 p-10 text-center max-w-xl mx-auto">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-lg font-bold text-zinc-900 mb-1">Could not complete search</h3>
            <p className="text-sm text-zinc-600 mb-5">{error}</p>
            <button
              type="button"
              onClick={() => (searched ? runSearch() : fetchInitialBooks())}
              className="px-6 py-2.5 bg-zinc-900 text-white font-semibold rounded-full hover:bg-zinc-800 transition text-sm"
            >
              Retry
            </button>
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {results.map((book, index) => (
              <div
                key={book.book_id}
                className="animate-slide-up"
                style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
              >
                <BookCard
                  book={book}
                  isOwner={userProfile?.user_id === book.owner_id}
                  requesting={requestingId === book.book_id}
                  onRequest={onRequestBook}
                  onMessageOwner={onMessageOwner}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-14 bg-white rounded-2xl border border-zinc-200/80 shadow-sm px-6">
            <p className="text-zinc-700 font-semibold text-base">No books matched your filters.</p>
            <p className="text-zinc-600 text-sm mt-1">Try widening your distance radius or clearing one of your filters.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 px-5 py-2.5 bg-zinc-900 text-white font-semibold rounded-full text-sm hover:bg-zinc-800 transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
