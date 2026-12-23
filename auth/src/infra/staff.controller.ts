import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { StaffService } from '../app/staff.service.js';
import { CustomerGuard, CustomerId } from './customer.guard.js';
import { DecryptPasswords } from './password-cipher.js';

@UseGuards(CustomerGuard)
@Controller('staff')
export class StaffController {
  constructor(private readonly service: StaffService) {}

  @Get()
  list(@CustomerId() adminId: string) {
    return this.service.list(adminId);
  }

  @Post()
  create(@CustomerId() adminId: string, @Body(DecryptPasswords) body: unknown) {
    return this.service.create(adminId, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CustomerId() adminId: string, @Param('id') id: string) {
    return this.service.remove(adminId, id);
  }
}
