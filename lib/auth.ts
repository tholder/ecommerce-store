import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Minimal signed-cookie session for the admin area.
 *
 * Deliberately small: one shared password, one HMAC-signed cookie, no user
 * table (there is no database). Auth is enforced in the admin layout AND in
 * every mutating server action / route handler — never in middleware alone,
 * so a spoofed header can't slip past the gate.
 *
 * For production, replace this with a real identity provider (Auth.js, Clerk,
 * WorkOS). The only integration points are `getSession` and `requireAdmin`.
 */

export const SESSION_COOKIE = "aurora_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    // Not fatal — the demo must still boot on a fresh Vercel deploy — but noisy.
    console.warn(
      "[auth] ADMIN_SESSION_SECRET is unset or too short. Set it in your Vercel project settings.",
    );
  }
  return "aurora-development-secret-do-not-use-in-production";
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "aurora-admin";
}

const encoder = new TextEncoder();

function base64url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const b of view) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return base64url(signature);
}

/** Length-safe comparison so we don't leak signature bytes through timing. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(): Promise<string> {
  const expires = Date.now() + SESSION_TTL_SECONDS * 1000;
  const payload = `admin.${expires}`;
  return `${payload}.${await sign(payload)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [subject, expiresRaw, signature] = parts;
  if (subject !== "admin") return false;

  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;

  const expected = await sign(`${subject}.${expiresRaw}`);
  return timingSafeEqual(signature, expected);
}

export async function getSession(): Promise<{ isAdmin: boolean }> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return { isAdmin: await verifySessionToken(token) };
}

/** Use at the top of every admin page, server action, and route handler. */
export async function requireAdmin(): Promise<void> {
  const { isAdmin } = await getSession();
  if (!isAdmin) redirect("/admin/login");
}

/** Same check for route handlers, which should 401 rather than redirect. */
export async function isAuthorised(): Promise<boolean> {
  return (await getSession()).isAdmin;
}

export async function setSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
