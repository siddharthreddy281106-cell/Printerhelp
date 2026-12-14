'use client';

import {
  ORDER_STATUS_META,
  type OrderStatus,
  type StatusTone,
} from '@printerhelp/shared';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  UploadCloud,
  XCircle,
} from 'lucide-react';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-slate-100 text-slate-800 border-slate-300',
  orange: 'bg-orange-50 text-orange-800 border-orange-300',
  blue: 'bg-blue-50 text-blue-800 border-blue-300',
  purple: 'bg-purple-50 text-purple-800 border-purple-300',
  green: 'bg-green-50 text-green-800 border-green-300',
  red: 'bg-red-50 text-red-800 border-red-300',
};

function StatusIcon({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'uploading':
      return <UploadCloud className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'submitted':
    case 'under_review':
      return <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'approved':
    case 'printing':
      return <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'completed':
      return <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'declined':
      return <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'failed':
      return <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${TONE_CLASSES[meta.tone]}`}
    >
      <StatusIcon status={status} />
      <span>{meta.label}</span>
    </span>
  );
}
