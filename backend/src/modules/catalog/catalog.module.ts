import { Module } from '@nestjs/common';
import { CategoryRepository } from './app/category.repository.js';
import { CategoryService } from './app/category.service.js';
import { MenuService } from './app/menu.service.js';
import { ProductRepository } from './app/product.repository.js';
import { ProductService } from './app/product.service.js';
import { CategoryResolver } from './infra/category.resolver.js';
import { MenuResolver } from './infra/menu.resolver.js';
import { PrismaCategoryRepository } from './infra/prisma-category.repository.js';
import { PrismaProductRepository } from './infra/prisma-product.repository.js';
import { ProductResolver } from './infra/product.resolver.js';
import { UploadController } from './infra/upload.controller.js';

@Module({
  controllers: [UploadController],
  exports: [MenuService],
  providers: [
    CategoryResolver,
    MenuResolver,
    MenuService,
    CategoryService,
    { provide: CategoryRepository, useClass: PrismaCategoryRepository },
    ProductResolver,
    ProductService,
    { provide: ProductRepository, useClass: PrismaProductRepository },
  ],
})
export class CatalogModule {}
