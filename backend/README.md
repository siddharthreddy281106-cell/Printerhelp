# Backend Workspace (Owned by Backend Collaborator)

This directory is reserved for the central cloud backend implementation:
- Supabase PostgreSQL migrations (`shops`, `shop_users`, `shop_devices`, `orders`, `order_files`, `order_items`, `print_jobs`, `printers`, `shop_settings`, `subscriptions`, `audit_logs`)
- PostgreSQL Row Level Security (RLS) policies
- Secure server-side API endpoints (corresponding to `packages/shared/src/api-contract.ts`)
- Private Supabase Storage bucket policies & short-lived signed URL generation
- Server-side file validation, safe document conversion (DOC/DOCX -> PDF), and 24-hour file retention cleanup jobs

Please implement endpoints and Realtime payloads matching `packages/shared/src/api-contract.ts` and `docs/API_DOCUMENTATION.md`.
