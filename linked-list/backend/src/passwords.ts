import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const key_length = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, key_length, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hash_password(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verify_password(password: string, stored: string): Promise<boolean> {
  const [scheme, salt_text, key_text] = stored.split('$');
  if (scheme !== 'scrypt' || !salt_text || !key_text) return false;
  const expected = Buffer.from(key_text, 'base64');
  const actual = await derive(password, Buffer.from(salt_text, 'base64'));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
