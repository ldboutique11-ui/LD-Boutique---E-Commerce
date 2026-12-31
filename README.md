# LD Boutique – E-commerce website + admin panel

Next.js (App Router) + Supabase + Vercel.

## Store (public)
Home (new arrivals slider, trending, top buying, categories, Instagram), Shop with filters (category, size, price, colour, fabric, stock),
product pages with photo/video gallery, sizes, reviews & ratings, cart, checkout → order opens in WhatsApp (+91 99784 42998),
My Orders (customer login created automatically on first order), Contact page, floating WhatsApp follow & share widget.

## Admin – `/admin`
Dashboard with date filters · Orders (status, courier, payment) · WhatsApp order import (paste message → book & deduct stock; free text read with OpenAI) ·
Offline store orders · Products (photos, video, sizes, price/discount, colour, fabric, extra details) · Inventory · Ratings & reviews (edit/hide/delete) ·
Customers (reset login) · Analysis (fast / slow / not selling) · Accounting & bills (print, CSV) · Settings (Gmail, OpenAI, WhatsApp Cloud API, categories, password).

## Setup
1. Run `supabase/migrations/001_schema.sql`, then the files in `supabase/seed/` (00 with your secret).
2. Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `APP_SECRET`, and a connected Vercel Blob store (`BLOB_READ_WRITE_TOKEN`) for uploads.
