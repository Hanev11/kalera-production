import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "kalera_admin_session";
export type AdminRole = "owner" | "scanner";

function getAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  return configured || null;
}

function getScannerPassword(): string | null {
  const configured = process.env.ADMIN_SCANNER_PASSWORD?.trim();
  return configured || null;
}

function getSessionSecret(): string | null {
  const explicitSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicitSecret) return explicitSecret;

  const password = getAdminPassword();
  if (!password) return null;

  return `kalera-session-${password}`;
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Membuat token sesi bertanda tangan HMAC-SHA256 lengkap dengan role ("owner" | "scanner").
 */
export function createSessionToken(role: AdminRole = "owner"): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error(
      "ADMIN_PASSWORD belum diatur di Environment Variables / .env.local."
    );
  }

  const issuedAt = Date.now().toString();
  const payload = `${role}.${issuedAt}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return `${payload}.${signature}`;
}

/**
 * Memverifikasi token sesi (masa berlaku 7 hari) dan mengembalikan role aktif.
 */
export function verifySessionRole(token: string | undefined): AdminRole | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const parts = token.split(".");
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  // Format baru: role.issuedAt.signature
  if (parts.length === 3) {
    const [roleRaw, issuedAt, providedSig] = parts;
    if (roleRaw !== "owner" && roleRaw !== "scanner") return null;

    const issuedMs = Number(issuedAt);
    if (!Number.isFinite(issuedMs)) return null;
    if (Date.now() - issuedMs > sevenDaysMs) return null;

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${roleRaw}.${issuedAt}`)
      .digest("hex");

    return safeCompare(providedSig, expectedSig) ? roleRaw : null;
  }

  // Kompatibilitas sesi lama: issuedAt.signature -> dianggap owner
  if (parts.length === 2) {
    const [issuedAt, providedSig] = parts;
    const issuedMs = Number(issuedAt);
    if (!Number.isFinite(issuedMs)) return null;
    if (Date.now() - issuedMs > sevenDaysMs) return null;

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(issuedAt)
      .digest("hex");

    return safeCompare(providedSig, expectedSig) ? "owner" : null;
  }

  return null;
}

export function verifySessionToken(token: string | undefined): boolean {
  return verifySessionRole(token) !== null;
}

/**
 * Memeriksa kata sandi login dan mengembalikan role ("owner" atau "scanner") jika cocok.
 */
export function verifyAdminPasswordRole(
  inputPassword: string
): AdminRole | null {
  const ownerPass = getAdminPassword();
  if (ownerPass && safeCompare(inputPassword, ownerPass)) {
    return "owner";
  }

  const scannerPass = getScannerPassword();
  if (scannerPass && safeCompare(inputPassword, scannerPass)) {
    return "scanner";
  }

  return null;
}

export function verifyAdminPassword(inputPassword: string): boolean {
  return verifyAdminPasswordRole(inputPassword) !== null;
}

export async function getAdminSessionRole(): Promise<AdminRole | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionRole(token);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSessionRole()) !== null;
}

export async function isAdminOwner(): Promise<boolean> {
  return (await getAdminSessionRole()) === "owner";
}

export function isUsingDefaultPassword(): boolean {
  return !process.env.ADMIN_PASSWORD?.trim();
}
