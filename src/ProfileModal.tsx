import React, { useState, useEffect } from 'react';
import { apiFetch, geocodeAddress } from './api';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <div className="mb-8 bg-indigo-50 p-6 rounded-xl border border-indigo-100 flex items-center gap-4">
          <div className="w-16 h-16 bg-indigo-600 text-white rounded-full flex items-center justify-center text-2xl font-bold shadow-sm">
            {userProfile?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">{userProfile?.username}</h3>
            <p className="text-sm text-gray-600">{userProfile?.email}</p>
            <p className="text-sm text-gray-500 mt-1">Member since: {new Date(userProfile?.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <label className="block text-sm font-semibold text-gray-700 mb-1">Your Location (Address, Zip, or City)</label>
          <div className="flex gap-3">
            <input 
              required
              type="text" 
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg" 
              placeholder="e.g. 10001, New York"
            />
            <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 shadow-sm">
              {loading ? 'Saving...' : 'Update'}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">This will be used to show you nearby books.</p>
        </form>

        <h3 className="text-xl font-bold text-gray-900 mb-4">My Books ({userProfile?.books?.length || 0})</h3>
        {userProfile?.books && userProfile.books.length > 0 ? (
          <div className="space-y-3">
            {userProfile.books.map((book: any) => (
              <div key={book.book_id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                <div>
                  <h4 className="font-bold text-gray-800">{book.title}</h4>
                  <p className="text-xs text-gray-500">{book.author} • {book.transaction_type}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-bold rounded-full ${book.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>
                  {book.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">You haven't listed any books yet.</p>
        )}
      </div>
    </div>
  );
}
