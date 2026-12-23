import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { StoreService } from '../app/store.service.js';
import { AdminKeyGuard } from './admin-key.guard.js';

@UseGuards(AdminKeyGuard)
@Controller('stores')
export class StoreController {
  constructor(private readonly service: StoreService) {}

  @Post()
  create(@Body() body: unknown) {
    return this.service.create(body);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.service.update(id, body);
  }
}
