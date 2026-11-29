/**
 * The first half of the builder: everything the specification lets a caller leave out that is
 * not arithmetic.
 *
 * `applyDefaults` walks the runtime schema instead of the model types, so the rules below hold
 * for every element of the syntax at once:
 *
 * - a mandatory element the caller omitted takes the `default` or `fixed` value the schema
 *   carries (`cbc:CustomizationID`, `cbc:ProfileID`, `cac:TaxScheme/cbc:ID` = `VAT`, a line's
 *   `cbc:DocumentTypeCode` = `130`, a price allowance's `cbc:ChargeIndicator` = `false`), and a
 *   mandatory aggregate whose mandatory children all have defaults is created from them;
 * - an optional element is never invented, even when the schema knows a default for it;
 * - a leaf written as a bare value where the syntax has attributes becomes an object, so
 *   `id: 'X'` becomes `{ value: 'X' }`;
 * - every amount is stamped with a `currencyId`: the document currency, except in a later
 *   `cac:TaxTotal`, which states the VAT total in the tax currency (BT-111);
 * - numbers become decimal strings through {@link Decimal}, keeping the precision the caller
 *   wrote (`0.1` stays `0.1`, never `0.1000000000000000055`); amounts are rounded to two
 *   decimals only where the builder computes them, never where the caller states them.
 *
 * Properties the schema does not know are dropped, and the input is never mutated: the result
 * is a fresh document.
 */
import type {
  AllowanceCharge,
  Amount,
  CreditNote,
  CreditNoteInput,
  CreditNoteLine,
  DocumentInput,
  DocumentKind,
  Invoice,
  InvoiceInput,
  InvoiceLine,
  LegalMonetaryTotal,
  LineAllowanceCharge,
  TaxSubtotal,
} from '../model';
import type { SchemaNode } from '../schema';

import { Decimal } from '../decimal';
import { schemaFor } from '../schema';

/**
 * A document-level allowance or charge (BG-20/BG-21) whose amount the builder may still have to
 * compute from its multiplier and base amount.
 */
export interface DraftAllowanceCharge extends Omit<AllowanceCharge, 'amount'> {
  /** BT-92/BT-99, absent while the builder has not computed it. */
  amount?: Amount;
}

/** A line allowance or charge (BG-27/BG-28) whose amount the builder may still have to compute. */
export interface DraftLineAllowanceCharge extends Omit<LineAllowanceCharge, 'amount'> {
  /** BT-136/BT-141, absent while the builder has not computed it. */
  amount?: Amount;
}

/** A credit note whose computed elements the builder has not filled in yet. */
export interface DraftCreditNote extends Omit<
  CreditNote,
  'allowanceCharge' | 'creditNoteLine' | 'legalMonetaryTotal' | 'taxTotal'
> {
  /** BG-20/BG-21, with their amounts still open. */
  allowanceCharge?: DraftAllowanceCharge[];
  /** BG-25, with their net amounts still open. */
  creditNoteLine: DraftCreditNoteLine[];
  /** BG-22, absent while the builder has not computed it. */
  legalMonetaryTotal?: DraftMonetaryTotal;
  /** BG-23, absent while the builder has not computed it. */
  taxTotal?: DraftTaxTotal[];
}

/** A credit note line whose net amount the builder may still have to compute. */
export interface DraftCreditNoteLine extends Omit<
  CreditNoteLine,
  'allowanceCharge' | 'lineExtensionAmount'
> {
  /** BG-27/BG-28, with their amounts still open. */
  allowanceCharge?: DraftLineAllowanceCharge[];
  /** BT-131, absent while the builder has not computed it. */
  lineExtensionAmount?: Amount;
}

/** An invoice whose computed elements the builder has not filled in yet. */
export interface DraftInvoice extends Omit<
  Invoice,
  'allowanceCharge' | 'invoiceLine' | 'legalMonetaryTotal' | 'taxTotal'
