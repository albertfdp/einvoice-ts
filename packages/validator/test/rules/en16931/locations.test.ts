/**
 * Drift guard for the rules whose XPath context is a relative element path (`cac:Country/...`,
 * `//cac:PartyTaxScheme`) and which list the model locations of that element by hand: the lists
 * must name exactly the places the runtime schema of either document has the element, so a
 * schema change that adds or removes one fails here.
 */
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { creditNoteSchema, invoiceSchema } from '@einvoice-ts/core/schema';
import { describe, expect, it } from 'vitest';

import { COUNTRIES } from '../../../src/rules/en16931/cl.ts';
import { PARTY_TAX_SCHEMES } from '../../../src/rules/en16931/co.ts';

/**
 * Every `DocumentPaths`-style key (`a.b[].c`, `[]` for repeatable elements) at which an element
 * with the given local name occurs in the invoice or credit note schema, in schema order.
 *
 * @param name - The element's local name, e.g. `Country`.
 * @returns The keys, invoice first, without duplicates.
 */
function schemaKeys(name: string): string[] {
  const keys: string[] = [];
  const visit = (node: SchemaNode, key: string): void => {
    for (const child of node.children ?? []) {
      const childKey = `${key === '' ? '' : `${key}.`}${child.prop}${child.max > 1 ? '[]' : ''}`;
      if (child.name === name) {
        keys.push(childKey);
      }
      visit(child, childKey);
    }
  };
  visit(invoiceSchema, '');
  visit(creditNoteSchema, '');
  return [...new Set(keys)];
}

describe('hand-listed element locations', () => {
  it('BR-CL-14 lists every cac:Country of the schema', () => {
    expect(schemaKeys('Country')).toEqual([...COUNTRIES]);
  });

  it('BR-CO-09 lists every cac:PartyTaxScheme of the schema', () => {
    expect(schemaKeys('PartyTaxScheme')).toEqual([...PARTY_TAX_SCHEMES]);
  });
});
