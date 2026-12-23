import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify } from 'jose';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthRepository } from '../src/app/auth.repository.js';
import { StoreRepository } from '../src/app/store.repository.js';
import { AccountService } from '../src/app/account.service.js';
import { AuthService } from '../src/app/auth.service.js';
import { TokenIssuer } from '../src/app/token.issuer.js';
import { Env } from '../src/config/env.js';
import { NewAuthCode, NewSession, NewUser, User } from '../src/domain/auth.js';

class InMemoryAuthRepository extends AuthRepository {
  users: User[] = [];
  readonly codes = new Map<string, NewAuthCode>();
  readonly sessions = new Map<string, NewSession & { revoked: boolean }>();

  async createUser(user: NewUser) {
    if (await this.findUserByEmail(user.storeId, user.email)) return null;
    const created = { role: 'customer', ...user, id: randomUUID(), blockedAt: null };
    this.users.push(created);
    return created;
  }

  async findUserByEmail(storeId: string, email: string) {
    return this.users.find((u) => u.storeId === storeId && u.email === email) ?? null;
  }

  async listStaff(storeId: string) {
    return this.users.filter((user) => user.storeId === storeId && user.role === 'store_staff');
  }

  readonly resets = new Map<string, string>();

  async saveReset({ tokenHash, userId }: { tokenHash: string; userId: string }) {
    this.resets.set(tokenHash, userId);
  }

  async consumeReset(tokenHash: string) {
    const userId = this.resets.get(tokenHash);
    this.resets.delete(tokenHash);
    return userId ? { userId } : null;
  }

  async findUserById(id: string) {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async updateProfile(id: string, profile: { name: string; phone: string }) {
    return Object.assign(this.users.find((user) => user.id === id)!, profile);
  }

  async updatePassword(id: string, passwordHash: string) {
    this.users.find((user) => user.id === id)!.passwordHash = passwordHash;
  }

  async updateRole(id: string, role: string) {
    this.users = this.users.map((user) => (user.id === id ? { ...user, role } : user));
  }

  async deleteUser(id: string) {
    this.users = this.users.filter((user) => user.id !== id);
  }

  async revokeSessionsOf(userId: string) {
    for (const session of this.sessions.values()) {
      if (session.userId === userId) session.revoked = true;
    }
  }

  async discardResetsOf(userId: string) {
    for (const [hash, reset] of this.resets) if (reset === userId) this.resets.delete(hash);
  }

  async saveCode(code: NewAuthCode) {
    this.codes.set(code.codeHash, code);
  }

  async consumeCode(codeHash: string) {
    const code = this.codes.get(codeHash) ?? null;
    this.codes.delete(codeHash);
    return code;
  }

  async saveSession(session: NewSession) {
    this.sessions.set(session.refreshTokenHash, { ...session, revoked: false });
  }

  async consumeSession(hash: string) {
    const session = this.sessions.get(hash);
    if (!session || session.revoked) return null;
    session.revoked = true;
    return session;
  }

  async revokeFamilyOf(hash: string) {
    const familyId = this.sessions.get(hash)?.familyId;
    for (const session of this.sessions.values()) {
      if (session.familyId === familyId) session.revoked = true;
    }
  }
}

describe('AuthService', () => {
  const storeId = randomUUID();
  const redirectUri = 'http://localhost:5173/callback';
  const codeVerifier = 'v'.repeat(43);
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  const account = { storeId, redirectUri, codeChallenge, email: 'Ana@Loja.com' };
  const signup = { ...account, name: 'Ana', phone: '(11) 99999-0000', password: 'password-123' };
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const config = {
    get: () => privateKey.export({ type: 'pkcs8', format: 'pem' }),
  } as unknown as ConfigService<Env, true>;
  const stores = {
    findById: async (id: string) => (id === storeId ? { redirectUris: [redirectUri] } : null),
  } as unknown as StoreRepository;

  let repository: InMemoryAuthRepository;
  let service: AuthService;

  beforeEach(() => {
    repository = new InMemoryAuthRepository();
    service = new AuthService(repository, new TokenIssuer(config), stores);
  });

  const exchange = (code: string, verifier = codeVerifier) =>
    service.token({
      grantType: 'authorization_code',
      code,
      codeVerifier: verifier,
      redirectUri,
    });

  it('registers with a hashed password and issues a signed token', async () => {
    const { code } = await service.register(signup);

    const { accessToken } = await exchange(code);

    const { payload } = await jwtVerify(accessToken, publicKey, { audience: 'api' });
    expect(payload).toMatchObject({ sub: repository.users[0].id, store: storeId });
    expect(repository.users[0].passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('accepts a code only once and only with its verifier', async () => {
    const first = await service.register(signup);
    await exchange(first.code);
    await expect(exchange(first.code)).rejects.toThrow(UnauthorizedException);

    const second = await service.login({ ...account, password: 'password-123' });
    await expect(exchange(second.code, 'x'.repeat(43))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a wrong password, an unknown email and a duplicated email', async () => {
    await service.register(signup);

    await expect(service.login({ ...account, password: 'nope' })).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(
      service.login({ ...account, email: 'other@loja.com', password: 'password-123' }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(service.register(signup)).rejects.toThrow(ConflictException);
  });

  it('rejects a redirect URI that the store did not register', async () => {
    await expect(
      service.register({ ...signup, redirectUri: 'https://evil.example/callback' }),
    ).rejects.toThrow(BadRequestException);
    expect(repository.users).toHaveLength(0);
  });

  it('rotates refresh tokens and drops the family on reuse', async () => {
    const { code } = await service.register(signup);
    const first = await exchange(code);
    const refresh = (refreshToken: string) =>
      service.token({ grantType: 'refresh_token', refreshToken });

    const second = await refresh(first.refreshToken);

    await expect(refresh(first.refreshToken)).rejects.toThrow(UnauthorizedException);
    await expect(refresh(second.refreshToken)).rejects.toThrow(UnauthorizedException);
  });

  it('changes the password only with the current one and ends the other sessions', async () => {
    const { code } = await service.register(signup);
    const old = await exchange(code);
    const accounts = new AccountService(repository, service);
    const [{ id }] = repository.users;
    const change = (currentPassword: string) =>
      accounts.changePassword(id, { currentPassword, newPassword: 'password-456' });

    await expect(change('nope')).rejects.toThrow(ForbiddenException);
    const fresh = await change('password-123');

    const refresh = (refreshToken: string) =>
      service.token({ grantType: 'refresh_token', refreshToken });
    await expect(refresh(fresh.refreshToken)).resolves.toBeDefined();
    await expect(refresh(old.refreshToken)).rejects.toThrow(UnauthorizedException);
    await expect(service.login({ ...account, password: 'password-123' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('deletes the account only with the password', async () => {
    await service.register(signup);
    const accounts = new AccountService(repository, service);
    const [{ id }] = repository.users;

    await expect(accounts.delete(id, { password: 'nope' })).rejects.toThrow(ForbiddenException);
    await accounts.delete(id, { password: 'password-123' });

    expect(repository.users).toHaveLength(0);
  });
});
