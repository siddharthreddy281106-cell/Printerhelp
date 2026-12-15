import { useState, type FormEvent } from 'react';
import type { ShopAuthSessionDTO } from '@printerhelp/shared';
import { Eye, EyeOff, Printer } from 'lucide-react';
import { DesktopApiError, desktopApi } from '../lib/desktop-api';

interface AuthViewProps {
  onAuthenticated: (session: ShopAuthSessionDTO) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    const deviceInfo = {
      deviceName: typeof navigator !== 'undefined' ? navigator.platform || 'Windows Desktop' : 'Windows Desktop',
      osVersion: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'Windows',
      appVersion: import.meta.env.VITE_APP_VERSION ?? '0.1.0',
    };

    try {
      const session =
        mode === 'register'
          ? await desktopApi.registerShop({
              shopName: shopName.trim(),
              ownerName: ownerName.trim(),
              mobileNumber: mobileNumber.trim(),
              email: email.trim(),
              password,
              address: address.trim(),
              ...deviceInfo,
            })
          : await desktopApi.loginShop({
              email: email.trim(),
              password,
              ...deviceInfo,
            });
      onAuthenticated(session);
    } catch (err) {
      setError(
        err instanceof DesktopApiError
          ? err.message
          : 'Unable to complete authentication. Please verify your connection.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-8">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Printer className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {mode === 'register' ? 'Register Your Printing Shop' : 'Sign In to Printerhelp'}
            </h1>
            <p className="text-sm text-slate-600">
              Scan. Upload. Approve. Print.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-10 rounded-lg text-sm font-semibold ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            New Shop Setup
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-10 rounded-lg text-sm font-semibold ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Existing Shop Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' ? (
            <>
              <div>
                <label htmlFor="shop-name" className="block text-sm font-medium text-slate-800">
                  Shop Name
                </label>
                <input
                  id="shop-name"
                  name="shopName"
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. ABC Prints"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3.5 py-2 text-base text-slate-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="owner-name" className="block text-sm font-medium text-slate-800">
                    Owner Name
                  </label>
                  <input
                    id="owner-name"
                    name="ownerName"
                    type="text"
                    required
                    autoComplete="name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3.5 py-2 text-base text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="mobile" className="block text-sm font-medium text-slate-800">
                    Mobile Number
                  </label>
                  <input
                    id="mobile"
                    name="mobileNumber"
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3.5 py-2 text-base text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="shop-address" className="block text-sm font-medium text-slate-800">
                  Shop Address
                </label>
                <textarea
                  id="shop-address"
                  name="address"
                  rows={2}
                  required
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-400 px-3.5 py-2 text-base text-slate-900"
                />
              </div>
            </>
          ) : null}

          <div>
            <label htmlFor="shop-email" className="block text-sm font-medium text-slate-800">
              Email Address
            </label>
            <input
              id="shop-email"
              name="email"
              type="email"
              required
              autoComplete={mode === 'register' ? 'email' : 'username'}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3.5 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="shop-password" className="block text-sm font-medium text-slate-800">
              Password
            </label>
            <span id="pwd-hint" className="block text-xs text-slate-600">
              Minimum 8 characters.
            </span>
            <div className="relative mt-1">
              <input
                id="shop-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                aria-describedby="pwd-hint"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-400 px-3.5 py-2 pr-11 text-base text-slate-900"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
              Error: {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 w-full rounded-xl bg-blue-600 px-5 py-3 text-base font-bold text-white hover:bg-blue-700 disabled:bg-slate-400"
          >
            {submitting
              ? 'Please wait…'
              : mode === 'register'
                ? 'CREATE SHOP ACCOUNT & QR CODE'
                : 'SIGN IN'}
          </button>
        </form>
      </section>
    </main>
  );
}
