import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { BOOK_GENRES } from '../lib/format';
import { Upload, X, Image as ImageIcon, ChevronDown, ShieldCheck } from 'lucide-react';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AddBookModal({ isOpen, onClose, onSuccess }: AddBookModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    genre: 'Fiction',
    condition: 'NEW',
    isbn: '',
    transaction_type: 'FREE_LEND',
    price: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const processFile = (file: File) => {
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, or WEBP).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Cover image must be 5 MB or smaller.');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      processFile(dropped);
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
          throw new Error('Cover image upload is temporarily unavailable. You can still submit your book without a cover photo.');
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
          throw new Error('Could not upload your cover photo. Please try a different image or submit without one.');
        }
      }

      const submittedTitle = formData.title.trim();
      await apiFetch('/api/books', {
        method: 'POST',
        body: JSON.stringify({ ...formData, title: submittedTitle, author: formData.author.trim(), cover_url }),
      });

      setFormData({
        title: '',
        author: '',
        genre: 'Fiction',
        condition: 'NEW',
        isbn: '',
        transaction_type: 'FREE_LEND',
        price: '',
      });
      clearImage();
      onClose();
      onSuccess(`"${submittedTitle}" was submitted for admin approval. You can check its status in My Profile.`);
    } catch (err: any) {
      setError(err.message || 'Could not add your book. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/45 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-book-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-overlay border border-zinc-200 w-full max-w-lg overflow-hidden transform transition-all animate-scale-in max-h-[90vh] flex flex-col">
        <div className="px-6 sm:px-8 py-5 border-b border-zinc-200/80 flex justify-between items-center bg-zinc-50">
          <h2 id="add-book-modal-title" className="text-xl font-extrabold text-zinc-900 tracking-tight">
            List a Book
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close list a book dialog"
            className="p-2 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto flex-1">
          {error && (
            <div role="alert" className="mb-5 p-4 bg-red-50 text-red-800 border border-red-200 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="space-y-5">
            {/* Image Upload Area */}
            <div>
              <label htmlFor="book-cover-input" className="block text-sm font-semibold text-zinc-700 mb-2">
                Book Cover Photo (Optional)
              </label>
              {imagePreview ? (
                <div className="relative w-full h-48 bg-zinc-100 rounded-xl overflow-hidden border border-zinc-200">
                  <img src={imagePreview} alt="Selected book cover preview" className="w-full h-full object-contain" />
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove cover photo"
                    className="absolute top-2 right-2 bg-white/95 text-zinc-800 p-2 rounded-full shadow-sm border border-zinc-200 hover:bg-white transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="book-cover-input"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                    <ImageIcon className="w-8 h-8 mb-2 text-zinc-600" aria-hidden="true" />
                    <p className="text-sm font-medium text-zinc-600">
                      <span className="text-zinc-900 font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">PNG, JPG, WEBP up to 5 MB</p>
                  </div>
                  <input id="book-cover-input" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                </label>
              )}
            </div>

            <div>
              <label htmlFor="book-title-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                Title
              </label>
              <input
                id="book-title-input"
                required
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900"
                placeholder="e.g. The Great Gatsby"
              />
            </div>

            <div>
              <label htmlFor="book-author-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                Author
              </label>
              <input
                id="book-author-input"
                required
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900"
                placeholder="e.g. F. Scott Fitzgerald"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="book-genre-select" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                  Genre
                </label>
                <div className="relative">
                  <select
                    id="book-genre-select"
                    name="genre"
                    value={formData.genre}
                    onChange={handleChange}
                    className="w-full px-4 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors appearance-none text-zinc-900"
                  >
                    {BOOK_GENRES.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-zinc-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
              </div>

              <div>
                <label htmlFor="book-condition-select" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                  Condition
                </label>
                <div className="relative">
                  <select
                    id="book-condition-select"
                    name="condition"
                    value={formData.condition}
                    onChange={handleChange}
                    className="w-full px-4 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors appearance-none text-zinc-900"
                  >
                    <option value="NEW">New</option>
                    <option value="GOOD">Good</option>
                    <option value="FAIR">Fair</option>
                    <option value="POOR">Well-worn</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-zinc-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="book-isbn-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                ISBN (Optional)
              </label>
              <input
                id="book-isbn-input"
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900"
                placeholder="e.g. 978-0-7432-7356-5"
              />
            </div>

            <div>
              <label htmlFor="book-type-select" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                Sharing Mode
              </label>
              <div className="relative">
                <select
                  id="book-type-select"
                  name="transaction_type"
                  value={formData.transaction_type}
                  onChange={handleChange}
                  className="w-full px-4 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors appearance-none text-zinc-900"
                >
                  <option value="FREE_LEND">Free to Borrow</option>
                  <option value="PAID_LEND">Paid to Borrow</option>
                  <option value="SELL">Sell Book</option>
                  <option value="GIVE">Give Away (Free)</option>
                </select>
                <ChevronDown className="w-4 h-4 text-zinc-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            {(formData.transaction_type === 'PAID_LEND' || formData.transaction_type === 'SELL') && (
              <div>
                <label htmlFor="book-price-input" className="block text-sm font-semibold text-zinc-700 mb-1.5">
                  {formData.transaction_type === 'PAID_LEND' ? 'Borrow Fee ($)' : 'Sale Price ($)'}
                </label>
                <input
                  id="book-price-input"
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-colors text-zinc-900 tabular-nums"
                  placeholder="e.g. 5.00"
                />
                <p className="text-xs text-zinc-600 mt-1.5">
                  Settled offline in person when you exchange the book.
                </p>
              </div>
            )}

            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-600">
              <ShieldCheck className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                New listings are reviewed by an admin before appearing publicly. You can track approval status anytime in <strong>My Profile</strong>.
              </p>
            </div>
          </div>

          <div className="mt-7 flex justify-end gap-3 pt-5 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-2.5 font-semibold text-zinc-700 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 font-bold text-white bg-zinc-900 rounded-xl shadow-sm hover:bg-zinc-800 disabled:opacity-50 transition-colors inline-flex items-center gap-2"
            >
              {loading ? (
                <>
                  <span className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" aria-hidden="true" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Submit Book</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
