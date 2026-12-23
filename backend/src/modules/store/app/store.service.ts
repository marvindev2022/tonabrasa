import { Injectable } from '@nestjs/common';
import { EventEmitter, on } from 'node:events';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { expenseIdSchema, expenseSchema } from '../domain/expense.js';
import { pixCode } from '../domain/pix.js';
import { isOpen, Settings, settingsSchema, zoneSchema } from '../domain/settings.js';

@Injectable()
export class StoreService {
  private readonly events = new EventEmitter().setMaxListeners(0);

  constructor(private readonly prisma: PrismaService) {}

  changes() {
    return on(this.events, 'change');
  }

  expenses() {
    return this.prisma.expense.findMany({ orderBy: [{ kind: 'asc' }, { name: 'asc' }] });
  }

  async addExpense(input: unknown): Promise<boolean> {
    await this.prisma.expense.create({ data: parse(expenseSchema, input) });
    return true;
  }

  async deleteExpense(id: string): Promise<boolean> {
    await this.prisma.expense.deleteMany({ where: { id: parse(expenseIdSchema, id) } });
    return true;
  }

  async settings(): Promise<Settings> {
    const stored = await this.prisma.storeSettings.findUnique({ where: { id: 1 } });
    return settingsSchema.parse(stored ?? {});
  }

  async info() {
    const settings = await this.settings();
    return {
      ...settings,
      open: isOpen(settings),
      pixEnabled: Boolean(settings.pixKey && settings.pixName && settings.pixCity),
    };
  }

  async save(input: unknown): Promise<Settings> {
    const settings = parse(settingsSchema, input);
    const data = { ...settings, hours: settings.hours ?? Prisma.DbNull };
    if (settings.location !== (await this.settings()).location) {
      await this.prisma.address.updateMany({ data: { latitude: null, longitude: null, distanceMeters: null, durationSeconds: null } });
    }
    await this.prisma.storeSettings.upsert({ where: { id: 1 }, create: data, update: data });
    this.events.emit('change');
    return settings;
  }

  async saveZone(input: unknown): Promise<boolean> {
    const zone = parse(zoneSchema, input);
    await this.prisma.deliveryZone.upsert({
      where: { neighborhood: zone.neighborhood },
      create: zone,
      update: zone,
    });
    return true;
  }

  async deleteZone(neighborhood: string): Promise<boolean> {
    await this.prisma.deliveryZone.deleteMany({ where: { neighborhood } });
    return true;
  }

  async pixFor(order: { number: number; status: string; totalCents: number }) {
    const { pixKey, pixName, pixCity } = await this.settings();
    if (order.status !== 'pending_payment' || !order.totalCents) return null;
    if (!pixKey || !pixName || !pixCity) return null;
    return pixCode({
      key: pixKey,
      name: pixName,
      city: pixCity,
      amountCents: order.totalCents,
      reference: `PEDIDO${order.number}`,
    });
  }
}
