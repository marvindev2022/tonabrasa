import { GraphQLError, ValidationContext } from 'graphql';

export const noAliases = (context: ValidationContext) => ({
  Field({ alias }: { alias?: unknown }) {
    if (alias) context.reportError(new GraphQLError('Aliases are not allowed'));
  },
});
