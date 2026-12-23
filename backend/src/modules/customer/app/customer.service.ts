import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { parse } from '../../../shared/validation/parse.js';
import { Address, addressIdSchema, addressSchema, MAX_ADDRESSES } from '../domain/address.js';
import { CustomerRepository } from './customer.repository.js';

const required = (viewerId: string | null): string => {
  if (!viewerId) throw new UnauthorizedException('Login required');
  return viewerId;
};

@Injectable()
export class CustomerService {
  constructor(private readonly customers: CustomerRepository) {}

  addresses(viewerId: string | null): Promise<Address[]> {
    return this.customers.listAddresses(required(viewerId));
  }

  async saveAddress(input: unknown, viewerId: string | null): Promise<Address[]> {
    const userId = required(viewerId);
    const { id, ...data } = parse(addressSchema, input);
    const current = await this.customers.listAddresses(userId);
    if (id) this.assertOwned(current, id);
    else if (current.length >= MAX_ADDRESSES) throw new BadRequestException('Too many addresses');

    const saved = id
      ? await this.customers.updateAddress(userId, id, data)
      : await this.customers.createAddress(userId, data);
    if (data.isDefault || current.length === 0) {
      await this.customers.makeDefault(userId, saved.id);
    }
    return this.customers.listAddresses(userId);
  }

  async deleteAddress(id: string, viewerId: string | null): Promise<Address[]> {
    const userId = required(viewerId);
    const current = await this.customers.listAddresses(userId);
    const address = this.assertOwned(current, parse(addressIdSchema, id));
    await this.customers.deleteAddress(userId, address.id);
    const [next] = current.filter((other) => other.id !== address.id);
    if (address.isDefault && next) await this.customers.makeDefault(userId, next.id);
    return this.customers.listAddresses(userId);
  }

  async deleteData(viewerId: string | null): Promise<boolean> {
    await this.customers.deleteCustomerData(required(viewerId));
    return true;
  }

  private assertOwned(addresses: Address[], id: string): Address {
    const address = addresses.find((other) => other.id === id);
    if (!address) throw new NotFoundException('Address not found');
    return address;
  }
}
