import { NewAuthCode, NewSession, NewUser, User } from '../domain/auth.js';

export abstract class AuthRepository {
  abstract createUser(user: NewUser): Promise<User | null>;
  abstract findUserByEmail(storeId: string, email: string): Promise<User | null>;
  abstract findUserById(id: string): Promise<User | null>;
  abstract updateProfile(id: string, profile: { name: string; phone: string }): Promise<User>;
  abstract updatePassword(id: string, passwordHash: string): Promise<void>;
  abstract updateRole(id: string, role: string): Promise<void>;
  abstract deleteUser(id: string): Promise<void>;
  abstract revokeSessionsOf(userId: string): Promise<void>;
  abstract discardResetsOf(userId: string): Promise<void>;
  abstract listStaff(storeId: string): Promise<User[]>;
  abstract saveReset(reset: { tokenHash: string; userId: string; expiresAt: Date }): Promise<void>;
  abstract consumeReset(tokenHash: string): Promise<{ userId: string } | null>;
  abstract saveCode(code: NewAuthCode): Promise<void>;
  abstract consumeCode(codeHash: string): Promise<NewAuthCode | null>;
  abstract saveSession(session: NewSession): Promise<void>;
  abstract consumeSession(refreshTokenHash: string): Promise<NewSession | null>;
  abstract revokeFamilyOf(refreshTokenHash: string): Promise<void>;
}
