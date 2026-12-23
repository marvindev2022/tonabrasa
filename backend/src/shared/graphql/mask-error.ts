import { HttpException } from '@nestjs/common';
import { GraphQLFormattedError } from 'graphql';

export const maskInternalError = (formatted: GraphQLFormattedError, error: unknown): GraphQLFormattedError => {
  const { originalError } = error as { originalError?: Error };
  const expected =
    !originalError || originalError instanceof HttpException || originalError.constructor.name === 'GraphQLError';
  return expected ? formatted : { message: 'Internal error', path: formatted.path };
};
