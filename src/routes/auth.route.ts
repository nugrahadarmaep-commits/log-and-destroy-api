import { eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { db } from "../db";
import { users, type UserRow } from "../db/schema";
import { jwtPlugin, verifyBearerToken } from "../plugins/auth";

const UserProfileSchema = t.Object({
  id: t.Number(),
  nama: t.String(),
  email: t.String(),
  role: t.String(),
});

const AuthResponseSchema = t.Object({
  token: t.String(),
  user: UserProfileSchema,
});

const ErrorSchema = t.Object({
  error: t.String(),
});

function toUserProfile(row: UserRow) {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    role: row.role,
  };
}

export const authRoutes = new Elysia({ prefix: "/auth" })
  .use(jwtPlugin)
  .post(
    "/register",
    async ({ body, jwt, status }) => {
      const nama = body.nama.trim();
      const email = body.email.trim().toLowerCase();
      const password = body.password;

      if (nama.length === 0) {
        return status(400, { error: "Nama tidak boleh kosong" });
      }
      if (!email.includes("@")) {
        return status(400, { error: "Format email tidak valid" });
      }
      if (password.length < 6) {
        return status(400, { error: "Password minimal 6 karakter" });
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existing[0]) {
        return status(409, { error: "Email sudah terdaftar. Silakan login." });
      }

      const passwordHash = await Bun.password.hash(password, {
        algorithm: "argon2id",
      });

      const rows = await db
        .insert(users)
        .values({
          nama,
          email,
          passwordHash,
          role: "mahasiswa",
        })
        .returning();

      const created = rows[0];
      if (!created) {
        return status(500, { error: "Gagal mendaftarkan akun" });
      }

      const token = await jwt.sign({
        sub: String(created.id),
        email: created.email,
        nama: created.nama,
        role: created.role,
      });

      return status(201, {
        token,
        user: toUserProfile(created),
      });
    },
    {
      body: t.Object({
        nama: t.String({ minLength: 1 }),
        email: t.String({ minLength: 3 }),
        password: t.String({ minLength: 6 }),
      }),
      response: {
        201: AuthResponseSchema,
        400: ErrorSchema,
        409: ErrorSchema,
        500: ErrorSchema,
      },
      detail: {
        tags: ["Auth"],
        summary: "Registrasi akun baru",
        description:
          "Membuat akun baru dengan password ter-hash Argon2id dan langsung mengembalikan JWT Bearer Token.",
      },
    }
  )
  .post(
    "/login",
    async ({ body, jwt, status }) => {
      const email = body.email.trim().toLowerCase();
      const password = body.password;

      const rows = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      const user = rows[0];
      if (!user) {
        return status(401, { error: "Email atau password salah" });
      }

      const valid = await Bun.password.verify(password, user.passwordHash);
      if (!valid) {
        return status(401, { error: "Email atau password salah" });
      }

      const token = await jwt.sign({
        sub: String(user.id),
        email: user.email,
        nama: user.nama,
        role: user.role,
      });

      return {
        token,
        user: toUserProfile(user),
      };
    },
    {
      body: t.Object({
        email: t.String({ minLength: 3 }),
        password: t.String({ minLength: 6 }),
      }),
      response: {
        200: AuthResponseSchema,
        401: ErrorSchema,
      },
      detail: {
        tags: ["Auth"],
        summary: "Login dan dapatkan JWT Token",
      },
    }
  )
  .get(
    "/me",
    async ({ headers, jwt, status }) => {
      const authUser = await verifyBearerToken(jwt, headers.authorization);
      if (!authUser) {
        return status(401, {
          error: "Sesi tidak valid atau telah kedaluwarsa. Silakan login ulang.",
        });
      }

      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, authUser.userId))
        .limit(1);

      const user = rows[0];
      if (!user) {
        return status(401, { error: "Akun tidak ditemukan. Silakan login ulang." });
      }

      return toUserProfile(user);
    },
    {
      response: {
        200: UserProfileSchema,
        401: ErrorSchema,
      },
      detail: {
        tags: ["Auth"],
        summary: "Ambil profil pengguna aktif (Bearer JWT)",
        security: [{ bearerAuth: [] }],
      },
    }
  );
