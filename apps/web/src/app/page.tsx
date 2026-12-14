'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { QrCode, Search, ShieldCheck, Upload } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [trackingToken, setTrackingToken] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleTrackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = trackingToken.trim();
    if (cleaned.length < 8) {
      setError('Enter the tracking token from your order confirmation.');
      return;
    }
    setError(null);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 sm:px-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Printerhelp
          </span>
        </div>
        <nav aria-label="Primary">
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Admin Portal</span>
          </Link>
        </nav>
      </header>

      <main id="main-content" className="flex-1 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            Scan. Upload. Approve. Print.
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Fast, Private Printing Without Sharing Your Phone Number
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Scan the QR code at a registered printing shop counter to open that shop&apos;s
            upload page directly on your phone.
          </p>

          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            <li className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <QrCode className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>1. Scan Shop QR</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Opens the shop&apos;s unique page automatically in your browser.
              </p>
            </li>
            <li className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Upload className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>2. Upload &amp; Configure</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Choose PDF, DOC/DOCX, or image files with copies and page preferences.
              </p>
            </li>
            <li className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>3. Collect at Counter</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                The shop owner previews, confirms payment, and prints your job.
              </p>
            </li>
          </ol>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            Track an Existing Print Order
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Paste the secure tracking code shown after you submitted your print request.
          </p>

          <form onSubmit={handleTrackSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="tracking-token" className="block text-sm font-medium text-slate-800">
                Order Tracking Code
              </label>
              <input
                id="tracking-token"
                name="trackingToken"
                type="text"
                required
                minLength={8}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                value={trackingToken}
                onChange={(e) => {
                  setTrackingToken(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={error ? 'tracking-error' : undefined}
                placeholder="Enter your order tracking token"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3.5 py-2.5 text-base text-slate-900"
              />
              {error ? (
                <p id="tracking-error" className="mt-1.5 text-sm font-medium text-red-700">
                  Error: {error}
                </p>
              ) : null}
            </div>
            <div className="sm:self-end">
              <button
                type="submit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-700 sm:w-auto"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Track Order</span>
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
