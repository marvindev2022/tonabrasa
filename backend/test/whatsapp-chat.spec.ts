import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ChatService } from '../src/modules/whatsapp/app/chat.service.js';
import { phoneOf, pickMany, userIdOf } from '../src/modules/whatsapp/domain/chat.js';

const product = { id: 'p1', name: 'Picanha', priceCents: 5000, soldOut: false, sidesIncluded: 1, contents: '', description: '300 g' };
const menu = [
  { id: 'c1', name: 'Carnes', isSides: false, products: [product] },
  { id: 'c2', name: 'Acompanhamentos', isSides: true, products: [{ ...product, id: 's1', name: 'Farofa' }] },
];

const setup = () => {
  const items: { productId: string; name: string; quantity: number; sides: string[]; totalCents: number; available: boolean }[] = [];
  const cart = () => (items.length ? { id: 'cart', items, totalCents: items.reduce((sum, item) => sum + item.totalCents, 0) } : null);
  const carts = {
    claim: async () => cart(),
    setItem: async ({ productId, quantity, sides }: { productId: string; quantity: number; sides?: string[] }) => {
      items.length = 0;
      if (quantity) items.push({ productId, name: 'Picanha', quantity, sides: sides ?? [], totalCents: 5000 * quantity, available: true });
    },
  };
  const addresses: object[] = [];
  const customers = {
    addresses: async () => addresses,
    saveAddress: async (input: object) => {
      addresses.push({ ...input, id: 'a1' });
      return addresses;
    },
  };
  const orders = {
    deliveryQuote: async () => ({ feeCents: 700 }),
    loyalty: async () => ({ rewardCents: 0 }),
    place: vi.fn(async () => ({ id: 'o1', number: 42, totalCents: 10700, deliveryCode: '1234' })),
    list: async () => [],
  };
  const notifications = { statusChanged: vi.fn() };
  const chat = new ChatService(
    { find: async () => menu } as never,
    carts as never,
    customers as never,
    orders as never,
    { checkout: async () => 'https://pay.test/x' } as never,
    { info: async () => ({ open: true, cardEnabled: true }) } as never,
    notifications as never,
    { find: async () => ({ street: 'Rua Um', district: 'Centro', city: 'Caxias do Sul', state: 'RS' }) } as never,
    { get: () => undefined } as never,
  );
  const say = async (...messages: string[]) => {
    let answer: string | null = '';
    for (const message of messages) answer = await chat.reply('54999990000', message);
    return answer;
  };
  return { chat, say, orders, notifications };
};

const UNTIL_PAYMENT = ['oi', '1', '1', '2', '1', '2', 'Ana', '1', '95000000', '120 apto 3'];

describe('WhatsApp ordering', () => {
  it('takes an order from the menu to the confirmation', async () => {
    const { say, orders, notifications } = setup();
    expect(await say(...UNTIL_PAYMENT, '1')).toContain('Total: *R$ 107,00*');
    expect(await say('1')).toContain('Pedido *42* registrado');
    expect(orders.place).toHaveBeenCalledWith(
      expect.objectContaining({ addressId: 'a1', payOnReceipt: true, customerPhone: '54999990000', expectedTotalCents: 10700 }),
      expect.any(String),
    );
    expect(notifications.statusChanged).toHaveBeenCalledWith({ orderId: 'o1', status: 'new', by: 'customer' });
  });

  it('sends the card link when the customer pays online', async () => {
    const { say } = setup();
    expect(await say(...UNTIL_PAYMENT, '2', '1')).toContain('https://pay.test/x');
  });

  it('explains a refused order in plain words', async () => {
    const { say, orders } = setup();
    orders.place.mockRejectedValue(new ConflictException('Store closed'));
    expect(await say(...UNTIL_PAYMENT, '1', '1')).toContain('A loja está fechada');
  });

  it('stops answering a number that floods the chat', async () => {
    const { chat, say } = setup();
    await say(...Array<string>(20).fill('oi'));
    expect(await chat.reply('54999990000', 'oi')).toBeNull();
    expect(await chat.reply('54988880000', 'oi')).toContain('cardápio');
  });

  it('reads only direct messages from the customer', () => {
    const message = { jid: '123@lid', altJid: '5554999990000@s.whatsapp.net', fromMe: false, text: 'oi' };
    expect(phoneOf(message)).toBe('54999990000');
    expect(phoneOf({ ...message, fromMe: true })).toBeNull();
    expect(phoneOf({ ...message, jid: '1203@g.us', altJid: null })).toBeNull();
  });

  it('accepts side choices and builds a valid user id', () => {
    expect(pickMany(['a', 'b', 'c'], '1, 3', 2)).toEqual(['a', 'c']);
    expect(pickMany(['a', 'b'], '1,2', 1)).toBeNull();
    expect(userIdOf('f'.repeat(64))).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
