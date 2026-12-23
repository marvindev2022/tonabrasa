import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { hash } from '@node-rs/argon2';
import { staffSchema, User } from '../domain/auth.js';
import { parse } from '../shared/parse.js';
import { AuthRepository } from './auth.repository.js';

const publicView = ({ id, name, email, role }: User) => ({ id, name, email, role });

@Injectable()
export class StaffService {
  constructor(private readonly repository: AuthRepository) {}

  async list(adminId: string) {
    const storeId = await this.storeOf(adminId);
    return (await this.repository.listStaff(storeId)).map(publicView);
  }

  async create(adminId: string, input: unknown) {
    const storeId = await this.storeOf(adminId);
    const { name, email, password, role } = parse(staffSchema, input);
    const user =
      (await this.repository.createUser({
        storeId,
        name,
        email,
        phone: '',
        role,
        passwordHash: await hash(password),
      })) ?? (await this.promote(storeId, email, role));
    if (!user) throw new ConflictException('Email already registered');
    return publicView(user);
  }

  async remove(adminId: string, id: string): Promise<void> {
    const storeId = await this.storeOf(adminId);
    const staff = (await this.repository.listStaff(storeId)).find((user) => user.id === id);
    if (!staff) throw new NotFoundException('Staff not found');
    if (!staff.phone) return this.repository.deleteUser(staff.id);
    await this.repository.updateRole(staff.id, 'customer');
    await this.repository.revokeSessionsOf(staff.id);
  }

  private async promote(storeId: string, email: string, role: string): Promise<User | null> {
    const customer = await this.repository.findUserByEmail(storeId, email);
    if (customer?.role !== 'customer' || customer.blockedAt) return null;
    await this.repository.updateRole(customer.id, role);
    return { ...customer, role };
  }

  private async storeOf(adminId: string): Promise<string> {
    const admin = await this.repository.findUserById(adminId);
    if (admin?.role !== 'store_admin' || admin.blockedAt) throw new ForbiddenException('Store admins only');
    return admin.storeId;
  }
}
