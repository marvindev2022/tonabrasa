import { Body, Controller, HttpCode, Ip, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { PasswordResetService } from '../app/password-reset.service.js';
import { AuthService } from '../app/auth.service.js';
import { dropRefreshToken, keepRefreshToken, readRefreshToken } from './refresh-cookie.js';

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
  async token(
    @Body() body: { grantType?: string } | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const grant =
      body?.grantType === 'refresh_token'
        ? { grantType: body.grantType, refreshToken: readRefreshToken(request) }
        : body;
    return keepRefreshToken(request, response, await this.service.token(grant));
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = readRefreshToken(request);
    if (refreshToken) await this.service.logout({ refreshToken });
    dropRefreshToken(request, response);
  }
}
