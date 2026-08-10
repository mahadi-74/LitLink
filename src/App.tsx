import { useEffect, useState } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { auth, isFirebaseConfigured } from './firebase'
import Dashboard from './Dashboard'
import Auth from './Auth'

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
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

  if (user) {
    return <Dashboard />;
  }

  return <Auth />;
}

export default App
