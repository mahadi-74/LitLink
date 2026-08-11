import React, { useState } from 'react';
import { apiFetch, geocodeAddress } from './api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentNeighborhood?: string;
}

export default function ProfileModal({ isOpen, onClose, onSuccess, currentNeighborhood }: ProfileModalProps) {
  const [address, setAddress] = useState(currentNeighborhood || '');
  const [loading, setLoading] = useState(false);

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
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">My Profile</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Your Location (Address, Zip, or City)</label>
            <input 
              required
              type="text" 
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg" 
              placeholder="e.g. 10001, New York"
            />
            <p className="text-xs text-gray-500 mt-1">This will be used to show you nearby books.</p>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg font-medium text-gray-600 hover:bg-gray-100">Cancel</button>
            <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
