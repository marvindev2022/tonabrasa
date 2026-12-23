import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { parse } from '../../../shared/validation/parse.js';
import {
  Category,
  categoryChangesSchema,
  categoryIdSchema,
  categoryOrderSchema,
  newCategorySchema,
} from '../domain/category.js';
import { CategoryRepository } from './category.repository.js';

@Injectable()
export class CategoryService {
  constructor(private readonly categories: CategoryRepository) {}

  async create(input: unknown): Promise<Category> {
    return this.categories.create(parse(newCategorySchema, input));
  }

  findAll(): Promise<Category[]> {
    return this.categories.findAll();
  }

  async update(id: string, input: unknown): Promise<Category> {
    const updated = await this.categories.update(
      parse(categoryIdSchema, id),
      parse(categoryChangesSchema, input),
    );
    if (!updated) throw new NotFoundException('Category not found');
    return updated;
  }

  async reorder(input: unknown): Promise<Category[]> {
    const ids = parse(categoryOrderSchema, input);
    const existing = new Set((await this.categories.findAll()).map((category) => category.id));
    const coversAll =
      ids.length === existing.size &&
      new Set(ids).size === ids.length &&
      ids.every((id) => existing.has(id));
    if (!coversAll) throw new BadRequestException('The order must list every category once');
    await this.categories.reorder(ids);
    return this.categories.findAll();
  }
}
