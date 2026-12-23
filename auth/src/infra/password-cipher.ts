import { constants, generateKeyPairSync, privateDecrypt } from 'node:crypto';
import { BadRequestException, PipeTransform } from '@nestjs/common';

const FIELDS = ['password', 'currentPassword', 'newPassword'];

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096 });

export const passwordPublicKey = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

const decrypt = (value: unknown): string => {
  try {
    return privateDecrypt(
      { key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
      Buffer.from(String(value), 'base64'),
    ).toString('utf8');
  } catch {
    throw new BadRequestException('Invalid encrypted password');
  }
};

export class DecryptPasswords implements PipeTransform {
  transform(body: unknown) {
    if (typeof body !== 'object' || body === null) return body;
    return Object.fromEntries(
      Object.entries(body).map(([name, value]) => [name, FIELDS.includes(name) ? decrypt(value) : value]),
    );
  }
}
