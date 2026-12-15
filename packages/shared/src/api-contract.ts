import type {
  AuditLog,
  Order,
  PaperSize,
  Printer,
  PrintJob,
  PrintPreferences,
  Shop,
  ShopSettings,
  ShopSubscription,
  ShopUser,
  SubscriptionPlan,
  SubscriptionStatus,
  UploadLimits,
} from './domain.js';
import type { OrderStatus, PaymentStatus, PrintJobStatus } from './statuses.js';

/**
 * Standard API error payload returned by backend endpoints.
 * Never exposes internal stack traces or secrets.
 */
export interface ApiErrorPayload {
  code:
    | 'BAD_REQUEST'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'RATE_LIMITED'
    | 'PAYLOAD_TOO_LARGE'
    | 'UNSUPPORTED_MEDIA_TYPE'
    | 'CONFLICT'
    | 'SUBSCRIPTION_EXPIRED'
    | 'INTERNAL_ERROR';
  message: string;
  details?: Record<string, string>;
}

/** Public shop landing payload returned for a scanned QR shopCode. */
export interface PublicShopLandingDTO {
  shop: Pick<Shop, 'id' | 'shopCode' | 'name' | 'logoUrl' | 'address' | 'welcomeMessage' | 'isActive'>;
  uploadLimits: UploadLimits;
  capabilities: {
    supportsColor: boolean;
    supportsDuplex: boolean;
    supportedPaperSizes: PaperSize[];
  };
  defaultPreferences: Omit<PrintPreferences, 'copies' | 'pageSelection'>;
}

export interface CreateUploadSessionRequest {
  shopCode: string;
  customerLabel?: string;
  files: Array<{
    clientFileId: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
  }>;
}

export interface CreateUploadSessionResponse {
  orderId: string;
  orderCode: string;
  trackingToken: string;
  uploadTargets: Array<{
    clientFileId: string;
    fileId: string;
    signedUploadUrl: string;
    storageKey: string;
    expiresAt: string;
  }>;
}

export interface SubmitOrderRequest {
  orderId: string;
  trackingToken: string;
  items: Array<{
    fileId: string;
    preferences: PrintPreferences;
  }>;
}

export interface SubmitOrderResponse {
  order: Order;
}

export interface PublicOrderTrackingDTO {
  orderCode: string;
  shopName: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  declineReason: string | null;
  totalFiles: number;
  totalCopies: number;
  totalRequestedPages: number | null;
  files: Array<{
    id: string;
    sanitizedFilename: string;
    sizeBytes: number;
    pageCount: number | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ShopRegisterRequest {
  shopName: string;
  ownerName: string;
  mobileNumber: string;
  email: string;
  password: string;
  address: string;
  deviceName: string;
  osVersion: string;
  appVersion: string;
}

export interface ShopAuthSessionDTO {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: ShopUser;
  shop: Shop;
  settings: ShopSettings;
  subscription: ShopSubscription | null;
}

export interface ShopLoginRequest {
  email: string;
  password: string;
  deviceName: string;
  osVersion: string;
  appVersion: string;
}

export interface ApproveAndPrintRequest {
  orderId: string;
  printerId: string;
  idempotencyKey: string;
}

export interface ApproveAndPrintResponse {
  order: Order;
  printJob: PrintJob;
  signedFileUrls: Array<{
    fileId: string;
    sanitizedFilename: string;
    signedDownloadUrl: string;
    expiresAt: string;
  }>;
}

export interface DeclineOrderRequest {
  orderId: string;
  reason?: string;
}

export interface UpdatePrintJobStatusRequest {
  printJobId: string;
  status: PrintJobStatus;
  windowsJobId?: number | null;
  errorMessage?: string | null;
}

export interface RegenerateQrResponse {
  shopCode: string;
  qrVersion: number;
  customerUrl: string;
}

export interface AdminDashboardDTO {
  stats: {
    totalShops: number;
    activeShops: number;
    ordersToday: number;
    activeSubscriptions: number;
  };
  shops: Array<{
    shop: Shop;
    subscription: ShopSubscription | null;
    ordersCount: number;
  }>;
  plans: SubscriptionPlan[];
  recentSecurityEvents: AuditLog[];
}

export interface UpdateSubscriptionPlanRequest {
  planId: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  maxFilesPerOrder: number;
  maxFileSizeMb: number;
  maxMonthlyOrders: number | null;
  features: string[];
  isActive: boolean;
}

export interface UpdateShopSubscriptionRequest {
  shopId: string;
  planId: string;
  status: SubscriptionStatus;
  expiresAt: string;
}

export type RealtimeShopEvent =
  | { type: 'ORDER_CREATED'; payload: Order }
  | { type: 'ORDER_UPDATED'; payload: Order }
  | { type: 'PRINT_JOB_UPDATED'; payload: PrintJob }
  | { type: 'SETTINGS_UPDATED'; payload: ShopSettings };

/**
 * Canonical API routes implemented by the Backend collaborator.
 */
export const API_ROUTES = {
  // Public Customer Routes
  publicShopLanding: (shopCode: string) => `/public/shops/${encodeURIComponent(shopCode)}`,
  createUploadSession: '/public/orders/upload-session',
  submitOrder: (orderId: string) => `/public/orders/${encodeURIComponent(orderId)}/submit`,
  trackOrder: (trackingToken: string) => `/public/orders/track/${encodeURIComponent(trackingToken)}`,

  // Shop Auth & Desktop Routes
  shopRegister: '/shop/auth/register',
  shopLogin: '/shop/auth/login',
  shopLogout: '/shop/auth/logout',
  shopOrders: '/shop/orders',
  shopOrderDetail: (orderId: string) => `/shop/orders/${encodeURIComponent(orderId)}`,
  shopOrderFilePreviewUrl: (orderId: string, fileId: string) =>
    `/shop/orders/${encodeURIComponent(orderId)}/files/${encodeURIComponent(fileId)}/preview-url`,
  shopOrderApproveAndPrint: (orderId: string) =>
    `/shop/orders/${encodeURIComponent(orderId)}/approve-print`,
  shopOrderDecline: (orderId: string) => `/shop/orders/${encodeURIComponent(orderId)}/decline`,
  shopOrderPaymentStatus: (orderId: string) =>
    `/shop/orders/${encodeURIComponent(orderId)}/payment-status`,
  shopPrintJobs: '/shop/print-jobs',
  shopPrintJobStatus: (jobId: string) => `/shop/print-jobs/${encodeURIComponent(jobId)}/status`,
  shopPrintersSync: '/shop/printers/sync',
  shopSettings: '/shop/settings',
  shopQrRegenerate: '/shop/qr/regenerate',

  // Platform Administrator Routes
  adminDashboard: '/admin/dashboard',
  adminShopStatus: (shopId: string) => `/admin/shops/${encodeURIComponent(shopId)}/status`,
  adminPlans: '/admin/plans',
  adminPlanUpdate: (planId: string) => `/admin/plans/${encodeURIComponent(planId)}`,
  adminShopSubscription: (shopId: string) =>
    `/admin/shops/${encodeURIComponent(shopId)}/subscription`,
} as const;

export interface SyncPrintersRequest {
  printers: Array<Omit<Printer, 'id' | 'shopId' | 'lastCheckedAt'>>;
}
