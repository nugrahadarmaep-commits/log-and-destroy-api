# Log & Destroy API — Backend Pertemuan 12

REST API Backend untuk aplikasi Android **Log & Destroy** (`com.example.databaseapp`) — Tugas Pemrograman Mobile Pertemuan 12.

## Tech Stack
- **Runtime:** Bun (`1.x`)
- **Framework:** ElysiaJS (`elysia`)
- **API Docs:** `@elysiajs/openapi` (Scalar UI di `/openapi`)
- **ORM:** Drizzle ORM (`drizzle-orm` + `drizzle-kit`)
- **Database:** Supabase (PostgreSQL via Transaction Pooler port `6543`)
- **Deployment:** Vercel-ready (`vercel.json` Bun Runtime)

## Endpoint
| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/` | Info root API |
| `GET` | `/health` | Cek status server |
| `GET` | `/openapi` | Dokumentasi interaktif OpenAPI |
| `GET` | `/catatan` | Ambil seluruh catatan (mendukung `?status=belum\|selesai&q=...`) |
| `GET` | `/catatan/:id` | Detail catatan |
| `POST` | `/catatan` | Tambah catatan baru (`201 Created`) |
| `PUT` | `/catatan/:id` | Perbarui catatan (`200 OK`) |
| `DELETE` | `/catatan/:id` | Hapus catatan (`204 No Content`) |

## Menjalankan Secara Lokal
```bash
cp .env.example .env
# Isi DATABASE_URL dengan Transaction Pooler URI Supabase (port 6543)
bun install
bun run dev
```
Server berjalan di `http://localhost:3000` dan dokumentasi di `http://localhost:3000/openapi`.
