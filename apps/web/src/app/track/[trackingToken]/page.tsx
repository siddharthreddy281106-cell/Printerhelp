'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  formatBytes,
  ORDER_STATUS_META,
  type OrderStatus,
  type PublicOrderTrackingDTO,
} from '@printerhelp/shared';
import { AlertCircle, ArrowLeft, FileText, RefreshCw } from 'lucide-react';
import { ApiClientError, webApi } from '@/lib/api-client';
import { StatusBadge } from '@/components/StatusBadge';

const TERMINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'completed',
  'declined',
  'failed',
]);

export default function TrackOrderPage({
  params,
}: {
  params: Promise<{ trackingToken: string }>;
}) {
  const { trackingToken } = use(params);
  const [order, setOrder] = useState<PublicOrderTrackingDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const data = await webApi.trackOrder(trackingToken);
      setOrder(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not retrieve order status.',
      );
    } finally {
      setLoading(false);
    }
  }, [trackingToken]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!order || TERMINAL_STATUSES.has(order.status)) return;
    const timer = setInterval(() => {
      void fetchStatus();
    }, 8000);
    return () => clearInterval(timer);
  }, [order, fetchStatus]);

  return (
    <main id="main-content" className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>

      {loading ? (
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">Loading order status…</p>
        </section>
      ) : error || !order ? (
        <section className="mt-4 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Order Not Found</h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {error ?? 'Check your tracking code and try again.'}
              </p>
              <button
                type="button"
                onClick={() => void fetchStatus()}
                className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {order.shopName}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Order {order.orderCode}
              </h1>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm font-medium text-slate-700">
            {ORDER_STATUS_META[order.status].description}
          </p>

          {order.declineReason ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              Shop note: {order.declineReason}
            </p>
          ) : null}

          <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 text-sm">
            <div>
              <dt className="text-slate-500">Files</dt>
              <dd className="font-semibold text-slate-900">{order.totalFiles}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Copies</dt>
              <dd className="font-semibold text-slate-900">{order.totalCopies}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Payment</dt>
              <dd className="font-semibold capitalize text-slate-900">
                {order.paymentStatus}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Submitted</dt>
              <dd className="font-semibold text-slate-900">
                {new Date(order.createdAt).toLocaleTimeString()}
              </dd>
            </div>
          </dl>

          <h2 className="mt-5 text-sm font-semibold text-slate-900">Documents</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {order.files.map((file) => (
              <li key={file.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2 font-medium text-slate-800">
                  <FileText className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  <span className="truncate">{file.sanitizedFilename}</span>
                </span>
                <span className="ml-3 shrink-0 text-xs text-slate-500">
                  {formatBytes(file.sizeBytes)}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => void fetchStatus()}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh Status</span>
          </button>
        </section>
      )}
    </main>
  );
}
