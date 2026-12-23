import { Injectable } from '@nestjs/common';
import { buildMenu } from '../domain/menu.js';
import { CategoryRepository } from './category.repository.js';
import { ProductRepository } from './product.repository.js';

@Injectable()
export class MenuService {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly products: ProductRepository,
  ) {}

  async find() {
    const [categories, products] = await Promise.all([
      this.categories.findAll(),
      this.products.findAll(),
    ]);
    return buildMenu(categories, products);
  }
}
