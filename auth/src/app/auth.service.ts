import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { loginSchema, logoutSchema, registerSchema, tokenSchema, User } from '../domain/auth.js';
import { parse } from '../shared/parse.js';
import { AuthRepository } from './auth.repository.js';
import { LoginAttempts, MAX_PER_ACCOUNT, MAX_PER_ADDRESS } from './login-attempts.js';
import { StoreRepository } from './store.repository.js';
import { ACCESS_TOKEN_SECONDS, TokenIssuer } from './token.issuer.js';

const CODE_MILLISECONDS = 60_000;
const REFRESH_MILLISECONDS = 30 * 24 * 60 * 60 * 1000;

const sha256 = (value: string): string => createHash('sha256').update(value).digest('base64url');
const randomToken = (): string => randomBytes(32).toString('base64url');

@Injectable()
export class AuthService {
  private readonly absentUserHash = hash(randomToken());
  private readonly attempts = new LoginAttempts();

  constructor(
    private readonly repository: AuthRepository,
    private readonly tokens: TokenIssuer,
    private readonly stores: StoreRepository,
  ) {}

  async register(input: unknown): Promise<{ code: string }> {
    const { storeId, email, name, phone, password, redirectUri, codeChallenge } = parse(
      registerSchema,
      input,
    );
    await this.assertRedirect(storeId, redirectUri);
    const user = await this.repository.createUser({
      storeId,
      email,
      name,
      phone,
      passwordHash: await hash(password),
    });
    if (!user) throw new ConflictException('Email already registered');
    return this.issueCode(user, redirectUri, codeChallenge);
  }

  async login(input: unknown, address = ''): Promise<{ code: string }> {
    const { storeId, email, password, redirectUri, codeChallenge } = parse(loginSchema, input);
    await this.assertRedirect(storeId, redirectUri);
    const key = `${storeId}:${email}`;
    this.attempts.hit(`${key}:${address}`, MAX_PER_ADDRESS);
    this.attempts.hit(key, MAX_PER_ACCOUNT);
    const user = await this.repository.findUserByEmail(storeId, email);
    const matches = await verify(user?.passwordHash ?? (await this.absentUserHash), password);
    if (!user || !matches || user.blockedAt) {
      throw new UnauthorizedException('Invalid credentials');
    }
    this.attempts.clear(key);
    this.attempts.clear(`${key}:${address}`);
    return this.issueCode(user, redirectUri, codeChallenge);
  }

  async token(input: unknown) {
    const grant = parse(tokenSchema, input);
    if (grant.grantType === 'refresh_token') return this.refresh(grant.refreshToken);

    const code = await this.repository.consumeCode(sha256(grant.code));
    if (
      !code ||
      code.redirectUri !== grant.redirectUri ||
      code.codeChallenge !== sha256(grant.codeVerifier)
    ) {
      throw new UnauthorizedException('Invalid code');
    }
    return this.openSession(code.userId);
  }

  async logout(input: unknown): Promise<void> {
    const { refreshToken } = parse(logoutSchema, input);
    await this.repository.revokeFamilyOf(sha256(refreshToken));
  }

  openSession(userId: string) {
    return this.startSession(userId, randomUUID());
  }

  private async refresh(refreshToken: string) {
    const refreshTokenHash = sha256(refreshToken);
    const session = await this.repository.consumeSession(refreshTokenHash);
    if (!session) {
      await this.repository.revokeFamilyOf(refreshTokenHash);
      throw new UnauthorizedException('Invalid refresh token');
    }
    return this.startSession(session.userId, session.familyId);
  }

  private async startSession(userId: string, familyId: string) {
    const user = await this.repository.findUserById(userId);
    if (!user || user.blockedAt) throw new UnauthorizedException('Invalid credentials');
    const refreshToken = randomToken();
    await this.repository.saveSession({
      userId,
      familyId,
      refreshTokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_MILLISECONDS),
    });
    return {
      accessToken: await this.tokens.sign(user),
      refreshToken,
      expiresIn: ACCESS_TOKEN_SECONDS,
    };
  }

  private async issueCode(user: User, redirectUri: string, codeChallenge: string) {
    const code = randomToken();
    await this.repository.saveCode({
      codeHash: sha256(code),
      userId: user.id,
      redirectUri,
      codeChallenge,
      expiresAt: new Date(Date.now() + CODE_MILLISECONDS),
    });
    return { code };
  }

  private async assertRedirect(storeId: string, redirectUri: string): Promise<void> {
    const store = await this.stores.findById(storeId);
    if (!store?.redirectUris.includes(redirectUri)) {
      throw new BadRequestException('Unknown store or redirect URI');
    }
  }
}
