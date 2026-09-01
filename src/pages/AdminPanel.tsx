import { useEffect, useState } from 'react';
import { getPendingBooks, approveBook, deleteBook } from '../lib/api';
import { Check, X, ShieldAlert } from 'lucide-react';

export default function AdminPanel() {
  const [pendingBooks, setPendingBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPending = async () => {
    try {
      setLoading(true);
      const books = await getPendingBooks();
      setPendingBooks(books);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to fetch pending books. You might not have Admin privileges.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await approveBook(id);
      setPendingBooks((prev) => prev.filter((b) => b.book_id !== id));
    } catch (error) {
      alert("Failed to approve book");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to reject and delete this book?")) {
      try {
        await deleteBook(id);
        setPendingBooks((prev) => prev.filter((b) => b.book_id !== id));
      } catch (error) {
        alert("Failed to delete book");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-700 mb-2">Access Denied</h2>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 sm:px-6 animate-fade-in">
      <div className="mb-8">
        <h2 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Admin Approval Panel</h2>
        <p className="text-zinc-500 mt-2">Review and approve books listed by users before they appear in the community.</p>
      </div>

      {pendingBooks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-100 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h3 className="text-xl font-bold text-zinc-900 mb-2">All caught up!</h3>
          <p className="text-zinc-500">There are no pending books waiting for approval.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pendingBooks.map((book) => (
            <div key={book.book_id} className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 flex-1 border-b border-zinc-100">
                <div className="flex justify-between items-start mb-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Pending
                  </span>
                  <span className="text-xs text-zinc-400">
                    {new Date(book.added_at).toLocaleDateString()}
                  </span>
                </div>
                
                <h3 className="text-lg font-bold text-zinc-900 mb-1 line-clamp-1">{book.title}</h3>
                <p className="text-sm text-zinc-500 mb-4">by {book.author}</p>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Owner:</span>
                    <span className="font-medium text-zinc-900">{book.owner?.username || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Genre:</span>
                    <span className="font-medium text-zinc-900">{book.genre}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Type:</span>
                    <span className="font-medium text-zinc-900">{book.transaction_type}</span>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-zinc-50 flex gap-3">
                <button
                  onClick={() => handleApprove(book.book_id)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={() => handleDelete(book.book_id)}
                  className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-semibold py-2 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
