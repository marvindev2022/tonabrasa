import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { CategoryRepository } from '../app/category.repository.js';
import { Category, CategoryChanges, NewCategory } from '../domain/category.js';

@Injectable()
export class PrismaCategoryRepository extends CategoryRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(category: NewCategory): Promise<Category> {
    const { _max } = await this.prisma.category.aggregate({ _max: { position: true } });
    return this.prisma.category.create({
      data: { ...category, position: (_max.position ?? -1) + 1 },
    });
  }

  findAll(): Promise<Category[]> {
    return this.prisma.category.findMany({ orderBy: [{ position: 'asc' }, { name: 'asc' }] });
  }

  async update(id: string, changes: CategoryChanges): Promise<Category | null> {
    const [updated] = await this.prisma.category.updateManyAndReturn({
      where: { id },
      data: changes,
    });
    return updated ?? null;
  }

  async reorder(ids: string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, position) => this.prisma.category.update({ where: { id }, data: { position } })),
    );
  }
}
