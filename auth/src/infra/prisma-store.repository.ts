import { Injectable } from '@nestjs/common';
import { StoreRepository } from '../app/store.repository.js';
import { NewStore, Store, StoreChanges } from '../domain/store.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaStoreRepository extends StoreRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(store: NewStore): Promise<Store | null> {
    const [created] = await this.prisma.storeClient.createManyAndReturn({
      data: [store],
      skipDuplicates: true,
    });
    return created ?? null;
  }

  findAll(): Promise<Store[]> {
    return this.prisma.storeClient.findMany({ orderBy: { name: 'asc' } });
  }

  findById(id: string): Promise<Store | null> {
    return this.prisma.storeClient.findUnique({ where: { id } });
  }

  async update(id: string, changes: StoreChanges): Promise<Store | null> {
    const [updated] = await this.prisma.storeClient.updateManyAndReturn({
      where: { id },
      data: changes,
    });
    return updated ?? null;
  }

  async allowsOrigin(origin: string): Promise<boolean> {
    const found = await this.prisma.storeClient.findFirst({ where: { origins: { has: origin } } });
    return found !== null;
  }
}
