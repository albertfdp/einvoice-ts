/**
 * The rule context: the per-document values and helpers a rule's `when` and `test` use, built
 * once per validation run.
 *
 * Everything here stands for a construct of the pinned Schematron files - the `$profile`,
 * `$supplierCountry` and `$documentCurrencyCode` variables, the `u:slack` function, the
 * `xs:decimal()` casts and the `round(... * 10 * 10) div 100` idiom - so that a rule reads like
 * the XPath it ports. Where the two files (and the national patterns within the Peppol file)
 * derive the same notion differently, every variant is available under its own name.
 */
import type {
  DocumentKind,
  Issue,
  ModelPath,
  UncheckedDocument,
  UncheckedPartyTaxScheme,
} from '@einvoice-ts/core';

import { fractionDigits as countFractionDigits, Decimal, PROFILE_IDS } from '@einvoice-ts/core';

import type { SpecCodeListId } from '../generated/codelists.generated';
import type { Verdict } from './rule';
import type { DocumentView } from './view';

import { SPEC_CODE_LISTS } from '../generated/codelists.generated';
import * as identifiers from '../identifiers';
import { LexicalError } from './issue';
import { normalizeSpace } from './selectors';
import { resolveHitPath } from './view';

/**
 * The process a document declares, as the Schematron's `$profile` variable computes it from
 * `cbc:ProfileID`: `01` (billing), `02` (billing with response) or `Unknown`.
 *
 * @example
 * ```ts
 * import type { Profile } from '@einvoice-ts/validator';
 *
 * const profile: Profile = '01';
 * ```
 */
export type Profile = '01' | '02' | 'Unknown';

/**
 * The country of the parties, in every variant the Schematron files derive.
 *
 * The Peppol file's `$supplierCountry`/`$customerCountry` prefer the VAT identifier's prefix
 * and fall back to the address (`XX` when neither is there); the Greek pattern's
 * `$accountingSupplierCountry` does the same without the tax representative fallback; the
 * Danish and Icelandic patterns `concat()` the raw address code; the German and Dutch patterns
 * `upper-case(normalize-space())` it; the Swedish pattern compares the raw address code inline.
 *
 * @example
 * ```ts
 * import type { CountryContext } from '@einvoice-ts/validator';
 *
 * const isDanish = (country: CountryContext) => country.supplierAddressRaw === 'DK';
 * ```
 */
export interface CountryContext {
  /** `$accountingSupplierCountry` (GR): VAT prefix, else address, else `XX`; no tax representative. */
  readonly accountingSupplier: string;
  /** `$customerCountry`: customer VAT prefix, else address, else `XX`. */
  readonly customer: string;
  /** `upper-case(normalize-space(customer address code))` (DE, NL); empty when absent. */
  readonly customerAddress: string;
  /** The customer's address country code, raw (DK, IS, SE); empty when absent. */
  readonly customerAddressRaw: string;
  /** `$supplierCountry`: supplier VAT prefix, else tax representative VAT prefix, else address, else `XX`. */
  readonly supplier: string;
  /** `upper-case(normalize-space(supplier address code))` (DE, NL); empty when absent. */
  readonly supplierAddress: string;
  /** The supplier's address country code, raw (DK, IS, SE); empty when absent. */
  readonly supplierAddressRaw: string;
  /** `upper-case(normalize-space(tax representative address code))` (NL); empty when absent. */
  readonly taxRepAddress: string;
}

/**
 * The identifier checks the Schematron's `u:*` functions and inline tests perform, ported in
 * the `identifiers/` modules.
 *
 * @example
 * ```ts
 * import type { IdentifierChecks } from '@einvoice-ts/validator';
 *
 * const check = (ids: IdentifierChecks) => ids.gln('5901234123457');
 * ```
 */
export type IdentifierChecks = typeof identifiers;

/**
 * Where a failure is and what explains it; see {@link RuleContext.fail}.
 *
 * @example
 * ```ts
 * import type { FailureRefinement } from '@einvoice-ts/validator';
 *
 * const refinement: FailureRefinement = { at: ['payableAmount'], data: { expected: '1.00' } };
 * ```
 */
export interface FailureRefinement {
  /** Model path of the offending element, relative to the context node. */
  readonly at?: ModelPath;
  /** Values that explain the failure. */
  readonly data?: Readonly<Record<string, string>>;
}

