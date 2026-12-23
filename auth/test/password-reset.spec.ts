import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { AuthRepository } from '../src/app/auth.repository.js';
import { Mailer } from '../src/app/mailer.js';
import { PasswordResetService } from '../src/app/password-reset.service.js';
import { Env } from '../src/config/env.js';

describe('PasswordResetService', () => {
  it('mails a one-time link and closes every session on reset', async () => {
    const stored = new Map<string, string>();
    const calls: string[] = [];
    const sent: string[] = [];
    const repository = {
      findUserByEmail: async () => ({ id: 'user', email: 'a@b.co', blockedAt: null }),
      saveReset: async ({ tokenHash, userId }: { tokenHash: string; userId: string }) => stored.set(tokenHash, userId),
      consumeReset: async (tokenHash: string) => {
        const userId = stored.get(tokenHash);
        stored.delete(tokenHash);
        return userId ? { userId } : null;
      },
      updatePassword: async () => calls.push('password'),
      revokeSessionsOf: async () => calls.push('sessions'),
    } as unknown as AuthRepository;
    const mailer: Mailer = { send: async (_to, _subject, text) => void sent.push(text) };
    const config = { get: () => 'http://login' } as unknown as ConfigService<Env, true>;
    const service = new PasswordResetService(repository, mailer, config);

    await service.request({ storeId: '471d9ec4-6d4c-4d6c-8464-faa17f63a0e5', email: 'a@b.co' });
    const token = /#(\S+)/.exec(sent[0])![1];
    await service.reset({ token, password: 'nova-senha-123' });

    expect(calls).toEqual(['password', 'sessions']);
    await expect(service.reset({ token, password: 'nova-senha-123' })).rejects.toThrow('Invalid link');
  });
});
