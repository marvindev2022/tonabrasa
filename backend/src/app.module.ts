import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { Env, validateEnv } from './config/env.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CustomerModule } from './modules/customer/customer.module.js';
import { DeliveryModule } from './modules/delivery/delivery.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { StockModule } from './modules/stock/stock.module.js';
import { StoreModule } from './modules/store/store.module.js';
import { CouponModule } from './modules/coupon/coupon.module.js';
import { WhatsappModule } from './modules/whatsapp/whatsapp.module.js';
import { CashModule } from './modules/cash/cash.module.js';
import { HealthResolver } from './modules/health/health.resolver.js';
import { DatabaseModule } from './shared/database/database.module.js';
import { MAX_TOKENS, socketServer, subscriptionsOnly } from './shared/graphql/limits.js';
import { maskInternalError } from './shared/graphql/mask-error.js';
import { noAliases } from './shared/graphql/no-aliases.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const isDevelopment = config.get('NODE_ENV', { infer: true }) === 'development';
        return {
          autoSchemaFile: true,
          parseOptions: { maxTokens: MAX_TOKENS },
          validationRules: [noAliases],
          formatError: isDevelopment ? undefined : maskInternalError,
          subscriptions: { 'graphql-ws': { server: socketServer(config.get('TRUST_PROXY_HOPS', { infer: true })), onSubscribe: subscriptionsOnly } },
          playground: false,
          graphiql: isDevelopment,
          introspection: isDevelopment,
          includeStacktraceInErrorResponses: isDevelopment,
        };
      },
    }),
    DatabaseModule,
    CatalogModule,
    CartModule,
    CustomerModule,
    OrderModule,
    DeliveryModule,
    StockModule,
    StoreModule,
    CashModule,
    CouponModule,
    WhatsappModule,
  ],
  providers: [HealthResolver],
})
export class AppModule {}
