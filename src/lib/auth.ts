import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

function createAuthInstance(
  db: NonNullable<ReturnType<typeof getDb>>,
  secret: string
) {
  const baseURL =
    process.env.BETTER_AUTH_URL?.trim() ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

let cachedAuth: AuthInstance | null = null;

export function getAuth(): AuthInstance | null {
  const db = getDb();
  const secret = process.env.BETTER_AUTH_SECRET?.trim();

  if (!db || !secret) {
    return null;
  }

  if (!cachedAuth) {
    cachedAuth = createAuthInstance(db, secret);
  }

  return cachedAuth;
}
