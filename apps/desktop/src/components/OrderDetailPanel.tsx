import { useEffect, useMemo, useState } from 'react';
import {
  checkPreferencesAgainstPrinter,
  formatBytes,
  type Order,
  type PaymentStatus,
  type Printer,
} from '@printerhelp/shared';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Printer as PrinterIcon,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { desktopApi, DesktopApiError } from '../lib/desktop-api';
import { OrderStatusBadge } from './StatusBadge';
import { ConfirmDialog } from './ConfirmDialog';

interface OrderDetailPanelProps {
  order: Order;
  accessToken: string;
  printers: Printer[];
  defaultPrinterId: string | null;
  busyAction: boolean;
  onBack: () => void;
  onApproveAndPrint: (order: Order, printer: Printer) => Promise<void>;
  onDeclineOrder: (order: Order, reason?: string) => Promise<void>;
  onTogglePayment: (order: Order, nextStatus: PaymentStatus) => Promise<void>;
}

export function OrderDetailPanel({
  order,
  accessToken,
  printers,
  defaultPrinterId,
  busyAction,
  onBack,
  onApproveAndPrint,
  onDeclineOrder,
  onTogglePayment,
}: OrderDetailPanelProps) {
  const [selectedFileId, setSelectedFileId] = useState<string>(
    order.files[0]?.id ?? '',
  );
  const [selectedPrinterId, setSelectedPrinterId] = useState<string>(
    defaultPrinterId ?? printers[0]?.id ?? '',
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [confirmDeclineOpen, setConfirmDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  const selectedFile = useMemo(
    () => order.files.find((f) => f.id === selectedFileId) ?? order.files[0] ?? null,
    [order.files, selectedFileId],
  );

  const selectedItem = useMemo(
    () => order.items.find((i) => i.fileId === selectedFile?.id) ?? null,
    [order.items, selectedFile?.id],
  );

  const selectedPrinter = useMemo(
    () => printers.find((p) => p.id === selectedPrinterId) ?? null,
    [printers, selectedPrinterId],
  );

  const compatibilityWarnings = useMemo(() => {
    if (!selectedPrinter) return [];
    const warnings: string[] = [];
    for (const item of order.items) {
      const check = checkPreferencesAgainstPrinter(
        item.preferences,
        selectedPrinter.capabilities,
      );
      warnings.push(...check.warnings);
    }
    return Array.from(new Set(warnings));
  }, [order.items, selectedPrinter]);

  useEffect(() => {
    if (!selectedFile) return;
    let active = true;
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewUrl(null);

    desktopApi
      .getOrderPreviewUrl(accessToken, order.id, selectedFile.id)
      .then((res) => {
        if (!active) return;
        setPreviewUrl(res.signedUrl);
        setPreviewType(res.contentType);
      })
      .catch((err) => {
        if (!active) return;
        setPreviewError(
          err instanceof DesktopApiError
            ? err.message
            : 'Unable to process this document preview.',
        );
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, order.id, selectedFile]);

  const canApprove =
    (order.status === 'submitted' ||
      order.status === 'under_review' ||
      order.status === 'failed') &&
    selectedPrinter !== null &&
    selectedPrinter.isAvailable &&
    order.files.every((f) => f.securityStatus === 'clean') &&
    !busyAction;

  const canDecline =
    (order.status === 'submitted' ||
      order.status === 'under_review' ||
      order.status === 'failed') &&
    !busyAction;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Orders</span>
        </button>

        <div className="flex items-center gap-3">
          <OrderStatusBadge status={order.status} />
          <button
            type="button"
            disabled={busyAction}
            onClick={() =>
              void onTogglePayment(
                order,
                order.paymentStatus === 'paid' ? 'unpaid' : 'paid',
              )
            }
            className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold ${
              order.paymentStatus === 'paid'
                ? 'border-green-300 bg-green-50 text-green-800'
                : 'border-orange-300 bg-orange-50 text-orange-800'
            }`}
          >
            Payment: {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid (Click to Mark Paid)'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        {/* Left column: Order specs + actions */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Order {order.orderCode}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {order.customerLabel || 'Walk-in Customer'}
            </h2>
            <p className="text-xs text-slate-500">
              Submitted {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-800">
              Documents ({order.files.length})
            </h3>
            <ul className="space-y-2">
              {order.files.map((file) => {
                const active = file.id === selectedFile?.id;
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedFileId(file.id)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-left text-sm ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium">
                        <FileText className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                        <span className="truncate">{file.sanitizedFilename}</span>
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {selectedItem ? (
            <dl className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Colour</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedItem.preferences.colorMode === 'color' ? 'Colour' : 'Black & White'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Sides</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedItem.preferences.sides === 'double' ? 'Double-sided' : 'Single-sided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Copies</dt>
                <dd className="font-semibold text-slate-900">{selectedItem.preferences.copies}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Paper Size</dt>
                <dd className="font-semibold text-slate-900">{selectedItem.preferences.paperSize}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Page Selection</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedItem.preferences.pageSelection.type === 'all'
                    ? 'All pages'
                    : `Custom: ${selectedItem.preferences.pageSelection.range}`}
                </dd>
              </div>
            </dl>
          ) : null}

          <div className="border-t border-slate-100 pt-4">
            <label htmlFor="order-printer" className="block text-sm font-medium text-slate-800">
              Target Windows Printer
            </label>
            <select
              id="order-printer"
              value={selectedPrinterId}
              onChange={(e) => setSelectedPrinterId(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {printers.length === 0 ? (
                <option value="">No Windows printers detected</option>
              ) : (
                printers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName} {p.isOnline ? '(Online)' : '(Offline)'}
                  </option>
                ))
              )}
            </select>
          </div>

          {compatibilityWarnings.length > 0 ? (
            <div
              role="alert"
              className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900"
            >
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Printer Capability Mismatch</span>
              </p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {compatibilityWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={!canApprove}
              onClick={() => {
                if (selectedPrinter) {
                  void onApproveAndPrint(order, selectedPrinter);
                }
              }}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-base font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>{order.status === 'failed' ? 'RETRY APPROVE & PRINT' : 'APPROVE & PRINT'}</span>
            </button>

            <button
              type="button"
              disabled={!canDecline}
              onClick={() => setConfirmDeclineOpen(true)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-5 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>DECLINE</span>
            </button>
          </div>
        </section>

        {/* Right column: Safe Integrated Document Preview */}
        <section className="flex min-h-[34rem] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900">
                {selectedFile?.sanitizedFilename ?? 'Document Preview'}
              </h3>
              <p className="text-xs text-slate-500">
                {selectedFile?.pageCount ? `${selectedFile.pageCount} pages · ` : ''}
                Security check: {selectedFile?.securityStatus ?? 'pending'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Zoom out preview"
                onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-12 text-center text-xs font-semibold text-slate-700">
                {zoomPercent}%
              </span>
              <button
                type="button"
                aria-label="Zoom in preview"
                onClick={() => setZoomPercent((z) => Math.min(200, z + 25))}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
            {previewLoading ? (
              <p className="text-sm font-medium text-slate-600">Loading secure document preview…</p>
            ) : previewError ? (
              <div className="max-w-sm rounded-xl border border-red-200 bg-white p-5 text-center">
                <AlertTriangle className="mx-auto h-6 w-6 text-red-700" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-800">{previewError}</p>
              </div>
            ) : previewUrl && previewType.startsWith('image/') ? (
              <img
                src={previewUrl}
                alt={`Preview of ${selectedFile?.sanitizedFilename}`}
                style={{ width: `${zoomPercent}%` }}
                className="max-w-none rounded-lg border border-slate-300 bg-white shadow-sm"
              />
            ) : previewUrl ? (
              <iframe
                title={`PDF preview of ${selectedFile?.sanitizedFilename}`}
                src={previewUrl}
                style={{ transform: `scale(${zoomPercent / 100})`, transformOrigin: 'top center' }}
                className="h-[30rem] w-full rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <div className="text-center text-sm text-slate-500">
                <PrinterIcon className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
                <p className="mt-2">Select a document to inspect before printing.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmDeclineOpen}
        title={`Decline Order ${order.orderCode}?`}
        description="The customer will be notified that their request was declined. No pages will be sent to the printer."
        confirmLabel="Decline Order"
        destructive
        onConfirm={() => {
          setConfirmDeclineOpen(false);
          void onDeclineOrder(order, declineReason.trim() || undefined);
          setDeclineReason('');
        }}
        onCancel={() => setConfirmDeclineOpen(false)}
      />
    </div>
  );
}
