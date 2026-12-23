import { createHash, timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env.js';

const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

@Injectable()
export class AdminKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, unknown> }>();
    const received = String(request.headers['x-admin-key'] ?? '');
    const expected = this.config.get('ADMIN_API_KEY', { infer: true });
    if (!timingSafeEqual(digest(received), digest(expected))) {
      throw new UnauthorizedException('Invalid admin key');
    }
    return true;
  }
}
