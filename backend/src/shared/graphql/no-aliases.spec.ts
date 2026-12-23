import { buildSchema, parse, validate } from 'graphql';
import { describe, expect, it } from 'vitest';
import { noAliases } from './no-aliases.js';

const schema = buildSchema('type Item { name: String } type Query { menu: [Item] }');
const check = (query: string) => validate(schema, parse(query), [noAliases]);

describe('noAliases', () => {
  it('accepts plain queries', () => {
    expect(check('{ menu { name } }')).toHaveLength(0);
  });

  it('refuses aliases hidden inside fragments', () => {
    expect(check('{ menu { ...F } } fragment F on Item { a: name b: name }').length).toBeGreaterThan(0);
  });
});