/**
 * What a rule sees of the document beyond its context node.
 *
 * @example
 * ```ts
 * import type { RuleContext } from '@einvoice-ts/validator';
 *
 * const isPeppolBilling = (ctx: RuleContext) => ctx.profile === '01';
 * ```
 */
export interface RuleContext {
  /** Code-list membership, against the lists written in the Schematron files. */
  readonly codes: {
    /**
     * Whether a value is in one of the Schematron's code lists.
     *
     * @param list - The list, named after the rule or variable that holds it.
     * @param value - The value, as the rule prepared it (raw or normalized).
     * @returns `true` when the list has it; `false` for an absent value.
     */
    has(list: SpecCodeListId, value: string | undefined): boolean;
  };
  /** The parties' countries, in every variant the Schematron derives. */
  readonly country: CountryContext;
  /**
   * `xs:decimal()` of a leaf: an amount, quantity or percentage object (`{ value }`), or a raw
   * string. Surrounding XML whitespace is collapsed as the XSD cast does. An absent leaf, or a
   * leaf object without a string `value`, is the empty sequence and yields `null`; text that is
   * not a lexical decimal throws a `LexicalError`, which the engine loop turns into a skip of
   * the context node being tested, as the lexical pre-pass has already reported the value.
   * Results are cached per leaf object.
   *
   * @param leaf - The leaf, possibly absent.
   * @returns The decimal, or `null` when absent.
   * @throws {LexicalError} When the text is not in the lexical space of `xs:decimal`.
   */
  dec(leaf: unknown): Decimal | null;
  /**
   * The diagnostics `@einvoice-ts/parser` reported for the document, as passed to `validate()`,
   * for rules about what the model cannot hold: `PEPPOL-EN16931-R008` reports the
   * `EINV-XML-EMPTY` ones next to the empty elements it finds in the model. Empty for a built
   * document, or when the caller did not pass them.
   */
  readonly diagnostics: readonly Issue[];
  /** `$documentCurrencyCode`: `cbc:DocumentCurrencyCode`, raw. */
  readonly documentCurrencyCode: string | undefined;
  /**
   * A failing verdict, optionally refined.
   *
   * @param refinement - Where the failure is (relative to the context node) and what explains it.
   * @returns The verdict.
   */
  fail(refinement?: FailureRefinement): Verdict;
  /**
   * `string-length(substring-after(., '.'))` of a raw value: how many characters follow the
   * decimal point in the document text.
   *
   * @param raw - The value as it appears in the document; absent counts as `0`.
   * @returns The number of fraction digits.
   */
  fractionDigits(raw: string | undefined): number;
  /** The identifier checks (`u:gln`, `u:mod11`, ...). */
  readonly ids: IdentifierChecks;
  /** Which document this is. */
  readonly kind: DocumentKind;
  /**
   * `normalize-space()` of a value; absent normalizes to the empty string.
   *
   * @param value - The value.
   * @returns The normalized text.
   */
  normSpace(value: string | undefined): string;
  /** `$profile`, computed from `normalize-space(cbc:ProfileID)`. */
  readonly profile: Profile;
  /**
   * `round(x * 10 * 10) div 100`: rounds to two decimals, halves toward positive infinity.
   *
   * @param value - The decimal.
   * @returns The rounded decimal.
   */
  round2(value: Decimal): Decimal;
  /**
   * `u:slack(exp, val, slack)`: whether `val` is within `slack` of `exp`, both ends included.
   *
   * @param expected - The expected value.
   * @param actual - The actual value.
   * @param slack - The tolerance, e.g. `'0.02'`.
   * @returns `true` when `expected - slack <= actual <= expected + slack`.
   */
  slack(expected: Decimal, actual: Decimal, slack: Decimal | number | string): boolean;
  /**
   * XPath's `sum()` over decimals: absent leaves are skipped, as an empty sequence contributes
   * nothing.
   *
   * @param leaves - Decimals or leaves (see {@link dec}).
   * @returns The sum; zero for nothing.
   * @throws {LexicalError} When a leaf's text is not a lexical decimal (see {@link dec}).
   */
  sum(leaves: Iterable<unknown>): Decimal;
  /** The document view. */
  readonly view: DocumentView;
  /**
   * The strict `± 1` comparison of the `BR-*-09` and `BR-CO-17` rules: `a - 1 < b and a + 1 > b`.
   *
   * @param a - One side.
   * @param b - The other side.
   * @returns `true` when the two differ by less than one.
   */
  within1(a: Decimal, b: Decimal): boolean;
  /**
   * The XPath of a hit path in this document: a model path, or the path of a hit
   * `view.match()` found in an element the parser dropped, which starts with its XPath.
   *
   * @param path - The path, with or without model steps appended.
   * @returns The XPath, with `ubl:`, `cac:` and `cbc:` prefixes.
   * @throws {RangeError} When the path is neither in the schema nor inside a dropped element.
   */
  xpath(path: ModelPath): string;
}

