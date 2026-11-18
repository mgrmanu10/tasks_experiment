/**
 * Access to the experimenter panel.
 *
 * The password lives only in the server environment (EXPERIMENTER_PASSWORD) and is
 * compared there. A correct password earns a session cookie, readable only by the
 * server, that carries when it was issued and a signature of that moment; it never
 * carries the password. The signing key is derived from the password with scrypt, so
 * a stolen cookie is a slow target for guessing the password offline, and changing
 * the password closes every open session.
 */
import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto'

export const EXPERIMENTER_COOKIE = 'experimenter_session'
export const EXPERIMENTER_PATH = '/experimenter'
/** How long a session lasts: one working day of sessions in the lab. */
export const SESSION_MAX_AGE_SECS = 12 * 60 * 60

/** The configured password, or null when there is none: then nobody gets in. */
export function configuredPassword(env: Record<string, string | undefined> = process.env): string | null {
  const password = env.EXPERIMENTER_PASSWORD
  return password ? password : null
}

const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest()

/** Whether `given` is the configured password, in constant time. False when none is configured. */
export function passwordMatches(given: unknown, expected: string | null): boolean {
  if (!expected || typeof given !== 'string') return false
  return timingSafeEqual(sha256(given), sha256(expected))
}

const derivedKeys = new Map<string, Buffer>()

function signingKey(password: string): Buffer {
  let key = derivedKeys.get(password)
  if (!key) {
    key = scryptSync(password, 'arstotzka-experimenter-session', 32)
    derivedKeys.clear()
    derivedKeys.set(password, key)
  }
  return key
}

const signature = (password: string, issuedAt: number) =>
  createHmac('sha256', signingKey(password)).update(`experimenter:${issuedAt}`).digest('hex')

/** A session token issued at `nowMs`: "<issued at>.<signature>". */
export function createSessionToken(password: string, nowMs: number): string {
  const issuedAt = Math.floor(nowMs)
  return `${issuedAt}.${signature(password, issuedAt)}`
}

/**
 * Whether `token` was issued with `password` less than SESSION_MAX_AGE_SECS before
 * `nowMs`. False without a configured password, so removing it closes the panel.
 */
export function isValidSessionToken(token: string | undefined, password: string | null, nowMs: number): boolean {
  if (!token || !password) return false
  const match = /^(\d{1,15})\.([0-9a-f]{64})$/.exec(token)
  if (!match) return false
  const issuedAt = Number(match[1])
  const age = nowMs - issuedAt
  if (age < 0 || age > SESSION_MAX_AGE_SECS * 1000) return false
  const expected = Buffer.from(signature(password, issuedAt), 'hex')
  return timingSafeEqual(Buffer.from(match[2], 'hex'), expected)
}
