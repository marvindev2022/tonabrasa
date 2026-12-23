import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { CustomerRepository } from '../app/customer.repository.js';
import { Address, AddressData } from '../domain/address.js';

@Injectable()
export class PrismaCustomerRepository extends CustomerRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  listAddresses(userId: string): Promise<Address[]> {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  }

  createAddress(userId: string, data: AddressData): Promise<Address> {
    return this.prisma.address.create({ data: { ...data, userId } });
  }

  updateAddress(userId: string, id: string, { isDefault, ...data }: AddressData): Promise<Address> {
    return this.prisma.address.update({
      where: { id, userId },
      data: { ...data, ...(isDefault && { isDefault }), latitude: null, longitude: null, distanceMeters: null, durationSeconds: null },
    });
  }

  async deleteAddress(userId: string, id: string): Promise<void> {
    await this.prisma.address.delete({ where: { id, userId } });
  }

  async makeDefault(userId: string, id: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
      this.prisma.address.update({ where: { id, userId }, data: { isDefault: true } }),
    ]);
  }

  async deleteCustomerData(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.pushSubscription.deleteMany({ where: { userId } }),
      this.prisma.address.deleteMany({ where: { userId } }),
      this.prisma.cart.deleteMany({ where: { userId } }),
      this.prisma.order.updateMany({
        where: { userId, channel: 'online' },
        data: { customerName: '', customerPhone: '', address: null },
      }),
    ]);
  }
}
