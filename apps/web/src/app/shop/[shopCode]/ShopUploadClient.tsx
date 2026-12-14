'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  formatBytes,
  parsePageRange,
  sanitizeDisplayFilename,
  validateOrderFileBatch,
  type PrintPreferences,
  type PublicShopLandingDTO,
} from '@printerhelp/shared';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  MapPin,
  Printer,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ApiClientError, webApi } from '@/lib/api-client';

interface SelectedDoc {
  clientFileId: string;
  file: File;
  displayName: string;
  preferences: PrintPreferences;
  uploadProgress: number;
  uploadState: 'ready' | 'uploading' | 'uploaded' | 'error';
  pageRangeError: string | null;
}

function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `file-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ShopUploadClient({ shopCode }: { shopCode: string }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusRegionId = useId();

  const [landing, setLanding] = useState<PublicShopLandingDTO | null>(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [docs, setDocs] = useState<SelectedDoc[]>([]);
  const [customerLabel, setCustomerLabel] = useState('');
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [liveStatusMessage, setLiveStatusMessage] = useState('');

  const loadShop = useCallback(async () => {
    setLoadingShop(true);
    setLoadError(null);
    try {
      const data = await webApi.getShopLanding(shopCode);
      setLanding(data);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setLoadError(error.message);
      } else {
        setLoadError('Unable to load shop details. Please try again.');
      }
    } finally {
      setLoadingShop(false);
    }
  }, [shopCode]);

  useEffect(() => {
    void loadShop();
  }, [loadShop]);

  const revalidateBatch = useCallback(
    (nextDocs: SelectedDoc[], limits: PublicShopLandingDTO['uploadLimits']) => {
      if (nextDocs.length === 0) {
        setBatchErrors([]);
        return true;
      }
      const result = validateOrderFileBatch(
        nextDocs.map((d) => ({
          name: d.file.name,
          size: d.file.size,
          type: d.file.type,
        })),
        limits,
      );
      setBatchErrors(result.errors);
      return result.valid;
    },
    [],
  );

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    if (!landing) return;
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;

    const defaults = landing.defaultPreferences;
    const supportedPaper = landing.capabilities.supportedPaperSizes;
    const safePaperSize = supportedPaper.includes(defaults.paperSize)
      ? defaults.paperSize
      : (supportedPaper[0] ?? 'A4');

    const newDocs: SelectedDoc[] = picked.map((file) => ({
      clientFileId: createClientId(),
      file,
      displayName: sanitizeDisplayFilename(file.name),
      preferences: {
        colorMode: landing.capabilities.supportsColor ? defaults.colorMode : 'bw',
        sides: landing.capabilities.supportsDuplex ? defaults.sides : 'single',
        copies: 1,
        pageSelection: { type: 'all' },
        paperSize: safePaperSize,
      },
      uploadProgress: 0,
      uploadState: 'ready',
      pageRangeError: null,
    }));

    setDocs((prev) => {
      const combined = [...prev, ...newDocs];
      revalidateBatch(combined, landing.uploadLimits);
      setLiveStatusMessage(`${picked.length} file(s) added. ${combined.length} total selected.`);
      return combined;
    });
    setSubmitError(null);
  };

  const handleRemoveDoc = (clientFileId: string) => {
    if (!landing || submitting) return;
    setDocs((prev) => {
      const next = prev.filter((d) => d.clientFileId !== clientFileId);
      revalidateBatch(next, landing.uploadLimits);
      setLiveStatusMessage('Document removed.');
      return next;
    });
  };

  const updatePreferences = (
    clientFileId: string,
    updater: (prev: PrintPreferences) => PrintPreferences,
  ) => {
    setDocs((prev) =>
      prev.map((doc) => {
        if (doc.clientFileId !== clientFileId) return doc;
        const nextPrefs = updater(doc.preferences);
        let rangeError: string | null = null;
        if (nextPrefs.pageSelection.type === 'custom') {
          const parsed = parsePageRange(nextPrefs.pageSelection.range);
          rangeError = parsed.error;
        }
        return {
          ...doc,
          preferences: nextPrefs,
          pageRangeError: rangeError,
        };
      }),
    );
  };

  const totalSizeBytes = useMemo(
    () => docs.reduce((sum, doc) => sum + doc.file.size, 0),
    [docs],
  );

  const totalCopies = useMemo(
    () => docs.reduce((sum, doc) => sum + doc.preferences.copies, 0),
    [docs],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!landing || submitting) return;

    const batchOk = revalidateBatch(docs, landing.uploadLimits);
    if (!batchOk) {
      setSubmitError('Please fix the file errors above before submitting.');
      return;
    }

    // Validate custom page ranges before starting uploads
    let hasRangeError = false;
    setDocs((prev) =>
      prev.map((doc) => {
        if (doc.preferences.pageSelection.type !== 'custom') return doc;
        const parsed = parsePageRange(doc.preferences.pageSelection.range);
        if (!parsed.valid) hasRangeError = true;
        return { ...doc, pageRangeError: parsed.error };
      }),
    );

    if (hasRangeError) {
      setSubmitError('Check custom page ranges before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setLiveStatusMessage('Starting secure document upload...');

    try {
      const session = await webApi.createUploadSession({
        shopCode: landing.shop.shopCode,
        customerLabel: customerLabel.trim() || undefined,
        files: docs.map((d) => ({
          clientFileId: d.clientFileId,
          originalFilename: d.displayName,
          mimeType: d.file.type || 'application/octet-stream',
          sizeBytes: d.file.size,
        })),
      });

      const targetByClientId = new Map(
        session.uploadTargets.map((target) => [target.clientFileId, target]),
      );

      for (const doc of docs) {
        const target = targetByClientId.get(doc.clientFileId);
        if (!target) {
          throw new ApiClientError('Missing upload target from server.', 500);
        }

        setDocs((prev) =>
          prev.map((d) =>
            d.clientFileId === doc.clientFileId
              ? { ...d, uploadState: 'uploading', uploadProgress: 0 }
              : d,
          ),
        );

        await webApi.uploadFileToSignedUrl(
          target.signedUploadUrl,
          doc.file,
          (loaded, total) => {
            const pct = total > 0 ? Math.round((loaded / total) * 100) : 0;
            setDocs((prev) =>
              prev.map((d) =>
                d.clientFileId === doc.clientFileId
                  ? { ...d, uploadProgress: pct }
                  : d,
              ),
            );
          },
        );

        setDocs((prev) =>
          prev.map((d) =>
            d.clientFileId === doc.clientFileId
              ? { ...d, uploadState: 'uploaded', uploadProgress: 100 }
              : d,
          ),
        );
      }

      const submitted = await webApi.submitOrder({
        orderId: session.orderId,
        trackingToken: session.trackingToken,
        items: docs.map((d) => {
          const target = targetByClientId.get(d.clientFileId)!;
          return {
            fileId: target.fileId,
            preferences: d.preferences,
          };
        }),
      });

      setLiveStatusMessage(
        `Print request ${submitted.order.orderCode} submitted successfully.`,
      );
      router.push(`/track/${encodeURIComponent(session.trackingToken)}`);
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : 'File upload failed. Please try again.';
      setSubmitError(msg);
      setLiveStatusMessage(msg);
      setDocs((prev) =>
        prev.map((d) =>
          d.uploadState === 'uploading' ? { ...d, uploadState: 'error' } : d,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingShop) {
    return (
      <main id="main-content" className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            Loading printing shop details…
          </p>
        </div>
      </main>
    );
  }

  if (loadError || !landing) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12">
        <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Shop Temporarily Unavailable
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {loadError ?? 'Could not load this shop.'}
              </p>
              <button
                type="button"
                onClick={() => void loadShop()}
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const { shop, uploadLimits, capabilities } = landing;
  const acceptAttr = uploadLimits.allowedExtensions.map((ext) => `.${ext}`).join(',');

  return (
    <main id="main-content" className="mx-auto max-w-2xl px-4 py-6 pb-20 sm:px-6">
      {/* Centralized polite live region */}
      <div id={statusRegionId} role="status" aria-live="polite" className="visually-hidden">
        {liveStatusMessage}
      </div>

      {/* Shop Landing Header */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          {shop.logoUrl ? (
            <img
              src={shop.logoUrl}
              alt={`${shop.name} logo`}
              className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Printer className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome to {shop.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>{shop.address}</span>
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
          {shop.welcomeMessage || 'Upload your documents and collect your prints at the counter.'}
        </p>

        <div className="mt-5">
          <input
            ref={fileInputRef}
            id="document-upload-input"
            type="file"
            multiple
            accept={acceptAttr}
            onChange={handleFilesSelected}
            className="visually-hidden"
          />
          <button
            type="button"
            disabled={!shop.isActive || submitting}
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            <Upload className="h-5 w-5" aria-hidden="true" />
            <span>UPLOAD DOCUMENTS</span>
          </button>
          <p className="mt-2 text-center text-xs text-slate-600">
            Supported: {uploadLimits.allowedExtensions.map((e) => e.toUpperCase()).join(', ')} · Max{' '}
            {uploadLimits.maxFilesPerOrder} files, {formatBytes(uploadLimits.maxFileSizeBytes)} each
          </p>
        </div>
      </header>

      {!shop.isActive ? (
        <section className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 p-5 text-sm font-medium text-orange-900">
          This shop is currently paused and not accepting new print requests.
        </section>
      ) : null}

      {batchErrors.length > 0 ? (
        <section
          role="alert"
          className="mt-5 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <h2 className="font-semibold">Check selected files</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {batchErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {docs.length > 0 ? (
          <section aria-labelledby="selected-docs-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="selected-docs-heading" className="text-lg font-semibold text-slate-900">
                Selected Documents ({docs.length})
              </h2>
              <span className="text-sm font-medium text-slate-600">
                {formatBytes(totalSizeBytes)} total
              </span>
            </div>

            {docs.map((doc, index) => {
              const copiesId = `copies-${doc.clientFileId}`;
              const paperId = `paper-${doc.clientFileId}`;
              const rangeId = `range-${doc.clientFileId}`;
              const rangeErrorId = `range-err-${doc.clientFileId}`;

              return (
                <article
                  key={doc.clientFileId}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <FileText
                        className="mt-0.5 h-5 w-5 shrink-0 text-blue-600"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {index + 1}. {doc.displayName}
                        </p>
                        <p className="text-xs text-slate-600">
                          {formatBytes(doc.file.size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleRemoveDoc(doc.clientFileId)}
                      aria-label={`Remove ${doc.displayName}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {doc.uploadState === 'uploading' || doc.uploadState === 'uploaded' ? (
                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                        <span>
                          {doc.uploadState === 'uploaded' ? 'Uploaded' : 'Uploading…'}
                        </span>
                        <span>{doc.uploadProgress}%</span>
                      </div>
                      <progress
                        className="upload-progress"
                        value={doc.uploadProgress}
                        max={100}
                        aria-label={`Upload progress for ${doc.displayName}`}
                      />
                    </div>
                  ) : null}

                  {/* Printing Preferences */}
                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    {/* Color Mode */}
                    <fieldset>
                      <legend className="text-sm font-medium text-slate-800">
                        Colour Mode
                      </legend>
                      <div className="mt-2 flex flex-wrap gap-3">
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                          <input
                            type="radio"
                            name={`color-${doc.clientFileId}`}
                            checked={doc.preferences.colorMode === 'bw'}
                            onChange={() =>
                              updatePreferences(doc.clientFileId, (p) => ({
                                ...p,
                                colorMode: 'bw',
                              }))
                            }
                          />
                          <span>Black &amp; White</span>
                        </label>
                        {capabilities.supportsColor ? (
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                            <input
                              type="radio"
                              name={`color-${doc.clientFileId}`}
                              checked={doc.preferences.colorMode === 'color'}
                              onChange={() =>
                                updatePreferences(doc.clientFileId, (p) => ({
                                  ...p,
                                  colorMode: 'color',
                                }))
                              }
                            />
                            <span>Colour</span>
                          </label>
                        ) : null}
                      </div>
                    </fieldset>

                    {/* Printing Sides */}
                    <fieldset>
                      <legend className="text-sm font-medium text-slate-800">
                        Printing Sides
                      </legend>
                      <div className="mt-2 flex flex-wrap gap-3">
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                          <input
                            type="radio"
                            name={`sides-${doc.clientFileId}`}
                            checked={doc.preferences.sides === 'single'}
                            onChange={() =>
                              updatePreferences(doc.clientFileId, (p) => ({
                                ...p,
                                sides: 'single',
                              }))
                            }
                          />
                          <span>Single-sided</span>
                        </label>
                        {capabilities.supportsDuplex ? (
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                            <input
                              type="radio"
                              name={`sides-${doc.clientFileId}`}
                              checked={doc.preferences.sides === 'double'}
                              onChange={() =>
                                updatePreferences(doc.clientFileId, (p) => ({
                                  ...p,
                                  sides: 'double',
                                }))
                              }
                            />
                            <span>Double-sided</span>
                          </label>
                        ) : null}
                      </div>
                    </fieldset>

                    {/* Copies */}
                    <div>
                      <label htmlFor={copiesId} className="block text-sm font-medium text-slate-800">
                        Copies
                      </label>
                      <input
                        id={copiesId}
                        type="number"
                        min={1}
                        max={999}
                        inputMode="numeric"
                        value={doc.preferences.copies}
                        onChange={(e) => {
                          const n = Math.max(1, Math.min(999, Number(e.target.value) || 1));
                          updatePreferences(doc.clientFileId, (p) => ({
                            ...p,
                            copies: n,
                          }));
                        }}
                        className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
                      />
                    </div>

                    {/* Paper Size */}
                    <div>
                      <label htmlFor={paperId} className="block text-sm font-medium text-slate-800">
                        Paper Size
                      </label>
                      <select
                        id={paperId}
                        value={doc.preferences.paperSize}
                        onChange={(e) =>
                          updatePreferences(doc.clientFileId, (p) => ({
                            ...p,
                            paperSize: e.target.value,
                          }))
                        }
                        className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
                      >
                        {capabilities.supportedPaperSizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Page Selection */}
                    <fieldset className="sm:col-span-2">
                      <legend className="text-sm font-medium text-slate-800">
                        Pages to Print
                      </legend>
                      <div className="mt-2 flex flex-wrap gap-3">
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                          <input
                            type="radio"
                            name={`pages-${doc.clientFileId}`}
                            checked={doc.preferences.pageSelection.type === 'all'}
                            onChange={() =>
                              updatePreferences(doc.clientFileId, (p) => ({
                                ...p,
                                pageSelection: { type: 'all' },
                              }))
                            }
                          />
                          <span>All pages</span>
                        </label>
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
                          <input
                            type="radio"
                            name={`pages-${doc.clientFileId}`}
                            checked={doc.preferences.pageSelection.type === 'custom'}
                            onChange={() =>
                              updatePreferences(doc.clientFileId, (p) => ({
                                ...p,
                                pageSelection: { type: 'custom', range: '' },
                              }))
                            }
                          />
                          <span>Custom range</span>
                        </label>
                      </div>

                      {doc.preferences.pageSelection.type === 'custom' ? (
                        <div className="mt-3">
                          <label htmlFor={rangeId} className="block text-xs font-medium text-slate-700">
                            Page numbers or ranges (example: 1-3, 5)
                          </label>
                          <input
                            id={rangeId}
                            type="text"
                            required
                            value={doc.preferences.pageSelection.range}
                            onChange={(e) =>
                              updatePreferences(doc.clientFileId, (p) => ({
                                ...p,
                                pageSelection: { type: 'custom', range: e.target.value },
                              }))
                            }
                            aria-invalid={doc.pageRangeError ? 'true' : 'false'}
                            aria-describedby={doc.pageRangeError ? rangeErrorId : undefined}
                            placeholder="e.g. 1-3, 5"
                            className="mt-1 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
                          />
                          {doc.pageRangeError ? (
                            <p id={rangeErrorId} className="mt-1 text-sm font-medium text-red-700">
                              Error: {doc.pageRangeError}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </fieldset>
                  </div>
                </article>
              );
            })}

            {/* Optional Counter Label */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <label htmlFor="customer-label" className="block text-sm font-medium text-slate-800">
                Your Name or Counter Note (Optional)
              </label>
              <span id="customer-label-hint" className="mt-0.5 block text-xs text-slate-600">
                Helps the shop owner call your name at the counter. No account or phone number needed.
              </span>
              <input
                id="customer-label"
                name="customerLabel"
                type="text"
                maxLength={60}
                autoComplete="name"
                aria-describedby="customer-label-hint"
                value={customerLabel}
                onChange={(e) => setCustomerLabel(e.target.value)}
                placeholder="e.g. Aarav"
                className="mt-2 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3.5 py-2.5 text-base text-slate-900"
              />
            </section>

            {/* Order Summary & Submit */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Files</dt>
                  <dd className="font-semibold text-slate-900">{docs.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">Total Copies</dt>
                  <dd className="font-semibold text-slate-900">{totalCopies}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">Total Size</dt>
                  <dd className="font-semibold text-slate-900">{formatBytes(totalSizeBytes)}</dd>
                </div>
              </dl>

              {submitError ? (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
                  Error: {submitError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting || !shop.isActive || batchErrors.length > 0}
                className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>{submitting ? 'UPLOADING & SUBMITTING…' : 'SUBMIT PRINT REQUEST'}</span>
              </button>
              <p className="mt-2 text-center text-xs text-slate-600">
                Your documents will print only after the shop owner approves your request.
              </p>
            </section>
          </section>
        ) : null}
      </form>
    </main>
  );
}
