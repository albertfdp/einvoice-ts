/**
 * Every known difference between the official pipeline (the UBL 2.1 XSD, then the Schematron) and
 * `validateXml()`, each with its category, its reason and a link. The parity test
 * (`parity.test.ts`) fails on any difference no entry explains, and on any entry that no longer
 * explains a difference in the corpus, so the list can neither hide a regression nor outlive the
 * difference it describes. The probe documents (`probes.ts`) keep the entries the official corpus
 * does not reach observed.
 *
 * An entry matches narrowly: by rule id or id prefix, by the kind of difference, and by evidence
 * in the document (the elements the model does not hold, the diagnostic that shows why, the
 * values an issue carries). There are no blanket skips.
 *
 * What is compared, and the policies under which some reports count as equal rather than
 * different, is described in `compare.ts` and in {@link COMPARISON_POLICIES}.
 */
import type { Issue } from '@einvoice-ts/core';
import type { UblCrRule } from '@einvoice-ts/parser';

import { Decimal } from '@einvoice-ts/core';
import { UBL_CR_TABLE } from '@einvoice-ts/parser';

import type { Difference } from './compare.ts';

import { canonicalLocation, onlyInOracle, onlyInOurs, XSD_ID } from './compare.ts';
import { droppedElements, negativeZeros } from './dropped.ts';

/** What a matcher knows about the compared document. */
export interface DifferenceEvidence {
  /** The Schematron's failed asserts, when the matcher needs their flags. */
  readonly asserts?: readonly {
    readonly flag: string;
    readonly id: string;
    readonly location: string;
  }[];
  /** `validateXml()`'s issues, the library's own `EINV-*` diagnostics included. */
  readonly issues: readonly Pick<Issue, 'data' | 'id' | 'severity' | 'xpath'>[];
  /** The document's name. */
  readonly name: string;
  /** The document. */
  readonly xml: string;
}

/**
 * The categories of known differences. `library-bug` marks a difference the library should not
 * have, each linked to its follow-up issue; every other category is a documented, deliberate or
 * upstream difference.
 */
export type DifferenceCategory =
  | 'double-arithmetic'
  | 'dropped-element'
  | 'lexical-value'
  | 'library-bug'
  | 'model-gap'
  | 'overlapping-forbidden-element'
  | 'payee-seller-comparison'
  | 'postponed-national'
  | 'schematron-error'
  | 'segment-quirk'
  | 'untyped-comparison';

/**
 * The categories under which `validateXml()` may accept a document the official pipeline rejects:
 * the national rules still to be implemented, the xs:double arithmetic of slot 08 and Saxon's
 * ordering of a negative zero in untyped comparisons. Beyond them, only an entry with
 * `allowsAcceptance` (a tracked library bug, one by one) allows it; any other acceptance fails the
 * parity and mutation tests.
 */
export const ACCEPTANCE_CATEGORIES: readonly DifferenceCategory[] = [
  'double-arithmetic',
  'postponed-national',
  'untyped-comparison',
];

/** A known difference. */
export interface KnownOracleDifference {
  /**
   * Whether the library may accept a document the official pipeline rejects because of this
   * difference, outside `ACCEPTANCE_CATEGORIES`. Set only on a tracked library bug.
   */
  readonly allowsAcceptance?: boolean;
  /**
   * Whether the library may reject a document the official pipeline accepts because of this
   * difference. No category allows that; set only on a tracked library bug.
   */
  readonly allowsRejection?: boolean;
  /** The category. */
  readonly category: DifferenceCategory;
  /** Where the difference is decided or tracked; a `library-bug` links its follow-up issue. */
  readonly link: string;
  /**
   * Whether a difference found in a document is this one.
   *
   * @param difference - The difference.
   * @param document - The compared document.
   * @returns `true` when this entry explains it.
   */
  readonly matches: (difference: Difference, document: DifferenceEvidence) => boolean;
  /** Why the two sides disagree. */
  readonly reason: string;
  /** A short, unique name. */
  readonly title: string;
}

/** A comparison policy: reports that count as equal, with the reason. */
export interface ComparisonPolicy {
  /** Where the policy is decided. */
  readonly link: string;
  /** What the policy is and why. */
  readonly reason: string;
  /** A short, unique name. */
  readonly title: string;
}

const ISSUES = 'https://github.com/albertfdp/einvoice-ts/issues';
/** Where a policy is implemented, for the entries that are decided in the code rather than in an issue. */
const SOURCE = 'https://github.com/albertfdp/einvoice-ts/tree/main';

