import { Body, Controller, HttpCode, Ip, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PasswordResetService } from '../app/password-reset.service.js';
import { AuthService } from '../app/auth.service.js';

@Controller()
export class AuthController {
  constructor(
    private readonly service: AuthService,
    private readonly passwords: PasswordResetService,
  ) {}

  @Post('password/forgot')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgot(@Body() body: unknown) {
    return this.passwords.request(body);
  }

  @Post('password/reset')
  @HttpCode(204)
  reset(@Body() body: unknown) {
    return this.passwords.reset(body);
  }

  @Post('register')
  register(@Body() body: unknown) {
    return this.service.register(body);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: unknown, @Ip() address: string) {
    return this.service.login(body, address);
  }

  @Post('token')
  @HttpCode(200)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  token(@Body() body: unknown) {
    return this.service.token(body);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Body() body: unknown) {
    return this.service.logout(body);
  }
}
