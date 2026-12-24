import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../../config/env.js';
import { requestOf, TokenGuard } from './token.guard.js';

export const ViewerId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => requestOf(context).viewerId,
);

export const ViewerRole = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => requestOf(context).viewerRole,
);

@Injectable()
export class ViewerGuard extends TokenGuard {
  constructor(config: ConfigService<Env, true>) {
    super(config);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = requestOf(context);
    const { authorization } = request.headers;
    if (!authorization) {
      request.viewerId = null;
      return true;
    }
    const viewer = await this.verify(authorization);
    if (!['customer', 'store_admin', 'store_staff', 'courier'].includes(String(viewer.role))) {
      throw new ForbiddenException('Customers only');
    }
    request.viewerId = viewer.id;
    request.viewerRole = viewer.role;
    return true;
  }
}
