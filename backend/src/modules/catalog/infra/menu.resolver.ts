import { Query, Resolver } from '@nestjs/graphql';
import { MenuService } from '../app/menu.service.js';
import { MenuCategoryType } from './menu.types.js';

@Resolver()
export class MenuResolver {
  constructor(private readonly service: MenuService) {}

  @Query(() => [MenuCategoryType])
  menu() {
    return this.service.find();
  }
}