/** The national rule packs still to be implemented, by rule id prefix, with their issue. */
export const POSTPONED_NATIONAL_PREFIXES: Readonly<Record<string, string>> = {
  'DE-': `${ISSUES}/1`,
  'GR-': `${ISSUES}/1`,
  'IS-': `${ISSUES}/2`,
  'IT-': `${ISSUES}/1`,
  'NL-': `${ISSUES}/1`,
  'NO-': `${ISSUES}/2`,
  'SE-': `${ISSUES}/2`,
};

/** A canonical location of the document element. */
const DOCUMENT_ELEMENT = /^\/(?:ubl:Invoice|cn:CreditNote)\[1\]$/;

/**
 * Whether a location is a dropped element or inside one.
 *
 * @param location - A canonical location.
 * @param dropped - The canonical locations of the dropped elements.
 * @returns `true` when the model holds nothing at the location.
 */
export function insideDropped(location: string, dropped: readonly string[]): boolean {
  return dropped.some((element) => location === element || location.startsWith(`${element}/`));
}

/**
 * A canonical location's qualified names below the document element, without positions.
 *
 * @param location - A canonical location.
 * @returns The names.
 */
export function namesOf(location: string): string[] {
  return location
    .split('/')
    .slice(2)
    .map((step) => step.replace(/\[\d+\]$/, ''));
}

/**
 * Whether qualified names end with a suffix.
 *
 * @param names - The names.
 * @param suffix - The suffix.
 * @returns `true` when they do.
 */
function endsWith(names: readonly string[], suffix: readonly string[]): boolean {
  return (
    names.length >= suffix.length &&
    suffix.every((name, index) => names[names.length - suffix.length + index] === name)
  );
}

/**
 * Whether the document has a dropped element whose names end with one of the suffixes.
 *
 * @param document - The evidence.
 * @param suffixes - Qualified-name suffixes.
 * @returns `true` when one does.
 */
function dropsAny(document: DifferenceEvidence, suffixes: readonly (readonly string[])[]): boolean {
  return droppedElements(document.xml).some((location) =>
    suffixes.some((suffix) => endsWith(namesOf(location), suffix)),
  );
}

/**
 * Whether the library reported one of the ids as fatal.
 *
 * @param document - The evidence.
 * @param ids - The ids.
 * @returns `true` when it did.
 */
function fatalAmong(document: DifferenceEvidence, ids: readonly string[]): boolean {
  return document.issues.some((issue) => issue.severity === 'fatal' && ids.includes(issue.id));
}

/**
 * Whether the library reported a fatal structural check (`EINV-XML-*`, `EINV-XSD-LEXICAL`).
 *
 * @param document - The evidence.
 * @returns `true` when it did.
 */
function hasFatalStructuralCheck(document: DifferenceEvidence): boolean {
  return document.issues.some(
    (issue) =>
      issue.severity === 'fatal' &&
      (issue.id.startsWith('EINV-XML-') || issue.id === 'EINV-XSD-LEXICAL'),
  );
}

/** The `UBL-CR` element rows, by id. */
const CR_ROWS = new Map<string, UblCrRule[]>();
for (const row of UBL_CR_TABLE) {
  CR_ROWS.set(row.id, [...(CR_ROWS.get(row.id) ?? []), row]);
}

/** The payee's name, and the seller's registration name, where the model does not hold them. */
const PAYEE_OR_SELLER_NAME_HOLDERS: readonly (readonly string[])[] = [
  ['cac:PayeeParty', 'cac:PartyName'],
  ['cac:PayeeParty', 'cac:PartyName', 'cbc:Name'],
  ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PartyLegalEntity'],
  ['cac:AccountingSupplierParty'],
];

/** The VAT breakdown rules that port `xs:decimal(cbc:TaxableAmount - 1) < sum` (slot `08`). */
const TAXABLE_WITHIN_ONE = /^BR-(?:AE|AF|AG|E|G|IC|O|S|Z)-08$/;

/** A seller legal entity, which the parser binds once (#8). */
const SELLER_LEGAL_ENTITY = ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PartyLegalEntity'];

/**
 * The rules that compare the untyped text of a value with zero by `>= 0`, with the path of the
 * value from their context. PEPPOL-EN16931-R055 is matched apart: its value is the tax total in
 * the tax currency, below the document element.
 */
