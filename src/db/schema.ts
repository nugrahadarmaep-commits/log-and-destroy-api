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

export const catatan = pgTable(
  "catatan",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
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
    check("catatan_judul_check", sql`char_length(btrim(${table.judul})) > 0`),
  ]
);

export type CatatanRow = typeof catatan.$inferSelect;
export type NewCatatanRow = typeof catatan.$inferInsert;
