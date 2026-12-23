import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { newStoreSchema, Store, storeChangesSchema, storeIdSchema } from '../domain/store.js';
import { parse } from '../shared/parse.js';
import { StoreRepository } from './store.repository.js';

@Injectable()
export class StoreService {
  constructor(private readonly stores: StoreRepository) {}

  async create(input: unknown): Promise<Store> {
    const created = await this.stores.create(parse(newStoreSchema, input));
    if (!created) throw new ConflictException('Store already registered');
    return created;
  }

  findAll(): Promise<Store[]> {
    return this.stores.findAll();
  }

  async update(id: string, input: unknown): Promise<Store> {
    const updated = await this.stores.update(
      parse(storeIdSchema, id),
      parse(storeChangesSchema, input),
    );
    if (!updated) throw new NotFoundException('Store not found');
    return updated;
  }
}
