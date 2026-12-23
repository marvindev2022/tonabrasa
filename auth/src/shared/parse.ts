import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export const parse = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.') || 'value');
    throw new BadRequestException(`Invalid fields: ${fields.join(', ')}`);
  }
  return parsed.data;
};
