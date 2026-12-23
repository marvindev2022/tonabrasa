import { Body, Controller, Get, HttpCode, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AccountService } from '../app/account.service.js';
import { CustomerGuard, CustomerId } from './customer.guard.js';
import { keepRefreshToken } from './refresh-cookie.js';
import { DecryptPasswords } from './password-cipher.js';

const FREQUENT = { default: { limit: 60, ttl: 60_000 } };

@UseGuards(CustomerGuard)
@Controller('account')
export class AccountController {
  constructor(private readonly service: AccountService) {}

  @Get()
  @Throttle(FREQUENT)
  profile(@CustomerId() id: string) {
    return this.service.profile(id);
  }

  @Patch()
  @Throttle(FREQUENT)
  updateProfile(@CustomerId() id: string, @Body() body: unknown) {
    return this.service.updateProfile(id, body);
  }

  @Post('password')
  @HttpCode(200)
  async changePassword(
    @CustomerId() id: string,
    @Body(DecryptPasswords) body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return keepRefreshToken(request, response, await this.service.changePassword(id, body));
  }

  @Post('sign-out-everywhere')
  @HttpCode(204)
  signOutEverywhere(@CustomerId() id: string) {
    return this.service.signOutEverywhere(id);
  }

  @Post('delete')
  @HttpCode(204)
  delete(@CustomerId() id: string, @Body(DecryptPasswords) body: unknown) {
    return this.service.delete(id, body);
  }
}
