import { describe, expect, it } from 'vitest';
import { AuthRepository } from '../src/app/auth.repository.js';
import { StaffService } from '../src/app/staff.service.js';

describe('StaffService', () => {
  const setup = (role: string, phone: string) => {
    const calls: string[] = [];
    const account = { id: 'person', storeId: 'store', role, email: 'a@b.co', name: 'André', phone, blockedAt: null };
    const repository = {
      findUserById: async () => ({ role: 'store_admin', storeId: 'store', blockedAt: null }),
      findUserByEmail: async () => account,
      createUser: async () => null,
      listStaff: async () => [account],
      updateRole: async (_id: string, next: string) => void calls.push(next),
      revokeSessionsOf: async () => void calls.push('sessions'),
      deleteUser: async () => void calls.push('deleted'),
    } as unknown as AuthRepository;
    return { calls, service: new StaffService(repository) };
  };
  const input = { name: 'André', email: 'a@b.co', password: 'senha-nova-123', role: 'courier' };

  it('turns an existing customer into a courier and keeps the password', async () => {
    const { calls, service } = setup('customer', '21999999999');
    await expect(service.create('admin', input)).resolves.toMatchObject({ role: 'courier' });
    expect(calls).toEqual(['courier']);
  });

  it('never takes over an admin account', async () => {
    const { calls, service } = setup('store_admin', '21999999999');
    await expect(service.create('admin', input)).rejects.toThrow('Email already registered');
    expect(calls).toEqual([]);
  });

  it('gives a customer back their account and deletes a staff-only one', async () => {
    const customer = setup('courier', '21999999999');
    await customer.service.remove('admin', 'person');
    expect(customer.calls).toEqual(['customer', 'sessions']);

    const staffOnly = setup('courier', '');
    await staffOnly.service.remove('admin', 'person');
    expect(staffOnly.calls).toEqual(['deleted']);
  });
});
