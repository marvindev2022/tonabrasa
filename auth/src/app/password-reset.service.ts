import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from '@node-rs/argon2';
import { Env } from '../config/env.js';
import { forgotPasswordSchema, resetPasswordSchema } from '../domain/auth.js';
import { parse } from '../shared/parse.js';
import { AuthRepository } from './auth.repository.js';
import { LoginAttempts } from './login-attempts.js';
import { Mailer } from './mailer.js';

const RESET_MILLISECONDS = 30 * 60 * 1000;
const MAX_REQUESTS = 3;

const sha256 = (value: string): string => createHash('sha256').update(value).digest('base64url');

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);
  private readonly requests = new LoginAttempts();

  constructor(
    private readonly repository: AuthRepository,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async request(input: unknown): Promise<void> {
    const { storeId, email } = parse(forgotPasswordSchema, input);
    this.requests.hit(`${storeId}:${email}`, MAX_REQUESTS);
    const user = await this.repository.findUserByEmail(storeId, email);
    if (!user || user.blockedAt) return;
    const token = randomBytes(32).toString('base64url');
    await this.repository.saveReset({
      tokenHash: sha256(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + RESET_MILLISECONDS),
    });
    const link = `${this.config.get('LOGIN_URL', { infer: true })}/?screen=reset#${token}`;
    const text = `Para criar uma nova senha, abra o link abaixo. Ele vale por 30 minutos.\n\n${link}\n\nSe você não pediu, ignore este e-mail.`;
    void this.mailer
      .send(user.email, 'Nova senha', text)
      .catch((error: Error) => this.logger.error(error.message));
  }

  async reset(input: unknown): Promise<void> {
    const { token, password } = parse(resetPasswordSchema, input);
    const reset = await this.repository.consumeReset(sha256(token));
    if (!reset) throw new UnauthorizedException('Invalid link');
    await this.repository.updatePassword(reset.userId, await hash(password));
    await this.repository.revokeSessionsOf(reset.userId);
  }
}
