import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isUuid } from "../validators";

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");

function mac(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest();
}

/** Token berhenti-berlangganan: `<userId base64url>.<hmac>`. Tidak kedaluwarsa (tautan email lama tetap berlaku). */
export function signUnsubscribeToken(userId: string, secret: string): string {
  const payload = b64u(`unsub:${userId}`);
  return `${payload}.${b64u(mac(payload, secret))}`;
}

/** Mengembalikan userId bila token sah, selain itu null. */
export function verifyUnsubscribeToken(token: string | undefined | null, secret: string): string | null {
  if (!token || !secret) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = mac(payload, secret);
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let decoded: string;
  try {
    decoded = Buffer.from(payload, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!decoded.startsWith("unsub:")) return null;
  const id = decoded.slice("unsub:".length);
  return isUuid(id) ? id : null;
}
