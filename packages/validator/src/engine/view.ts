/**
 * The document view: one object over an invoice or a credit note that answers the questions the
 * rules ask, with the two documents' differences (line element name, quantity element, due date)
 * folded away and every selector computed once per document.
 *
 * Selectors are named after the XPath they stand for, and where the Schematron files disagree
 * with themselves (boolean vs literal `cbc:ChargeIndicator`, exact vs normalized `VAT`) the
 * caller says which reading it wants.
 */
import type {
  DocumentKind,
  DroppedRoot,
  ModelPath,
  UncheckedAllowanceCharge,
  UncheckedAmount,
  UncheckedCreditNoteLine,
  UncheckedCustomerParty,
  UncheckedDeliveryParty,
  UncheckedDocument,
  UncheckedInvoiceLine,
  UncheckedLineAllowanceCharge,
  UncheckedPayeeParty,
  UncheckedPriceAllowanceCharge,
  UncheckedQuantity,
  UncheckedSupplierParty,
  UncheckedTaxRepresentativeParty,
  UncheckedTaxSubtotal,
  UncheckedTaxTotal,
} from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { toXPath, walk } from '@einvoice-ts/core/schema';

import type { Hit } from './rule';
import type { AllowanceOrCharge, ChargeIndicatorSemantics } from './selectors';

import { isLexical } from './lexical';
import { droppedXPath, matchPattern } from './match';
import {
  chargeIndicatorCast,
  chargeIndicatorKind,
  normalizeSpace,
  selectPath,
  taxSchemeIsVatExact,
  taxSchemeIsVatNorm,
} from './selectors';

/**
 * An invoice line or a credit note line; the view hides which.
 *
 * @example
 * ```ts
 * import type { UncheckedLine } from '@einvoice-ts/validator';
 *
 * const ids = (lines: readonly UncheckedLine[]) => lines.map((line) => line.id);
 * ```
 */
export type UncheckedLine = UncheckedCreditNoteLine | UncheckedInvoiceLine;

/**
 * How to match a tax category's scheme when indexing by VAT category: any scheme, exactly `VAT`
 * (`cbc:ID = 'VAT'`) or `VAT` after `normalize-space(upper-case())`.
 *
 * @example
 * ```ts
 * import type { VatSchemeMatch } from '@einvoice-ts/validator';
 *
 * const match: VatSchemeMatch = 'vatNorm';
 * ```
 */
export type VatSchemeMatch = 'any' | 'vatExact' | 'vatNorm';

/**
 * What an allowance or charge selector of the document view does with a `cbc:ChargeIndicator`
 * that is not an `xs:boolean` (`TRUE`, `yes`, empty), which the lexical pre-pass reports.
 *
 * - `exclude` (the default) leaves that one allowance or charge out of the selection, as it is
 *   neither. A rule whose context is the allowance or charge itself (`BR-31`..`44`,
 *   `BR-CO-21`..`24`, ...) is thereby skipped for that node only, and still judges every other
 *   allowance and charge.
 * - `throw` casts every indicator the selection reads and throws a `LexicalError` for the first
 *   one that is not an `xs:boolean`. A rule that sums the selection (`BR-CO-11`/`12`,
 *   `PEPPOL-EN16931-R120`) must use it, since a silently smaller sum would fail against the
 *   document's totals; the engine then skips the test for that context node.
 *
 * @example
 * ```ts
 * import type { AllowanceChargeSelection } from '@einvoice-ts/validator';
 *
 * const forSums: AllowanceChargeSelection = { unreadable: 'throw' };
 * ```
 */
export interface AllowanceChargeSelection {
  /** `exclude` (default) or `throw`; see {@link AllowanceChargeSelection}. */
  readonly unreadable?: 'exclude' | 'throw';
}

/**
 * Everything in a document that carries a given VAT category code: the VAT breakdown
 * subtotals, the lines (through their item's classified tax category) and the document level
 * allowances and charges (CEN boolean reading of `cbc:ChargeIndicator`).
 *
 * @example
 * ```ts
 * import type { VatCategoryIndex } from '@einvoice-ts/validator';
 *
 * const standardRated = (index: VatCategoryIndex) => index.subtotals.length > 0;
 * ```
 */
