import { useState } from 'react';
import { apiFetch } from '../lib/api';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddBookModal({ isOpen, onClose, onSuccess }: AddBookModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    genre: '',
    condition: 'NEW',
    isbn: '',
    transaction_type: 'FREE_LEND',
    price: ''
  });
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let cover_url = null;
      
      if (imageFile) {
        const imgBbApiKey = import.meta.env.VITE_IMGBB_API_KEY;
        if (!imgBbApiKey) {
          throw new Error("ImgBB API key is missing. Please add VITE_IMGBB_API_KEY to your .env file.");
        }
        
        const imgData = new FormData();
        imgData.append('image', imageFile);
        
        const uploadRes = await fetch(`https://api.imgbb.com/1/upload?key=${imgBbApiKey}`, {
          method: 'POST',
          body: imgData,
        });
        
        const uploadData = await uploadRes.json();
        
        if (uploadData.success) {
          cover_url = uploadData.data.url;
        } else {
          throw new Error("Failed to upload image to ImgBB.");
        }
      }

      await apiFetch('/api/books', {
        method: 'POST',
        body: JSON.stringify({ ...formData, cover_url })
      });
      onSuccess();
      onClose();
      setFormData({ title: '', author: '', genre: '', condition: 'NEW', isbn: '', transaction_type: 'FREE_LEND', price: '' });
      clearImage();
    } catch (err: any) {
      setError(err.message || 'Failed to add book');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.08)] w-full max-w-lg overflow-hidden transform transition-all animate-scale-in max-h-[90vh] flex flex-col">
        <div className="px-8 py-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50">
          <h3 className="text-xl font-extrabold text-zinc-900 tracking-tight">Add a New Book</h3>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-900 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 overflow-y-auto flex-1">
          {error && (
            <div className="mb-5 p-4 bg-red-50 text-red-700 border border-red-100 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="space-y-5">
            {/* Image Upload Area */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">Book Cover Image</label>
              {imagePreview ? (
                <div className="relative w-full h-48 bg-zinc-100 rounded-xl overflow-hidden border border-zinc-200">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                  <button 
                    type="button" 
                    onClick={clearImage}
                    className="absolute top-2 right-2 bg-white/90 text-zinc-800 p-1.5 rounded-full shadow-sm hover:bg-white transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-200 border-dashed rounded-xl cursor-pointer bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <ImageIcon className="w-8 h-8 mb-2 text-zinc-400" />
                    <p className="text-sm font-medium text-zinc-600"><span className="text-zinc-900">Click to upload</span> or drag and drop</p>
                    <p className="text-xs text-zinc-500 mt-1">PNG, JPG, WEBP (Max 5MB)</p>
                  </div>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                </label>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Title</label>
              <input
                required
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors"
                placeholder="e.g. The Great Gatsby"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Author</label>
              <input
                required
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors"
                placeholder="e.g. F. Scott Fitzgerald"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Genre</label>
                <input
                  required
                  type="text"
                  name="genre"
                  value={formData.genre}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors"
                  placeholder="e.g. Fiction"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Condition</label>
                <select
                  name="condition"
                  value={formData.condition}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors appearance-none"
                >
                  <option value="NEW">New</option>
                  <option value="GOOD">Good</option>
                  <option value="FAIR">Fair</option>
                  <option value="POOR">Poor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-1.5">ISBN (Optional)</label>
              <input
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors"
                placeholder="e.g. 978-3-16-148410-0"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Transaction Type</label>
              <select
                name="transaction_type"
                value={formData.transaction_type}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors appearance-none"
              >
                <option value="FREE_LEND">Free to Borrow</option>
                <option value="PAID_LEND">Paid to Borrow</option>
                <option value="SELL">Sell Book</option>
                <option value="GIVE">Give Away (Free)</option>
              </select>
            </div>

            {(formData.transaction_type === 'PAID_LEND' || formData.transaction_type === 'SELL') && (
              <div>
                <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Price / Fee ($)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors"
                  placeholder="e.g. 10.00"
                />
              </div>
            )}
          </div>

          <div className="mt-8 flex justify-end space-x-3 pt-6 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 font-semibold text-zinc-600 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors focus:outline-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 font-bold text-white bg-zinc-900 rounded-xl shadow-md hover:bg-zinc-800 focus:outline-none disabled:opacity-50 transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Add Book
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
