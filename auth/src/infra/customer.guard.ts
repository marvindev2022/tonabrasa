import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenIssuer } from '../app/token.issuer.js';

interface CustomerRequest {
  headers: { authorization?: string };
  customerId: string;
}

const requestOf = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<CustomerRequest>();

export const CustomerId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => requestOf(context).customerId,
);

@Injectable()
export class CustomerGuard implements CanActivate {
  constructor(private readonly tokens: TokenIssuer) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = requestOf(context);
    const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const customerId = await this.tokens.customerIdOf(token);
    if (!customerId) throw new UnauthorizedException('Login required');
    request.customerId = customerId;
    return true;
  }
}
