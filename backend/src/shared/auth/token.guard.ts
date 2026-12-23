import { createPublicKey, KeyObject } from 'node:crypto';
import { CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GqlExecutionContext } from '@nestjs/graphql';
import { jwtVerify } from 'jose';
import { Env } from '../../config/env.js';

export interface ViewerRequest {
  headers: { authorization?: string };
  viewerId: string | null;
  viewerRole?: unknown;
}

export interface Viewer {
  id: string;
  role: unknown;
}

export const requestOf = (context: ExecutionContext): ViewerRequest =>
  context.getType() === 'http'
    ? context.switchToHttp().getRequest<ViewerRequest>()
    : GqlExecutionContext.create(context).getContext<{ req: ViewerRequest }>().req;

export abstract class TokenGuard implements CanActivate {
  private readonly key: KeyObject;
  private readonly storeId: string;

  constructor(config: ConfigService<Env, true>) {
    this.key = createPublicKey(config.get('AUTH_PUBLIC_KEY', { infer: true }));
    this.storeId = config.get('STORE_ID', { infer: true });
  }

  abstract canActivate(context: ExecutionContext): Promise<boolean>;

  protected async verify(header: string): Promise<Viewer> {
    const { payload } = await jwtVerify(header.replace(/^Bearer /, ''), this.key, {
      algorithms: ['EdDSA'],
      issuer: 'auth',
      audience: 'api',
      requiredClaims: ['sub', 'exp'],
    }).catch(() => {
      throw new UnauthorizedException('Invalid token');
    });
    if (payload.store !== this.storeId) throw new UnauthorizedException('Invalid token');
    return { id: String(payload.sub), role: payload.role };
  }
}
