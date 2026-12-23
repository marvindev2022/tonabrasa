import { Address, AddressData } from '../domain/address.js';

export abstract class CustomerRepository {
  abstract listAddresses(userId: string): Promise<Address[]>;
  abstract createAddress(userId: string, data: AddressData): Promise<Address>;
  abstract updateAddress(userId: string, id: string, data: AddressData): Promise<Address>;
  abstract deleteAddress(userId: string, id: string): Promise<void>;
  abstract makeDefault(userId: string, id: string): Promise<void>;
  abstract deleteCustomerData(userId: string): Promise<void>;
}
