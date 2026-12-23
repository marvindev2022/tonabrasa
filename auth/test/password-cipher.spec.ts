import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { DecryptPasswords, passwordPublicKey } from '../src/infra/password-cipher.js';

const encrypt = async (value: string) => {
  const algorithm = { name: 'RSA-OAEP', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('spki', Buffer.from(passwordPublicKey, 'base64'), algorithm, false, ['encrypt']);
  return Buffer.from(await crypto.subtle.encrypt(algorithm, key, new TextEncoder().encode(value))).toString('base64');
};

describe('password cipher', () => {
  it('decrypts what the browser encrypted, up to the longest password', async () => {
    const password = 'ç€'.repeat(64);
    const body = new DecryptPasswords().transform({ email: 'a@b.c', password: await encrypt(password) });
    expect(body).toEqual({ email: 'a@b.c', password });
  });

  it('refuses a password sent in clear text', () => {
    expect(() => new DecryptPasswords().transform({ password: 'senha-em-texto' })).toThrow(BadRequestException);
  });
});
