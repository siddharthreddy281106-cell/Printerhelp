import {
  API_ROUTES,
  type AdminDashboardDTO,
  type ApiErrorPayload,
  type CreateUploadSessionRequest,
  type CreateUploadSessionResponse,
  type PublicOrderTrackingDTO,
  type PublicShopLandingDTO,
  type SubmitOrderRequest,
  type SubmitOrderResponse,
  type UpdateShopSubscriptionRequest,
  type UpdateSubscriptionPlanRequest,
} from '@printerhelp/shared';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorPayload['code'];

  constructor(message: string, status: number, code: ApiErrorPayload['code'] = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return '';
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiClientError(
      'Backend API URL is not configured (NEXT_PUBLIC_API_BASE_URL).',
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
        ...(init.headers ?? {}),
      },
      cache: 'no-store',
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the print service. Please check your internet connection.',
      0,
      'INTERNAL_ERROR',
    );
  }

  if (!response.ok) {
    let payload: Partial<ApiErrorPayload> = {};
    try {
      payload = (await response.json()) as Partial<ApiErrorPayload>;
    } catch {
      // Non-JSON error response
    }
    throw new ApiClientError(
      payload.message ?? 'The print service could not complete this request.',
      response.status,
      payload.code ?? 'INTERNAL_ERROR',
    );
  }

  return (await response.json()) as T;
}

export const webApi = {
  getShopLanding(shopCode: string): Promise<PublicShopLandingDTO> {
    return requestJson<PublicShopLandingDTO>(API_ROUTES.publicShopLanding(shopCode));
  },

  createUploadSession(payload: CreateUploadSessionRequest): Promise<CreateUploadSessionResponse> {
    return requestJson<CreateUploadSessionResponse>(API_ROUTES.createUploadSession, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  uploadFileToSignedUrl(
    signedUrl: string,
    file: File,
    onProgress: (loadedBytes: number, totalBytes: number) => void,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', signedUrl);
      if (file.type) {
        xhr.setRequestHeader('Content-Type', file.type);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(event.loaded, event.total);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(file.size, file.size);
          resolve();
        } else {
          reject(new ApiClientError('File upload failed. Please try again.', xhr.status));
        }
      };

      xhr.onerror = () => {
        reject(new ApiClientError('File upload failed due to a network error.', 0));
      };

      xhr.send(file);
    });
  },

  submitOrder(payload: SubmitOrderRequest): Promise<SubmitOrderResponse> {
    return requestJson<SubmitOrderResponse>(API_ROUTES.submitOrder(payload.orderId), {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  trackOrder(trackingToken: string): Promise<PublicOrderTrackingDTO> {
    return requestJson<PublicOrderTrackingDTO>(API_ROUTES.trackOrder(trackingToken));
  },

  // Admin endpoints (protected by backend admin bearer token)
  getAdminDashboard(adminToken: string): Promise<AdminDashboardDTO> {
    return requestJson<AdminDashboardDTO>(API_ROUTES.adminDashboard, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  },

  setShopActiveStatus(
    adminToken: string,
    shopId: string,
    isActive: boolean,
  ): Promise<{ isActive: boolean }> {
    return requestJson<{ isActive: boolean }>(API_ROUTES.adminShopStatus(shopId), {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive }),
    });
  },

  updateSubscriptionPlan(
    adminToken: string,
    payload: UpdateSubscriptionPlanRequest,
  ): Promise<void> {
    return requestJson<void>(API_ROUTES.adminPlanUpdate(payload.planId), {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(payload),
    });
  },

  updateShopSubscription(
    adminToken: string,
    payload: UpdateShopSubscriptionRequest,
  ): Promise<void> {
    return requestJson<void>(API_ROUTES.adminShopSubscription(payload.shopId), {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(payload),
    });
  },
};