export interface VatCategoryIndex {
  /** Document level allowances whose tax category has the code. */
  readonly docAllowances: readonly Hit<UncheckedAllowanceCharge>[];
  /** Document level charges whose tax category has the code. */
  readonly docCharges: readonly Hit<UncheckedAllowanceCharge>[];
  /** Lines whose classified tax category has the code. */
  readonly lines: readonly Hit<UncheckedLine>[];
  /** VAT breakdown subtotals whose tax category has the code. */
  readonly subtotals: readonly Hit<UncheckedTaxSubtotal>[];
  /**
   * The texts of the `cbc:ChargeIndicator`s of document level allowances or charges whose tax
   * category has the code but which are in neither list because the text is not an
   * `xs:boolean`. The index excludes them, like the view's default
   * {@link AllowanceChargeSelection}, so rules that count categories or test one allowance or
   * charge still run; a rule that sums the lists (the `BR-*-08` VAT sums) throws a
   * `LexicalError` for the first of these instead, and the engine skips that test.
   */
  readonly unreadable: readonly string[];
}

/**
 * One amount element of the document, found by walking the schema.
 *
 * @example
 * ```ts
 * import type { AmountLeaf } from '@einvoice-ts/validator';
 *
 * const currencies = (amounts: readonly AmountLeaf[]) => amounts.map((a) => a.value.currencyId);
 * ```
 */
export interface AmountLeaf {
  /** Local element name, e.g. `PayableAmount`. */
  readonly name: string;
  /** The schema node of the element. */
  readonly node: SchemaNode;
  /** Model path of the element. */
  readonly path: ModelPath;
  /** The amount as it is in the model. */
  readonly value: UncheckedAmount;
}

/**
 * One attribute present in the document, found by walking the schema.
 *
 * @example
 * ```ts
 * import type { AttributeLeaf } from '@einvoice-ts/validator';
 *
 * const schemeIds = (attributes: readonly AttributeLeaf[]) =>
 *   attributes.filter((attribute) => attribute.name === 'schemeID');
 * ```
 */
export interface AttributeLeaf {
  /** Local name of the element carrying the attribute, e.g. `EndpointID`. */
  readonly element: string;
  /** Attribute name as in the XML, e.g. `schemeID`. */
  readonly name: string;
  /** Model path of the attribute (the element's path plus the attribute property). */
  readonly path: ModelPath;
  /** The attribute's value. */
  readonly value: string;
}

/**
 * An element with neither child elements nor text, as `PEPPOL-EN16931-R008` defines it
 * (`//*[not(*) and not(normalize-space())]`).
 *
 * @example
 * ```ts
 * import type { EmptyElement } from '@einvoice-ts/validator';
 *
 * const names = (empty: readonly EmptyElement[]) => empty.map((element) => element.name);
 * ```
 */
export interface EmptyElement {
  /** Local element name. */
  readonly name: string;
  /** Model path of the element. */
  readonly path: ModelPath;
}

/**
 * The parties of a document, each with its model path, present ones only.
 *
 * @example
 * ```ts
 * import type { Parties } from '@einvoice-ts/validator';
 *
 * const sellerName = (parties: Parties) =>
 *   parties.supplier?.node.partyLegalEntity?.registrationName;
 * ```
 */
export interface Parties {
  /** `cac:AccountingCustomerParty/cac:Party`. */
  readonly customer?: Hit<UncheckedCustomerParty>;
  /** `cac:Delivery/cac:DeliveryParty`. */
  readonly delivery?: Hit<UncheckedDeliveryParty>;
  /** `cac:PayeeParty`. */
  readonly payee?: Hit<UncheckedPayeeParty>;
  /** `cac:AccountingSupplierParty/cac:Party`. */
  readonly supplier?: Hit<UncheckedSupplierParty>;
  /** `cac:TaxRepresentativeParty`. */
  readonly taxRepresentative?: Hit<UncheckedTaxRepresentativeParty>;
}

/**
 * A memoized, document-kind-agnostic view of an invoice or credit note, passed to every rule's
 * `context` selector.
 *
 * @example
 * ```ts
 * import type { DocumentView } from '@einvoice-ts/validator';
 *
 * const lineCount = (view: DocumentView) => view.lines().length;
 * ```
 */
