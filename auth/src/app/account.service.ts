import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import {
  changePasswordSchema,
  deleteAccountSchema,
  profileSchema,
  User,
} from '../domain/auth.js';
import { parse } from '../shared/parse.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { LoginAttempts, MAX_PER_ADDRESS } from './login-attempts.js';

const profileOf = ({ name, email, phone }: User) => ({ name, email, phone });

@Injectable()
export class AccountService {
  private readonly attempts = new LoginAttempts();

  constructor(
    private readonly repository: AuthRepository,
    private readonly auth: AuthService,
  ) {}

  async profile(userId: string) {
    return profileOf(await this.activeUser(userId));
  }

  async updateProfile(userId: string, input: unknown) {
    const profile = parse(profileSchema, input);
    await this.activeUser(userId);
    return profileOf(await this.repository.updateProfile(userId, profile));
  }

  async changePassword(userId: string, input: unknown) {
    const { currentPassword, newPassword } = parse(changePasswordSchema, input);
    await this.assertPassword(userId, currentPassword);
    await this.repository.updatePassword(userId, await hash(newPassword));
    await this.repository.revokeSessionsOf(userId);
    await this.repository.discardResetsOf(userId);
    return this.auth.openSession(userId);
  }

  async signOutEverywhere(userId: string): Promise<void> {
    await this.repository.revokeSessionsOf(userId);
  }

  async delete(userId: string, input: unknown): Promise<void> {
    const { password } = parse(deleteAccountSchema, input);
    await this.assertPassword(userId, password);
    await this.repository.deleteUser(userId);
  }

  private async activeUser(userId: string): Promise<User> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.blockedAt) throw new UnauthorizedException('Login required');
    return user;
  }

  private async assertPassword(userId: string, password: string): Promise<void> {
    this.attempts.hit(userId, MAX_PER_ADDRESS);
    const { passwordHash } = await this.activeUser(userId);
    if (!(await verify(passwordHash, password))) throw new ForbiddenException('Wrong password');
    this.attempts.clear(userId);
  }
}
