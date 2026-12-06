-- 0010_invoice_storage_columns.sql
alter table public.invoices
  add column if not exists storage_path text,
  add column if not exists file_type text,
  add column if not exists extraction_status text not null default 'none';
