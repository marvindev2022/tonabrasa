import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { CustomerModule } from '../customer/customer.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { OrderModule } from '../order/order.module.js';
import { StoreModule } from '../store/store.module.js';
import { ChatService } from './app/chat.service.js';
import { ZipCodes } from './app/zip-code.js';
import { WhatsappController } from './infra/whatsapp.controller.js';

@Module({
  imports: [CartModule, CatalogModule, CustomerModule, NotificationModule, OrderModule, StoreModule],
  controllers: [WhatsappController],
  providers: [ChatService, ZipCodes],
})
export class WhatsappModule {}
