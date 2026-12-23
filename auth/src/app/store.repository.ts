import { NewStore, Store, StoreChanges } from '../domain/store.js';

export abstract class StoreRepository {
  abstract create(store: NewStore): Promise<Store | null>;
  abstract findAll(): Promise<Store[]>;
  abstract findById(id: string): Promise<Store | null>;
  abstract update(id: string, changes: StoreChanges): Promise<Store | null>;
  abstract allowsOrigin(origin: string): Promise<boolean>;
}