/** The XML whitespace the `xs:decimal` cast strips from both ends. */
const EDGE_WHITESPACE = /^[\t\n\r ]+|[\t\n\r ]+$/g;

/** A party as far as its address country goes. */
interface PartyWithAddress {
  readonly postalAddress?:
    | undefined
    | { readonly country?: undefined | { readonly identificationCode?: string | undefined } };
}

/**
 * `upper-case(normalize-space(x))`.
 *
 * @param value - The text.
 * @returns The normalized, upper-cased text.
 */
function upperNorm(value: string | undefined): string {
  return normalizeSpace(value).toUpperCase();
}

/**
 * `cac:PartyTaxScheme[cac:TaxScheme/cbc:ID = 'VAT']/substring(cbc:CompanyID, 1, 2)`, then
 * `upper-case(normalize-space())` when that is non-empty: the first VAT scheme's identifier
 * prefix, as the country variables read it.
 *
 * @param schemes - The party's tax schemes, in document order.
 * @returns The prefix, or `undefined` when there is no VAT scheme or its identifier is empty.
 */
function vatPrefix(schemes: readonly UncheckedPartyTaxScheme[] | undefined): string | undefined {
  const vat = schemes?.find((scheme) => scheme.taxScheme?.id === 'VAT');
  const prefix = Array.from(vat?.companyId ?? '')
    .slice(0, 2)
    .join('');
  return prefix === '' ? undefined : upperNorm(prefix);
}

/**
 * A single tax scheme as a list, so that the customer's and the tax representative's one
 * scheme reads like the supplier's array.
 *
 * @param scheme - The scheme, possibly absent.
 * @returns A one-element list, or `undefined`.
 */
function schemesOf(
  scheme: UncheckedPartyTaxScheme | undefined,
): readonly UncheckedPartyTaxScheme[] | undefined {
  return scheme === undefined ? undefined : [scheme];
}

/**
 * The raw country code of a party's address, `''` when absent (`concat()` semantics).
 *
 * @param party - The party.
 * @returns The code.
 */
function addressRaw(party: PartyWithAddress | undefined): string {
  return party?.postalAddress?.country?.identificationCode ?? '';
}

/**
 * `$supplierCountry` and friends: VAT prefix, else (optionally) the tax representative's VAT
 * prefix, else the address when the element exists, else `XX`.
 *
 * @param document - The document.
 * @param party - Whose country.
 * @param taxRepresentativeFallback - Whether to try the tax representative's VAT prefix.
 * @returns The country code.
 */
function partyCountry(
  document: UncheckedDocument,
  party: 'customer' | 'supplier',
  taxRepresentativeFallback: boolean,
): string {
  const supplier = document.accountingSupplierParty?.party;
  const customer = document.accountingCustomerParty?.party;
  const node = party === 'supplier' ? supplier : customer;
  const prefix =
    vatPrefix(
      party === 'supplier' ? supplier?.partyTaxScheme : schemesOf(customer?.partyTaxScheme),
    ) ??
    (taxRepresentativeFallback
      ? vatPrefix(schemesOf(document.taxRepresentativeParty?.partyTaxScheme))
      : undefined);
  if (prefix !== undefined) {
    return prefix;
  }
  const address = node?.postalAddress?.country?.identificationCode;
  return address === undefined ? 'XX' : upperNorm(address);
}

/**
 * Computes every country variant once.
 *
 * @param document - The document.
 * @returns The countries.
 */
function countryContext(document: UncheckedDocument): CountryContext {
  const supplier = document.accountingSupplierParty?.party;
  const customer = document.accountingCustomerParty?.party;
  return Object.freeze({
    accountingSupplier: partyCountry(document, 'supplier', false),
    customer: partyCountry(document, 'customer', false),
    customerAddress: upperNorm(customer?.postalAddress?.country?.identificationCode),
    customerAddressRaw: addressRaw(customer),
    supplier: partyCountry(document, 'supplier', true),
    supplierAddress: upperNorm(supplier?.postalAddress?.country?.identificationCode),
    supplierAddressRaw: addressRaw(supplier),
    taxRepAddress: upperNorm(
      document.taxRepresentativeParty?.postalAddress?.country?.identificationCode,
    ),
  });
}

