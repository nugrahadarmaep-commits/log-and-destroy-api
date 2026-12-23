import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { db } from "../db";
import { catatan, type CatatanRow } from "../db/schema";
import { jwtPlugin, verifyBearerToken } from "../plugins/auth";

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

const UNAUTHORIZED_BODY = {
  error: "Sesi tidak valid atau telah kedaluwarsa. Silakan login ulang.",
};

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
  .use(jwtPlugin)
  .get(
    "",
    async ({ headers, jwt, query, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, UNAUTHORIZED_BODY);
      }

      const conditions: SQL[] = [eq(catatan.userId, authUser.userId)];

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

      const rows = await db
        .select()
        .from(catatan)
        .where(and(...conditions))
        .orderBy(desc(catatan.dibuatPada));

      return rows.map(toCatatanDto);
    },
    {
      query: t.Object({
        status: t.Optional(t.Union([t.Literal("belum"), t.Literal("selesai")])),
        q: t.Optional(t.String()),
      }),
      response: {
        200: t.Array(CatatanDtoSchema),
        401: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Ambil semua catatan milik pengguna aktif",
        security: [{ bearerAuth: [] }],
        description:
          "Wajib Bearer JWT. Mengembalikan daftar catatan milik user yang sedang login, mendukung filter ?status=belum|selesai dan ?q=kata_kunci.",
      },
    }
  )
  .get(
    "/:id",
    async ({ headers, jwt, params, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, UNAUTHORIZED_BODY);
      }

      const rows = await db
        .select()
        .from(catatan)
        .where(
          and(eq(catatan.id, params.id), eq(catatan.userId, authUser.userId))
        )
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
        401: ErrorSchema,
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Ambil detail catatan berdasarkan ID (milik sendiri)",
        security: [{ bearerAuth: [] }],
      },
    }
  )
  .post(
    "",
    async ({ headers, jwt, body, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, UNAUTHORIZED_BODY);
      }

      const judul = body.judul.trim();
      if (judul.length === 0) {
        return status(400, { error: "Judul tidak boleh kosong" });
      }

      const rows = await db
        .insert(catatan)
        .values({
          userId: authUser.userId,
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
        401: ErrorSchema,
        500: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Tambah catatan baru (terikat ke user login)",
        security: [{ bearerAuth: [] }],
      },
    }
  )
  .put(
    "/:id",
    async ({ headers, jwt, params, body, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, UNAUTHORIZED_BODY);
      }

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
        .where(
          and(eq(catatan.id, params.id), eq(catatan.userId, authUser.userId))
        )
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
        401: ErrorSchema,
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Perbarui catatan berdasarkan ID (milik sendiri)",
        security: [{ bearerAuth: [] }],
      },
    }
  )
  .delete(
    "/:id",
    async ({ headers, jwt, params, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, UNAUTHORIZED_BODY);
      }

      const rows = await db
        .delete(catatan)
        .where(
          and(eq(catatan.id, params.id), eq(catatan.userId, authUser.userId))
        )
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
        401: ErrorSchema,
        404: ErrorSchema,
      },
      detail: {
        tags: ["Catatan"],
        summary: "Hapus catatan berdasarkan ID (milik sendiri)",
        security: [{ bearerAuth: [] }],
      },
    }
  );
