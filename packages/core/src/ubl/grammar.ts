/**
 * The UBL 2.1 grammar, generated from the pinned OASIS UBL 2.1 schemas and decoded from the
 * compact form `grammar.generated.ts` holds: for each type an invoice or a credit note reaches,
 * its child elements in schema order and how often each occurs, and for a leaf the XSD type of its
 * value and the attributes it may carry. `readUbl()` walks it, and so does the UBL 2.1 structure
 * step of `@einvoice-ts/parser/oioubl`, which checks a document against it.
 */
import type { UblTermMarker, UblTypeName } from './grammar.generated';

import { UBL_GRAMMAR, UBL_NAMESPACES, UBL_TERMS, UBL_WILDCARDS } from './grammar.generated';
import { propertyName } from './property-name';

export type { UblTypeName } from './grammar.generated';

/**
 * A namespace prefix of the grammar: `cac`, `cbc` or `ext`.
 *
 * @example
 * ```ts
 * const prefix: UblPrefix = 'cbc';
 * ```
 */
export type UblPrefix = keyof typeof UBL_NAMESPACES;

/**
 * An attribute UBL 2.1 gives a term.
 *
 * @example
 * ```ts
 * const currency: UblTermAttribute = { name: 'currencyID', prop: 'currencyId', required: true, type: 'string' };
 * ```
 */
export interface UblTermAttribute {
  /** Its name: `currencyID`. */
  readonly name: string;
  /** Its property in the view: `currencyId`. */
  readonly prop: string;
  /** Whether the element must carry it. */
  readonly required: boolean;
  /**
   * Its XSD type where that has a lexical space of its own, `language` or `anyURI`; `string` for
   * `xs:string` and `xs:normalizedString`, which take any text.
   */
  readonly type: string;
}

/**
 * The term of a leaf: what its value is and which attributes it may carry.
 *
 * @example
 * ```ts
 * const date: UblTerm = { attributes: [], name: 'Date', value: 'date' };
 * ```
 */
export interface UblTerm {
  /** Its attributes, in schema order. */
  readonly attributes: readonly UblTermAttribute[];
  /** Its name: `Amount`, `Text`, `Date`. */
  readonly name: string;
  /** The XSD type of its value: `decimal`, `date`, `normalizedString`. */
  readonly value: string;
}

/**
 * One child element of a UBL 2.1 type, a particle of its `xsd:sequence`, as the reader and the
 * structure step need it.
 *
 * @example
 * ```ts
 * const [first]: readonly UblParticle[] = childrenOf('Invoice'); // ext:UBLExtensions, 0..1
 * ```
 */
export type UblParticle = (
  | {
      /** A leaf the view reads as its text. */
      readonly kind: 'text';
      /** Its term. */
      readonly term: UblTerm;
    }
  | {
      /** An aggregate: a `cac:` element, or an `ext:` one with element content. */
      readonly kind: 'aggregate';
      /** Its type. */
      readonly type: UblTypeName;
      /**
       * The namespaces of the one element its type holds instead of children: `##other` for
       * `ext:ExtensionContent`; absent for a type with children.
       */
      readonly wildcard?: string;
    }
  | {
      /** The attributes UBL 2.1 gives its term, as `[name, property]`, in schema order. */
      readonly attributes: readonly (readonly [name: string, prop: string])[];
      /** A leaf the view reads as `{ value, ...attributes }`. */
      readonly kind: 'valued';
      /** Its term. */
      readonly term: UblTerm;
    }
) & {
  /** Its local name: `TaxTotal`. */
  readonly local: string;
  /** Whether it must occur: `minOccurs` is 1. */
  readonly min: 0 | 1;
  /** Its qualified name, as a `DroppedElement` spells it: `cac:TaxTotal`. */
  readonly name: string;
  /** Its namespace URI, the target namespace of the schema that declares it. */
  readonly namespace: string;
  /** Its namespace prefix. */
  readonly prefix: UblPrefix;
  /** Its property: `propertyName()` of its local name, which is also its property in the model. */
  readonly prop: string;
  /** Whether UBL 2.1 lets it repeat, which makes it a list in the view. */
  readonly repeats: boolean;
};

