import { createPrivateKey, createPublicKey, KeyObject } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify, SignJWT } from 'jose';
import { Env } from '../config/env.js';
import { User } from '../domain/auth.js';

export const ACCESS_TOKEN_SECONDS = 15 * 60;

@Injectable()
export class TokenIssuer {
  private readonly key: KeyObject;

  constructor(config: ConfigService<Env, true>) {
    this.key = createPrivateKey(config.get('JWT_PRIVATE_KEY', { infer: true }));
  }

  async customerIdOf(token: string): Promise<string | null> {
    const verified = await jwtVerify(token, createPublicKey(this.key), {
      algorithms: ['EdDSA'],
      issuer: 'auth',
      audience: 'api',
      requiredClaims: ['sub', 'exp'],
    }).catch(() => null);
    const isAccount = ['customer', 'store_admin', 'store_staff', 'courier'].includes(String(verified?.payload.role));
    return isAccount ? String(verified!.payload.sub) : null;
  }

  sign({ id, storeId, role }: User): Promise<string> {
    return new SignJWT({ store: storeId, role })
      .setProtectedHeader({ alg: 'EdDSA' })
      .setSubject(id)
      .setIssuer('auth')
      .setAudience('api')
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
      .sign(this.key);
  }
}