export interface DocumentView {
  /**
   * Every amount element present, in schema order: `cbc:Amount`, `cbc:PayableAmount`,
   * `cbc:PriceAmount`, ... The walker skips values that are not objects.
   *
   * @returns The amounts.
   */
  amounts(): readonly AmountLeaf[];
  /**
   * Every attribute present, in schema order.
   *
   * @returns The attributes.
   */
  attributes(): readonly AttributeLeaf[];
  /**
   * Document level allowances (`/cac:AllowanceCharge[cbc:ChargeIndicator = false()]` under
   * `cen`, `[normalize-space(cbc:ChargeIndicator) = 'false']` under `peppol`).
   *
   * An indicator that is not an `xs:boolean` is excluded by default; a rule that sums the
   * selection asks for `{ unreadable: 'throw' }` instead (see {@link AllowanceChargeSelection}).
   *
   * @param semantics - Which reading of `cbc:ChargeIndicator` to apply.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The allowances.
   * @throws {LexicalError} Under `throw`, when a `cbc:ChargeIndicator` is not an `xs:boolean`.
   */
  docAllowances(
    semantics: ChargeIndicatorSemantics,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedAllowanceCharge>[];
  /**
   * Document level charges, the `true` counterpart of {@link docAllowances}.
   *
   * @param semantics - Which reading of `cbc:ChargeIndicator` to apply.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The charges.
   * @throws {LexicalError} Under `throw`, when a `cbc:ChargeIndicator` is not an `xs:boolean`.
   */
  docCharges(
    semantics: ChargeIndicatorSemantics,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedAllowanceCharge>[];
  /**
   * The due date: `cbc:DueDate` of an invoice, the first `cac:PaymentMeans/cbc:PaymentDueDate`
   * of a credit note.
   *
   * @returns The date with its path, or `undefined` when there is none.
   */
  dueDate(): Hit<string> | undefined;
  /**
   * Every element that has neither child elements nor text, the document root included.
   *
   * @returns The empty elements, in schema order.
   */
  emptyElements(): readonly EmptyElement[];
  /** Which document this is. */
  readonly kind: DocumentKind;
  /**
   * Line level allowances of one line, or of every line; see {@link docAllowances} for an
   * indicator that is not an `xs:boolean`. Under `throw`, only the selected lines' indicators
   * are cast.
   *
   * @param semantics - Which reading of `cbc:ChargeIndicator` to apply.
   * @param line - The line; all lines when omitted.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The allowances.
   * @throws {LexicalError} Under `throw`, when a `cbc:ChargeIndicator` is not an `xs:boolean`.
   */
  lineAllowances(
    semantics: ChargeIndicatorSemantics,
    line?: Hit<UncheckedLine>,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedLineAllowanceCharge>[];
  /**
   * Line level charges of one line, or of every line, the `true` counterpart of
   * {@link lineAllowances}.
   *
   * @param semantics - Which reading of `cbc:ChargeIndicator` to apply.
   * @param line - The line; all lines when omitted.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The charges.
   * @throws {LexicalError} Under `throw`, when a `cbc:ChargeIndicator` is not an `xs:boolean`.
   */
  lineCharges(
    semantics: ChargeIndicatorSemantics,
    line?: Hit<UncheckedLine>,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedLineAllowanceCharge>[];
  /**
   * The lines (`cac:InvoiceLine` or `cac:CreditNoteLine`).
   *
   * @returns The lines, in document order.
   */
  lines(): readonly Hit<UncheckedLine>[];
  /**
   * The elements a Schematron context selects, wherever they are: the ones the model holds, in
   * document order, then the ones the parser dropped (`ParseResult.dropped`, passed to
   * `validate()`), in document order.
   *
   * A pattern is the rule's Schematron context without its predicates, which stay in TypeScript
   * as a `.filter()` on the hits:
   *
   * - `cac:TaxTotal/cac:TaxSubtotal` selects an element whose name and the names of its nearest
   *   ancestors are those steps, at any depth;
   * - `/cac:AccountingSupplierParty/cac:Party` starts at the document element, of either kind;
   * - `cbc:IssueDate | cbc:DueDate` selects what each alternative selects.
   *
   * The model's elements are located through the runtime schema, so a pattern reaches every place
   * the schema has the element. A dropped element is selected by its name and the names of its
   * ancestors, held ones included, and is given the model shape of the schema nodes the pattern
   * names (a string, `{ value, ...attributes }` or an object of child properties), so a test
   * written for the model reads it unchanged. An alternative whose elements differ in shape
   * throws on any document; lengthen it until they do not.
   *
   * A held hit has its model path and the aggregate it sits in as `parent`. A dropped hit has the
   * path `[xpath]`, its XPath as the parser spells it, and model steps after it name its children
   * and attributes; its `parent` is the element the model holds it in, or its dropped parent when
   * the pattern names that parent, and is absent otherwise. Memoized per pattern.
   *
   * @param pattern - The Schematron context, without predicates.
   * @returns The hits.
   * @throws {RangeError} When an alternative names no element of either document's syntax, or
   *   the places it names differ in shape (a `cbc:ID` with and without `schemeID`).
   * @example
   * ```ts
   * import type { DocumentView } from '@einvoice-ts/validator';
   *
   * const countryCodes = (view: DocumentView) =>
   *   view.match<string>('cac:Country/cbc:IdentificationCode');
   * ```
   */
  match<N = unknown, P = unknown>(pattern: string): readonly Hit<N, P>[];
  /**
   * The parties present in the document.
   *
   * @returns The parties.
   */
  parties(): Parties;
  /**
   * The price allowances (`cac:Price/cac:AllowanceCharge`) of every line.
   *
   * @returns The price allowances.
   */
  priceAllowances(): readonly Hit<UncheckedPriceAllowanceCharge>[];
  /**
   * The quantity of a line (`cbc:InvoicedQuantity` or `cbc:CreditedQuantity`).
   *
   * @param line - The line.
   * @returns The quantity with its path, or `undefined` when the line has none.
   */
  quantity(line: Hit<UncheckedLine>): Hit<UncheckedQuantity> | undefined;
  /** The document itself. */
  readonly root: UncheckedDocument;
  /**
   * The aggregates at a `DocumentPaths` key, memoized per key.
   *
   * @param key - The dotted key.
   * @returns The hits.
   */
  select(key: string): readonly Hit<object>[];
  /**
   * Every VAT breakdown subtotal (`cac:TaxTotal/cac:TaxSubtotal`).
   *
   * @returns The subtotals, in document order.
   */
  taxSubtotals(): readonly Hit<UncheckedTaxSubtotal>[];
  /**
   * Every `cac:TaxTotal`.
   *
   * @returns The tax totals, in document order.
   */
  taxTotals(): readonly Hit<UncheckedTaxTotal>[];
  /**
   * `cac:TaxTotal[not(cac:TaxSubtotal)]`: the tax totals without a breakdown (the one in the
   * VAT accounting currency).
   *
   * @returns The tax totals.
   */
  taxTotalWithoutSubtotals(): readonly Hit<UncheckedTaxTotal>[];
  /**
   * `cac:TaxTotal[cac:TaxSubtotal]`: the tax totals that carry a breakdown.
   *
   * @returns The tax totals.
   */
  taxTotalWithSubtotals(): readonly Hit<UncheckedTaxTotal>[];
  /**
   * The document type code (`cbc:InvoiceTypeCode` or `cbc:CreditNoteTypeCode`).
   *
   * @returns The code, raw.
   */
  typeCode(): string | undefined;
  /**
   * Everything that carries a VAT category code, indexed once per scheme match: subtotals, lines
   * and document level allowances and charges whose `normalize-space(cbc:ID)` equals the code.
   *
   * @param code - The category code, e.g. `S`.
   * @param scheme - How the tax scheme must match; `any` by default.
   * @returns The index for the code; empty lists when nothing carries it.
   */
  vatCategories(code: string, scheme?: VatSchemeMatch): VatCategoryIndex;
}

/** A tax category as the index sees it, whatever aggregate it belongs to. */
interface CategoryLike {
  readonly id?: string | undefined;
  readonly taxScheme?: undefined | { readonly id?: string | undefined };
}

/** A mutable index entry, frozen before it is handed out. */
interface MutableVatCategoryIndex {
  docAllowances: Hit<UncheckedAllowanceCharge>[];
  docCharges: Hit<UncheckedAllowanceCharge>[];
  lines: Hit<UncheckedLine>[];
  subtotals: Hit<UncheckedTaxSubtotal>[];
  unreadable: string[];
}

const EMPTY_VAT_INDEX: VatCategoryIndex = Object.freeze({
  docAllowances: [],
  docCharges: [],
  lines: [],
  subtotals: [],
  unreadable: [],
});

/**
 * Hits for the items of a repeated element.
 *
 * @param items - The array, possibly absent.
 * @param prop - The model property the array sits under.
 * @param parent - The aggregate holding the array.
 * @param base - Model path of the parent.
 * @returns One hit per item.
 */
function hitsOf<T>(
  items: readonly T[] | undefined,
  prop: string,
  parent: object,
  base: ModelPath = [],
): Hit<T>[] {
  return (items ?? []).map((node, index) => ({ node, parent, path: [...base, prop, index] }));
}

/**
 * Whether a category's scheme satisfies a scheme match.
 *
 * @param category - The category.
 * @param scheme - The match.
 * @returns `true` when it does.
 */
function schemeMatches(category: CategoryLike, scheme: VatSchemeMatch): boolean {
  if (scheme === 'vatExact') {
    return taxSchemeIsVatExact(category);
  }
  return scheme === 'vatNorm' ? taxSchemeIsVatNorm(category) : true;
}

/**
 * Whether the text of a leaf is empty after `normalize-space()`.
 *
 * @param value - The leaf's model value: a string, or an object with `value`.
 * @returns `true` when there is no text.
 */
function leafIsEmpty(value: unknown): boolean {
  if (typeof value === 'string') {
    return normalizeSpace(value) === '';
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const text = (value as { readonly value?: unknown }).value;
  return typeof text === 'string' ? normalizeSpace(text) === '' : text === undefined;
}

/**
 * Whether an aggregate has none of its schema children present.
 *
 * @param node - The schema node.
 * @param value - The aggregate's model value.
 * @returns `true` when no child property is set.
 */
function aggregateIsEmpty(node: SchemaNode, value: object): boolean {
  const record = value as Record<string, unknown>;
  /* v8 ignore next -- @preserve: every complex schema node has `children`; the fallback only satisfies the optional type */
  const children = node.children ?? [];
  return children.every((child) => record[child.prop] === undefined);
}

/**
 * The indicator reader an allowance or charge selection uses.
 *
 * @param selection - The selection options.
 * @returns `chargeIndicatorCast` under `throw`, `chargeIndicatorKind` (which reads an indicator
 *   that is not an `xs:boolean` as neither, and so excludes it) otherwise.
 */
function readerFor(selection: AllowanceChargeSelection | undefined): typeof chargeIndicatorKind {
  return selection?.unreadable === 'throw' ? chargeIndicatorCast : chargeIndicatorKind;
}

/**
 * Where a hit path points: the model path an issue carries, and the XPath.
 *
 * @example
 * ```ts
 * const resolved: ResolvedHitPath = { path: ['dueDate'], xpath: '/ubl:Invoice/cbc:DueDate' };
 * ```
 */
export interface ResolvedHitPath {
  /** The model path: the path itself, or the parent path of the dropped element it points into. */
  readonly path: ModelPath;
  /** The XPath of what the path points at. */
  readonly xpath: string;
}

/** The view implementation; see {@link DocumentView}. */
class View implements DocumentView {
  readonly kind: DocumentKind;
  readonly root: UncheckedDocument;
  readonly #dropped: readonly DroppedRoot[];
  readonly #memo = new Map<string, unknown>();
  #roots: ReadonlyMap<string, DroppedRoot> | undefined;

  /**
   * Creates the view of a document.
   *
   * @param document - The document.
   * @param dropped - What the parser dropped from it.
   */
  constructor(document: UncheckedDocument, dropped: readonly DroppedRoot[]) {
    this.kind = document.kind;
    this.root = document;
    this.#dropped = dropped;
  }

  amounts(): readonly AmountLeaf[] {
    return this.#once('amounts', () => {
      const amounts: AmountLeaf[] = [];
      walk(this.root, this.kind, (node, value, path) => {
        if (node.type === 'Amount' && typeof value === 'object' && value !== null) {
          amounts.push({ name: node.name, node, path, value });
        }
      });
      return amounts;
    });
  }

  attributes(): readonly AttributeLeaf[] {
    return this.#once('attributes', () => {
      const attributes: AttributeLeaf[] = [];
      walk(this.root, this.kind, (node, value, path) => {
        if (node.attrs === undefined || typeof value !== 'object' || value === null) {
          return;
        }
        const record = value as Record<string, unknown>;
        for (const attr of node.attrs) {
          const raw = record[attr.prop];
          if (typeof raw === 'string') {
            attributes.push({
              element: node.name,
              name: attr.name,
              path: [...path, attr.prop],
              value: raw,
            });
          }
        }
      });
      return attributes;
    });
  }

  docAllowances(
    semantics: ChargeIndicatorSemantics,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedAllowanceCharge>[] {
    return this.#docAllowanceCharges(semantics, 'allowance', selection);
  }

  docCharges(
    semantics: ChargeIndicatorSemantics,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedAllowanceCharge>[] {
    return this.#docAllowanceCharges(semantics, 'charge', selection);
  }

  dueDate(): Hit<string> | undefined {
    if (this.root.kind === 'Invoice') {
      const { dueDate } = this.root;
      return dueDate === undefined
        ? undefined
        : { node: dueDate, parent: this.root, path: ['dueDate'] };
    }
    for (const [index, means] of (this.root.paymentMeans ?? []).entries()) {
      if (means.paymentDueDate !== undefined) {
        return {
          node: means.paymentDueDate,
          parent: means,
          path: ['paymentMeans', index, 'paymentDueDate'],
        };
      }
    }
    return undefined;
  }

  emptyElements(): readonly EmptyElement[] {
    return this.#once('empty', () => {
      const empty: EmptyElement[] = [];
      walk(this.root, this.kind, (node, value, path) => {
        const isEmpty =
          node.kind === 'text'
            ? leafIsEmpty(value)
            : typeof value === 'object' && value !== null && aggregateIsEmpty(node, value);
        if (isEmpty) {
          empty.push({ name: node.name, path });
        }
      });
      return empty;
    });
  }

  lineAllowances(
    semantics: ChargeIndicatorSemantics,
    line?: Hit<UncheckedLine>,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedLineAllowanceCharge>[] {
    return this.#lineAllowanceCharges(semantics, 'allowance', line, selection);
  }

  lineCharges(
    semantics: ChargeIndicatorSemantics,
    line?: Hit<UncheckedLine>,
    selection?: AllowanceChargeSelection,
  ): readonly Hit<UncheckedLineAllowanceCharge>[] {
    return this.#lineAllowanceCharges(semantics, 'charge', line, selection);
  }

  lines(): readonly Hit<UncheckedLine>[] {
    return this.#once('lines', () =>
      this.root.kind === 'Invoice'
        ? hitsOf(this.root.invoiceLine, 'invoiceLine', this.root)
        : hitsOf(this.root.creditNoteLine, 'creditNoteLine', this.root),
    );
  }

  match<N = unknown, P = unknown>(pattern: string): readonly Hit<N, P>[] {
    return this.#once(`match:${pattern}`, () =>
      matchPattern(this.root, this.#dropped, pattern),
    ) as readonly Hit<N, P>[];
  }

  parties(): Parties {
    return this.#once('parties', () => {
      const root = this.root;
      const supplier = root.accountingSupplierParty?.party;
      const customer = root.accountingCustomerParty?.party;
      const delivery = root.delivery?.deliveryParty;
      return Object.freeze({
        ...(customer === undefined
          ? {}
          : {
              customer: {
                node: customer,
                parent: root.accountingCustomerParty,
                path: ['accountingCustomerParty', 'party'],
              },
            }),
        ...(delivery === undefined
          ? {}
          : {
              delivery: {
                node: delivery,
                parent: root.delivery,
                path: ['delivery', 'deliveryParty'],
              },
            }),
        ...(root.payeeParty === undefined
          ? {}
          : { payee: { node: root.payeeParty, parent: root, path: ['payeeParty'] } }),
        ...(supplier === undefined
          ? {}
          : {
              supplier: {
                node: supplier,
                parent: root.accountingSupplierParty,
                path: ['accountingSupplierParty', 'party'],
              },
            }),
        ...(root.taxRepresentativeParty === undefined
          ? {}
          : {
              taxRepresentative: {
                node: root.taxRepresentativeParty,
                parent: root,
                path: ['taxRepresentativeParty'],
              },
            }),
      });
    });
  }

  priceAllowances(): readonly Hit<UncheckedPriceAllowanceCharge>[] {
    return this.#once('priceAllowances', () =>
      this.lines().flatMap((line) => {
        const price = line.node.price;
        return price?.allowanceCharge === undefined
          ? []
          : [
              {
                node: price.allowanceCharge,
                parent: price,
                path: [...line.path, 'price', 'allowanceCharge'],
              },
            ];
      }),
    );
  }

  quantity(line: Hit<UncheckedLine>): Hit<UncheckedQuantity> | undefined {
    const prop = this.kind === 'Invoice' ? 'invoicedQuantity' : 'creditedQuantity';
    const quantity =
      this.kind === 'Invoice'
        ? (line.node as UncheckedInvoiceLine).invoicedQuantity
        : (line.node as UncheckedCreditNoteLine).creditedQuantity;
    return quantity === undefined
      ? undefined
      : { node: quantity, parent: line.node, path: [...line.path, prop] };
  }

  /**
   * Where a hit path points; see {@link resolveHitPath}.
   *
   * @param path - A hit path, refined or not.
   * @returns The model path and the XPath.
   * @throws {RangeError} When the path is in neither the model nor a dropped element.
   */
  resolve(path: ModelPath): ResolvedHitPath {
    const [head, ...below] = path;
    if (typeof head !== 'string' || !head.startsWith('/')) {
      return { path, xpath: toXPath(path, this.kind) };
    }
    this.#roots ??= new Map(this.#dropped.map((root) => [root.xpath, root]));
    for (let end = head.length; end > 0; end = head.lastIndexOf('/', end - 1)) {
      const root = this.#roots.get(head.slice(0, end));
      if (root !== undefined) {
        return { path: root.parentPath, xpath: droppedXPath(head, below) };
      }
    }
    throw new RangeError(`${head} is neither an element the parser dropped nor inside one.`);
  }

  select(key: string): readonly Hit<object>[] {
    return this.#once(`select:${key}`, () => selectPath(this.root, key));
  }

  taxSubtotals(): readonly Hit<UncheckedTaxSubtotal>[] {
    return this.#once('taxSubtotals', () =>
      this.taxTotals().flatMap((total) =>
        hitsOf(total.node.taxSubtotal, 'taxSubtotal', total.node, total.path),
      ),
    );
  }

  taxTotals(): readonly Hit<UncheckedTaxTotal>[] {
    return this.#once('taxTotals', () => hitsOf(this.root.taxTotal, 'taxTotal', this.root));
  }

  taxTotalWithoutSubtotals(): readonly Hit<UncheckedTaxTotal>[] {
    return this.#once('taxTotalWithout', () =>
      this.taxTotals().filter((total) => (total.node.taxSubtotal?.length ?? 0) === 0),
    );
  }

  taxTotalWithSubtotals(): readonly Hit<UncheckedTaxTotal>[] {
    return this.#once('taxTotalWith', () =>
      this.taxTotals().filter((total) => (total.node.taxSubtotal?.length ?? 0) > 0),
    );
  }

  typeCode(): string | undefined {
    return this.root.kind === 'Invoice' ? this.root.invoiceTypeCode : this.root.creditNoteTypeCode;
  }

  vatCategories(code: string, scheme: VatSchemeMatch = 'any'): VatCategoryIndex {
    const index = this.#once(`vat:${scheme}`, () => this.#vatIndex(scheme));
    return index.get(code) ?? EMPTY_VAT_INDEX;
  }

  /**
   * Document level allowances or charges under a reading of `cbc:ChargeIndicator`.
   *
   * @param semantics - The reading.
   * @param kind - Which ones.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The hits; the excluding selection is cached, the casting one is not.
   * @throws {LexicalError} Under `throw`, when an indicator is not an `xs:boolean`.
   */
  #docAllowanceCharges(
    semantics: ChargeIndicatorSemantics,
    kind: AllowanceOrCharge,
    selection: AllowanceChargeSelection | undefined,
  ): readonly Hit<UncheckedAllowanceCharge>[] {
    const read = readerFor(selection);
    const select = (): Hit<UncheckedAllowanceCharge>[] =>
      hitsOf(this.root.allowanceCharge, 'allowanceCharge', this.root).filter(
        (hit) => read(hit.node.chargeIndicator, semantics) === kind,
      );
    return read === chargeIndicatorCast ? select() : this.#once(`doc:${semantics}:${kind}`, select);
  }

  /**
   * Line level allowances or charges of some lines under a reading of `cbc:ChargeIndicator`.
   *
   * @param semantics - The reading.
   * @param kind - Which ones.
   * @param line - One line, or every line when omitted.
   * @param selection - What to do with an indicator that is not an `xs:boolean`.
   * @returns The hits; the excluding selection over every line is cached, nothing else is.
   * @throws {LexicalError} Under `throw`, when an indicator of the lines is not an `xs:boolean`.
   */
  #lineAllowanceCharges(
    semantics: ChargeIndicatorSemantics,
    kind: AllowanceOrCharge,
    line: Hit<UncheckedLine> | undefined,
    selection: AllowanceChargeSelection | undefined,
  ): readonly Hit<UncheckedLineAllowanceCharge>[] {
    const read = readerFor(selection);
    const collect = (lines: readonly Hit<UncheckedLine>[]): Hit<UncheckedLineAllowanceCharge>[] =>
      lines.flatMap((hit) =>
        hitsOf(hit.node.allowanceCharge, 'allowanceCharge', hit.node, hit.path).filter(
          (charge) => read(charge.node.chargeIndicator, semantics) === kind,
        ),
      );
    if (line !== undefined) {
      return collect([line]);
    }
    return read === chargeIndicatorCast
      ? collect(this.lines())
      : this.#once(`line:${semantics}:${kind}`, () => collect(this.lines()));
  }

  /**
   * Computes a selector once and caches its result by key.
   *
   * @param key - The cache key.
   * @param compute - The selector.
   * @returns The cached result.
   */
  #once<T>(key: string, compute: () => T): T {
    const cached = this.#memo.get(key);
    if (cached !== undefined) {
      return cached as T;
    }
    const value = compute();
    this.#memo.set(key, value);
    return value;
  }

  /**
   * Builds the VAT category index for a scheme match.
   *
   * @param scheme - The match.
   * @returns The index, keyed by `normalize-space(cbc:ID)`.
   */
  #vatIndex(scheme: VatSchemeMatch): ReadonlyMap<string, VatCategoryIndex> {
    const index = new Map<string, MutableVatCategoryIndex>();
    const entry = (category: CategoryLike | undefined): MutableVatCategoryIndex | undefined => {
      if (category === undefined || !schemeMatches(category, scheme)) {
        return undefined;
      }
      const code = normalizeSpace(category.id);
      let slot = index.get(code);
      if (slot === undefined) {
        slot = { docAllowances: [], docCharges: [], lines: [], subtotals: [], unreadable: [] };
        index.set(code, slot);
      }
      return slot;
    };
    for (const hit of this.taxSubtotals()) {
      entry(hit.node.taxCategory)?.subtotals.push(hit);
    }
    for (const hit of this.lines()) {
      entry(hit.node.item?.classifiedTaxCategory)?.lines.push(hit);
    }
    // The CEN boolean reading, excluding like the default selection: an indicator that is not an
    // xs:boolean is recorded for the consumers that sum the lists to throw on, so that the index
    // itself is always available to the rules that count categories or test one node.
    for (const hit of hitsOf(this.root.allowanceCharge, 'allowanceCharge', this.root)) {
      const slot = entry(hit.node.taxCategory);
      const raw = hit.node.chargeIndicator;
      const kind = chargeIndicatorKind(raw, 'cen');
      if (kind === 'allowance') {
        slot?.docAllowances.push(hit);
      } else if (kind === 'charge') {
        slot?.docCharges.push(hit);
      } else if (raw !== undefined && !isLexical('xs:boolean', raw)) {
        slot?.unreadable.push(raw);
      }
    }
    return new Map([...index].map(([code, slot]) => [code, Object.freeze(slot)]));
  }
}

