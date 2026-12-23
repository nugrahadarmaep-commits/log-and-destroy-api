import { jwt } from "@elysiajs/jwt";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 16) {
  console.warn(
    "[AUTH] JWT_SECRET belum diatur dengan benar di environment (.env / Vercel)."
  );
}

export const jwtPlugin = jwt({
  name: "jwt",
  secret: jwtSecret ?? "dev-only-change-jwt-secret-in-env",
  exp: "7d",
});

export interface AuthUserPayload {
  userId: number;
  email: string;
  nama: string;
  role: string;
}

export async function verifyBearerToken(
  verifier: {
    verify: (token?: string) => Promise<Record<string, unknown> | false>;
  },
  authorizationHeader?: string
): Promise<AuthUserPayload | null> {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) {
    return null;
  }

  const payload = await verifier.verify(token);
  if (!payload) {
    return null;
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  return {
    userId,
    email: typeof payload.email === "string" ? payload.email : "",
    nama: typeof payload.nama === "string" ? payload.nama : "",
    role: typeof payload.role === "string" ? payload.role : "mahasiswa",
  };
}
