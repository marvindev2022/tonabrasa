import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { Env } from '../src/config/env.js';
import { StoreAdminGuard } from '../src/shared/auth/store-admin.guard.js';

describe('StoreAdminGuard', () => {
  const storeId = randomUUID();
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const config = {
    get: (key: string) =>
      key === 'STORE_ID' ? storeId : publicKey.export({ type: 'spki', format: 'pem' }),
  } as unknown as ConfigService<Env, true>;
  const guard = new StoreAdminGuard(config);

  const contextWith = (authorization?: string) =>
    ({
      getType: () => 'graphql',
      getArgs: () => [{}, {}, { req: { headers: { authorization } } }, {}],
      getClass: () => null,
      getHandler: () => null,
    }) as unknown as ExecutionContext;

  const bearer = async (role: string, store = storeId) =>
    `Bearer ${await new SignJWT({ store, role })
      .setProtectedHeader({ alg: 'EdDSA' })
      .setSubject(randomUUID())
      .setIssuer('auth')
      .setAudience('api')
      .setExpirationTime('1m')
      .sign(privateKey)}`;

  it('allows the admin of this store', async () => {
    expect(await guard.canActivate(contextWith(await bearer('store_admin')))).toBe(true);
  });

  it('rejects anonymous users, customers and admins of other stores', async () => {
    await expect(guard.canActivate(contextWith())).rejects.toThrow(UnauthorizedException);
    await expect(guard.canActivate(contextWith(await bearer('customer')))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      guard.canActivate(contextWith(await bearer('store_admin', randomUUID()))),
    ).rejects.toThrow(UnauthorizedException);
  });
});
