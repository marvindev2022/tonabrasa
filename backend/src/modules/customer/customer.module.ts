import { Module } from '@nestjs/common';
import { CustomerRepository } from './app/customer.repository.js';
import { CustomerService } from './app/customer.service.js';
import { CustomerResolver } from './infra/customer.resolver.js';
import { PrismaCustomerRepository } from './infra/prisma-customer.repository.js';

@Module({
  exports: [CustomerService],
  providers: [
    CustomerResolver,
    CustomerService,
    { provide: CustomerRepository, useClass: PrismaCustomerRepository },
  ],
})
export class CustomerModule {}
