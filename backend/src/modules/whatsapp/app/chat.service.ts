import { HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { Env } from '../../../config/env.js';
import { CartService } from '../../cart/app/cart.service.js';
import { MenuService } from '../../catalog/app/menu.service.js';
import { CustomerService } from '../../customer/app/customer.service.js';
import { OrderNotifications } from '../../notification/infra/order-notifications.js';
import { CardPaymentService } from '../../order/app/card-payment.service.js';
import { OrderService } from '../../order/app/order.service.js';
import { StoreService } from '../../store/app/store.service.js';
import { money, numbered, pick, pickMany, problemText, STATUS_TEXT, userIdOf } from '../domain/chat.js';
import { ZipAddress, ZipCodes } from './zip-code.js';

const SESSION_MS = 60 * 60 * 1000;
const WINDOW_MS = 60_000;
const MESSAGES_PER_WINDOW = 20;

interface Draft {
  categoryId?: string;
  productId?: string;
  quantity?: number;
  name?: string;
  fulfillment?: 'delivery' | 'pickup';
  addressId?: string;
  zipCode?: string;
  address?: ZipAddress;
  payOnReceipt?: boolean;
  totalCents?: number;
  idempotencyKey?: string;
}

type Step =
  | 'start'
  | 'category'
  | 'product'
  | 'quantity'
  | 'sides'
  | 'cart'
  | 'name'
  | 'fulfillment'
  | 'savedAddress'
  | 'zipCode'
  | 'street'
  | 'district'
  | 'number'
  | 'payment'
  | 'confirm';

interface Session {
  step: Step;
  draft: Draft;
  seenAt: number;
}

interface Turn {
  userId: string;
  phone: string;
  text: string;
  session: Session;
}

const HELP = 'Envie *menu* para ver o cardápio, *carrinho*, *status* do pedido ou *cancelar* para recomeçar.';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  // ponytail: conversations live in memory and reset on restart; move to Redis if the API runs on more than one instance
  private readonly sessions = new Map<string, Session>();
  private readonly queues = new Map<string, Promise<string>>();
  private readonly received = new Map<string, number>();
  private windowEnd = 0;

  constructor(
    private readonly menu: MenuService,
    private readonly carts: CartService,
    private readonly customers: CustomerService,
    private readonly orders: OrderService,
    private readonly cards: CardPaymentService,
    private readonly store: StoreService,
    private readonly notifications: OrderNotifications,
    private readonly zipCodes: ZipCodes,
    private readonly config: ConfigService<Env, true>,
  ) {}

  reply(phone: string, text: string): Promise<string | null> {
    if (this.flooding(phone)) return Promise.resolve(null);
    const next = (this.queues.get(phone) ?? Promise.resolve('')).then(() => this.handle(phone, text.trim()));
    this.queues.set(phone, next);
    void next.finally(() => this.queues.get(phone) === next && this.queues.delete(phone));
    return next;
  }

  private flooding(phone: string): boolean {
    if (Date.now() >= this.windowEnd) {
      this.received.clear();
      this.windowEnd = Date.now() + WINDOW_MS;
    }
    const count = (this.received.get(phone) ?? 0) + 1;
    this.received.set(phone, count);
    return count > MESSAGES_PER_WINDOW;
  }

  private async handle(phone: string, text: string): Promise<string> {
    this.forgetIdle();
    const session = this.sessions.get(phone) ?? { step: 'start', draft: {}, seenAt: 0 };
    session.seenAt = Date.now();
    this.sessions.set(phone, session);
    const userId = userIdOf(createHash('sha256').update(`whatsapp:${phone}`).digest('hex'));
    try {
      return await this.route({ userId, phone, text, session });
    } catch (error) {
      const known = error instanceof HttpException ? problemText(error.message) : null;
      if (known) return `${known}\n\n${HELP}`;
      this.logger.error((error as Error).message);
      return `Não consegui fazer isso agora.\n\n${HELP}`;
    }
  }

  private forgetIdle() {
    const limit = Date.now() - SESSION_MS;
    for (const [phone, { seenAt }] of this.sessions) if (seenAt < limit) this.sessions.delete(phone);
  }

  private route(turn: Turn): Promise<string> {
    const command = turn.text.toLowerCase().replace(/[^\p{L}]/gu, '');
    if (command === 'menu' || command === 'cardápio' || command === 'cardapio') return this.categories(turn);
    if (command === 'carrinho') return this.cart(turn);
    if (command === 'status') return this.status(turn);
    if (command === 'cancelar') return this.clear(turn);
    const steps: Record<Step, (turn: Turn) => Promise<string>> = {
      start: (current) => this.categories(current),
      category: (current) => this.chooseCategory(current),
      product: (current) => this.chooseProduct(current),
      quantity: (current) => this.chooseQuantity(current),
      sides: (current) => this.chooseSides(current),
      cart: (current) => this.chooseCartAction(current),
      name: (current) => this.chooseName(current),
      fulfillment: (current) => this.chooseFulfillment(current),
      savedAddress: (current) => this.chooseSavedAddress(current),
      zipCode: (current) => this.chooseZipCode(current),
      street: (current) => this.chooseStreet(current),
      district: (current) => this.chooseDistrict(current),
      number: (current) => this.chooseNumber(current),
      payment: (current) => this.choosePayment(current),
      confirm: (current) => this.confirm(current),
    };
    return steps[turn.session.step](turn);
  }

  private async categories({ session }: Turn): Promise<string> {
    const [menu, { open }] = await Promise.all([this.menu.find(), this.store.info()]);
    session.step = 'category';
    const url = this.config.get('STORE_WEB_URL', { infer: true });
    return [
      `Olá! Este é o cardápio do *Tô na Brasa*.${open ? '' : '\n_A loja está fechada agora: dá para olhar, mas não para finalizar._'}`,
      numbered(menu.filter((category) => !category.isSides).map((category) => category.name)),
      `Responda com o número da categoria.${url ? `\nCardápio com fotos: ${url}` : ''}`,
    ].join('\n\n');
  }

  private async chooseCategory(turn: Turn): Promise<string> {
    const menu = await this.menu.find();
    const category = pick(menu.filter((other) => !other.isSides), turn.text);
    if (!category) return this.categories(turn);
    turn.session.step = 'product';
    turn.session.draft.categoryId = category.id;
    return this.productList(category);
  }

  private productList({ name, products }: Awaited<ReturnType<MenuService['find']>>[number]): string {
    const lines = products.map((product) => {
      const details = [product.contents || product.description].filter(Boolean).join('');
      const price = product.soldOut ? '_esgotado_' : money(product.priceCents);
      return `${product.name} - ${price}${details ? `\n    ${details}` : ''}`;
    });
    return `*${name}*\n\n${numbered(lines)}\n\nResponda com o número do item, ou *0* para voltar.`;
  }

  private async chooseProduct(turn: Turn): Promise<string> {
    if (turn.text === '0') return this.categories(turn);
    const { draft } = turn.session;
    const category = (await this.menu.find()).find((other) => other.id === draft.categoryId);
    if (!category) return this.categories(turn);
    const product = pick(category.products, turn.text);
    if (!product || product.soldOut) return this.productList(category);
    draft.productId = product.id;
    turn.session.step = 'quantity';
    return `*${product.name}* - ${money(product.priceCents)}\nQuantas unidades?`;
  }

  private async chooseQuantity(turn: Turn): Promise<string> {
    const quantity = Number(turn.text);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return 'Envie a quantidade, de 1 a 99.';
    turn.session.draft.quantity = quantity;
    const { product, sides } = await this.chosen(turn);
    if (!product?.sidesIncluded || !sides.length) return this.add(turn, null);
    turn.session.step = 'sides';
    return `Escolha até ${product.sidesIncluded} acompanhamento(s), separados por vírgula, ou *0* para nenhum:\n\n${numbered(sides)}`;
  }

  private async chosen({ session }: Turn) {
    const menu = await this.menu.find();
    const product = menu.flatMap((category) => category.products).find((other) => other.id === session.draft.productId);
    const sides = menu.filter((category) => category.isSides).flatMap((category) => category.products.map(({ name }) => name));
    return { product, sides };
  }

  private async chooseSides(turn: Turn): Promise<string> {
    const { product, sides } = await this.chosen(turn);
    const picked = pickMany(sides, turn.text, product?.sidesIncluded ?? 0);
    return picked ? this.add(turn, picked) : 'Envie os números, como *1,3*, ou *0* para nenhum.';
  }

  private async add(turn: Turn, sides: string[] | null): Promise<string> {
    const { userId, session } = turn;
    const { productId, quantity } = session.draft;
    const cart = await this.carts.claim(null, userId);
    const current = cart?.items.find((item) => item.productId === productId)?.quantity ?? 0;
    await this.carts.setItem({ cartId: cart?.id, productId, quantity: current + quantity!, sides }, userId);
    return this.cart(turn);
  }

  private async cart(turn: Turn): Promise<string> {
    const cart = await this.carts.claim(null, turn.userId);
    if (!cart?.items.length) return `Seu carrinho está vazio.\n\n${await this.categories(turn)}`;
    turn.session.step = 'cart';
    return `${this.lines(cart)}\n\nSubtotal: *${money(cart.totalCents)}*\n\n${numbered(['Adicionar mais itens', 'Finalizar pedido', 'Esvaziar carrinho'])}`;
  }

  private lines(cart: NonNullable<Awaited<ReturnType<CartService['claim']>>>): string {
    return cart.items
      .map((item) => {
        const sides = item.sides.length ? ` (${item.sides.join(', ')})` : '';
        return `${item.quantity}× ${item.name}${sides} - ${item.available ? money(item.totalCents) : '_indisponível_'}`;
      })
      .join('\n');
  }

  private async chooseCartAction(turn: Turn): Promise<string> {
    if (turn.text === '1') return this.categories(turn);
    if (turn.text === '3') return this.clear(turn);
    if (turn.text !== '2') return this.cart(turn);
    turn.session.step = 'name';
    return 'Qual é o seu nome?';
  }

  private async clear({ userId, session }: Turn): Promise<string> {
    const cart = await this.carts.claim(null, userId);
    for (const { productId } of cart?.items ?? []) {
      await this.carts.setItem({ cartId: cart!.id, productId, quantity: 0 }, userId);
    }
    session.step = 'start';
    session.draft = {};
    return `Carrinho esvaziado.\n\n${HELP}`;
  }

  private async chooseName({ text, session }: Turn): Promise<string> {
    if (!/^[\p{L}\p{M}' .-]{2,80}$/u.test(text)) return 'Envie só o seu nome.';
    session.draft.name = text;
    session.step = 'fulfillment';
    return `Como quer receber?\n\n${numbered(['Entrega', 'Retirar na loja'])}`;
  }

  private async chooseFulfillment(turn: Turn): Promise<string> {
    const { draft } = turn.session;
    if (turn.text === '2') {
      draft.fulfillment = 'pickup';
      return this.askPayment(turn);
    }
    if (turn.text !== '1') return `Responda *1* ou *2*.\n\n${numbered(['Entrega', 'Retirar na loja'])}`;
    draft.fulfillment = 'delivery';
    const saved = (await this.customers.addresses(turn.userId)).find((address) => address.isDefault);
    if (!saved) return this.askZipCode(turn);
    draft.addressId = saved.id;
    turn.session.step = 'savedAddress';
    return `Entregar em *${saved.street}, ${saved.number} - ${saved.district}*?\n\n${numbered(['Sim', 'Outro endereço'])}`;
  }

  private askZipCode({ session }: Turn): Promise<string> {
    session.step = 'zipCode';
    return Promise.resolve('Qual é o CEP da entrega?');
  }

  private chooseSavedAddress(turn: Turn): Promise<string> {
    if (turn.text === '1') return this.askPayment(turn);
    if (turn.text === '2') return this.askZipCode(turn);
    return Promise.resolve('Responda *1* para usar esse endereço ou *2* para informar outro.');
  }

  private async chooseZipCode({ text, session }: Turn): Promise<string> {
    const zipCode = text.replace(/\D/g, '');
    const address = zipCode.length === 8 ? await this.zipCodes.find(zipCode) : null;
    if (!address) return 'Não achei esse CEP. Envie os 8 números.';
    session.draft.zipCode = zipCode;
    session.draft.address = address;
    return this.askMissing(session);
  }

  private askMissing(session: Session): string {
    const { street, district } = session.draft.address!;
    session.step = !street ? 'street' : !district ? 'district' : 'number';
    if (!street) return 'Qual é o nome da rua?';
    if (!district) return 'Qual é o bairro?';
    return `*${street} - ${district}*\nQual é o número? Pode incluir o complemento, como *120 apto 3*.`;
  }

  private async chooseStreet({ text, session }: Turn): Promise<string> {
    session.draft.address!.street = text.slice(0, 120);
    return this.askMissing(session);
  }

  private async chooseDistrict({ text, session }: Turn): Promise<string> {
    session.draft.address!.district = text.slice(0, 60);
    return this.askMissing(session);
  }

  private async chooseNumber(turn: Turn): Promise<string> {
    const [number = '', ...complement] = turn.text.split(/[\s,]+/);
    if (!number || number.length > 10) return 'Envie o número da casa, ou *sn* se não tiver.';
    const { draft } = turn.session;
    const current = await this.customers.addresses(turn.userId);
    const saved = await this.customers.saveAddress(
      {
        id: current[0]?.id,
        label: 'WhatsApp',
        zipCode: draft.zipCode,
        ...draft.address,
        number,
        complement: complement.join(' ').slice(0, 60),
        isDefault: true,
      },
      turn.userId,
    );
    draft.addressId = saved.find((address) => address.isDefault)!.id;
    return this.askPayment(turn);
  }

  private async askPayment(turn: Turn): Promise<string> {
    const { cardEnabled } = await this.store.info();
    if (!cardEnabled) {
      turn.session.draft.payOnReceipt = true;
      return this.summary(turn);
    }
    turn.session.step = 'payment';
    return `Como quer pagar?\n\n${numbered(['Na entrega ou retirada (dinheiro, cartão ou Pix)', 'Agora, com cartão por link'])}`;
  }

  private choosePayment(turn: Turn): Promise<string> {
    if (turn.text !== '1' && turn.text !== '2') return this.askPayment(turn);
    turn.session.draft.payOnReceipt = turn.text === '1';
    return this.summary(turn);
  }

  private async summary(turn: Turn): Promise<string> {
    const { userId, session } = turn;
    const { draft } = session;
    const cart = await this.carts.claim(null, userId);
    if (!cart?.items.length) return this.cart(turn);
    let feeCents = 0;
    if (draft.fulfillment === 'delivery') {
      const quote = await this.orders.deliveryQuote(draft.addressId!, userId);
      if (quote.feeCents === null) {
        session.step = 'fulfillment';
        return `Ainda não entregamos nesse bairro.\n\n${numbered(['Informar outro endereço', 'Retirar na loja'])}`;
      }
      feeCents = quote.feeCents;
    }
    const { rewardCents } = await this.orders.loyalty(userId);
    const discountCents = Math.min(rewardCents, cart.totalCents);
    draft.totalCents = cart.totalCents + feeCents - discountCents;
    draft.idempotencyKey = randomUUID();
    session.step = 'confirm';
    return [
      this.lines(cart),
      [
        draft.fulfillment === 'delivery' ? `Entrega: ${money(feeCents)}` : 'Retirada na loja',
        discountCents ? `Desconto fidelidade: -${money(discountCents)}` : '',
        `Total: *${money(draft.totalCents)}*`,
        draft.payOnReceipt ? 'Pagamento no recebimento' : 'Pagamento com cartão por link',
      ]
        .filter(Boolean)
        .join('\n'),
      numbered(['Confirmar pedido', 'Voltar ao carrinho']),
    ].join('\n\n');
  }

  private async confirm(turn: Turn): Promise<string> {
    const { userId, phone, session } = turn;
    const { draft } = session;
    if (turn.text === '2') return this.cart(turn);
    if (turn.text !== '1') return 'Responda *1* para confirmar ou *2* para voltar ao carrinho.';
    const order = await this.orders.place(
      {
        idempotencyKey: draft.idempotencyKey,
        fulfillment: draft.fulfillment,
        addressId: draft.addressId,
        payOnReceipt: draft.payOnReceipt,
        customerName: draft.name,
        customerPhone: phone,
        expectedTotalCents: draft.totalCents,
      },
      userId,
    );
    this.notifications.statusChanged({ orderId: order.id, status: 'new', by: 'customer' });
    session.step = 'start';
    session.draft = {};
    const lines = [`Pedido *${order.number}* registrado. Total: ${money(order.totalCents)}.`];
    if (draft.fulfillment === 'delivery') lines.push(`Código de entrega: *${order.deliveryCode}* (informe só ao receber).`);
    if (!draft.payOnReceipt) {
      const link = await this.cards.checkout(order.id, userId).catch(() => null);
      lines.push(link ? `Pague em até 30 minutos para o pedido entrar na cozinha:\n${link}` : 'Não consegui gerar o link. Fale com a loja.');
    }
    lines.push('Os avisos do pedido chegam por outro número nosso. Aqui é só para pedir.');
    return lines.join('\n\n');
  }

  private async status({ userId }: Turn): Promise<string> {
    const [order] = await this.orders.list(userId);
    return order ? `Pedido *${order.number}*: ${STATUS_TEXT[order.status] ?? order.status}.` : `Você ainda não fez pedidos por aqui.\n\n${HELP}`;
  }
}
