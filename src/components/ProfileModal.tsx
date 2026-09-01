import React, { useState, useEffect } from 'react';
import { apiFetch, geocodeAddress } from '../lib/api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userProfile?: any;
}

export default function ProfileModal({ isOpen, onClose, onSuccess, userProfile }: ProfileModalProps) {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userProfile?.neighborhood) {
      setAddress(userProfile.neighborhood);
    }
  }, [userProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const coords = await geocodeAddress(address);
      const payload: any = { neighborhood: address };
      if (coords) {
        payload.latitude = coords.lat;
        payload.longitude = coords.lng;
      }
      
      await apiFetch('/api/users/sync', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      alert('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-[2rem] max-w-2xl w-full p-8 shadow-[0_8px_30px_rgb(0,0,0,0.08)] max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">My Profile</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 transition-colors">✕</button>
        </div>

        <div className="mb-8 bg-zinc-50 p-6 rounded-2xl border border-zinc-100 flex items-center gap-5">
          <div className="w-16 h-16 bg-zinc-900 text-white rounded-full flex items-center justify-center text-2xl font-bold shadow-md">
            {userProfile?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-zinc-900">{userProfile?.username || 'Anonymous'}</h3>
            <p className="text-zinc-500 text-sm">Member since: {new Date(userProfile?.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Your Location (Address, Zip, or City)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input 
              required
              type="text" 
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" 
              placeholder="e.g. 10001, New York"
            />
            <button type="submit" disabled={loading} className="px-6 py-3 rounded-xl font-bold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 shadow-md transition-colors">
              {loading ? 'Saving...' : 'Update'}
            </button>
          </div>
          <p className="text-xs text-zinc-500 mt-2">This will be used to show you nearby books.</p>
        </form>

        <h3 className="text-xl font-bold text-zinc-900 mb-4 tracking-tight">My Books ({userProfile?.books?.length || 0})</h3>
        {userProfile?.books && userProfile.books.length > 0 ? (
          <div className="space-y-3">
            {userProfile.books.map((book: any) => (
              <div key={book.book_id} className="flex justify-between items-center p-4 border border-zinc-100 rounded-2xl hover:bg-zinc-50 transition-colors shadow-sm">
                <div className="flex items-center gap-4">
                  {book.cover_url ? (
                    <img src={book.cover_url} alt={book.title} className="w-12 h-12 object-cover rounded-md shadow-sm border border-zinc-200" />
                  ) : (
                    <div className="w-12 h-12 bg-zinc-100 rounded-md border border-zinc-200 flex items-center justify-center">
                      <span className="text-zinc-400 text-xs font-bold">No img</span>
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-zinc-800">{book.title}</h4>
                    <p className="text-xs text-zinc-500 mt-1">{book.author} • {book.transaction_type}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 text-xs font-bold rounded-full ${book.status === 'AVAILABLE' ? 'bg-zinc-100 text-zinc-900' : 'bg-red-50 text-red-600'}`}>
                  {book.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">You haven't listed any books yet.</p>
        )}
      </div>
    </div>
  );
}