> {
  /** BG-20/BG-21, with their amounts still open. */
  allowanceCharge?: DraftAllowanceCharge[];
  /** BG-25, with their net amounts still open. */
  invoiceLine: DraftInvoiceLine[];
  /** BG-22, absent while the builder has not computed it. */
  legalMonetaryTotal?: DraftMonetaryTotal;
  /** BG-23, absent while the builder has not computed it. */
  taxTotal?: DraftTaxTotal[];
}

/** An invoice line whose net amount the builder may still have to compute. */
export interface DraftInvoiceLine extends Omit<
  InvoiceLine,
  'allowanceCharge' | 'lineExtensionAmount'
> {
  /** BG-27/BG-28, with their amounts still open. */
  allowanceCharge?: DraftLineAllowanceCharge[];
  /** BT-131, absent while the builder has not computed it. */
  lineExtensionAmount?: Amount;
}

/** A VAT breakdown (BG-23) whose amounts the builder may still have to compute. */
export interface DraftTaxTotal {
  /** BT-110/BT-111, absent while the builder has not computed it. */
  taxAmount?: Amount;
  /** BG-23, absent while the builder has not derived it from the lines. */
  taxSubtotal?: DraftTaxSubtotal[];
}

/** One VAT breakdown line whose amounts the builder may still have to compute. */
export interface DraftTaxSubtotal extends Omit<TaxSubtotal, 'taxableAmount' | 'taxAmount'> {
  /** BT-116, absent while the builder has not computed it. */
  taxableAmount?: Amount;
  /** BT-117, absent while the builder has not computed it. */
  taxAmount?: Amount;
}

/** A document of either kind, between {@link applyDefaults} and the totals. */
export type DraftDocument = DraftCreditNote | DraftInvoice;

/** Document totals (BG-22) of which the builder computes whatever the caller left out. */
export type DraftMonetaryTotal = Partial<LegalMonetaryTotal>;

/** Name of the XML attribute that states the currency of an amount. */
const CURRENCY_ATTRIBUTE = 'currencyID';

/** Model property of the document root, as the generated schema names it. */
const ROOT_PROP = 'document';

/** Property of the root that holds the VAT totals, every later one of which is in the tax currency. */
const TAX_TOTAL_PROP = 'taxTotal';

/** Element name of the tax scheme aggregate, whose only child is its identifier. */
const TAX_SCHEME_NAME = 'TaxScheme';

/** The only tax scheme Peppol BIS Billing 3.0 knows (BT-31, BT-63, BT-118, BT-167). */
const VAT = 'VAT';

/** The currencies a document states amounts in. */
interface Currencies {
  /** BT-5, the currency of every amount but the VAT total of BT-111. */
  readonly document: string;
  /** BT-6, the currency the VAT total is also stated in; the document currency when absent. */
  readonly tax: string;
}

/**
 * Turns a builder input into a document with every default, fixed value and currency applied.
 *
 * The result is a *draft*: canonical in shape, but still missing the amounts the builder
 * computes from the lines (see `totals.ts`). Nothing the caller supplied is overwritten.
 *
 * @param input - The invoice or credit note to build.
 * @param kind - Which document to build; decides the schema and the `kind` discriminant.
 * @returns A fresh draft document.
 * @throws {InvalidDecimalError} When a number the caller wrote is not finite.
 * @example
 * ```ts
 * applyDefaults({ ...input, documentCurrencyCode: 'EUR' }, 'Invoice').customizationId;
 * // 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0'
 * ```
 */
export function applyDefaults(input: InvoiceInput, kind: 'Invoice'): DraftInvoice;
export function applyDefaults(input: CreditNoteInput, kind: 'CreditNote'): DraftCreditNote;
export function applyDefaults(input: DocumentInput, kind: DocumentKind): DraftDocument {
  /** BT-5 and BT-6: what every amount of the document is stated in. */
  const currencies: Currencies = {
    document: input.documentCurrencyCode,
    tax: input.taxCurrencyCode ?? input.documentCurrencyCode,
  };
  /** The document as the syntax describes it, which knows nothing of the model's `kind`. */
  const document = nodeValue(schemaFor(kind), input, currencies, currencies.document);
  // The schema describes the syntax, which has no room for the discriminant of the model.
  return { kind, ...(document as object) } as DraftDocument;
}

