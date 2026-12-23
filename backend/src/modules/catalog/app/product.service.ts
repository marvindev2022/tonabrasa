import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { parse } from '../../../shared/validation/parse.js';
import {
  NewProduct,
  newProductSchema,
  Product, 
  productChangesSchema,
  productIdSchema,
} from '../domain/product.js';
import { CategoryRepository } from './category.repository.js';
import { ProductRepository } from './product.repository.js';

@Injectable()
export class ProductService {
  constructor(
    private readonly products: ProductRepository,
    private readonly categories: CategoryRepository,
  ) {}

  async create(input: unknown): Promise<Product> {
    const product = parse(newProductSchema, input);
    await this.assertCategory(product.categoryId);
    await this.assertOffer(product, null);
    return this.products.create(product);
  }

  findAll(): Promise<Product[]> {
    return this.products.findAll();
  }

  async update(id: string, input: unknown): Promise<Product> {
    const productId = parse(productIdSchema, id);
    const changes = parse(productChangesSchema, input);
    if (changes.categoryId) await this.assertCategory(changes.categoryId);
    const current = await this.find(productId);
    await this.assertOffer({ ...current, ...changes }, productId);
    const updated = await this.products.update(productId, changes);
    if (!updated) throw new NotFoundException('Product not found');
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const productId = parse(productIdSchema, id);
    const products = await this.products.findAll();
    const combo = products.find((product) =>
      product.comboItems.some((item) => item.productId === productId),
    );
    if (combo) throw new ConflictException(`Used in combo: ${combo.name}`);
    if (!(await this.products.remove(productId))) throw new NotFoundException('Product not found');
    return true;
  }

  private async find(id: string): Promise<Product> {
    const product = (await this.products.findAll()).find((other) => other.id === id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async assertOffer(product: Pick<NewProduct, 'priceCents' | 'promoPriceCents' | 'comboItems'>, id: string | null): Promise<void> {
    if (product.promoPriceCents !== null && product.promoPriceCents >= product.priceCents) {
      throw new BadRequestException('Promotion must be lower than the price');
    }
    if (!product.comboItems.length) return;
    const products = await this.products.findAll();
    const isUsedInCombo = products.some((other) =>
      other.comboItems.some((item) => item.productId === id),
    );
    const validParts = product.comboItems.every(({ productId }) =>
      products.some(
        (other) => other.id === productId && other.id !== id && !other.comboItems.length,
      ),
    );
    if (isUsedInCombo || !validParts) throw new BadRequestException('Invalid combo items');
  }

  private async assertCategory(id: string): Promise<void> {
    const categories = await this.categories.findAll();
    if (!categories.some((category) => category.id === id)) {
      throw new NotFoundException('Category not found');
    }
  }
}
