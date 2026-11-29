/**
 * Selector helpers shared by the document view and the rules: the two readings of
 * `cbc:ChargeIndicator` the Schematron files use, the two ways they compare a tax scheme with
 * `VAT`, XPath's `normalize-space()`, and the resolution of a `DocumentPaths` key against a
 * document.
 *
 * They exist because the pinned `.sch` files are not consistent with themselves: the CEN file
 * writes `cbc:ChargeIndicator = false()` (an `xs:boolean` cast, so `0` and `1` count) where the
 * Peppol file writes `normalize-space(cbc:ChargeIndicator) = 'false'` (a string compare, so they
 * do not), and `cac:TaxScheme/cbc:ID = 'VAT'` sits next to
 * `cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT'`. A rule names the reading it needs.
 */
import type { Hit } from './rule';

import { LexicalError } from './issue';
import { isLexical } from './lexical';

/**
 * Which file's reading of `cbc:ChargeIndicator` to apply: `cen` casts it to `xs:boolean`
 * (`true`/`1` and `false`/`0`), `peppol` compares the whitespace-normalized text with the literal
 * `true`/`false`.
 *
 * @example
 * ```ts
 * import type { ChargeIndicatorSemantics } from '@einvoice-ts/validator';
 *
 * const semantics: ChargeIndicatorSemantics = 'cen';
 * ```
 */
export type ChargeIndicatorSemantics = 'cen' | 'peppol';

/**
 * What a `cac:AllowanceCharge` is, once its `cbc:ChargeIndicator` has been read.
 *
 * @example
 * ```ts
 * import type { AllowanceOrCharge } from '@einvoice-ts/validator';
 *
 * const kind: AllowanceOrCharge = 'allowance';
 * ```
 */
export type AllowanceOrCharge = 'allowance' | 'charge';

/** The characters XPath's `normalize-space()` treats as whitespace. */
const XML_WHITESPACE = /[\t\n\r ]+/g;

/**
 * XPath's `normalize-space()`: collapses runs of XML whitespace to one space and strips it from
 * both ends. Only space, tab, CR and LF count, as in XPath; other Unicode whitespace is content.
 *
 * @param value - The text; `undefined` (an absent element) normalizes to the empty string.
 * @returns The normalized text.
 * @example
 * ```ts
 * import { normalizeSpace } from '@einvoice-ts/validator';
 *
 * normalizeSpace('  EUR \n'); // 'EUR'
 * normalizeSpace(undefined); // ''
 * ```
 */
export function normalizeSpace(value: string | undefined): string {
  if (value === undefined) {
    return '';
  }
  const collapsed = value.replace(XML_WHITESPACE, ' ');
  const start = collapsed.startsWith(' ') ? 1 : 0;
  const end = collapsed.endsWith(' ') ? collapsed.length - 1 : collapsed.length;
  return start >= end ? '' : collapsed.slice(start, end);
}

/**
 * Reads a `cbc:ChargeIndicator` the way one of the two Schematron files does.
 *
 * Under `cen` semantics the text is cast to `xs:boolean`, so `true` and `1` are charges and
 * `false` and `0` are allowances; under `peppol` semantics only the literals `true` and `false`
 * (after `normalize-space()`) are recognised. Anything else, including an absent indicator, is
 * neither.
 *
 * @param raw - The indicator's text, exactly as it appears in the document.
 * @param semantics - Which file's reading to apply.
 * @returns `allowance`, `charge`, or `undefined` when the text is neither.
 * @example
 * ```ts
 * import { chargeIndicatorKind } from '@einvoice-ts/validator';
 *
 * chargeIndicatorKind('1', 'cen'); // 'charge'
 * chargeIndicatorKind('1', 'peppol'); // undefined
 * ```
 */
export function chargeIndicatorKind(
  raw: string | undefined,
  semantics: ChargeIndicatorSemantics,
): AllowanceOrCharge | undefined {
  const text = normalizeSpace(raw);
  if (text === 'true' || (semantics === 'cen' && text === '1')) {
    return 'charge';
  }
  if (text === 'false' || (semantics === 'cen' && text === '0')) {
    return 'allowance';
  }
  return undefined;
}

