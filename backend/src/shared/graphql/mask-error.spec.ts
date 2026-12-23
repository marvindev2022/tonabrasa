import { NotFoundException } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { describe, expect, it } from 'vitest';
import { maskInternalError } from './mask-error.js';

const format = (error: Error) =>
  maskInternalError({ message: error.message }, new GraphQLError(error.message, { originalError: error, path: ['x'] })).message;

describe('maskInternalError', () => {
  it('keeps expected errors and hides the rest', () => {
    expect(format(new NotFoundException('Cart not found'))).toBe('Cart not found');
    expect(format(new TypeError('secret detail'))).toBe('Internal error');
  });
});