const UNTYPED_ZERO_COMPARISONS: Readonly<Record<string, readonly string[]>> = {
  'BR-27': ['cac:Price', 'cbc:PriceAmount'],
  'BR-28': ['cac:Price', 'cac:AllowanceCharge', 'cbc:BaseAmount'],
  'BR-AF-05': ['cbc:Percent'],
  'BR-AF-06': ['cbc:Percent'],
  'BR-AF-07': ['cbc:Percent'],
  'BR-AG-05': ['cbc:Percent'],
  'BR-AG-06': ['cbc:Percent'],
  'BR-AG-07': ['cbc:Percent'],
};

/** The rule comparing the signs of the tax totals, and the path of the one it compares. */
const TAX_CURRENCY_SIGNS = 'PEPPOL-EN16931-R055';
const TAX_TOTAL_AMOUNT = ['cac:TaxTotal', 'cbc:TaxAmount'];

/** The document's tax currency code, as written. */
const TAX_CURRENCY_CODE = /<(?:[\w-]+:)?TaxCurrencyCode\b[^>]*>([^<]*)</;

/**
 * The rules the validator skips on a lexically invalid value that the Schematron file evaluating
 * them does not cast, with the path of the value from the rule's context. PEPPOL-EN16931-R120
 * reads a line allowance's or charge's `cbc:ChargeIndicator` as text, while the validator casts it
 * to xs:boolean.
 */
const LEXICALLY_SKIPPED: Readonly<Record<string, readonly (readonly string[])[]>> = {
  'PEPPOL-EN16931-R120': [['cac:AllowanceCharge', 'cbc:ChargeIndicator']],
};

/**
 * Whether two lists of qualified names are the same.
 *
 * @param names - The names.
 * @param expected - The expected names.
 * @returns `true` when they are.
 */
function sameNames(names: readonly string[], expected: readonly string[]): boolean {
  return names.length === expected.length && names.every((name, index) => name === expected[index]);
}

/**
 * Whether a value sits below a context at a path of names.
 *
 * @param context - The context's canonical location.
 * @param value - The value's canonical location.
 * @param path - The names from the context to the value.
 * @returns `true` when it does.
 */
function holdsAt(context: string, value: string, path: readonly string[]): boolean {
  return (
    value.startsWith(`${context}/`) &&
    sameNames(namesOf(value).slice(namesOf(context).length), path)
  );
}

/** The country code of a registration address, where #5 was observed. */
const REGISTRATION_ADDRESS_COUNTRY = [
  'cac:PartyLegalEntity',
  'cac:RegistrationAddress',
  'cac:Country',
  'cbc:IdentificationCode',
];

/**
 * The postponed national rules of one issue, as a known difference.
 *
 * @param issue - The issue number.
 * @param countries - The countries, in the order of `POSTPONED_NATIONAL_PREFIXES`.
 * @returns The entry.
 */
function postponed(issue: 1 | 2, countries: readonly string[]): KnownOracleDifference {
  const prefixes = countries.map((country) => `${country}-`);
  return {
    category: 'postponed-national',
    link: `${ISSUES}/${String(issue)}`,
    matches: (difference) =>
      difference.kind === 'missing' && prefixes.some((prefix) => difference.id.startsWith(prefix)),
    reason: `The Peppol Schematron applies the national rules of ${countries.join(', ')} by supplier country; this library does not implement those packs yet (#${String(issue)}), so none of their ids is reported. The coverage gate lists them as POSTPONED.`,
    title: `national rules postponed to #${String(issue)} (${countries.join(', ')})`,
  };
}

/**
 * The known differences, in the order they are tried.
 */
