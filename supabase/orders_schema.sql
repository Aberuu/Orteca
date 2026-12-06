-- Jalankan skrip ini sekali di Supabase SQL Editor untuk mengaktifkan sistem pesanan PO & QRIS.
-- Akses tabel dan bucket dibatasi sepenuhnya dari role anon; server Express Vercel mengaksesnya lewat SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists pgcrypto;

create table if not exists public.orteca_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  status text not null default 'PENDING_PAYMENT' check (
    status in (
      'PENDING_PAYMENT',
      'WAITING_VERIFICATION',
      'PAID',
      'IN_PRODUCTION',
      'SHIPPED',
      'REJECTED',
      'CANCELLED'
    )
  ),
  customer_name text not null,
  customer_email text not null,
  customer_whatsapp text not null,
  shipping_address text not null,
  shipping_city text not null,
  shipping_zone_id text not null default 'jabodetabek',
  shipping_zone_label text not null default 'Jabodetabek',
  items jsonb not null,
  subtotal_idr bigint not null check (subtotal_idr >= 0),
  shipping_cost_idr bigint not null default 0 check (shipping_cost_idr >= 0),
  unique_code integer not null default 0 check (unique_code >= 0),
  total_idr bigint not null check (total_idr >= 0),
  payment_method text not null default 'QRIS_MANUAL',
  payment_proof_url text,
  payment_proof_storage text,
  proof_uploaded_at timestamptz,
  tracking_courier text,
  tracking_number text,
  customer_note text,
  admin_note text,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists idx_orteca_orders_code on public.orteca_orders (order_code);
create index if not exists idx_orteca_orders_status on public.orteca_orders (status);
create index if not exists idx_orteca_orders_created_at on public.orteca_orders (created_at desc);

alter table public.orteca_orders enable row level security;

-- Tidak ada policy SELECT/INSERT/UPDATE/DELETE untuk anon atau authenticated.
-- Seluruh operasi transaksi dijalankan oleh server backend menggunakan SUPABASE_SERVICE_ROLE_KEY.

-- Private Storage bucket untuk menyimpan screenshot bukti transfer QRIS.
insert into storage.buckets (id, name, public)
values ('orteca-proofs', 'orteca-proofs', false)
on conflict (id) do nothing;
