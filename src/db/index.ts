import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString || connectionString.includes("[PASSWORD-DATABASE-ANDA]")) {
  console.warn(
    "[DB] DATABASE_URL belum diisi dengan password Supabase yang valid di file .env"
  );
}

// Wajib { prepare: false } untuk Supabase Transaction Pooler (port 6543)
export const client = postgres(connectionString ?? "", {
  prepare: false,
  max: process.env.VERCEL ? 1 : 10,
});

export const db = drizzle(client, { schema });
