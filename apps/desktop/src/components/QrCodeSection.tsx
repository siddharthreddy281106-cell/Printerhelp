import { useEffect, useState } from 'react';
import type { Shop } from '@printerhelp/shared';
import { Download, Printer, QrCode, RefreshCw } from 'lucide-react';
import { getCustomerWebBaseUrl } from '../lib/desktop-api';
import { downloadQrPosterPdf, generateQrDataUrl } from '../lib/qr-poster';
import { ConfirmDialog } from './ConfirmDialog';

interface QrCodeSectionProps {
  shop: Shop;
  onRegenerateQr: () => Promise<void>;
}

export function QrCodeSection({ shop, onRegenerateQr }: QrCodeSectionProps) {
  const customerUrl = `${getCustomerWebBaseUrl()}/shop/${encodeURIComponent(shop.shopCode)}`;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(customerUrl, 640)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [customerUrl]);

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${shop.shopCode}-qr.png`;
    link.click();
  };

  const handleDownloadPoster = async () => {
    setBusy(true);
    try {
      await downloadQrPosterPdf({
        shopName: shop.name,
        shopCode: shop.shopCode,
        customerUrl,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Shop QR Code</h2>
            <p className="mt-1 text-sm text-slate-600">
              Print and place this QR poster at your counter so customers can upload documents
              directly.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            QR Version #{shop.qrVersion}
          </span>
        </div>

        <div className="mt-6 grid gap-8 md:grid-cols-[20rem_1fr]">
          {/* Printable Poster Preview */}
          <div className="flex flex-col items-center rounded-2xl border-2 border-slate-200 bg-slate-50 p-6 text-center">
            <span className="rounded-full bg-blue-600 px-4 py-1 text-xs font-bold tracking-wider text-white">
              SCAN &amp; PRINT
            </span>
            <h3 className="mt-3 text-lg font-bold text-slate-900">{shop.name}</h3>
            <p className="text-xs text-slate-600">Upload your documents here.</p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${shop.name}`}
                  className="h-52 w-52"
                />
              ) : (
                <div className="flex h-52 w-52 items-center justify-center text-slate-400">
                  <QrCode className="h-12 w-12" aria-hidden="true" />
                </div>
              )}
            </div>

            <p className="mt-4 text-sm font-bold text-slate-900">
              Scan. Upload. Collect.
            </p>
          </div>

          {/* Actions & Details */}
          <div className="flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Shop Name
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">{shop.name}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Unique Customer Upload URL
                </p>
                <p className="mt-1 break-all rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-800">
                  {customerUrl}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!qrDataUrl}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download QR (PNG)</span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadPoster()}
                disabled={busy}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? 'Generating PDF…' : 'Download Printable Poster (PDF)'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print QR</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Regenerate QR</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Regenerate Shop QR Code?"
        description="Regenerating creates a new shop code and invalidates any previously printed QR posters. You will need to print and display the new QR code at your counter."
        confirmLabel="Regenerate QR"
        destructive
        onConfirm={() => {
          setConfirmOpen(false);
          void onRegenerateQr();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
