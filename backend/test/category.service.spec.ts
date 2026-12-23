import { randomUUID } from 'node:crypto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { CategoryRepository } from '../src/modules/catalog/app/category.repository.js';
import { CategoryService } from '../src/modules/catalog/app/category.service.js';
import { Category, CategoryChanges, NewCategory } from '../src/modules/catalog/domain/category.js';

class InMemoryCategoryRepository extends CategoryRepository {
  readonly items: Category[] = [];

  async create(category: NewCategory): Promise<Category> {
    const created = { ...category, id: randomUUID(), position: this.items.length, active: true, isSides: false, isByWeight: false };
    this.items.push(created);
    return created;
  }

  async findAll(): Promise<Category[]> {
    return [...this.items].sort((a, b) => a.position - b.position);
  }

  async update(id: string, changes: CategoryChanges): Promise<Category | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? Object.assign(found, changes) : null;
  }

  async reorder(ids: string[]): Promise<void> {
    for (const item of this.items) item.position = ids.indexOf(item.id);
  }
}

describe('CategoryService', () => {
  let repository: InMemoryCategoryRepository;
  let service: CategoryService;

  beforeEach(() => {
    repository = new InMemoryCategoryRepository();
    service = new CategoryService(repository);
  });

  it('creates a trimmed active category', async () => {
    const created = await service.create({ name: '  Pizzas ' });

    expect(created).toMatchObject({ name: 'Pizzas', position: 0, active: true });
    expect(await service.findAll()).toEqual([created]);
  });

  it('rejects invalid input without persisting', async () => {
    await expect(service.create({ name: ' ' })).rejects.toThrow(BadRequestException);
    expect(repository.items).toHaveLength(0);
  });

  it('renames and deactivates a category', async () => {
    const { id } = await service.create({ name: 'Espetos' });

    const updated = await service.update(id, { name: ' Porções ', active: false });

    expect(updated).toMatchObject({ name: 'Porções', active: false });
  });

  it('rejects updates to unknown or malformed ids', async () => {
    await expect(service.update(randomUUID(), {})).rejects.toThrow(NotFoundException);
    await expect(service.update('1', {})).rejects.toThrow(BadRequestException);
  });

  it('reorders categories', async () => {
    const first = await service.create({ name: 'Espetos' });
    const second = await service.create({ name: 'Bebidas' });

    const ordered = await service.reorder([second.id, first.id]);

    expect(ordered.map((category) => category.name)).toEqual(['Bebidas', 'Espetos']);
  });

  it('rejects partial, duplicated or unknown orders', async () => {
    const first = await service.create({ name: 'Espetos' });
    await service.create({ name: 'Bebidas' });

    for (const ids of [[first.id], [first.id, first.id], [first.id, randomUUID()]]) {
      await expect(service.reorder(ids)).rejects.toThrow(BadRequestException);
    }
  });
});
