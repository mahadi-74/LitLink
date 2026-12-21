import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { BOOK_GENRES } from '../lib/format';
import { compressCoverImage } from '../lib/image';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  Image as ImageIcon,
  Plus,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

type ConditionCode = 'NEW' | 'GOOD' | 'FAIR' | 'POOR';
type TransactionCode = 'FREE_LEND' | 'PAID_LEND' | 'SELL' | 'GIVE';

interface FormState {
  title: string;
  author: string;
  genre: string;
  condition: ConditionCode;
  isbn: string;
  transaction_type: TransactionCode;
  price: string;
}

interface UploadedPhoto {
  id: string;
  file: File;
  preview: string;
  originalSize: number;
  compressedSize: number;
  format: 'webp' | 'jpeg' | 'original';
}

type FieldErrors = Partial<Record<'title' | 'author' | 'isbn' | 'price' | 'cover', string>>;

const MIN_IMAGES = 1;
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const INITIAL_FORM: FormState = {
  title: '',
  author: '',
  genre: 'Fiction',
  condition: 'NEW',
  isbn: '',
  transaction_type: 'FREE_LEND',
  price: '',
};

const CONDITION_OPTIONS: { value: ConditionCode; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'POOR', label: 'Well-worn' },
];

const SHARING_MODES: { value: TransactionCode; label: string; hint: string }[] = [
  { value: 'FREE_LEND', label: 'Free Lend', hint: 'Free to borrow' },
  { value: 'PAID_LEND', label: 'Paid Lend', hint: 'Borrow with fee' },
  { value: 'SELL', label: 'For Sale', hint: 'Sell locally' },
  { value: 'GIVE', label: 'Giveaway', hint: 'Free to keep' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isValidIsbn(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]/g, '');
  if (!cleaned) return true;
  return /^(?:\d{9}[\dXx]|\d{13})$/.test(cleaned);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image preview.'));
    };
    reader.onerror = () => reject(new Error('Could not read image preview.'));
    reader.readAsDataURL(file);
  });
}