/**
 * Creates the memoized view of a document.
 *
 * @param document - An invoice or credit note of any family (canonical or unchecked).
 * @param options - What the caller knows beyond the document.
 * @param options.dropped - The elements `@einvoice-ts/parser` dropped from it
 *   (`ParseResult.dropped`), which {@link DocumentView.match} selects too; none by default.
 * @returns The view.
 * @example
 * ```ts
 * import { createDocumentView } from '@einvoice-ts/validator';
 *
 * const view = createDocumentView(invoice);
 * view.lines().length; // 2
 *
 * const parsed = parse(xml);
 * createDocumentView(parsed.document, { dropped: parsed.dropped }).match(
 *   'cac:Country/cbc:IdentificationCode',
 * );
 * ```
 */
export function createDocumentView(
  document: UncheckedDocument,
  options: { readonly dropped?: readonly DroppedRoot[] } = {},
): DocumentView {
  return new View(document, options.dropped ?? []);
}

/**
 * Where a hit path points, for the issue it becomes and for `ctx.xpath()`: a model path renders
 * through the schema as itself; a path that starts with the XPath of an element the parser
 * dropped renders below that XPath, and its model path is the parent path of the outermost
 * dropped element it is in, which the model holds.
 *
 * @param view - The document view the hit came from.
 * @param path - A hit path, with or without a refinement appended.
 * @returns The model path and the XPath.
 * @throws {RangeError} When a model path is not in the schema, an XPath is not at or inside an
 *   element the view's dropped elements hold, or a step below it is not in the syntax.
 * @example
 * ```ts
 * resolveHitPath(view, ['dueDate']); // { path: ['dueDate'], xpath: '/ubl:Invoice/cbc:DueDate' }
 * ```
 */
export function resolveHitPath(view: DocumentView, path: ModelPath): ResolvedHitPath {
  return view instanceof View ? view.resolve(path) : { path, xpath: toXPath(path, view.kind) };
}
