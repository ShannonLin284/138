// Password hashing with scrypt, which is built into Node.
// We never store a password: only a salted, slow-to-compute hash of it.
// Stored format: "scrypt$<salt, base64>$<hash, base64>"
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const ALGORITHM = 'scrypt';

export async function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  const key = await scryptAsync(password, salt, KEY_BYTES);
  return [ALGORITHM, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, storedHash) {
  const [algorithm, saltB64, keyB64] = String(storedHash).split('$');
  if (algorithm !== ALGORITHM || !saltB64 || !keyB64) return false;

  const expected = Buffer.from(keyB64, 'base64');
  const actual = await scryptAsync(password, Buffer.from(saltB64, 'base64'), expected.length);
  // timingSafeEqual takes the same time whether the first or last byte differs,
  // so an attacker can't learn the hash by timing our answers.
  return timingSafeEqual(actual, expected);
}
