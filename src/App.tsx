import { useEffect, useState } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { auth, isFirebaseConfigured } from './lib/firebase'
import Dashboard from './pages/Dashboard'
import Auth from './pages/Auth'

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


  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full bg-red-50 border-l-4 border-red-500 rounded-r-xl shadow-md p-8">
          <h2 className="text-2xl font-bold text-red-700 mb-2">Firebase Missing</h2>
          <p className="text-red-600 mb-4">
            The application cannot start because Firebase environment variables are missing.
          </p>
          <ol className="list-decimal pl-5 text-sm text-gray-700 space-y-2">
            <li>Copy <code className="bg-white px-1 rounded">.env.example</code> to <code className="bg-white px-1 rounded">.env</code></li>
            <li>Fill in the <code className="bg-white px-1 rounded">VITE_FIREBASE_*</code> values</li>
            <li>Restart the development server</li>
          </ol>
        </div>
      </div>
    )
  }

  if (showAuthPage && !user) {
    return (
      <div className="relative">
        <button 
          onClick={() => setShowAuthPage(false)} 
          className="absolute top-4 left-4 z-10 text-gray-600 bg-white px-4 py-2 border border-gray-200 rounded-full shadow-sm hover:bg-gray-50 transition font-medium text-sm flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back
        </button>
        <Auth />
      </div>
    );
  }

  return <Dashboard onLoginClick={() => setShowAuthPage(true)} />;
}

export default App
