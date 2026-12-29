// ===========================================================================
// auth.js — password hashing (PBKDF2-SHA256), sessions, and role helpers.
// Uses the Web Crypto API that Cloudflare Workers provides built-in.
// ===========================================================================

// Cloudflare Workers caps PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100000;
const enc = new TextEncoder();

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex) {
  const a = new Uint8Array(hex.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(hex.substr(i * 2, 2), 16);
  return a;
}

// Hash a password. If saltHex is omitted a new random salt is generated.
export async function hashPassword(password, saltHex) {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return { hash: toHex(bits), salt: toHex(salt) };
}

// Constant-time comparison so timing can't leak the hash.
export async function verifyPassword(password, saltHex, expectedHex) {
  const { hash } = await hashPassword(password, saltHex);
  if (hash.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return diff === 0;
}

export function newId() {
  return crypto.randomUUID();
}
export function newToken() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

// ---- sessions -------------------------------------------------------------
const SESSION_DAYS = 14;

export async function createSession(db, accountId) {
  const token = newToken();
  const now = Date.now();
  const expires = now + 1000 * 60 * 60 * 24 * SESSION_DAYS;
  await db
    .prepare("INSERT INTO sessions (token, account_id, created_at, expires_at) VALUES (?,?,?,?)")
    .bind(token, accountId, now, expires)
    .run();
  return { token, expires };
}

export async function getSessionAccount(db, token) {
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT a.id, a.user_id, a.name, a.role, a.branch, a.active
       FROM sessions s JOIN accounts a ON a.id = s.account_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .bind(token, Date.now())
    .first();
  if (!row || row.active !== 1) return null;
  return row;
}

export async function destroySession(db, token) {
  if (token) await db.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
}

// ---- roles ----------------------------------------------------------------
// admin    — manages users, everything
// pengetua — principal: reviews, manages users
// penolong — assistant principal: reviews
// pendidik — educator: fills forms
export const ROLES = ["admin", "pengetua", "penolong", "pendidik"];
export const ROLE_LABEL = {
  admin: "Admin",
  pengetua: "Pengetua",
  penolong: "Penolong Pengetua",
  pendidik: "Pendidik",
};
export function canManageUsers(role) {
  return role === "admin" || role === "pengetua";
}
export function canReview(role) {
  return role === "admin" || role === "pengetua" || role === "penolong";
}
