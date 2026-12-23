import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    nama: text("nama").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("mahasiswa"),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("users_nama_check", sql`char_length(btrim(${table.nama})) > 0`),
    check("users_email_check", sql`position('@' in ${table.email}) > 1`),
  ]
);

export const catatan = pgTable(
  "catatan",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
      onDelete: "cascade",
    }),
    judul: text("judul").notNull(),
    isi: text("isi").notNull().default(""),
    selesai: boolean("selesai").notNull().default(false),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_catatan_dibuat_pada").on(table.dibuatPada.desc()),
    index("idx_catatan_selesai").on(table.selesai),
    index("idx_catatan_user_id").on(table.userId),
    index("idx_catatan_user_dibuat").on(table.userId, table.dibuatPada.desc()),
    check("catatan_judul_check", sql`char_length(btrim(${table.judul})) > 0`),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type CatatanRow = typeof catatan.$inferSelect;
export type NewCatatanRow = typeof catatan.$inferInsert;
