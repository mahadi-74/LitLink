import React, { useRef, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { formatAuthError } from '../lib/format';
import { User, Mail, Lock, Eye, EyeOff, BookOpen, CheckCircle2 } from 'lucide-react';

type AuthFieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>;

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [resetMessage, setResetMessage] = useState('');

  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmPasswordInputRef = useRef<HTMLInputElement>(null);

  const clearFieldError = (field: keyof AuthFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleToggleMode = () => {
    setIsSignUp((prev) => !prev);
    setError('');
    setFieldErrors({});
    setResetMessage('');
  };

  const validateFields = (): AuthFieldErrors => {
    const errors: AuthFieldErrors = {};
    const cleanEmail = email.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    if (isSignUp && !name.trim()) {
      errors.name = 'Please enter your full name.';
    }
    if (!cleanEmail || !emailValid) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (isSignUp && password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (isSignUp && confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const focusFirstInvalid = (errors: AuthFieldErrors) => {
    if (errors.name) nameInputRef.current?.focus();
    else if (errors.email) emailInputRef.current?.focus();
    else if (errors.password) passwordInputRef.current?.focus();
    else if (errors.confirmPassword) confirmPasswordInputRef.current?.focus();
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');

    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(errors);
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(userCredential.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setResetMessage('');
    if (!email.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Enter your email address above first, then click Forgot password.',
      }));
      emailInputRef.current?.focus();
      return;
    }
    clearFieldError('email');
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetMessage(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setResetMessage('');
      setLoading(true);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="w-full flex flex-col items-center justify-center p-6 font-sans text-gray-600 animate-fade-in">
      <div className="flex items-center gap-2.5 mb-6">
        <div className="bg-blue-600 text-white p-2 rounded-lg shadow-resting">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="text-2xl font-bold tracking-tight text-gray-900">LitLink</span>
      </div>

      <div className="w-full max-w-[440px] bg-white p-7 sm:p-9 rounded-xl shadow-resting border border-gray-200">
        <div className="mb-7 text-center">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 mb-2 tracking-tight">
            {isSignUp ? 'Create an account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-gray-600">
            {isSignUp
              ? 'Join your neighborhood book-sharing library'
              : 'Sign in to borrow, list books, and message neighbors'}
          </p>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-800 p-3.5 rounded-lg mb-5 text-sm font-medium">
            {error}
          </div>
        )}

        {resetMessage && (
          <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3.5 rounded-lg mb-5 text-sm font-medium flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>{resetMessage}</span>
          </div>
        )}

        <form onSubmit={handleEmailAuth} noValidate className="space-y-4">
          {isSignUp && (
            <div className="space-y-1">
              <label htmlFor="auth-name-input" className="text-sm font-semibold text-gray-900">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <User size={18} aria-hidden="true" />
                </div>
                <input
                  ref={nameInputRef}
                  id="auth-name-input"
                  required
                  type="text"
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                  placeholder="Amina Rahman"
                  className={`w-full pl-10 pr-4 py-2.5 bg-gray-50 border rounded-lg focus:bg-white transition-colors text-gray-900 placeholder:text-gray-500 ${
                    fieldErrors.name
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-gray-300 hover:border-gray-400 focus:border-blue-600'
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p id="auth-name-error" role="alert" className="text-xs font-medium text-red-700 mt-1">
                  {fieldErrors.name}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email-input" className="text-sm font-semibold text-gray-900">
              Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Mail size={18} aria-hidden="true" />
              </div>
              <input
                ref={emailInputRef}
                id="auth-email-input"
                required
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email || error)}
                aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="name@example.com"
                className={`w-full pl-10 pr-4 py-2.5 bg-gray-50 border rounded-lg focus:bg-white transition-colors text-gray-900 placeholder:text-gray-500 ${
                  fieldErrors.email
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-gray-300 hover:border-gray-400 focus:border-blue-600'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p id="auth-email-error" role="alert" className="text-xs font-medium text-red-700 mt-1">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label htmlFor="auth-password-input" className="text-sm font-semibold text-gray-900">
                Password
              </label>
              {!isSignUp && (
                <button
                  type="button"
                  disabled={resetLoading}
                  onClick={handleForgotPassword}
                  className="text-xs text-blue-700 hover:text-blue-800 font-semibold underline underline-offset-2 disabled:opacity-50"
                >
                  {resetLoading ? 'Sending...' : 'Forgot password?'}
                </button>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Lock size={18} aria-hidden="true" />
              </div>
              <input
                ref={passwordInputRef}
                id="auth-password-input"
                required
                minLength={isSignUp ? 6 : undefined}
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                aria-invalid={Boolean(fieldErrors.password || error)}
                aria-describedby={
                  fieldErrors.password
                    ? 'auth-password-error'
                    : isSignUp
                      ? 'auth-password-hint'
                      : undefined
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                className={`w-full pl-10 pr-11 py-2.5 bg-gray-50 border rounded-lg focus:bg-white transition-colors text-gray-900 ${
                  fieldErrors.password
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-gray-300 hover:border-gray-400 focus:border-blue-600'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3 min-w-[40px] flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors rounded-r-lg"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="auth-password-error" role="alert" className="text-xs font-medium text-red-700 mt-1">
                {fieldErrors.password}
              </p>
            ) : (
              isSignUp && <p id="auth-password-hint" className="text-xs text-gray-600">At least 6 characters.</p>
            )}
          </div>

          {isSignUp && (
            <div className="space-y-1">
              <label htmlFor="auth-confirm-password-input" className="text-sm font-semibold text-gray-900">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Lock size={18} aria-hidden="true" />
                </div>
                <input
                  ref={confirmPasswordInputRef}
                  id="auth-confirm-password-input"
                  required
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  className={`w-full pl-10 pr-11 py-2.5 bg-gray-50 border rounded-lg focus:bg-white transition-colors text-gray-900 ${
                    fieldErrors.confirmPassword
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-gray-300 hover:border-gray-400 focus:border-blue-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 px-3 min-w-[40px] flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors rounded-r-lg"
                >
                  {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="auth-confirm-password-error" role="alert" className="text-xs font-medium text-red-700 mt-1">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 rounded-lg shadow-resting text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 transition"
          >
            {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-7 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-gray-600 font-semibold tracking-wide">
              OR {isSignUp ? 'SIGN UP' : 'CONTINUE'} WITH
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-5 w-full flex items-center justify-center gap-3 py-2.5 px-4 border border-gray-300 rounded-lg text-sm font-semibold text-gray-900 bg-white hover:bg-gray-50 hover:border-gray-400 shadow-resting transition-colors disabled:opacity-50"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Google
        </button>

        <div className="mt-7 text-center">
          <p className="text-sm text-gray-600">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={handleToggleMode}
              className="text-blue-700 hover:underline font-semibold transition-colors"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
