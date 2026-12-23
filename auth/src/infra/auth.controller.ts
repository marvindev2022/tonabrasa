import { Body, Controller, Get, HttpCode, Ip, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { PasswordResetService } from '../app/password-reset.service.js';
import { AuthService } from '../app/auth.service.js';
import { dropRefreshToken, keepRefreshToken, readRefreshToken } from './refresh-cookie.js';
import { DecryptPasswords, passwordPublicKey } from './password-cipher.js';

@Controller()
export class AuthController {
  constructor(
    private readonly service: AuthService,
    private readonly passwords: PasswordResetService,
  ) {}

  @Get('password-key')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  passwordKey() {
    return { publicKey: passwordPublicKey };
  }

  @Post('password/forgot')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgot(@Body() body: unknown) {
    return this.passwords.request(body);
  }

  @Post('password/reset')
  @HttpCode(204)
  reset(@Body(DecryptPasswords) body: unknown) {
    return this.passwords.reset(body);
  }

  @Post('register')
  register(@Body(DecryptPasswords) body: unknown) {
    return this.service.register(body);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body(DecryptPasswords) body: unknown, @Ip() address: string) {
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
