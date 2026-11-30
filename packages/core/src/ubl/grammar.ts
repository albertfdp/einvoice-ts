/**
 * The UBL 2.1 grammar `readUbl()` walks, decoded from the compact form `grammar.generated.ts`
 * holds: for each type, its child elements in schema order, how the view reads each, and whether
 * it repeats.
 */
import type { UblTypeName } from './grammar.generated';

import { UBL_ATTRIBUTES, UBL_GRAMMAR } from './grammar.generated';
import { propertyName } from './property-name';

export type { UblTypeName } from './grammar.generated';

/** One child element of a UBL 2.1 type, as the reader needs it. */
export type UblChild = (
  | {
      /** A `cac:` element. */
      readonly kind: 'aggregate';
      /** Its type. */
      readonly type: UblTypeName;
    }
  | {
      /** A `cbc:` element read as its text. */
      readonly kind: 'text';
    }
  | {
      /** The attributes UBL 2.1 gives its term, as `[name, property]`, in schema order. */
      readonly attributes: readonly (readonly [name: string, prop: string])[];
      /** A `cbc:` element read as `{ value, ...attributes }`. */
      readonly kind: 'valued';
    }
) & {
  /** Its qualified name, as a `DroppedElement` spells it: `cac:TaxTotal`. */
  readonly name: string;
  /** Its property: `propertyName()` of its local name, which is also its property in the model. */
  readonly prop: string;
  /** Whether UBL 2.1 lets it repeat, which makes it a list in the view. */
  readonly repeats: boolean;
};

const decoded = new Map<UblTypeName, readonly UblChild[]>();

/**
 * The child elements of a UBL 2.1 type, in schema order. Decoded on first use and kept: the
 * grammar is constant, so decoding it again would give the same list.
 *
 * @param type - The type.
 * @returns Its children.
 * @example
 * ```ts
 * childrenOf('PaymentMeans')[2]; // { kind: 'text', name: 'cbc:PaymentDueDate', prop: 'paymentDueDate', repeats: false }
 * ```
 */
export function childrenOf(type: UblTypeName): readonly UblChild[] {
  let children = decoded.get(type);
  if (children === undefined) {
    children = UBL_GRAMMAR[type].split(' ').map(decode);
    decoded.set(type, children);
  }
  return children;
}

/**
 * Decodes one token of the grammar, in the encoding `UBL_GRAMMAR` documents.
 *
 * @param token - `+PayeeFinancialAccount=FinancialAccount`, `#PaymentID*`, `PaymentDueDate`.
 * @returns The child.
 */
function decode(token: string): UblChild {
  const repeats = token.endsWith('*');
  const [head = '', type] = (repeats ? token.slice(0, -1) : token).split('=');
  const marker = head.charAt(0);
  const local = /[A-Z]/.test(marker) ? head : head.slice(1);
  const prop = propertyName(local);
  if (marker === '+') {
    // The generator writes only type names of the grammar after `=`, and a bare `+Name` only
    // where the element's type has its name.
    return {
      kind: 'aggregate',
      name: `cac:${local}`,
      prop,
      repeats,
      type: (type ?? local) as UblTypeName,
    };
  }
  const attributes = UBL_ATTRIBUTES[marker];
  return attributes === undefined
    ? { kind: 'text', name: `cbc:${local}`, prop, repeats }
    : {
        attributes: attributes.map((name) => [name, propertyName(name)] as const),
        kind: 'valued',
        name: `cbc:${local}`,
        prop,
        repeats,
      };
}
