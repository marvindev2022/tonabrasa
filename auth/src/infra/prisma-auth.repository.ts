import { Injectable } from '@nestjs/common';
import { AuthRepository } from '../app/auth.repository.js';
import { NewAuthCode, NewSession, NewUser, User } from '../domain/auth.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaAuthRepository extends AuthRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async createUser(user: NewUser): Promise<User | null> {
    const [created] = await this.prisma.user.createManyAndReturn({
      data: [user],
      skipDuplicates: true,
    });
    return created ?? null;
  }

  findUserByEmail(storeId: string, email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { storeId_email: { storeId, email } } });
  }

  findUserById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  updateProfile(id: string, profile: { name: string; phone: string }): Promise<User> {
    return this.prisma.user.update({ where: { id }, data: profile });
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }

  async updateRole(id: string, role: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { role } });
  }

  async deleteUser(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  async revokeSessionsOf(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.prisma.authCode.deleteMany({ where: { userId } });
  }

  listStaff(storeId: string): Promise<User[]> {
    return this.prisma.user.findMany({ where: { storeId, role: { in: ['store_staff', 'courier'] } }, orderBy: { name: 'asc' } });
  }

  async discardResetsOf(userId: string): Promise<void> {
    await this.prisma.passwordReset.deleteMany({ where: { userId } });
  }

  async saveReset(reset: { tokenHash: string; userId: string; expiresAt: Date }): Promise<void> {
    await this.prisma.passwordReset.deleteMany({ where: { userId: reset.userId } });
    await this.prisma.passwordReset.create({ data: reset });
  }

  async consumeReset(tokenHash: string): Promise<{ userId: string } | null> {
    const [reset] = await this.prisma.passwordReset.updateManyAndReturn({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    return reset ?? null;
  }

  async saveCode(code: NewAuthCode): Promise<void> {
    await this.prisma.authCode.create({ data: code });
  }

  async consumeCode(codeHash: string): Promise<NewAuthCode | null> {
    const [code] = await this.prisma.authCode.updateManyAndReturn({
      where: { codeHash, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    return code ?? null;
  }

  async saveSession(session: NewSession): Promise<void> {
    await this.prisma.session.create({ data: session });
  }

  async consumeSession(refreshTokenHash: string): Promise<NewSession | null> {
    const [session] = await this.prisma.session.updateManyAndReturn({
      where: { refreshTokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    });
    return session ?? null;
  }

  async revokeFamilyOf(refreshTokenHash: string): Promise<void> {
    const session = await this.prisma.session.findUnique({ where: { refreshTokenHash } });
    if (!session) return;
    await this.prisma.session.updateMany({
      where: { familyId: session.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