export default function AddBookModal({ isOpen, onClose, onSuccess }: AddBookModalProps) {
  const [formData, setFormData] = useState<FormState>(INITIAL_FORM);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [compressingImage, setCompressingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverDropzoneRef = useRef<HTMLLabelElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const authorInputRef = useRef<HTMLInputElement>(null);
  const isbnInputRef = useRef<HTMLInputElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const loadingRef = useRef(loading);
  loadingRef.current = loading;
  const backdropMouseDownRef = useRef(false);

  const needsPrice =
    formData.transaction_type === 'PAID_LEND' || formData.transaction_type === 'SELL';

  // Lock background scroll, manage focus arrival/restoration, and bind Escape dismissal
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loadingRef.current) onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocusedRef.current?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setError('');
    clearFieldError('cover');

    const remaining = MAX_IMAGES - photos.length;
    if (remaining <= 0) {
      const msg = `You can upload up to ${MAX_IMAGES} photos per listing.`;
      setFieldErrors((prev) => ({ ...prev, cover: msg }));
      resetFileInput();
      return;
    }

    const slice = incoming.slice(0, remaining);
    const warnings: string[] = [];

    if (incoming.length > remaining) {
      warnings.push(
        `You can upload up to ${MAX_IMAGES} photos. Only the first ${remaining} ${remaining === 1 ? 'photo was' : 'photos were'} added.`
      );
    }

    setCompressingImage(true);
    try {
      const added: UploadedPhoto[] = [];

      for (const file of slice) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          warnings.push(`"${file.name}" skipped — use PNG, JPG, or WEBP.`);
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          warnings.push(`"${file.name}" skipped — must be 5 MB or smaller.`);
          continue;
        }
        try {
          const result = await compressCoverImage(file, {
            maxWidth: 800,
            maxHeight: 1200,
            quality: 0.82,
          });
          const preview = await readAsDataUrl(result.file);
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file: result.file,
            preview,
            originalSize: result.originalSize,
            compressedSize: result.compressedSize,
            format: result.format,
          });
        } catch {
          warnings.push(`Could not process "${file.name}". Please try another image.`);
        }
      }

      if (added.length > 0) {
        setPhotos((prev) => [...prev, ...added].slice(0, MAX_IMAGES));
      }
      if (warnings.length > 0) {
        const msg = warnings.join(' ');
        setFieldErrors((prev) => ({ ...prev, cover: msg }));
      }
    } finally {
      setCompressingImage(false);
      resetFileInput();
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void processFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!loading && !compressingImage) setIsDragging(true);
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
    if (loading || compressingImage) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    clearFieldError('cover');
    resetFileInput();
  };

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const title = formData.title.trim();
    const author = formData.author.trim();
    const isbn = formData.isbn.trim();

    if (!title) {
      errors.title = 'Please enter a book title.';
    }
    if (!author) {
      errors.author = 'Please enter the author name.';
    }
    if (isbn && !isValidIsbn(isbn)) {
      errors.isbn = 'Enter a 10- or 13-digit ISBN (hyphens allowed), or leave blank.';
    }
    if (needsPrice) {
      const numericPrice = Number(formData.price);
      if (!formData.price.trim() || !Number.isFinite(numericPrice) || numericPrice < 1) {
        errors.price = 'Enter an amount of at least ৳1.';
      }
    }
    if (photos.length < MIN_IMAGES) {
      errors.cover = 'Please upload at least 1 photo of the book.';
    }
    return errors;
  };

  const focusFirstInvalid = (errors: FieldErrors) => {
    if (errors.title) titleInputRef.current?.focus();
    else if (errors.author) authorInputRef.current?.focus();
    else if (errors.isbn) isbnInputRef.current?.focus();
    else if (errors.price) priceInputRef.current?.focus();
    else if (errors.cover) {
      coverDropzoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      fileInputRef.current?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || compressingImage) return;

    setError('');
    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(errors);
      return;
    }

    setLoading(true);

    try {
      const uploadedUrls: string[] = [];

      if (photos.length > 0) {
        const imgBbApiKey = import.meta.env.VITE_IMGBB_API_KEY;
        if (!imgBbApiKey) {
          throw new Error(
            'Photo upload is temporarily unavailable. Please try again later.'
          );
        }

        for (let i = 0; i < photos.length; i++) {
          setUploadProgress({ current: i + 1, total: photos.length });
          const imgData = new FormData();
          imgData.append('image', photos[i].file);

          const uploadRes = await fetch(`https://api.imgbb.com/1/upload?key=${imgBbApiKey}`, {
            method: 'POST',
            body: imgData,
          });

          let uploadData: any = null;
          try {
            uploadData = await uploadRes.json();
          } catch {
            throw new Error(
              `Could not upload photo ${i + 1}. Please try a different image or remove it.`
            );
          }

          if (uploadRes.ok && uploadData?.success && uploadData?.data?.url) {
            uploadedUrls.push(uploadData.data.url);
          } else {
            throw new Error(
              `Could not upload photo ${i + 1}. Please try a different image or remove it.`
            );
          }
        }
      }

      if (uploadedUrls.length < MIN_IMAGES) {
        throw new Error('Please upload at least 1 photo of the book.');
      }

      setUploadProgress(null);
      const submittedTitle = formData.title.trim();
      const submittedAuthor = formData.author.trim();
      const submittedIsbn = formData.isbn.trim();
      const submittedPrice = needsPrice ? Math.round(Number(formData.price) * 100) / 100 : null;

      await apiFetch('/api/books', {
        method: 'POST',
        body: JSON.stringify({
          title: submittedTitle,
          author: submittedAuthor,
          genre: formData.genre,
          condition: formData.condition,
          isbn: submittedIsbn || null,
          transaction_type: formData.transaction_type,
          price: submittedPrice,
          cover_url: uploadedUrls[0],
          cover_urls: uploadedUrls,
        }),
      });

      setFormData(INITIAL_FORM);
      setFieldErrors({});
      setPhotos([]);
      resetFileInput();
      onClose();
      onSuccess(
        `"${submittedTitle}" was submitted for admin approval. You can check its status in My Profile.`
      );
    } catch (err: any) {
      setError(err?.message || 'Could not add your book. Please try again.');
    } finally {
      setLoading(false);
      setUploadProgress(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === 'title' || name === 'author' || name === 'isbn' || name === 'price') {
      clearFieldError(name);
    }
  };

  const selectSharingMode = (mode: TransactionCode) => {
    setFormData((prev) => ({
      ...prev,
      transaction_type: mode,
      price: mode === 'PAID_LEND' || mode === 'SELL' ? prev.price : '',
    }));
    if (mode === 'FREE_LEND' || mode === 'GIVE') {
      clearFieldError('price');
    }
  };

  const fieldClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 bg-gray-50 border rounded-lg text-sm text-gray-900 placeholder:text-gray-500 transition-colors focus:bg-white ${
      hasError
        ? 'border-red-500 focus:border-red-600 focus-visible:ring-red-600'
        : 'border-gray-300 hover:border-gray-400 focus:border-blue-600'
    }`;

  const primaryPhoto = photos[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-gray-900/45 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-book-modal-title"
      aria-describedby="add-book-modal-subtitle"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget && !loading) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-overlay border border-gray-200 w-full max-w-2xl max-h-[94vh] flex flex-col overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-gray-200 bg-gray-50/70 flex items-start justify-between gap-4 flex-shrink-0">
          <div>
            <h2
              id="add-book-modal-title"
              className="font-serif text-xl font-bold text-gray-900 tracking-tight"
            >
              List a Book
            </h2>
            <p id="add-book-modal-subtitle" className="text-sm text-gray-600 mt-0.5">
              Share a physical copy with readers in your neighborhood.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close list a book dialog"
            className="p-2 -mr-1 -mt-0.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-200/70 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body + Pinned Footer */}
        <form onSubmit={handleSubmit} noValidate autoComplete="off" className="flex flex-col flex-1 min-h-0">
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 text-red-800 border border-red-200 rounded-lg text-sm font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Section 1: Photos (1–5) + Core Book Details */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              {/* Left Column: Multi-Photo Uploader (up to 5 WebP photos) */}
              <div className="sm:col-span-4">
                <div className="flex items-baseline justify-between mb-1.5">
                  <label
                    htmlFor="book-cover-input"
                    className="text-sm font-semibold text-gray-900"
                  >
                    Photos <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <span className="text-xs font-medium text-gray-600 tabular-nums">
                    {photos.length} / {MAX_IMAGES}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  id="book-cover-input"
                  type="file"
                  multiple
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.cover)}
                  aria-describedby={fieldErrors.cover ? 'book-cover-error' : undefined}
                  className="sr-only peer"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={loading || compressingImage || photos.length >= MAX_IMAGES}
                  onChange={handleImageChange}
                />

                {compressingImage ? (
                  <div className="flex flex-col items-center justify-center w-full h-36 sm:h-[214px] border border-dashed border-blue-300 bg-blue-50/50 rounded-lg text-center px-3">
                    <span
                      className="animate-spin h-6 w-6 border-2 border-blue-200 border-t-blue-600 rounded-full mb-2.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-semibold text-gray-900">Optimizing photos...</p>
                    <p className="text-xs text-gray-600 mt-1">Resizing &amp; converting to WebP</p>
                  </div>
                ) : primaryPhoto ? (
                  <div className="space-y-2">
                    {/* Primary cover preview */}
                    <div className="relative w-full h-36 sm:h-[146px] bg-gray-100 rounded-lg overflow-hidden border border-gray-200 flex items-center justify-center p-2">
                      <img
                        src={primaryPhoto.preview}
                        alt="Main book cover preview"
                        className="max-w-full max-h-full object-contain drop-shadow-sm"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-gray-900/75 text-white text-xs font-semibold">
                        Cover
                      </span>
                      <button
                        type="button"
                        onClick={() => removePhoto(primaryPhoto.id)}
                        disabled={loading}
                        aria-label="Remove cover photo"
                        className="absolute top-2 right-2 bg-white text-gray-700 hover:text-gray-900 p-1.5 rounded-full shadow-resting border border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Thumbnail strip + Add tile (slots 2–5) */}
                    <div className="grid grid-cols-5 gap-1.5">
                      {photos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className={`relative aspect-square rounded-md overflow-hidden border bg-gray-100 ${
                            idx === 0 ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-200'
                          }`}
                          title={`${formatFileSize(photo.compressedSize)}${photo.format === 'webp' ? ' WebP' : ''}`}
                        >
                          <img
                            src={photo.preview}
                            alt={`Book photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => removePhoto(photo.id)}
                              disabled={loading}
                              aria-label={`Remove photo ${idx + 1}`}
                              className="absolute -top-1 -right-1 w-6 h-6 flex items-center justify-center bg-white/95 text-gray-800 hover:text-red-600 rounded-full border border-gray-300 shadow-resting leading-none"
                            >
                              <X className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}

                      {photos.length < MAX_IMAGES && (
                        <label
                          htmlFor="book-cover-input"
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          aria-label="Add more photos"
                          className={`aspect-square rounded-md border border-dashed flex items-center justify-center cursor-pointer transition-colors ${
                            isDragging
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </label>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 tabular-nums">
                      {formatFileSize(
                        photos.reduce((sum, p) => sum + p.compressedSize, 0)
                      )}{' '}
                      total · WebP
                    </p>
                  </div>
                ) : (
                  <label
                    ref={coverDropzoneRef}
                    htmlFor="book-cover-input"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center w-full h-36 sm:h-[214px] border border-dashed rounded-lg cursor-pointer transition-colors text-center px-3 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2 ${
                      fieldErrors.cover
                        ? 'border-red-400 bg-red-50/50'
                        : isDragging
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-gray-400'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center mb-2.5 shadow-resting ${
                        isDragging
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-gray-200 text-blue-600'
                      }`}
                    >
                      {isDragging ? (
                        <BookOpen className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-900 leading-snug">
                      {isDragging ? 'Drop photos here' : 'Upload 1–5 photos'}
                    </p>
                    <p className="text-xs text-gray-600 mt-1 leading-snug">
                      Drag &amp; drop or browse
                    </p>
                    <p className="text-xs text-gray-600 mt-1.5">PNG, JPG, WEBP · max 5 MB</p>
                    <p className="text-xs text-gray-600">Auto-resized to WebP</p>
                  </label>
                )}

                {fieldErrors.cover && (
                  <p id="book-cover-error" role="alert" className="text-xs font-medium text-red-700 mt-1.5">
                    {fieldErrors.cover}
                  </p>
                )}
              </div>

              {/* Right Column: Title, Author, Genre, ISBN */}
              <div className="sm:col-span-8 space-y-4">
                <div>
                  <label
                    htmlFor="book-title-input"
                    className="block text-sm font-semibold text-gray-900 mb-1.5"
                  >
                    Book title <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={titleInputRef}
                    id="book-title-input"
                    required
                    type="text"
                    name="title"
                    autoComplete="off"
                    value={formData.title}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.title)}
                    aria-describedby={fieldErrors.title ? 'book-title-error' : undefined}
                    className={fieldClass(Boolean(fieldErrors.title))}
                    placeholder="e.g. Clean Code"
                  />
                  {fieldErrors.title && (
                    <p id="book-title-error" className="text-xs font-medium text-red-700 mt-1">
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="book-author-input"
                    className="block text-sm font-semibold text-gray-900 mb-1.5"
                  >
                    Author <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={authorInputRef}
                    id="book-author-input"
                    required
                    type="text"
                    name="author"
                    autoComplete="off"
                    value={formData.author}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.author)}
                    aria-describedby={fieldErrors.author ? 'book-author-error' : undefined}
                    className={fieldClass(Boolean(fieldErrors.author))}
                    placeholder="e.g. Robert C. Martin"
                  />
                  {fieldErrors.author && (
                    <p id="book-author-error" className="text-xs font-medium text-red-700 mt-1">
                      {fieldErrors.author}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                  <div>
                    <label
                      htmlFor="book-genre-select"
                      className="block text-sm font-semibold text-gray-900 mb-1.5"
                    >
                      Genre
                    </label>
                    <div className="relative">
                      <select
                        id="book-genre-select"
                        name="genre"
                        value={formData.genre}
                        onChange={handleChange}
                        className={`${fieldClass(false)} pr-9 appearance-none cursor-pointer`}
                      >
                        {BOOK_GENRES.map((genre) => (
                          <option key={genre} value={genre}>
                            {genre}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-gray-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between mb-1.5">
                      <label
                        htmlFor="book-isbn-input"
                        className="text-sm font-semibold text-gray-900"
                      >
                        ISBN
                      </label>
                      <span className="text-xs text-gray-600">Optional</span>
                    </div>
                    <input
                      ref={isbnInputRef}
                      id="book-isbn-input"
                      type="text"
                      name="isbn"
                      autoComplete="off"
                      value={formData.isbn}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.isbn)}
                      aria-describedby={fieldErrors.isbn ? 'book-isbn-error' : undefined}
                      className={`${fieldClass(Boolean(fieldErrors.isbn))} tabular-nums`}
                      placeholder="978-0-13-235088-4"
                    />
                    {fieldErrors.isbn && (
                      <p id="book-isbn-error" className="text-xs font-medium text-red-700 mt-1">
                        {fieldErrors.isbn}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Hairline-Separated Condition & Sharing Terms */}
            <div className="pt-5 border-t border-gray-200 space-y-4">
              <fieldset>
                <legend className="text-sm font-semibold text-gray-900 mb-2">
                  Condition
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CONDITION_OPTIONS.map((opt) => {
                    const selected = formData.condition === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, condition: opt.value }))
                        }
                        className={`px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                          selected
                            ? 'bg-blue-50 border-blue-600 text-blue-700'
                            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-gray-900 mb-2">
                  Sharing mode
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SHARING_MODES.map((mode) => {
                    const selected = formData.transaction_type === mode.value;
                    return (
                      <button
                        key={mode.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectSharingMode(mode.value)}
                        className={`text-left px-3 py-2.5 rounded-lg border transition-colors flex flex-col justify-center ${
                          selected
                            ? 'bg-blue-50 border-blue-600 text-blue-700'
                            : 'bg-white border-gray-300 text-gray-900 hover:bg-gray-50 hover:border-gray-400'
                        }`}
                      >
                        <span className="block text-sm font-semibold leading-tight">
                          {mode.label}
                        </span>
                        <span
                          className={`block text-xs mt-0.5 leading-snug ${
                            selected ? 'text-blue-700' : 'text-gray-600'
                          }`}
                        >
                          {mode.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Conditional Borrow Fee / Sale Price (BDT ৳) + Offline Notice */}
              {needsPrice && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="book-price-input"
                      className="block text-sm font-semibold text-gray-900 mb-1.5"
                    >
                      {formData.transaction_type === 'PAID_LEND'
                        ? 'Borrow fee (BDT)'
                        : 'Sale price (BDT)'}{' '}
                      <span className="text-red-600" aria-hidden="true">*</span>
                    </label>
                    <div className="relative">
                      <span
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-600 pointer-events-none"
                        aria-hidden="true"
                      >
                        ৳
                      </span>
                      <input
                        ref={priceInputRef}
                        id="book-price-input"
                        required
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        name="price"
                        autoComplete="off"
                        onWheel={(e) => e.currentTarget.blur()}
                        value={formData.price}
                        onChange={handleChange}
                        aria-invalid={Boolean(fieldErrors.price)}
                        aria-describedby={
                          fieldErrors.price ? 'book-price-error' : 'book-price-help'
                        }
                        className={`${fieldClass(Boolean(fieldErrors.price))} pl-8 tabular-nums`}
                        placeholder="100"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-7 sm:pb-2.5">
                    {fieldErrors.price ? (
                      <p id="book-price-error" className="text-xs font-medium text-red-700">
                        {fieldErrors.price}
                      </p>
                    ) : (
                      <p id="book-price-help" className="text-xs text-gray-600 leading-relaxed">
                        Settled offline in person when you exchange the book — LitLink never charges online.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Subtle Flat Moderation Notice */}
              <p className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed pt-0.5">
                <ShieldCheck
                  className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  New listings are reviewed by an admin before appearing publicly. Track approval status anytime in{' '}
                  <strong className="font-semibold text-gray-900">My Profile</strong>.
                </span>
              </p>
            </div>
          </div>

          {/* Pinned Action Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-gray-200 bg-gray-50/70 flex items-center justify-end gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-semibold text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 active:scale-[0.98] transition shadow-resting disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || compressingImage}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg shadow-resting hover:bg-blue-700 active:scale-[0.98] transition disabled:opacity-50 inline-flex items-center gap-2"
            >
              {loading ? (
                <>
                  <span
                    className="animate-spin h-4 w-4 border-2 border-white/35 border-t-white rounded-full"
                    aria-hidden="true"
                  />
                  <span>
                    {uploadProgress
                      ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...`
                      : 'Saving listing...'}
                  </span>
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
