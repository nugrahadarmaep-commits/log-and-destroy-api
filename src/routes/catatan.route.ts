import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { db } from "../db";
import { catatan, type CatatanRow } from "../db/schema";

const CatatanDtoSchema = t.Object({
  id: t.Number(),
  judul: t.String(),
  isi: t.String(),
  selesai: t.Boolean(),
  dibuat_pada: t.Number(),
});

const ErrorSchema = t.Object({
  error: t.String(),
});

function toCatatanDto(row: CatatanRow) {
  return {
    id: row.id,
    judul: row.judul,
    isi: row.isi,
    selesai: row.selesai,
    dibuat_pada: row.dibuatPada.getTime(),
  };
}

export const catatanRoutes = new Elysia({ prefix: "/catatan" })
  .get(
    "",
    async ({ query }) => {
      const conditions: SQL[] = [];

      if (query.status === "selesai") {
        conditions.push(eq(catatan.selesai, true));
      } else if (query.status === "belum") {
        conditions.push(eq(catatan.selesai, false));
      }

      const keyword = query.q?.trim();
      if (keyword) {
        const pattern = `%${keyword}%`;
        const searchCondition = or(
          ilike(catatan.judul, pattern),
          ilike(catatan.isi, pattern)
        );
        if (searchCondition) conditions.push(searchCondition);
      }

      const rows =
        conditions.length > 0
          ? await db
              .select()
              .from(catatan)
              .where(and(...conditions))
              .orderBy(desc(catatan.dibuatPada))
          : await db.select().from(catatan).orderBy(desc(catatan.dibuatPada));

      return rows.map(toCatatanDto);
    },
    {
      query: t.Object({
        status: t.Optional(t.Union([t.Literal("belum"), t.Literal("selesai")])),
        q: t.Optional(t.String()),
      }),
      response: {
        200: t.Array(CatatanDtoSchema),
      },
      detail: {
        tags: ["Catatan"],
        summary: "Ambil semua catatan",
        description:
          "Mengembalikan daftar catatan urut terbaru. Mendukung filter opsional ?status=belum|selesai dan ?q=kata_kunci.",
      },
    }
  )
  .get(
    "/:id",
    async ({ params, status }) => {
      const rows = await db
        .select()
        .from(catatan)
        .where(eq(catatan.id, params.id))
        .limit(1);

      const row = rows[0];
      if (!row) {
        return status(404, { error: `Catatan #${params.id} tidak ditemukan` });
      }

      return toCatatanDto(row);
    },
    {
      params: t.Object({
        id: t.Numeric(),
      }),
      response: {
        200: CatatanDtoSchema,
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Ambil detail catatan berdasarkan ID",
      },
    }
  )
  .post(
    "",
    async ({ body, status }) => {
      const judul = body.judul.trim();
      if (judul.length === 0) {
        return status(400, { error: "Judul tidak boleh kosong" });
      }

      const rows = await db
        .insert(catatan)
        .values({
          judul,
          isi: (body.isi ?? "").trim(),
          selesai: body.selesai ?? false,
        })
        .returning();

      const created = rows[0];
      if (!created) {
        return status(500, { error: "Gagal membuat catatan" });
      }

      return status(201, toCatatanDto(created));
    },
    {
      body: t.Object({
        judul: t.String({ minLength: 1 }),
        isi: t.Optional(t.String()),
        selesai: t.Optional(t.Boolean()),
      }),
      response: {
        201: CatatanDtoSchema,
        400: ErrorSchema,
        500: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Tambah catatan baru",
      },
    }
  )
  .put(
    "/:id",
    async ({ params, body, status }) => {
      const judul = body.judul.trim();
      if (judul.length === 0) {
        return status(400, { error: "Judul tidak boleh kosong" });
      }

      const updateValues: Partial<typeof catatan.$inferInsert> = {
        judul,
        isi: (body.isi ?? "").trim(),
      };
      if (body.selesai !== undefined) {
        updateValues.selesai = body.selesai;
      }

      const rows = await db
        .update(catatan)
        .set(updateValues)
        .where(eq(catatan.id, params.id))
        .returning();

      const updated = rows[0];
      if (!updated) {
        return status(404, { error: `Catatan #${params.id} tidak ditemukan` });
      }

      return toCatatanDto(updated);
    },
    {
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        judul: t.String({ minLength: 1 }),
        isi: t.Optional(t.String()),
        selesai: t.Optional(t.Boolean()),
      }),
      response: {
        200: CatatanDtoSchema,
        400: ErrorSchema,
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Perbarui catatan berdasarkan ID",
      },
    }
  )
  .delete(
    "/:id",
    async ({ params, status }) => {
      const rows = await db
        .delete(catatan)
        .where(eq(catatan.id, params.id))
        .returning({ id: catatan.id });

      if (!rows[0]) {
        return status(404, { error: `Catatan #${params.id} tidak ditemukan` });
      }

      return status(204, undefined);
    },
    {
      params: t.Object({
        id: t.Numeric(),
      }),
      response: {
        204: t.Undefined(),
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Hapus catatan berdasarkan ID",
      },
    }
  );
