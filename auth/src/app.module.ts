import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { Mailer } from './app/mailer.js';
import { PasswordResetService } from './app/password-reset.service.js';
import { QueuedMailer } from './infra/queued-mailer.js';
import { SmtpMailer } from './infra/smtp-mailer.js';
import { StaffService } from './app/staff.service.js';
import { StaffController } from './infra/staff.controller.js';
import { AccountService } from './app/account.service.js';
import { AuthRepository } from './app/auth.repository.js';
import { StoreRepository } from './app/store.repository.js';
import { StoreService } from './app/store.service.js';
import { AuthService } from './app/auth.service.js';
import { TokenIssuer } from './app/token.issuer.js';
import { validateEnv } from './config/env.js';
import { AccountController } from './infra/account.controller.js';
import { AuthController } from './infra/auth.controller.js';
import { PrismaAuthRepository } from './infra/prisma-auth.repository.js';
import { PrismaStoreRepository } from './infra/prisma-store.repository.js';
import { StoreController } from './infra/store.controller.js';
import { PrismaService } from './infra/prisma.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot([{ limit: 10, ttl: 60_000 }]),
  ],
  controllers: [AuthController, AccountController, StoreController, StaffController],
  providers: [
    AuthService,
    PasswordResetService,
    SmtpMailer,
    { provide: Mailer, useClass: QueuedMailer },
    AccountService,
    StaffService,
    StoreService,
    { provide: StoreRepository, useClass: PrismaStoreRepository },
    TokenIssuer,
    PrismaService,
    { provide: AuthRepository, useClass: PrismaAuthRepository },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
