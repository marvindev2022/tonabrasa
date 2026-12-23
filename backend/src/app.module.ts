import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { Env, validateEnv } from './config/env.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CustomerModule } from './modules/customer/customer.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { StockModule } from './modules/stock/stock.module.js';
import { StoreModule } from './modules/store/store.module.js';
import { CouponModule } from './modules/coupon/coupon.module.js';
import { CashModule } from './modules/cash/cash.module.js';
import { HealthResolver } from './modules/health/health.resolver.js';
import { DatabaseModule } from './shared/database/database.module.js';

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
          subscriptions: { 'graphql-ws': true },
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
    StockModule,
    StoreModule,
    CashModule,
    CouponModule,
  ],
  providers: [HealthResolver],
})
export class AppModule {}