/** The children of each type decoded so far. */
const decoded = new Map<UblTypeName, readonly UblParticle[]>();

/** The terms decoded so far, by marker. */
const terms = new Map<UblTermMarker, UblTerm>();

/**
 * The child elements of a UBL 2.1 type, in schema order: the UBL 2.1 grammar, which `readUbl()`
 * and the UBL 2.1 structure step of `@einvoice-ts/parser/oioubl` walk. It is exported because the
 * parser calls it and the packages import each other only through their `exports`; the shape of
 * what it returns serves those two readers and is not otherwise part of the API. Decoded on first
 * use and kept: the grammar is constant, so decoding it again would give the same list.
 *
 * @param type - The type.
 * @returns Its children; none for a type that holds one element of another namespace instead
 *   (`ExtensionContent`, whose particle names the namespaces in `wildcard`).
 * @example
 * ```ts
 * import { childrenOf } from '@einvoice-ts/core/ubl';
 *
 * childrenOf('PaymentMeans')[2]; // { kind: 'text', name: 'cbc:PaymentDueDate', prop: 'paymentDueDate', repeats: false, ... }
 * ```
 */
export function childrenOf(type: UblTypeName): readonly UblParticle[] {
  let children = decoded.get(type);
  if (children === undefined) {
    const grammar = UBL_GRAMMAR[type];
    children = grammar === '' ? [] : grammar.split(' ').map(decode);
    decoded.set(type, children);
  }
  return children;
}

/**
 * The term a marker stands for, decoded on first use.
 *
 * @param marker - The marker of a leaf token.
 * @returns The term.
 */
function termOf(marker: UblTermMarker): UblTerm {
  let term = terms.get(marker);
  if (term === undefined) {
    const { attributes, term: name, value } = UBL_TERMS[marker];
    term = {
      attributes: attributes.map((token) => {
        const required = token.endsWith('!');
        const [attribute = '', type = 'string'] = (required ? token.slice(0, -1) : token).split(
          ':',
        );
        return { name: attribute, prop: propertyName(attribute), required, type };
      }),
      name,
      value,
    };
    terms.set(marker, term);
  }
  return term;
}

/**
 * Decodes one token of the grammar, in the encoding `UBL_GRAMMAR` documents.
 *
 * @param token - `+PayeeFinancialAccount=FinancialAccount`, `#PaymentID*`, `%IssueDate!`,
 *   `~+UBLExtensions`, `PaymentNote`.
 * @returns The child.
 */
function decode(token: string): UblParticle {
  const extension = token.startsWith('~');
  const body = extension ? token.slice(1) : token;
  const suffix = body.slice(-1);
  const occurs = '*!+'.includes(suffix) ? suffix : '';
  const [head = '', type] = body.slice(0, body.length - occurs.length).split('=');
  // The generator writes a marker only for a term it writes in UBL_TERMS, and `+`.
  const marker = (/[A-Za-z]/.test(head.charAt(0)) ? '' : head.charAt(0)) as '+' | UblTermMarker;
  const local = head.slice(marker.length);
  let prefix: UblPrefix = marker === '+' ? 'cac' : 'cbc';
  prefix = extension ? 'ext' : prefix;
  const shared = {
    local,
    min: occurs === '!' || occurs === '+' ? 1 : 0,
    name: `${prefix}:${local}`,
    namespace: UBL_NAMESPACES[prefix],
    prefix,
    prop: propertyName(local),
    repeats: occurs === '*' || occurs === '+',
  } as const;
  if (marker === '+') {
    // The generator writes only type names of the grammar after `=`, and a bare `+Name` only
    // where the element's type has its name.
    const of = (type ?? local) as UblTypeName;
    const wildcard = UBL_WILDCARDS[of];
    return {
      ...shared,
      kind: 'aggregate',
      type: of,
      ...(wildcard === undefined ? {} : { wildcard }),
    };
  }
  const term = termOf(marker);
  return UBL_TERMS[marker].valued
    ? {
        ...shared,
        attributes: term.attributes.map(({ name, prop }) => [name, prop] as const),
        kind: 'valued',
        term,
      }
    : { ...shared, kind: 'text', term };
}
