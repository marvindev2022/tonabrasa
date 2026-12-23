import { Category, CategoryChanges, NewCategory } from '../domain/category.js';

export abstract class CategoryRepository {
  abstract create(category: NewCategory): Promise<Category>;
  abstract findAll(): Promise<Category[]>;
  abstract update(id: string, changes: CategoryChanges): Promise<Category | null>;
  abstract reorder(ids: string[]): Promise<void>;
}
