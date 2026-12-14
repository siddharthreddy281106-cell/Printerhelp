import {
  API_ROUTES,
  type ApiErrorPayload,
  type ApproveAndPrintRequest,
  type ApproveAndPrintResponse,
  type DeclineOrderRequest,
  type Order,
  type PaymentStatus,
  type PrintJob,
  type RegenerateQrResponse,
  type ShopAuthSessionDTO,
  type ShopLoginRequest,
  type ShopRegisterRequest,
  type ShopSettings,
  type SyncPrintersRequest,
  type UpdatePrintJobStatusRequest,
} from '@printerhelp/shared';

export class DesktopApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorPayload['code'];

  constructor(message: string, status: number, code: ApiErrorPayload['code'] = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'DesktopApiError';
    this.status = status;
    this.code = code;
  }
}

export function getDesktopApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  return configured ? configured.replace(/\/+$/, '') : '';
}

export function getCustomerWebBaseUrl(): string {
  const configured = import.meta.env.VITE_CUSTOMER_WEB_BASE_URL?.trim();
  return configured ? configured.replace(/\/+$/, '') : 'https://print.yourdomain.com';
}

async function requestJson<T>(
  path: string,
  accessToken: string | null,
  init: RequestInit = {},
): Promise<T> {
  const baseUrl = getDesktopApiBaseUrl();
  if (!baseUrl) {
    throw new DesktopApiError(
      'Backend API URL is not configured (VITE_API_BASE_URL).',
      503,
      'INTERNAL_ERROR',
    );
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new DesktopApiError(
      'No internet connection. Reconnecting…',
      0,
      'INTERNAL_ERROR',
    );
  }

  if (!response.ok) {
    let payload: Partial<ApiErrorPayload> = {};
    try {
      payload = (await response.json()) as Partial<ApiErrorPayload>;
    } catch {
      // ignore non-JSON body
    }
    if (response.status === 401) {
      throw new DesktopApiError(
        'Your session has expired. Please sign in again.',
        401,
        'UNAUTHORIZED',
      );
    }
    throw new DesktopApiError(
      payload.message ?? 'Request could not be completed.',
      response.status,
      payload.code ?? 'INTERNAL_ERROR',
    );
  }

  return (await response.json()) as T;
}

export const desktopApi = {
  registerShop(payload: ShopRegisterRequest): Promise<ShopAuthSessionDTO> {
    return requestJson<ShopAuthSessionDTO>(API_ROUTES.shopRegister, null, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginShop(payload: ShopLoginRequest): Promise<ShopAuthSessionDTO> {
    return requestJson<ShopAuthSessionDTO>(API_ROUTES.shopLogin, null, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logoutShop(token: string): Promise<void> {
    return requestJson<void>(API_ROUTES.shopLogout, token, { method: 'POST' });
  },

  listOrders(token: string): Promise<{ orders: Order[] }> {
    return requestJson<{ orders: Order[] }>(API_ROUTES.shopOrders, token);
  },

  getOrderPreviewUrl(
    token: string,
    orderId: string,
    fileId: string,
  ): Promise<{ signedUrl: string; contentType: string; expiresAt: string }> {
    return requestJson<{ signedUrl: string; contentType: string; expiresAt: string }>(
      API_ROUTES.shopOrderFilePreviewUrl(orderId, fileId),
      token,
    );
  },

  approveAndPrint(
    token: string,
    payload: ApproveAndPrintRequest,
  ): Promise<ApproveAndPrintResponse> {
    return requestJson<ApproveAndPrintResponse>(
      API_ROUTES.shopOrderApproveAndPrint(payload.orderId),
      token,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  declineOrder(token: string, payload: DeclineOrderRequest): Promise<{ order: Order }> {
    return requestJson<{ order: Order }>(
      API_ROUTES.shopOrderDecline(payload.orderId),
      token,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  updatePaymentStatus(
    token: string,
    orderId: string,
    paymentStatus: PaymentStatus,
  ): Promise<{ order: Order }> {
    return requestJson<{ order: Order }>(
      API_ROUTES.shopOrderPaymentStatus(orderId),
      token,
      {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus }),
      },
    );
  },

  listPrintJobs(token: string): Promise<{ printJobs: PrintJob[] }> {
    return requestJson<{ printJobs: PrintJob[] }>(API_ROUTES.shopPrintJobs, token);
  },

  updatePrintJobStatus(
    token: string,
    payload: UpdatePrintJobStatusRequest,
  ): Promise<{ printJob: PrintJob }> {
    return requestJson<{ printJob: PrintJob }>(
      API_ROUTES.shopPrintJobStatus(payload.printJobId),
      token,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  syncPrinters(token: string, payload: SyncPrintersRequest): Promise<void> {
    return requestJson<void>(API_ROUTES.shopPrintersSync, token, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateSettings(token: string, settings: ShopSettings): Promise<{ settings: ShopSettings }> {
    return requestJson<{ settings: ShopSettings }>(API_ROUTES.shopSettings, token, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  regenerateQr(token: string): Promise<RegenerateQrResponse> {
    return requestJson<RegenerateQrResponse>(API_ROUTES.shopQrRegenerate, token, {
      method: 'POST',
    });
  },
};