/**
 * Reads a `cbc:ChargeIndicator` as a selection does: like {@link chargeIndicatorKind}, but an
 * indicator whose text is not an `xs:boolean` at all (`TRUE`, `yes`, empty) throws a
 * `LexicalError` instead of reading as neither. The document view's allowance and charge
 * selectors use this under `{ unreadable: 'throw' }`, so a rule that sums by indicator is
 * skipped by the engine (the lexical pre-pass has reported the indicator) rather than silently
 * summing a smaller set. An absent indicator is still neither, and under `peppol` semantics
 * `1`/`0` are still neither: both are readable, just not `true`/`false`.
 *
 * @param raw - The indicator's text, exactly as it appears in the document.
 * @param semantics - Which file's reading to apply.
 * @returns `allowance`, `charge`, or `undefined` when the text is neither.
 * @throws {LexicalError} When the text is not in the lexical space of `xs:boolean`.
 * @example
 * ```ts
 * import { chargeIndicatorCast } from './selectors';
 *
 * chargeIndicatorCast('1', 'peppol'); // undefined
 * chargeIndicatorCast('TRUE', 'peppol'); // throws LexicalError
 * ```
 */
export function chargeIndicatorCast(
  raw: string | undefined,
  semantics: ChargeIndicatorSemantics,
): AllowanceOrCharge | undefined {
  if (raw !== undefined && !isLexical('xs:boolean', raw)) {
    throw new LexicalError(raw, 'xs:boolean');
  }
  return chargeIndicatorKind(raw, semantics);
}

/**
 * Anything that carries a `cac:TaxScheme`: a tax category or a party tax scheme, in the shape
 * {@link taxSchemeIsVatExact} and {@link taxSchemeIsVatNorm} read.
 *
 * @example
 * ```ts
 * import type { WithTaxScheme } from '@einvoice-ts/validator';
 *
 * const category: WithTaxScheme = { taxScheme: { id: 'VAT' } };
 * ```
 */
export interface WithTaxScheme {
  readonly taxScheme?: undefined | { readonly id?: string | undefined };
}

/**
 * `cac:TaxScheme/cbc:ID = 'VAT'`, the exact comparison: no whitespace or case tolerance.
 *
 * @param category - A tax category or party tax scheme, possibly absent.
 * @returns `true` when the scheme id is exactly `VAT`.
 * @example
 * ```ts
 * import { taxSchemeIsVatExact } from '@einvoice-ts/validator';
 *
 * taxSchemeIsVatExact({ taxScheme: { id: 'vat' } }); // false
 * ```
 */
export function taxSchemeIsVatExact(category: undefined | WithTaxScheme): boolean {
  return category?.taxScheme?.id === 'VAT';
}

/**
 * `cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT'`, the tolerant comparison the VAT
 * category rules use.
 *
 * @param category - A tax category or party tax scheme, possibly absent.
 * @returns `true` when the scheme id is `VAT` after whitespace normalization and upper-casing.
 * @example
 * ```ts
 * import { taxSchemeIsVatNorm } from '@einvoice-ts/validator';
 *
 * taxSchemeIsVatNorm({ taxScheme: { id: ' vat ' } }); // true
 * ```
 */
export function taxSchemeIsVatNorm(category: undefined | WithTaxScheme): boolean {
  return normalizeSpace(category?.taxScheme?.id).toUpperCase() === 'VAT';
}

/**
 * Whether a value is a non-null object, i.e. something a model path can descend into.
 *
 * @param value - Any value.
 * @returns `true` for objects and arrays.
 */
function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

/**
 * Resolves a `DocumentPaths` key (`'taxTotal[].taxSubtotal[]'`, `'document'`, ...) against a
 * document into the aggregate nodes found there, each with its model path and parent.
 *
 * Repeated segments (`[]`) fan out over every array element; a segment that is absent, or whose
 * value is not an object, yields nothing. An array met where the key expects a single node is
 * fanned out as well, so a leniently mapped document still selects.
 *
 * @param root - The document.
 * @param key - The dotted key; `document` selects the root itself.
 * @returns The hits, in document order.
 * @example
 * ```ts
 * import { selectPath } from '@einvoice-ts/validator';
 *
 * selectPath(invoice, 'invoiceLine[].item').map((hit) => hit.path);
 * // [['invoiceLine', 0, 'item'], ['invoiceLine', 1, 'item']]
 * ```
 */
export function selectPath(root: object, key: string): Hit<object>[] {
  let hits: Hit<object>[] = [{ node: root, path: [] }];
  if (key === 'document') {
    return hits;
  }
  for (const segment of key.split('.')) {
    const prop = segment.endsWith('[]') ? segment.slice(0, -2) : segment;
    const next: Hit<object>[] = [];
    for (const hit of hits) {
      const value = (hit.node as Record<string, unknown>)[prop];
      if (Array.isArray(value)) {
        value.forEach((item: unknown, index) => {
          if (isObject(item)) {
            next.push({ node: item, parent: hit.node, path: [...hit.path, prop, index] });
          }
        });
      } else if (isObject(value)) {
        next.push({ node: value, parent: hit.node, path: [...hit.path, prop] });
      }
    }
    hits = next;
  }
  return hits;
}
