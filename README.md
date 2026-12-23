# Log & Destroy API — Backend (Pertemuan 12 & 13)

REST API Backend terproteksi **Authentication & Authorization (JWT + Argon2id)** untuk aplikasi Android **Log & Destroy** (`com.example.databaseapp074`).

## Tech Stack
- **Runtime:** Bun (`1.x`)
- **Framework:** ElysiaJS (`elysia`)
- **Auth & Security:** `@elysiajs/jwt` (HS256 Bearer JWT) + `Bun.password.hash()` (**Argon2id**)
- **API Docs:** `@elysiajs/openapi` (Scalar UI di `/openapi` dengan skema `bearerAuth`)
- **ORM:** Drizzle ORM (`drizzle-orm` + `drizzle-kit`)
- **Database:** Supabase PostgreSQL 17 (Transaction Pooler port `6543`, RLS enabled pada `public.users` & `public.catatan`)
- **Deployment:** Vercel-ready (`vercel.json` Bun Runtime `1.x`)

## Endpoint API
| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| `GET` | `/` | Publik | Info root API |
| `GET` | `/health` | Publik | Cek status server |
| `GET` | `/openapi` | Publik | Dokumentasi interaktif OpenAPI |
| `POST` | `/auth/register` | Publik | Daftar akun baru (hash Argon2id → kembalikan JWT) |
| `POST` | `/auth/login` | Publik | Login email & password → kembalikan JWT (`401` jika salah) |
| `GET` | `/auth/me` | **Bearer JWT** | Profil user aktif (`401` jika token invalid/expired) |
| `GET` | `/catatan` | **Bearer JWT** | Ambil catatan milik user aktif (`?status=belum\|selesai&q=...`) |
| `GET` | `/catatan/:id` | **Bearer JWT** | Detail catatan milik user aktif |
| `POST` | `/catatan` | **Bearer JWT** | Tambah catatan baru milik user aktif (`201 Created`) |
| `PUT` | `/catatan/:id` | **Bearer JWT** | Ubah catatan milik user aktif (`200 OK`) |
| `DELETE` | `/catatan/:id` | **Bearer JWT** | Hapus catatan milik user aktif (`204 No Content`) |

## Menjalankan Lokal & Deploy Vercel
```bash
cp .env.example .env
# Isi DATABASE_URL (Supabase Pooler port 6543) & JWT_SECRET (minimal 32 karakter)
bun install
bun run dev
```
> Untuk deploy di **Vercel**, tambahkan Environment Variables **`DATABASE_URL`** dan **`JWT_SECRET`** di Vercel Project Settings.
