# Database Schema Contract (For Backend Implementation)

The PostgreSQL database (hosted on Supabase) must define these 11 tables with foreign keys, indexes, and PostgreSQL Row Level Security (RLS) enabled on every tenant-scoped table:

1. `shops`: `id`, `shop_code` (unique), `name`, `logo_url`, `address`, `welcome_message`, `owner_name`, `contact_phone`, `contact_email`, `qr_version`, `is_active`, `created_at`, `updated_at`
2. `shop_users`: `id`, `shop_id` (nullable for `platform_admin`), `auth_user_id` (references `auth.users`), `full_name`, `email`, `phone`, `role` (`platform_admin | shop_owner | shop_staff`), `is_active`, `created_at`
3. `shop_devices`: `id`, `shop_id`, `device_name`, `os_version`, `app_version`, `last_seen_at`, `is_revoked`, `created_at`
4. `orders`: `id`, `order_code`, `tracking_token` (unique, cryptographically random), `shop_id`, `customer_label`, `status`, `payment_status`, `decline_reason`, `failure_reason`, `total_files`, `total_copies`, `total_requested_pages`, `created_at`, `updated_at`, `completed_at`
5. `order_files`: `id`, `order_id`, `original_filename`, `sanitized_filename`, `extension`, `mime_type`, `size_bytes`, `page_count`, `storage_key`, `preview_pdf_storage_key`, `security_status`, `created_at`, `deleted_at`
6. `order_items`: `id`, `order_id`, `file_id`, `color_mode`, `sides`, `copies`, `page_selection_type`, `page_range`, `paper_size`, `requested_pages_count`
7. `print_jobs`: `id`, `idempotency_key` (unique), `order_id`, `shop_id`, `printer_id`, `printer_name`, `windows_job_id`, `status`, `attempt_number`, `error_message`, `created_at`, `updated_at`, `completed_at`
8. `printers`: `id`, `shop_id`, `system_name`, `display_name`, `is_default`, `is_online`, `is_available`, `supports_color`, `supports_duplex`, `supported_paper_sizes`, `last_checked_at`
9. `shop_settings`: `shop_id` (PK/FK), `default_printer_id`, `default_color_mode`, `default_sides`, `default_paper_size`, `available_paper_sizes`, `max_files_per_order`, `max_file_size_mb`, `max_order_size_mb`, `supported_extensions`, `file_retention_hours`, `sound_notifications_enabled`, `desktop_notifications_enabled`, `launch_on_startup`, `auto_updates_enabled`, `updated_at`
10. `subscriptions`: `id`, `shop_id`, `plan_id`, `plan_tier` (`BASIC | STANDARD | PREMIUM`), `status` (`trial | active | expired | suspended`), `starts_at`, `expires_at`, `updated_at` (plus `subscription_plans` lookup table)
11. `audit_logs`: `id`, `shop_id`, `actor_user_id`, `actor_role`, `action`, `target_type`, `target_id`, `metadata` (JSONB — never store secrets or document contents), `created_at`
