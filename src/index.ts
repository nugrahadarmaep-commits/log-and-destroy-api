import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { catatanRoutes } from "./routes/catatan.route";

const port = Number(process.env.PORT ?? 3000);

export const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: "Endpoint tidak ditemukan. Lihat dokumentasi di /openapi" };
    }
    if (code === "VALIDATION") {
      set.status = 422;
      return { error: "Data request tidak valid" };
    }
    console.error("[API ERROR]", error);
    set.status = 500;
    return {
      error: "Terjadi kesalahan pada server atau koneksi database",
    };
  })
  .use(
    openapi({
      path: "/openapi",
      documentation: {
        info: {
          title: "Log & Destroy API",
          version: "1.0.0",
          description:
            "REST API Backend (Bun + ElysiaJS + Drizzle ORM + Supabase) untuk Tugas Pemrograman Mobile Pertemuan 12.",
        },
        tags: [
          { name: "Health", description: "Status server" },
          { name: "Catatan", description: "CRUD catatan harian" },
        ],
      },
    })
  )
  .get(
    "/",
    () => ({
      service: "log-and-destroy-api",
      status: "running",
      docs: "/openapi",
      health: "/health",
      catatan: "/catatan",
    }),
    {
      detail: {
        tags: ["Health"],
        summary: "Info root API",
      },
    }
  )
  .get(
    "/health",
    () => ({
      status: "ok",
      service: "log-and-destroy-api",
      timestamp: Date.now(),
    }),
    {
      detail: {
        tags: ["Health"],
        summary: "Cek status API",
      },
    }
  )
  .use(catatanRoutes);

if (!process.env.VERCEL) {
  app.listen({
    hostname: "0.0.0.0",
    port,
  });

  console.log(`Server berjalan di: http://localhost:${app.server?.port}`);
  console.log(`OpenAPI Docs:       http://localhost:${app.server?.port}/openapi`);
}

export default app;
