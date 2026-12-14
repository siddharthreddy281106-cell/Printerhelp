# API Documentation (Frontend ↔ Backend Contract)

All request/response DTOs and route builders live in `packages/shared/src/api-contract.ts` (`API_ROUTES`).

## Error Format

All non-2xx responses must return `ApiErrorPayload`:

```json
{
  "code": "RATE_LIMITED",
  "message": "Human-readable error without internal stack traces"
}
```

## Public Customer Endpoints

- `GET /public/shops/:shopCode` → `PublicShopLandingDTO`
- `POST /public/orders/upload-session` (`CreateUploadSessionRequest`) → `CreateUploadSessionResponse` (returns `orderId`, unguessable `trackingToken`, and short-lived private `signedUploadUrl`s)
- `POST /public/orders/:orderId/submit` (`SubmitOrderRequest`) → `SubmitOrderResponse`
- `GET /public/orders/track/:trackingToken` → `PublicOrderTrackingDTO` (rate-limited; never returns other orders or raw storage keys)

## Shop Desktop Endpoints (Bearer Token + Shop Tenant Isolation)

- `POST /shop/auth/register` (`ShopRegisterRequest`) → `ShopAuthSessionDTO`
- `POST /shop/auth/login` (`ShopLoginRequest`) → `ShopAuthSessionDTO`
- `POST /shop/auth/logout` → `204 No Content`
- `GET /shop/orders` → `{ orders: Order[] }`
- `GET /shop/orders/:orderId/files/:fileId/preview-url` → `{ signedUrl, contentType, expiresAt }`
- `POST /shop/orders/:orderId/approve-print` (`ApproveAndPrintRequest`) → `ApproveAndPrintResponse` (idempotent on `idempotencyKey`)
- `POST /shop/orders/:orderId/decline` (`DeclineOrderRequest`) → `{ order: Order }`
- `PATCH /shop/orders/:orderId/payment-status` (`{ paymentStatus }`) → `{ order: Order }`
- `GET /shop/print-jobs` → `{ printJobs: PrintJob[] }`
- `PATCH /shop/print-jobs/:jobId/status` (`UpdatePrintJobStatusRequest`) → `{ printJob: PrintJob }`
- `PUT /shop/printers/sync` (`SyncPrintersRequest`) → `204 No Content`
- `PUT /shop/settings` (`ShopSettings`) → `{ settings: ShopSettings }`
- `POST /shop/qr/regenerate` → `RegenerateQrResponse`

## Platform Admin Endpoints (`platform_admin` role only)

- `GET /admin/dashboard` → `AdminDashboardDTO`
- `PATCH /admin/shops/:shopId/status` (`{ isActive: boolean }`) → `{ isActive: boolean }`
- `PUT /admin/plans/:planId` (`UpdateSubscriptionPlanRequest`)
- `PUT /admin/shops/:shopId/subscription` (`UpdateShopSubscriptionRequest`)
