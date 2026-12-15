import type {
  FileSecurityStatus,
  OrderStatus,
  PaymentStatus,
  PrintJobStatus,
} from './statuses.js';

export const USER_ROLES = ['platform_admin', 'shop_owner', 'shop_staff'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const COLOR_MODES = ['bw', 'color'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const PRINT_SIDES = ['single', 'double'] as const;
export type PrintSides = (typeof PRINT_SIDES)[number];

export const STANDARD_PAPER_SIZES = ['A4', 'A3', 'Letter', 'Legal'] as const;
export type PaperSize = (typeof STANDARD_PAPER_SIZES)[number] | (string & {});

export type PageSelection =
  | { type: 'all' }
  | { type: 'custom'; range: string };

export interface PrintPreferences {
  colorMode: ColorMode;
  sides: PrintSides;
  copies: number;
  pageSelection: PageSelection;
  paperSize: PaperSize;
}

export const SUPPORTED_FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'] as const;
export type SupportedFileExtension = (typeof SUPPORTED_FILE_EXTENSIONS)[number];

export interface UploadLimits {
  maxFilesPerOrder: number;
  maxFileSizeBytes: number;
  maxOrderSizeBytes: number;
  allowedExtensions: readonly SupportedFileExtension[];
}

export const DEFAULT_UPLOAD_LIMITS: UploadLimits = {
  maxFilesPerOrder: 10,
  maxFileSizeBytes: 25 * 1024 * 1024, // 25 MB
  maxOrderSizeBytes: 100 * 1024 * 1024, // 100 MB
  allowedExtensions: SUPPORTED_FILE_EXTENSIONS,
};

export const DEFAULT_FILE_RETENTION_HOURS = 24;

export interface Shop {
  id: string;
  shopCode: string;
  name: string;
  logoUrl: string | null;
  address: string;
  welcomeMessage: string;
  ownerName: string;
  contactPhone: string;
  contactEmail: string;
  qrVersion: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShopUser {
  id: string;
  shopId: string | null;
  authUserId: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface ShopDevice {
  id: string;
  shopId: string;
  deviceName: string;
  osVersion: string;
  appVersion: string;
  lastSeenAt: string | null;
  isRevoked: boolean;
  createdAt: string;
}

export interface PrinterCapabilities {
  supportsColor: boolean;
  supportsDuplex: boolean;
  supportedPaperSizes: PaperSize[];
}

export interface Printer {
  id: string;
  shopId: string;
  systemName: string;
  displayName: string;
  isDefault: boolean;
  isOnline: boolean;
  isAvailable: boolean;
  capabilities: PrinterCapabilities;
  lastCheckedAt: string;
}

export interface ShopSettings {
  shopId: string;
  defaultPrinterId: string | null;
  defaultColorMode: ColorMode;
  defaultSides: PrintSides;
  defaultPaperSize: PaperSize;
  availablePaperSizes: PaperSize[];
  maxFilesPerOrder: number;
  maxFileSizeMb: number;
  maxOrderSizeMb: number;
  supportedExtensions: SupportedFileExtension[];
  fileRetentionHours: number;
  soundNotificationsEnabled: boolean;
  desktopNotificationsEnabled: boolean;
  launchOnStartup: boolean;
  autoUpdatesEnabled: boolean;
  updatedAt: string;
}

export interface OrderFile {
  id: string;
  orderId: string;
  originalFilename: string;
  sanitizedFilename: string;
  extension: SupportedFileExtension;
  mimeType: string;
  sizeBytes: number;
  pageCount: number | null;
  storageKey: string;
  previewPdfStorageKey: string | null;
  securityStatus: FileSecurityStatus;
  createdAt: string;
  deletedAt: string | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  fileId: string;
  preferences: PrintPreferences;
  requestedPagesCount: number | null;
}

export interface Order {
  id: string;
  orderCode: string;
  trackingToken: string;
  shopId: string;
  customerLabel: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  declineReason: string | null;
  failureReason: string | null;
  totalFiles: number;
  totalCopies: number;
  totalRequestedPages: number | null;
  files: OrderFile[];
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface PrintJob {
  id: string;
  idempotencyKey: string;
  orderId: string;
  orderCode: string;
  shopId: string;
  printerId: string;
  printerName: string;
  windowsJobId: number | null;
  status: PrintJobStatus;
  attemptNumber: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type SubscriptionPlanTier = 'BASIC' | 'STANDARD' | 'PREMIUM';

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionPlanTier;
  name: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  maxFilesPerOrder: number;
  maxFileSizeMb: number;
  maxMonthlyOrders: number | null;
  features: string[];
  isActive: boolean;
}

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'suspended';

export interface ShopSubscription {
  id: string;
  shopId: string;
  planId: string;
  planTier: SubscriptionPlanTier;
  status: SubscriptionStatus;
  startsAt: string;
  expiresAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  shopId: string | null;
  actorUserId: string | null;
  actorRole: UserRole | 'customer' | 'system';
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}