/**
 * `$profile`: which process the document declares.
 *
 * @param document - The document.
 * @returns `01`, `02` or `Unknown`.
 */
function profileOf(document: UncheckedDocument): Profile {
  const id = normalizeSpace(document.profileId);
  return Object.hasOwn(PROFILE_IDS, id) ? PROFILE_IDS[id as keyof typeof PROFILE_IDS] : 'Unknown';
}

/**
 * `xs:decimal()` of a raw string: surrounding whitespace is collapsed, then the XSD lexical
 * form is parsed.
 *
 * @param raw - The text.
 * @returns The decimal.
 * @throws {LexicalError} When the text is not a lexical decimal.
 */
function parseDecimal(raw: string): Decimal {
  const parsed = Decimal.parse(raw.replace(EDGE_WHITESPACE, ''));
  if (parsed === null) {
    throw new LexicalError(raw, 'xs:decimal');
  }
  return parsed;
}

/**
 * Builds the rule context of a document.
 *
 * @param view - The document view.
 * @param options - What the caller knows beyond the document.
 * @param options.diagnostics - The parser diagnostics of the document; none by default.
 * @returns The context.
 * @example
 * ```ts
 * import { createDocumentView, createRuleContext } from '@einvoice-ts/validator';
 *
 * const ctx = createRuleContext(createDocumentView(invoice));
 * ctx.country.supplier; // 'GB'
 *
 * createRuleContext(createDocumentView(parsed.document), { diagnostics: parsed.diagnostics })
 *   .diagnostics.length; // as many as the parser reported
 * ```
 */
export function createRuleContext(
  view: DocumentView,
  options: { readonly diagnostics?: readonly Issue[] } = {},
): RuleContext {
  const document = view.root;
  const decimals = new WeakMap<object, Decimal | null>();

  const dec = (leaf: unknown): Decimal | null => {
    if (typeof leaf === 'string') {
      return parseDecimal(leaf);
    }
    if (typeof leaf !== 'object' || leaf === null) {
      return null;
    }
    const cached = decimals.get(leaf);
    if (cached !== undefined) {
      return cached;
    }
    const raw = (leaf as { readonly value?: unknown }).value;
    // A parse that throws is not cached: the error is re-thrown on every use, so that each
    // rule depending on the leaf is skipped on its own.
    const parsed = typeof raw === 'string' ? parseDecimal(raw) : null;
    decimals.set(leaf, parsed);
    return parsed;
  };

  return Object.freeze({
    codes: Object.freeze({
      has: (list: SpecCodeListId, value: string | undefined): boolean =>
        value !== undefined && SPEC_CODE_LISTS[list].has(value),
    }),
    country: countryContext(document),
    dec,
    diagnostics: options.diagnostics ?? [],
    documentCurrencyCode: document.documentCurrencyCode,
    fail: (refinement?: FailureRefinement): Verdict => refinement ?? false,
    fractionDigits: (raw: string | undefined): number =>
      raw === undefined ? 0 : countFractionDigits(raw),
    ids: identifiers,
    kind: view.kind,
    normSpace: normalizeSpace,
    profile: profileOf(document),
    round2: (value: Decimal): Decimal => value.round(2),
    slack: (expected: Decimal, actual: Decimal, slack: Decimal | number | string): boolean => {
      const tolerance = slack instanceof Decimal ? slack : Decimal.from(slack);
      return expected.add(tolerance).ge(actual) && expected.sub(tolerance).le(actual);
    },
    sum: (leaves: Iterable<unknown>): Decimal => {
      let total = Decimal.ZERO;
      for (const leaf of leaves) {
        const value = leaf instanceof Decimal ? leaf : dec(leaf);
        if (value !== null) {
          total = total.add(value);
        }
      }
      return total;
    },
    view,
    within1: (a: Decimal, b: Decimal): boolean =>
      a.sub(Decimal.ONE).lt(b) && a.add(Decimal.ONE).gt(b),
    xpath: (path: ModelPath): string => resolveHitPath(view, path).xpath,
  });
}
