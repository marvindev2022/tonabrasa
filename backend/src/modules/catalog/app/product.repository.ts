import { NewProduct, Product, ProductChanges } from '../domain/product.js';

export abstract class ProductRepository {
  abstract create(product: NewProduct): Promise<Product>;
  abstract findAll(): Promise<Product[]>;
  abstract remove(id: string): Promise<boolean>;
  abstract update(id: string, changes: ProductChanges): Promise<Product | null>;
}
