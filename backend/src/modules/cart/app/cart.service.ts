import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { parse } from '../../../shared/validation/parse.js';
import { canSell, Cart, cartIdSchema, cartItemSchema, cartLinesSchema, priceCart, StoredCart } from '../domain/cart.js';
import { CartRepository } from './cart.repository.js';

@Injectable()
export class CartService {
  constructor(private readonly carts: CartRepository) {}

  async find(id: string, viewerId: string | null): Promise<Cart | null> {
    const cart = await this.findOwned(parse(cartIdSchema, id), viewerId);
    return cart && priceCart(cart);
  }

  async setItem(input: unknown, viewerId: string | null): Promise<Cart> {
    const { cartId, productId, quantity, sides, observation } = parse(cartItemSchema, input);
    const cart = cartId ? await this.findOwned(cartId, viewerId) : null;
    if (cartId && !cart) throw new NotFoundException('Cart not found');
    const current = cart?.items.find((item) => item.productId === productId)?.quantity ?? 0;
    if (quantity > current) await this.assertSellable(productId, quantity);

    const changes = {
      notes: sides && (await this.chosenSides(productId, sides)),
      observation: observation == null ? undefined : observation || null,
    };
    if (!cartId && quantity === 0) throw new BadRequestException('Nothing to remove');
    const id = cartId ?? (await this.openCart(viewerId));
    if (quantity > 0) await this.carts.saveItem(id, productId, quantity, changes);
    else await this.carts.removeItem(id, productId);

    return this.priced(id, viewerId);
  }

  async replace(input: unknown, viewerId: string | null): Promise<boolean> {
    if (!viewerId) throw new UnauthorizedException('Login required');
    const lines = parse(cartLinesSchema, input);
    const limits = await this.carts.sidesLimits(lines.map((line) => line.productId));
    const offered = await this.carts.sideNames();
    const items = lines.map(({ productId, quantity, sides, observation }) => {
      const limit = limits.get(productId);
      if (limit === undefined) throw new BadRequestException('Product unavailable');
      const chosen = sides ?? [];
      if (chosen.length > limit || !chosen.every((side) => offered.includes(side))) {
        throw new BadRequestException('Invalid sides');
      }
      return { productId, quantity, notes: chosen.join(', ') || null, observation: observation || null };
    });
    await this.carts.replaceItems(await this.openCart(viewerId), items);
    return true;
  }

  async claim(cartId: string | null, viewerId: string | null): Promise<Cart | null> {
    if (!viewerId) throw new UnauthorizedException('Login required');
    const guest = cartId
      ? await this.findOwned(parse(cartIdSchema, cartId), viewerId)
      : null;
    const own = await this.carts.findByUser(viewerId);
    if (!guest || guest.id === own?.id) return own && priceCart(own);
    if (!own) {
      await this.carts.assign(guest.id, viewerId);
      return this.priced(guest.id, viewerId);
    }
    await this.carts.merge(guest.id, own.id);
    return this.priced(own.id, viewerId);
  }

  private async findOwned(id: string, viewerId: string | null): Promise<StoredCart | null> {
    const cart = await this.carts.find(id);
    return cart && (cart.userId === null || cart.userId === viewerId) ? cart : null;
  }

  private async openCart(viewerId: string | null): Promise<string> {
    const own = viewerId ? await this.carts.findByUser(viewerId) : null;
    return own?.id ?? this.carts.create(viewerId);
  }

  private async priced(id: string, viewerId: string | null): Promise<Cart> {
    const cart = await this.findOwned(id, viewerId);
    if (!cart) throw new NotFoundException('Cart not found');
    return priceCart(cart);
  }

  private async chosenSides(productId: string, sides: string[]): Promise<string | null> {
    const product = await this.carts.findProduct(productId);
    const offered = await this.carts.sideNames();
    if (!product || sides.length > product.sidesIncluded || !sides.every((side) => offered.includes(side))) {
      throw new BadRequestException('Invalid sides');
    }
    return sides.join(', ') || null;
  }

  private async assertSellable(productId: string, quantity: number): Promise<void> {
    const product = await this.carts.findProduct(productId);
    if (!product) throw new NotFoundException('Product not found');
    if (!canSell(product, quantity)) throw new BadRequestException('Product unavailable');
  }
}
