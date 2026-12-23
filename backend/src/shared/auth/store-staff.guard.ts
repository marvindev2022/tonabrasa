import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../../config/env.js';
import { requestOf, TokenGuard } from './token.guard.js';

export const ViewerRole = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => requestOf(context).viewerRole,
);

@Injectable()
export class StoreStaffGuard extends TokenGuard {
  constructor(config: ConfigService<Env, true>) {
    super(config);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = requestOf(context);
    const { authorization } = request.headers;
    if (!authorization) throw new UnauthorizedException('Login required');
    const viewer = await this.verify(authorization);
    if (viewer.role !== 'store_admin' && viewer.role !== 'store_staff') {
      throw new ForbiddenException('Store team only');
    }
    request.viewerId = viewer.id;
    request.viewerRole = viewer.role;
    return true;
  }
}
