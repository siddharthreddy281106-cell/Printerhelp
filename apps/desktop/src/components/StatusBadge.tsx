import {
  ORDER_STATUS_META,
  PRINT_JOB_STATUS_META,
  type OrderStatus,
  type PrintJobStatus,
  type StatusTone,
} from '@printerhelp/shared';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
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

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${TONE_CLASSES[meta.tone]}`}
    >
      {status === 'uploading' && <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />}
      {(status === 'submitted' || status === 'under_review') && (
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {(status === 'approved' || status === 'printing') && (
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'declined' && <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'failed' && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
      <span>{meta.label}</span>
    </span>
  );
}

export function PrintJobStatusBadge({ status }: { status: PrintJobStatus }) {
  const meta = PRINT_JOB_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${TONE_CLASSES[meta.tone]}`}
    >
      {status === 'paused' && <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {(status === 'cancelled' || status === 'failed') && (
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {(status === 'queued' || status === 'spooled' || status === 'printing') && (
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
