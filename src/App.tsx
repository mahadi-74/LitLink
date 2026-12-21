import { lazy, Suspense, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { auth, isFirebaseConfigured } from './lib/firebase';
import Dashboard from './pages/Dashboard';

const Auth = lazy(() => import('./pages/Auth'));

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuthPage, setShowAuthPage] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setShowAuthPage(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-xl shadow-resting p-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-xl font-bold text-gray-900">Firebase Configuration Missing</h1>
          </div>
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">
            LitLink cannot start until Firebase environment variables are configured locally.
          </p>
          <ol className="list-decimal pl-5 text-sm text-gray-700 space-y-2">
            <li>Copy <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">.env.example</code> to <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">.env</code></li>
            <li>Fill in the <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">VITE_FIREBASE_*</code> values</li>
            <li>Restart the development server</li>
          </ol>
        </div>
      </div>
    );
  }

  if (showAuthPage && !user && !authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5">
          <button
            type="button"
            onClick={() => setShowAuthPage(false)}
            className="text-gray-700 bg-white px-4 py-2 border border-gray-300 rounded-lg shadow-resting hover:bg-gray-100 transition font-semibold text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to library
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <Suspense
            fallback={
              <div className="py-20 flex justify-center" role="status" aria-label="Loading sign in">
                <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600" />
              </div>
            }
          >
            <Auth />
          </Suspense>
        </div>
      </div>
    );
  }

  return <Dashboard user={user} onLoginClick={() => setShowAuthPage(true)} />;
}

export default App;