export const KNOWN_ORACLE_DIFFERENCES: readonly KnownOracleDifference[] = [
  postponed(1, ['DE', 'GR', 'IT', 'NL']),
  postponed(2, ['IS', 'NO', 'SE']),
  {
    category: 'schematron-error',
    link: `${SOURCE}/packages/validator/src/engine/lexical.ts`,
    matches: (difference) =>
      difference.kind === 'error' &&
      difference.oracle.every((reason) =>
        /FORG0001 Reason: (?:Cannot convert string .* to (?:xs:decimal|double)|The string .* cannot be cast to a boolean|Invalid date )/.test(
          reason,
        ),
      ) &&
      difference.ours.includes('EINV-XSD-LEXICAL'),
    reason:
      "A value that is not a lexical xs:decimal, xs:date or xs:boolean (`4E2`, `INF`, an empty amount, date or charge indicator) makes a Schematron cast (to xs:decimal, xs:double, xs:boolean or xs:date) raise FORG0001, and that Schematron file stops without a report; the other file's report is still compared. The official pipeline never gets there: the XSD rejects the document first, and EINV-XSD-LEXICAL (fatal) is the library's counterpart, with the rules skipping the value.",
    title:
      'lexically invalid values: the Schematron cannot run, the library reports EINV-XSD-LEXICAL',
  },
  {
    category: 'schematron-error',
    link: `${SOURCE}/tools/oracle/README.md`,
    matches: (difference, document) =>
      difference.kind === 'error' &&
      difference.oracle.every((reason) => /XPTY0004.*more than one item/.test(reason)) &&
      droppedElements(document.xml).length > 0 &&
      document.issues.some(
        (issue) =>
          issue.severity === 'fatal' &&
          (issue.id === 'EINV-XML-CARDINALITY' || issue.id.startsWith('UBL-SR-')),
      ),
    reason:
      'BR-06, BR-07 and BR-25 apply normalize-space(), which takes one item, to a path that Peppol allows once but UBL repeats (a registration name in a second seller or buyer cac:PartyLegalEntity or cac:AccountingSupplierParty, the name of a second cac:Item). On a document that repeats it the CEN Schematron raises XPTY0004 and reports nothing, so the official validator cannot evaluate the document at all. The library drops the repetition and reports it as fatal (EINV-XML-CARDINALITY or the UBL-SR cap).',
    title: 'a repeated element the Schematron cannot evaluate',
  },
  {
    allowsAcceptance: true,
    category: 'library-bug',
    link: `${ISSUES}/5`,
    matches: (difference, document) => {
      if (
        difference.id !== 'BR-CL-14' ||
        (difference.kind !== 'missing' && difference.kind !== 'location') ||
        onlyInOurs(difference).length > 0 ||
        hasFatalStructuralCheck(document)
      ) {
        return false;
      }
      const forbidden = new Set(
        document.issues
          .filter((issue) => issue.id.startsWith('UBL-CR-') && !issue.xpath.includes('/@'))
          .map((issue) => canonicalLocation(issue.xpath)),
      );
      const dropped = droppedElements(document.xml).filter((location) => forbidden.has(location));
      const fatal = new Set(
        (document.asserts ?? [])
          .filter((failed) => failed.id === difference.id && failed.flag === 'fatal')
          .map((failed) => canonicalLocation(failed.location)),
      );
      const missing = onlyInOracle(difference);
      return (
        missing.length > 0 &&
        missing.every(
          (location) =>
            fatal.has(location) &&
            endsWith(namesOf(location), REGISTRATION_ADDRESS_COUNTRY) &&
            insideDropped(location, dropped),
        )
      );
    },
    reason:
      'Library bug, tracked in #5, and it changes the verdict: cac:PartyLegalEntity/cac:RegistrationAddress is UBL but forbidden by the Peppol syntax (UBL-CR-185/249, warnings), so the parser drops it with its content and BR-CL-14, which the Schematron evaluates on its country code, is never evaluated. Without another fatal issue, validateXml() accepts a document the official pipeline rejects. Matched only for BR-CL-14 failing fatally at a registration address country code inside such a dropped element, with no fatal EINV-XML-* or EINV-XSD-LEXICAL. Delete this entry when #83 lands.',
    title: 'BR-CL-14 on the country of a registration address the Peppol syntax forbids',
  },
  {
    category: 'dropped-element',
    link: `${SOURCE}/packages/parser/src/structural.ts`,
    matches: (difference, document) => {
      if (
        difference.kind === 'flag' ||
        difference.kind === 'error' ||
        onlyInOurs(difference).length > 0
      ) {
        return false;
      }
      const dropped = droppedElements(document.xml);
      const missing = onlyInOracle(difference);
      return missing.length > 0 && missing.every((location) => insideDropped(location, dropped));
    },
    reason:
      'The Schematron evaluates a rule wherever its context sits. The model has no place for an element UBL does not define there, for an occurrence past its cap, or for an element the Peppol syntax forbids, so the parser drops it with its content and reports why: EINV-XML-UNKNOWN-ELEMENT, EINV-XML-CARDINALITY or the UBL-SR cap (all fatal), or the UBL-CR warning. Rules on what is inside are not evaluated, and every Schematron location the library does not report lies at or under such an element. This category does not allow the library to accept a document the official pipeline rejects; the verdict tests fail when that happens (see #83).',
    title: 'rules inside an element the parser dropped',
  },
  {
    category: 'library-bug',
    link: `${ISSUES}/7`,
    matches: (difference, document) => {
      if (difference.id !== 'PEPPOL-EN16931-R008' || difference.kind !== 'location') {
        return false;
      }
      const dropped = droppedElements(document.xml);
      const missing = onlyInOracle(difference);
      const extra = onlyInOurs(difference);
      const names = new Set(missing.map((location) => namesOf(location).join('/')));
      return (
        missing.length === extra.length &&
        missing.every((location) => insideDropped(location, dropped)) &&
        extra.every(
          (location) => DOCUMENT_ELEMENT.test(location) || names.has(namesOf(location).join('/')),
        )
      );
    },
    reason:
      'Library bug, tracked in #7 (a location only; the verdict is unaffected): PEPPOL-EN16931-R008 counts the empty elements inside dropped elements from their parser diagnostics, so each is reported once; but the model has no path to a dropped element, so the issue carries the path the parser gave the diagnostic rather than its XPath: that of the first element of its kind (an empty cbc:DescriptionCode in a third cac:InvoicePeriod is reported at the first period), or the document element for an element the schema does not know.',
    title: 'empty elements inside a dropped element, reported at the path the model would use',
  },
  {
    category: 'dropped-element',
    link: `${SOURCE}/packages/parser/src/mapper.ts`,
    matches: (difference, document) =>
      difference.id === 'BR-16' &&
      difference.kind === 'unexpected' &&
      difference.ours.every((location) => location === '/cn:CreditNote[1]') &&
      dropsAny(document, [['cac:InvoiceLine']]),
    reason:
      "BR-16 counts cac:InvoiceLine or cac:CreditNoteLine under either document element. A credit note's cac:InvoiceLine is not UBL: the parser drops it (EINV-XML-UNKNOWN-ELEMENT, fatal) and the model has no line, while the Schematron counts the invoice line.",
    title: 'invoice lines in a credit note',
  },
  {
    category: 'dropped-element',
    link: `${SOURCE}/packages/validator/src/rules/en16931`,
    matches: (difference, document) =>
      difference.id === 'BR-06' &&
      difference.kind === 'unexpected' &&
      dropsAny(document, [['cac:AccountingSupplierParty', 'cac:Party', 'cac:PartyLegalEntity']]),
    reason:
      'BR-06 looks for any seller cac:PartyLegalEntity/cbc:RegistrationName. The model holds one legal entity; when the name is only in a second one, which the parser drops (EINV-XML-CARDINALITY, fatal), the validator finds no seller name and the Schematron finds one.',
    title: 'the seller name only in a dropped legal entity',
  },
  {
    category: 'dropped-element',
    link: `${SOURCE}/packages/validator/src/rules/ubl/sr-bespoke.ts`,
    matches: (difference, document) =>
      difference.id === 'UBL-SR-29' &&
      difference.kind === 'missing' &&
      dropsAny(document, [['cac:PartyIdentification']]),
    reason:
      'UBL-SR-29 counts the SEPA party identifiers of the whole document, and the validator counts those of the model, which has no place for a party identification the parser dropped (EINV-XML-CARDINALITY, fatal): a SEPA identifier inside it is not counted.',
    title: 'SEPA identifiers inside a dropped party identification',
  },
  {
    category: 'model-gap',
    link: `${SOURCE}/packages/validator/src/rules/national/dk.ts`,
    matches: (difference, document) => {
      if (difference.id !== 'DK-R-004' || difference.kind !== 'missing') {
        return false;
      }
      const dropped = droppedElements(document.xml);
      return difference.oracle.every(
        (location) =>
          endsWith(namesOf(location), ['cac:Price', 'cac:AllowanceCharge']) &&
          dropped.includes(`${location}/cbc:AllowanceChargeReasonCode[1]`),
      );
    },
    reason:
      'DK-R-004 checks the reason of every cac:AllowanceCharge with reason code ZZZ, price allowances included. The Peppol syntax forbids a reason and reason code on a price allowance (UBL-CR-633/634, warnings), so the model has no place for them and the Danish rule cannot see them on a price allowance.',
    title: 'Danish reason codes on a price allowance',
  },
  {
    category: 'payee-seller-comparison',
    link: `${SOURCE}/packages/validator/src/rules/ubl/sr-bespoke.ts`,
    matches: (difference, document) =>
      ['UBL-SR-19', 'UBL-SR-20', 'UBL-SR-21'].includes(difference.id) &&
      difference.kind === 'unexpected' &&
      dropsAny(document, PAYEE_OR_SELLER_NAME_HOLDERS) &&
      fatalAmong(document, ['EINV-XML-CARDINALITY', 'UBL-SR-09', 'UBL-SR-19']),
    reason:
      'UBL-SR-19, 20 and 21 hold only when the payee is not the seller, which the Schematron decides with a general comparison of every payee name against every seller registration name. The validator compares the one payee name and the one registration name the model holds, so it disagrees when a payee name or a registration name sits where the model does not hold it (a second cac:PartyName or cbc:Name of the payee, a second cac:PartyLegalEntity, a second cac:AccountingSupplierParty). Every such document is already fatal through EINV-XML-CARDINALITY, UBL-SR-09 or UBL-SR-19.',
    title: 'payee against seller, with a name the model does not hold',
  },
  {
    category: 'library-bug',
    link: `${ISSUES}/6`,
    matches: (difference, document) =>
      ['UBL-SR-12', 'UBL-SR-13'].includes(difference.id) &&
      difference.kind === 'unexpected' &&
      droppedElements(document.xml).some((location) => {
        const names = namesOf(location);
        const last = names[names.length - 1] ?? '';
        return (
          names.includes('cac:PartyTaxScheme') &&
          names[0] === 'cac:AccountingSupplierParty' &&
          /(?::|^|\})(?:TaxScheme|ID)(?:\[\d+\])?$/.test(last)
        );
      }) &&
      fatalAmong(document, ['EINV-XML-UNKNOWN-ELEMENT']),
    reason:
      'Library bug, tracked in #6: the parser recognizes a supplier tax scheme and its ID by local name only (`factsOf` in packages/parser/src/mapper.ts), so a cbc:TaxScheme wrapper or a tax scheme ID in another namespace still counts as a VAT scheme, and the parser reports UBL-SR-12 where the Schematron, which matches qualified names, does not. The verdict is unaffected: the document is already fatal through EINV-XML-UNKNOWN-ELEMENT on the misplaced element.',
    title: 'tax schemes with wrong-namespace children, counted by local name',
  },
  {
    allowsRejection: true,
    category: 'library-bug',
    link: `${ISSUES}/8`,
    matches: (difference, document) => {
      if (
        difference.id !== XSD_ID ||
        difference.kind !== 'unexpected' ||
        !sameNames(difference.ours, ['EINV-XML-CARDINALITY'])
      ) {
        return false;
      }
      return document.issues
        .filter((issue) => issue.id === 'EINV-XML-CARDINALITY')
        .every((issue) => sameNames(namesOf(canonicalLocation(issue.xpath)), SELLER_LEGAL_ENTITY));
    },
    reason:
      'Library bug, tracked in #8, and it changes the verdict the other way: the library is stricter than the official pipeline. The UBL XSD allows any number of seller cac:PartyLegalEntity, and the Peppol Schematron caps only their children across the entities (a registration name, a company id, a legal form), never the entity itself; the parser binds the entity once and rejects a second one with EINV-XML-CARDINALITY (fatal), so validateXml() rejects a document the official pipeline accepts. Matched only for the XSD verdict difference, when EINV-XML-CARDINALITY is the only structural check and every one sits on a seller legal entity. It is the only entry that allows the library to reject what the official pipeline accepts; delete it when #87 lands.',
    title:
      'a second seller legal entity, which the official pipeline accepts and the parser rejects',
  },
  {
    category: 'segment-quirk',
    link: `${SOURCE}/scripts/codegen/generate-structural.ts`,
    matches: (difference) =>
      difference.kind === 'unexpected' &&
      ((difference.id === 'UBL-CR-629' &&
        difference.ours.every((location) =>
          endsWith(namesOf(location), ['cac:Price', 'cac:ValidityPeriod']),
        )) ||
        (difference.id === 'UBL-CR-630' &&
          difference.ours.every((location) =>
            endsWith(namesOf(location), ['cac:Price', 'cac:PriceList']),
          ))),
    reason:
      'UBL-CR-629 and UBL-CR-630 forbid cac:Price/cbc:ValidityPeriod and cac:Price/cbc:PriceList, which UBL 2.1 does not define: the elements are cac:ValidityPeriod and cac:PriceList. The Schematron never fires them; the parser tables deliberately match the cac: elements (SEGMENT_QUIRKS in scripts/codegen/generate-structural.ts), so the library warns where the rule meant to.',
    title: 'price validity period and price list, forbidden under their real names',
  },
  {
    category: 'overlapping-forbidden-element',
    link: `${SOURCE}/packages/parser/src/structural.ts`,
    matches: (difference, document) => {
      const rows = CR_ROWS.get(difference.id);
      if (difference.kind !== 'missing' || rows === undefined) {
        return false;
      }
      return document.issues.some(
        (issue) =>
          issue.id.startsWith('UBL-CR-') &&
          issue.id !== difference.id &&
          rows.some(
            (row) =>
              row.anywhere === true &&
              endsWith(namesOf(canonicalLocation(issue.xpath)), row.segments),
          ),
      );
    },
    reason:
      'Several UBL-CR rules can forbid one element: UBL-CR-635 forbids an invoice line price allowance multiplier, UBL-CR-671 any price allowance multiplier. The Schematron reports both; the parser reports the element once, under the rule with the longest path (`longestMatch` in packages/parser/src/structural.ts), so the warning is there under the more specific id.',
    title: 'an element two UBL-CR rules forbid, reported under the more specific one',
  },
  {
    category: 'double-arithmetic',
    link: `${SOURCE}/packages/validator/src/rules/en16931/vat/template.ts`,
    matches: (difference, document) =>
      TAXABLE_WITHIN_ONE.test(difference.id) &&
      difference.kind === 'unexpected' &&
      document.issues
        .filter((issue) => issue.id === difference.id)
        .every((issue) => {
          const actual = Decimal.parse(issue.data?.['actual'] ?? '');
          const expected = Decimal.parse(issue.data?.['expected'] ?? '');
          return (
            actual !== null && expected !== null && actual.sub(expected).abs().eq(Decimal.from(1))
          );
        }),
    reason:
      "Slot 08 of the VAT breakdown rules (BR-S-08, BR-Z-08, ...) computes `cbc:TaxableAmount - 1` and `+ 1` on the untyped text, that is in xs:double, before casting back to xs:decimal; the validator computes in decimal. The two agree except when the taxable amount and the category sum differ by exactly one: the decimal comparison is strict and fails, while the double one passes or fails with the binary representation of the amount (taxable 1326.1 against a sum of 1325.1 passes, since 1326.1 - 1 is 1325.0999... as a double). See the slot 08 note in packages/validator/src/rules/en16931/vat/template.ts. Comparing untyped text with zero is not arithmetic, and it is the next entry's quirk only on a negative zero; beyond double precision (a rate of 1e-401, which underflows to zero in `(cbc:Percent) > 0`) the two sides differ too, and no entry allows that.",
    title: 'VAT breakdown taxable amount off by exactly one, in xs:double',
  },
  {
    category: 'untyped-comparison',
    link: `${SOURCE}/packages/validator/src/rules/peppol`,
    matches: (difference, document) => {
      const path = UNTYPED_ZERO_COMPARISONS[difference.id];
      if (
        (path === undefined && difference.id !== TAX_CURRENCY_SIGNS) ||
        (difference.kind !== 'missing' && difference.kind !== 'location') ||
        onlyInOurs(difference).length > 0
      ) {
        return false;
      }
      const missing = onlyInOracle(difference);
      const zeros = negativeZeros(document.xml);
      if (path !== undefined) {
        return (
          missing.length > 0 &&
          missing.every((location) => zeros.some((zero) => holdsAt(location, zero.location, path)))
        );
      }
      const currency = TAX_CURRENCY_CODE.exec(document.xml)?.[1]?.trim().replace(/\s+/g, ' ');
      return (
        currency !== undefined &&
        missing.length > 0 &&
        missing.every(
          (location) =>
            DOCUMENT_ELEMENT.test(location) &&
            zeros.some(
              (zero) =>
                holdsAt(location, zero.location, TAX_TOTAL_AMOUNT) &&
                zero.attributes['currencyID'] === currency,
            ),
        )
      );
    },
    reason:
      "A Saxon quirk of untyped comparison, not xs:double arithmetic. Comparing the untyped text of a value with a number, Saxon-HE 12 orders a negative zero below zero: `xs:untypedAtomic('-0.00') >= 0` is false, while `xs:double('-0.00') >= 0` is true, as XPath 3.1 requires once the text is cast. The validator reads -0.00 as the decimal zero. So where the Schematron compares the text with zero by `>=` or `<=`, the official validators, which run Saxon, fail a negative zero the validator passes: BR-27 (a line's cbc:PriceAmount), BR-28 (a price allowance's cbc:BaseAmount), BR-AF-05 to 07 and BR-AG-05 to 07 (`(cbc:Percent) >= 0`), and PEPPOL-EN16931-R055, whose `TaxAmount <= 0` and `>= 0` on the tax total in the tax currency both fail. The rules that cast first, `xs:decimal(cbc:Percent) = 0` (the Z, E, AE, G and IC categories), are safe, and `(cbc:Percent) > 0` (BR-S-05 to 07) is false for -0.00 on both sides (probe `standard-rate-negative-zero`). Matched only for those ids, when every location the library misses holds a negative zero at the value the rule compares (probes `line-price-negative-zero`, `tax-currency-negative-zero`).",
    title: 'a negative zero compared with zero as untyped text, which Saxon orders below zero',
  },
  {
    category: 'lexical-value',
    link: `${SOURCE}/packages/validator/src/engine/lexical.ts`,
    matches: (difference, document) => {
      const paths = LEXICALLY_SKIPPED[difference.id];
      if (
        paths === undefined ||
        (difference.kind !== 'missing' && difference.kind !== 'location') ||
        onlyInOurs(difference).length > 0
      ) {
        return false;
      }
      const lexical = document.issues
        .filter((issue) => issue.id === 'EINV-XSD-LEXICAL' && issue.severity === 'fatal')
        .map((issue) => canonicalLocation(issue.xpath));
      const missing = onlyInOracle(difference);
      return (
        missing.length > 0 &&
        missing.every((location) =>
          lexical.some((value) => paths.some((path) => holdsAt(location, value, path))),
        )
      );
    },
    reason:
      "PEPPOL-EN16931-R120 on a line whose allowance or charge has a cbc:ChargeIndicator that is not an xs:boolean (empty, say). The validator casts the indicator, the cast throws, and the engine skips the rule for that line, reporting the value once as EINV-XSD-LEXICAL (fatal), as the XSD would reject the document first. The Peppol Schematron compares the indicator as text, so it evaluates the rule anyway (an empty indicator is neither an allowance nor a charge) and fails it; the CEN file cannot cast the value and stops (the schematron-error entry). Matched only for the rules and value paths in LEXICALLY_SKIPPED, when every location the library misses is that rule's context holding such a value at the path it reads; a rule that does not read the value, a document-level rule say, is never explained. Both verdicts reject the document.",
    title: 'PEPPOL-EN16931-R120 skipped on a line whose charge indicator is not an xs:boolean',
  },
];

