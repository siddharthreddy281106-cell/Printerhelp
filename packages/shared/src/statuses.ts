export const ORDER_STATUSES = [
  'uploading',
  'submitted',
  'under_review',
  'approved',
  'printing',
  'completed',
  'declined',
  'failed',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRINT_JOB_STATUSES = [
  'queued',
  'spooled',
  'printing',
  'paused',
  'completed',
  'cancelled',
  'failed',
] as const;

export type PrintJobStatus = (typeof PRINT_JOB_STATUSES)[number];

export const PAYMENT_STATUSES = ['unpaid', 'paid'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const FILE_SECURITY_STATUSES = [
  'pending',
  'clean',
  'infected',
  'rejected',
] as const;

export type FileSecurityStatus = (typeof FILE_SECURITY_STATUSES)[number];

export type StatusTone = 'neutral' | 'orange' | 'blue' | 'purple' | 'green' | 'red';

export interface StatusDisplayMeta {
  label: string;
  description: string;
  tone: StatusTone;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusDisplayMeta> = {
  uploading: {
    label: 'Uploading',
    description: 'Files are still uploading.',
    tone: 'neutral',
  },
  submitted: {
    label: 'Pending',
    description: 'Waiting for the shop owner to review your request.',
    tone: 'orange',
  },
  under_review: {
    label: 'Under Review',
    description: 'The shop owner is inspecting your documents.',
    tone: 'orange',
  },
  approved: {
    label: 'Approved',
    description: 'Approved and queued for printing.',
    tone: 'blue',
  },
  printing: {
    label: 'Printing',
    description: 'Currently sending pages to the printer.',
    tone: 'purple',
  },
  completed: {
    label: 'Completed',
    description: 'Printing completed. Ready for pickup at the counter.',
    tone: 'green',
  },
  declined: {
    label: 'Declined',
    description: 'The shop declined this print request.',
    tone: 'red',
  },
  failed: {
    label: 'Failed',
    description: 'Printing failed. Please check with the counter.',
    tone: 'red',
  },
};

export const PRINT_JOB_STATUS_META: Record<PrintJobStatus, StatusDisplayMeta> = {
  queued: {
    label: 'Queued',
    description: 'Waiting to be sent to the Windows Print Spooler.',
    tone: 'orange',
  },
  spooled: {
    label: 'Spooled',
    description: 'Handed off to the Windows Print Spooler.',
    tone: 'blue',
  },
  printing: {
    label: 'Printing',
    description: 'Actively printing on the selected device.',
    tone: 'purple',
  },
  paused: {
    label: 'Paused',
    description: 'Paused in the print queue.',
    tone: 'orange',
  },
  completed: {
    label: 'Completed',
    description: 'Finished printing without errors.',
    tone: 'green',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Cancelled before completion.',
    tone: 'red',
  },
  failed: {
    label: 'Failed',
    description: 'Printer reported an error.',
    tone: 'red',
  },
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  uploading: ['submitted', 'failed'],
  submitted: ['under_review', 'approved', 'declined', 'failed'],
  under_review: ['approved', 'declined', 'failed'],
  approved: ['printing', 'failed', 'declined'],
  printing: ['completed', 'failed'],
  completed: [],
  declined: [],
  failed: ['approved', 'printing'],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}
