import { randomUUID } from 'node:crypto';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { CustomerRepository } from '../src/modules/customer/app/customer.repository.js';
import { CustomerService } from '../src/modules/customer/app/customer.service.js';
import { Address, AddressData } from '../src/modules/customer/domain/address.js';

class InMemoryCustomerRepository extends CustomerRepository {
  rows: (Address & { userId: string })[] = [];

  async listAddresses(userId: string) {
    return this.rows.filter((row) => row.userId === userId);
  }

  async createAddress(userId: string, data: AddressData) {
    const row = { ...data, isDefault: false, id: randomUUID(), userId };
    this.rows.push(row);
    return row;
  }

  async updateAddress(_userId: string, id: string, data: AddressData) {
    return Object.assign(this.rows.find((row) => row.id === id)!, data);
  }

  async deleteAddress(_userId: string, id: string) {
    this.rows = this.rows.filter((row) => row.id !== id);
  }

  async makeDefault(userId: string, id: string) {
    for (const row of await this.listAddresses(userId)) row.isDefault = row.id === id;
  }

  async deleteCustomerData(userId: string) {
    this.rows = this.rows.filter((row) => row.userId !== userId);
  }
}

describe('CustomerService', () => {
  const userId = randomUUID();
  const input = {
    label: 'Casa',
    zipCode: '20000-000',
    street: 'Rua A',
    number: '10',
    district: 'Centro',
    city: 'Rio de Janeiro',
    state: 'rj',
  };
  let service: CustomerService;

  beforeEach(() => {
    service = new CustomerService(new InMemoryCustomerRepository());
  });

  it('keeps exactly one default address', async () => {
    const [first] = await service.saveAddress(input, userId);
    expect(first).toMatchObject({ isDefault: true, zipCode: '20000000', state: 'RJ' });

    const both = await service.saveAddress({ ...input, label: 'Trabalho', isDefault: true }, userId);
    expect(both.filter((address) => address.isDefault).map(({ label }) => label)).toEqual([
      'Trabalho',
    ]);

    const rest = await service.deleteAddress(both[1].id, userId);
    expect(rest).toMatchObject([{ id: first.id, isDefault: true }]);
  });

  it('hides addresses from other customers and from visitors', async () => {
    const [{ id }] = await service.saveAddress(input, userId);
    const other = randomUUID();

    expect(await service.addresses(other)).toEqual([]);
    await expect(service.saveAddress({ ...input, id }, other)).rejects.toThrow(NotFoundException);
    await expect(service.deleteAddress(id, other)).rejects.toThrow(NotFoundException);
    expect(() => service.addresses(null)).toThrow(UnauthorizedException);
  });
});