/**
 * The comparison policies: what `compare.ts` counts as equal.
 */
export const COMPARISON_POLICIES: readonly ComparisonPolicy[] = [
  {
    link: `${SOURCE}/tools/oracle/README.md`,
    reason:
      'A rule whose context is the document element (every UBL-CR rule, most BR, UBL-SR and national rules) fails at most once per document in the Schematron, at the root, while the parser reports a forbidden element once per occurrence, at the element, including below dropped elements. Such ids are compared as distinct (id, context) pairs, which for one document means reported or not.',
    title: 'document-element rules are compared as reported or not',
  },
  {
    link: `${SOURCE}/packages/parser/src/structural.ts`,
    reason:
      'UBL-DT-01, UBL-SR-12, 13, 19, 20 and 21 are reported by the parser (on the XML) and by the validator (on the model), each context once. validateXml() returns their union, so the union is compared.',
    title: 'shared structural ids are compared as their union',
  },
  {
    link: `${SOURCE}/packages/validator/src/rules/peppol/common.ts`,
    reason:
      'PEPPOL-COMMON-R048 is commented out in the pinned Peppol Schematron (status `disabled` in the rule index) and not implemented, so neither side reports it; packages/validator/test/intentional-differences.ts records it for the coverage gate.',
    title: 'PEPPOL-COMMON-R048 is disabled upstream',
  },
  {
    link: `${SOURCE}/tools/oracle/README.md`,
    reason:
      'UBL-CR-674 and UBL-SR-23 name paths UBL 2.1 does not define (UNREACHABLE_UPSTREAM in packages/validator/test/intentional-differences.ts). The probes put those non-UBL elements in a document anyway, and the parser and the Schematron agree on them.',
    title: 'UBL-CR-674 and UBL-SR-23 are unreachable on schema-valid documents',
  },
  {
    link: `${SOURCE}/tools/oracle/README.md`,
    reason:
      'The official verdict validates against the pinned UBL 2.1 XSDs with xmllint, independently of the library, then applies the Schematron. A document the XSD rejects is a verdict difference only when the library accepts it, or when the library rejects an XSD-valid document the Schematron accepts through its structural checks alone; either is recorded as an `(xsd)` difference that must be explained.',
    title: 'the XSD step is run for real, and compared only through the verdict',
  },
];