/**
 * The value of one element of the document, with everything below it.
 *
 * @param node - Schema node of the element.
 * @param raw - What the caller wrote for it.
 * @param currencies - The document and tax currencies.
 * @param currency - The currency the amounts below this element are stated in.
 * @returns The canonical value: a string, an object with attributes, or an aggregate.
 */
function nodeValue(
  node: SchemaNode,
  raw: unknown,
  currencies: Currencies,
  currency: string,
): unknown {
  const { children } = node;
  if (children === undefined) {
    return textValue(node, raw, currency);
  }
  const source = raw as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const child of children) {
    const given = source[child.prop];
    if (given === undefined) {
      const omitted = omittedValue(child, node);
      if (omitted !== undefined) {
        result[child.prop] = omitted;
      }
    } else if (Array.isArray(given)) {
      const stated = node.prop === ROOT_PROP && child.prop === TAX_TOTAL_PROP;
      result[child.prop] = (given as unknown[]).map((item, index) =>
        nodeValue(child, item, currencies, stated && index > 0 ? currencies.tax : currency),
      );
    } else {
      result[child.prop] = nodeValue(child, given, currencies, currency);
    }
  }
  return result;
}

/**
 * The value of a text element: the text itself when the syntax gives it no attributes, an object
 * of the value and its attributes when it does.
 *
 * @param node - Schema node of the element.
 * @param raw - What the caller wrote: a string, a number or an object.
 * @param currency - The currency an amount without one is stated in.
 * @returns The canonical value.
 */
function textValue(node: SchemaNode, raw: unknown, currency: string): unknown {
  const { attrs } = node;
  if (attrs === undefined) {
    return decimalText(raw);
  }
  const source =
    typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : { value: raw };
  const result: Record<string, unknown> = { value: decimalText(source['value']) };
  for (const attr of attrs) {
    const given = source[attr.prop];
    if (given !== undefined) {
      result[attr.prop] = given;
    } else if (attr.name === CURRENCY_ATTRIBUTE) {
      result[attr.prop] = currency;
    }
  }
  return result;
}

/**
 * The text of a value the caller wrote, with numbers spelled as decimals.
 *
 * @param raw - A string or a number.
 * @returns The text; a number keeps the precision of its shortest representation and never the
 * exponent JavaScript prints for very large or very small values.
 * @throws {InvalidDecimalError} When the number is not finite.
 */
function decimalText(raw: unknown): string {
  // Everything else the model types allow here is already a string.
  return typeof raw === 'number' ? Decimal.from(raw).toString() : (raw as string);
}

/**
 * What an element the caller left out is worth: its default or fixed value, or, for an aggregate
 * every mandatory part of which has one, the aggregate built from those.
 *
 * @param node - Schema node of the absent element.
 * @param parent - Schema node of the aggregate the element belongs to.
 * @returns The value, or `undefined` when the element is optional or nothing can be derived.
 */
function omittedValue(
  node: SchemaNode,
  parent: SchemaNode,
): Record<string, unknown> | string | undefined {
  if (node.min === 0) {
    return undefined;
  }
  const { children } = node;
  if (children === undefined) {
    // A tax scheme has one child, its identifier, and Peppol knows no scheme but VAT. The
    // structure files state that as a default everywhere except under the seller's party.
    return parent.name === TAX_SCHEME_NAME ? VAT : (node.fixed ?? node.default);
  }
  const result: Record<string, unknown> = {};
  for (const child of children) {
    const value = omittedValue(child, node);
    if (value !== undefined) {
      result[child.prop] = value;
    } else if (child.min > 0) {
      return undefined;
    }
  }
  return result;
}
