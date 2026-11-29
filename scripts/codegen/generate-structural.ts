/**
 * Generates `packages/parser/src/generated/structural.generated.ts`: the tables the parser uses to
 * report the UBL syntax rules of EN 16931 while it walks the document.
 *
 * Three of the four UBL families are structural in the literal sense - they are about which
 * elements and attributes may appear at all, which is something only the XML shows:
 *
 * - `UBL-CR-xxx` forbids an element the Peppol subset does not use (`not(cbc:UUID)`). The parser
 *   matches the element path it just walked against {@link UBL_CR_TABLE}.
 * - `UBL-SR-xx` caps how often an element may appear inside a Schematron rule context
 *   (`count(...) <= 1`, the equivalent `not(...) or count(...) = 1`, and `count(...) = 1`, whose
 *   lower bound the parser checks too). The parser counts every occurrence per context element,
 *   the ones it drops included, because only the XML shows them all.
 * - `UBL-DT-08..28` and `UBL-CR-648..682` forbid an attribute (`not(//@schemeName)`).
 *
 * A handful of asserts in those families are not mechanical - `UBL-SR-43` compares values,
 * `UBL-DT-01` counts decimals - and are listed by id for the validator to implement instead.
 * `UBL-SR-19`, `20` and `21` are split: the tables take their count, the validator the value
 * comparison they AND it with. `UBL-SR-12` and `13` are in the tables and in the validator, which
 * checks them for a document built in code. Everything else must classify: an assert this
 * generator cannot place makes it throw with the id and the test, so a specification bump is
 * reviewed rather than silently half-implemented.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { Generator } from '../lib/codegen.ts';
import type { SpecSeverity } from './generate-rule-index.ts';
import type { SchAssert, SchDocument } from './lib/sch.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { stripRuleIdPrefix } from './generate-rule-index.ts';
import { SCHEMATRON_NOTICE } from './lib/notices.ts';
import { compareRuleIds, normalizeSpace, readSchematron, schSources } from './lib/sch.ts';

/** Directory holding the parser's generated tables. */
export const PARSER_GENERATED_DIR = 'packages/parser/src/generated';

/** The generated module of structural tables. */
export const STRUCTURAL_PATH = `${PARSER_GENERATED_DIR}/structural.generated.ts`;

const GENERATOR = 'scripts/codegen/generate-structural.ts';

/** The Schematron context of the rules that carry the CR and DT asserts. */
const ROOT_CONTEXT = '/ubl:Invoice | /cn:CreditNote';

/** A condition the tables cannot express, which the parser hard-codes against this marker. */
export type UblCrSpecial =
  'document-type-code-130' | 'document-type-code-not-130' | 'payment-due-date' | 'ubl-version';

/** A forbidden element. */
export interface UblCrRule {
  /** Whether the path may match at any depth (`//`) rather than from the document root. */
  readonly anywhere: boolean;
  /** Rule id. */
  readonly id: string;
  /** Qualified element names, outermost first. */
  readonly segments: readonly string[];
  /** A condition that narrows when the rule fires. */
  readonly special: UblCrSpecial | undefined;
}

/** A forbidden attribute, on the element the path selects. */
export interface UblCrAttributeRule extends UblCrRule {
  /** Local name of the attribute. */
  readonly attribute: string;
}

/**
 * A predicate of a counted path, which the parser hard-codes against this marker: on the parent of
 * the counted element (`tax-scheme-vat`, `tax-scheme-not-vat`) or on the element itself
 * (`scheme-id-not-sepa`).
 */
export type UblSrSpecial = 'scheme-id-not-sepa' | 'tax-scheme-not-vat' | 'tax-scheme-vat';

/** A capped-cardinality rule. */
export interface UblSrRule {
  /** Whether the context is matched at any depth (every relative context is). */
  readonly anywhere: boolean;
  /** Local name of the attribute being counted, when the rule counts attributes. */
  readonly attribute: string | undefined;
  /** `cbc:ChargeIndicator` the context element must carry, when the context has that predicate. */
  readonly chargeIndicator: boolean | undefined;
  /** Qualified element names of the counted path, relative to the context. */
  readonly childSegments: readonly string[];
  /**
   * Qualified element names selecting the context element, outermost first; empty means the document
   * element. A non-empty path matches a *suffix* at any depth, because that is what a Schematron
   * rule context does.
   */
  readonly contextSegments: readonly string[];
  /** Rule id. */
  readonly id: string;
  /** How many occurrences are allowed. */
  readonly max: number;
  /** How many occurrences are required, for a `count(path) = n` assert; `undefined` otherwise. */
  readonly min: number | undefined;
  /** A predicate the counted path puts on the counted element or its parent. */
  readonly special: UblSrSpecial | undefined;
}

/** A forbidden attribute, anywhere in the document. */
export interface UblDtAttributeRule {
  /** Qualified names of the elements that may still carry it. */
  readonly allowedOn: readonly string[] | undefined;
  /** Rule id. */
  readonly id: string;
}

/** What a table row says when it fires, verbatim from the Schematron. */
export interface UblRuleInfo {
  /** The message, without its `[id]` prefix. */
  readonly message: string;
  /** The severity the specification flags the assert with. */
  readonly severity: SpecSeverity;
}

/** Everything the generator produces, before it is rendered. */
export interface StructuralTables {
  /** `UBL-CR` attribute rules. */
  readonly crAttributes: readonly UblCrAttributeRule[];
  /** `UBL-CR` element rules. */
  readonly crElements: readonly UblCrRule[];
  /** `UBL-DT` attribute rules, keyed by attribute name. */
  readonly dtAttributes: Readonly<Record<string, UblDtAttributeRule>>;
  /** `UBL-DT` rules the validator implements. */
  readonly dtBespoke: readonly string[];
  /** Message and severity of every rule the tables above name, keyed by rule id. */
  readonly ruleInfo: Readonly<Record<string, UblRuleInfo>>;
  /** `UBL-SR` rules the validator implements. */
  readonly srBespoke: readonly string[];
  /** `UBL-SR` cardinality rules. */
  readonly srRules: readonly UblSrRule[];
}

/**
 * The `UBL-CR` asserts whose test is more than a path, mapped to the path they are about and the
 * marker the parser branches on. The test is repeated verbatim so that an upstream edit to the
 * condition fails this generator instead of quietly changing what the parser reports.
 */
const CONDITIONAL_CR: Readonly<
  Record<string, { path: string; special: UblCrSpecial; test: string }>
> = {
  'UBL-CR-002': {
    path: 'cbc:UBLVersionID',
    special: 'ubl-version',
    test: "not(cbc:UBLVersionID) or cbc:UBLVersionID = '2.1'",
  },
  'UBL-CR-412': {
    path: 'cac:PaymentMeans/cbc:PaymentDueDate',
    special: 'payment-due-date',
    test: 'not(cac:PaymentMeans/cbc:PaymentDueDate) or ../cn:CreditNote',
  },
};

/** An upstream typo in a `UBL-CR` path: an element named with a prefix whose namespace lacks it. */
export interface SegmentQuirk {
  /**
   * The element the assert means, or `undefined` when UBL 2.1 has no such element and the row is
   * kept as written.
   */
  readonly corrected: string | undefined;
  /** Why, for the review of a specification bump. */
  readonly reason: string;
  /** The assert's test, verbatim, so that an upstream fix fails this generator instead. */
  readonly test: string;
  /** The misnamed segment, as the Schematron writes it. */
  readonly written: string;
}

/**
 * The `UBL-CR` asserts whose paths name an element the pinned UBL 2.1 schemas do not declare in
 * that namespace, keyed by rule id. {@link requireDeclaredSegments} fails codegen on any other.
 *
 * - `UBL-CR-629` and `UBL-CR-630` write `cbc:ValidityPeriod` and `cbc:PriceList`, which UBL 2.1
 *   declares only as `cac:`. As written, the Schematron never fires them. The schema-valid
 *   `cac:Price/cac:ValidityPeriod` and `cac:Price/cac:PriceList` have no place in the Peppol model
 *   either, so the tables match the `cac:` elements and the parser reports them as the warning
 *   these rules describe, not as a fatal unknown element. This is a deliberate difference from the
 *   Schematron, which the oracle must allow.
 * - `UBL-CR-674` writes `cbc:PrimaryAccountNumber/@schemeID`, but UBL 2.1 has only
 *   `cbc:PrimaryAccountNumberID`. No schema-valid document can trigger it, so the row is kept as
 *   written and fires exactly where the Schematron would. The coverage gate records it as
 *   unreachable.
 */
export const SEGMENT_QUIRKS: Readonly<Record<string, SegmentQuirk>> = {
  'UBL-CR-629': {
    corrected: 'cac:ValidityPeriod',
    reason: 'UBL 2.1 declares ValidityPeriod only in the cac namespace',
    test: 'not((cac:InvoiceLine|cac:CreditNoteLine)/cac:Price/cbc:ValidityPeriod)',
    written: 'cbc:ValidityPeriod',
  },
  'UBL-CR-630': {
    corrected: 'cac:PriceList',
    reason: 'UBL 2.1 declares PriceList only in the cac namespace',
    test: 'not((cac:InvoiceLine|cac:CreditNoteLine)/cac:Price/cbc:PriceList)',
    written: 'cbc:PriceList',
  },
  'UBL-CR-674': {
    corrected: undefined,
    reason:
      'UBL 2.1 has no PrimaryAccountNumber element, only cbc:PrimaryAccountNumberID, so the assert never fires on a schema-valid document',
    test: 'not(//cbc:PrimaryAccountNumber/@schemeID)',
    written: 'cbc:PrimaryAccountNumber',
  },
};

/** The predicates a `UBL-CR` path may carry, mapped to the marker the parser branches on. */
const PREDICATE_SPECIALS: Readonly<Record<string, UblCrSpecial>> = {
  "[cbc:DocumentTypeCode != '130' or not(cbc:DocumentTypeCode)]": 'document-type-code-not-130',
  "[cbc:DocumentTypeCode = '130']": 'document-type-code-130',
};

/** Where in a counted path a predicate the parser evaluates sits. */
type PredicateStep = 'counted' | 'parent';

/**
 * The predicates a `UBL-SR` counted path may carry, verbatim after `normalize-space`, mapped to the
 * marker the parser branches on and the step the predicate must sit on. Any other predicate, or
 * one on another step, fails this generator.
 *
 * - `tax-scheme-vat` and `tax-scheme-not-vat` filter the `cac:PartyTaxScheme` whose
 *   `cbc:CompanyID` `UBL-SR-12`, `13` and `18` count. Only the parser can count them all: the
 *   model holds one customer and two supplier tax schemes, and drops the rest (the validator still
 *   counts the supplier's two for a document built in code, see {@link MODEL_CHECKED_SR}).
 * - `scheme-id-not-sepa` filters the payee identifiers `UBL-SR-20` counts.
 */
export const COUNTED_PREDICATES: Readonly<
  Record<string, { special: UblSrSpecial; step: PredicateStep }>
> = {
  "[cac:TaxScheme/upper-case(cbc:ID)!='VAT']": { special: 'tax-scheme-not-vat', step: 'parent' },
  "[cac:TaxScheme/upper-case(cbc:ID)='VAT']": { special: 'tax-scheme-vat', step: 'parent' },
  "[upper-case(@schemeID) != 'SEPA']": { special: 'scheme-id-not-sepa', step: 'counted' },
};

/**
 * `(cac:PartyName/cbc:Name) != (../cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName)`:
 * the payee is not the seller, which the validator checks against the model.
 */
const PAYEE_IS_NOT_SELLER =
  '((cac:PartyName/cbc:Name) != (../cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName))';

/**
 * The `UBL-SR` asserts of the form `(count(path) <= n) and (condition)`, mapped to their condition,
 * verbatim. They are split: the parser tables take the count, because only the XML shows every
 * occurrence, and the validator checks the condition against the model. Every id here is also in
 * {@link BESPOKE_SR}; an upstream edit to a condition fails this generator.
 */
export const SPLIT_SR: Readonly<Record<string, string>> = {
  'UBL-SR-19': PAYEE_IS_NOT_SELLER,
  'UBL-SR-20': PAYEE_IS_NOT_SELLER,
  'UBL-SR-21': PAYEE_IS_NOT_SELLER,
};

/** The predicates a `UBL-SR` context may carry, mapped to the `cbc:ChargeIndicator` they require. */
const CONTEXT_PREDICATES: Readonly<Record<string, boolean>> = {
  '[cbc:ChargeIndicator = false()]': false,
  '[cbc:ChargeIndicator = true()]': true,
};

/**
 * `UBL-SR` asserts the validator implements against the model. Most are not a cardinality cap the
 * tables can express: they compare values, filter with a predicate the parser does not evaluate,
 * count distinct values or require an element. The ones in {@link SPLIT_SR} and
 * {@link MODEL_CHECKED_SR} are tabled as well, and reported by both packages.
 */
export const BESPOKE_SR: readonly string[] = [
  'UBL-SR-04',
  'UBL-SR-07',
  'UBL-SR-12',
  'UBL-SR-13',
  'UBL-SR-19',
  'UBL-SR-20',
  'UBL-SR-21',
  'UBL-SR-29',
  'UBL-SR-43',
  'UBL-SR-44',
  'UBL-SR-47',
  'UBL-SR-53',
];

/**
 * The `UBL-SR` caps the parser tables in full and the validator checks against the model too,
 * because a document built in code can break them: the model holds two supplier tax schemes, which
 * can both be VAT, or both not. The parser owns a parsed document, counting on the XML, the
 * occurrences the model drops included. The validator owns a document built in code, and skips a
 * document the parser reported the id for. Every id here is also in {@link BESPOKE_SR}.
 */
export const MODEL_CHECKED_SR: readonly string[] = ['UBL-SR-12', 'UBL-SR-13'];

/**
 * The `UBL-SR` asserts of the form `count(path) = n`, which the parser owns whole: it counts the
 * path per context element, the occurrences it drops included, and reports a context with more
 * than `n` or fewer than `n`. Listed so that a new assert of this form is reviewed; none of them is
 * in {@link BESPOKE_SR}. `UBL-SR-48` needs no model check: a canonical line holds exactly one
 * classified tax category, and a line of an `Unchecked*` document without one fails `BR-CO-04`.
 */
export const LOWER_BOUND_SR: readonly string[] = ['UBL-SR-48'];

/**
 * `UBL-DT` asserts that are about a value rather than about an attribute being present at all:
 * `UBL-DT-01` counts the decimals of an amount, `UBL-DT-06`/`07` require an attribute rather than
 * forbidding one.
 */
export const BESPOKE_DT: readonly string[] = ['UBL-DT-01', 'UBL-DT-06', 'UBL-DT-07'];

/**
 * Bespoke asserts the parser still words: it reports `UBL-DT-01` on the amounts inside an element
 * it dropped, which the validator never sees.
 */
export const PARSER_WORDED_BESPOKE: readonly string[] = ['UBL-DT-01'];

/**
 * Whether a rule id is one the parser reports from these tables rather than one the validator
 * implements: every `UBL-CR`, `UBL-SR` and `UBL-DT` id except the bespoke ones. The rule-index
 * generator uses this to keep the table-driven messages out of the validator's runtime bundle.
 *
 * @param id - Rule id.
 * @returns `true` for a table-driven structural rule.
 * @example
 * ```ts
 * isStructuralTableRule('UBL-CR-001'); // true
 * isStructuralTableRule('UBL-SR-19'); // false, bespoke
 * isStructuralTableRule('BR-01'); // false
 * ```
 */
export function isStructuralTableRule(id: string): boolean {
  return /^UBL-(CR|SR|DT)-/.test(id) && !BESPOKE_SR.includes(id) && !BESPOKE_DT.includes(id);
}

/** `cac:Party`, `cbc:ID`, ... - a qualified element name, optionally with a predicate. */
const ELEMENT_STEP = /^([A-Za-z][\w.-]*):([A-Za-z][\w.-]*)(\[.*\])?$/;

/**
 * The prefixes the Schematron binds to the UBL namespaces an element can be in: the parser writes
 * an element's segment with the same prefix, so a row matches only the element it names.
 */
const UBL_PREFIXES: ReadonlySet<string> = new Set(['cac', 'cbc', 'ext']);

/** `(cac:InvoiceLine|cac:CreditNoteLine)` - the step that matches an invoice or a credit note line. */
const UNION_STEP = /^\(([^()|]+)\|([^()|]+)\)$/;

/** `@schemeID` - an attribute step, always last. */
const ATTRIBUTE_STEP = /^@([\w.-]+)$/;

/** `not(...)` around the whole test. */
const NOT = /^not\((.*)\)$/;

/** `(count(path) <= 2)` - a cardinality cap. */
const COUNT = /^\(?\s*count\((.+?)\)\s*<=\s*(\d+)\s*\)?$/;

/** `count(path) = 1` - a cardinality cap that also requires the element. */
const COUNT_EXACTLY = /^\(?\s*count\((.+?)\)\s*=\s*(\d+)\s*\)?$/;

/** `not(path) or count(path) = 1` - absent or once, which is a cap of one. */
const ABSENT_OR_ONCE = /^\(?\s*not\((.+?)\)\s+or\s+count\((.+?)\)\s*=\s*1\s*\)?$/;

/** `not(//@schemeName)` - a forbidden attribute. */
const FORBIDDEN_ATTRIBUTE = /^not\(\/\/@([\w.-]+)\)$/;

/** `count(//@name) - count(//cbc:PaymentMeansCode/@name) <= 0` - forbidden except on one element. */
const FORBIDDEN_ATTRIBUTE_EXCEPT =
  /^count\(\/\/@([\w.-]+)\)\s*-\s*count\(\/\/([A-Za-z][\w.-]*:[A-Za-z][\w.-]*)\/@([\w.-]+)\)\s*<=\s*0$/;

/** One location step, after the prefixes have been dropped. */
interface PathStep {
  /** The local names this step matches - two when the step is the invoice/credit note union. */
  readonly names: readonly string[];
  /** The step's predicate, verbatim, when it has one. */
  readonly predicate: string | undefined;
}

/** A location path, split into what the tables need. */
export interface ParsedPath {
  /** Whether the path is anchored at the document root or matches at any depth. */
  readonly anywhere: boolean;
  /** Local name of the attribute the path ends on, when it selects an attribute. */
  readonly attribute: string | undefined;
  /** The element steps. */
  readonly steps: readonly PathStep[];
}

/**
 * Parses an XPath location path into element steps, keeping each element's qualified name.
 *
 * Local names are not enough: the pinned Schematron has both `cac:ValidityPeriod` and
 * `cbc:ValidityPeriod`, and an element in another namespace must not match a rule about a UBL one.
 * The prefixes are the ones the Schematron binds to the UBL namespaces, which the parser writes
 * the same way.
 *
 * @param path - The location path, e.g. `//cac:Price/cac:AllowanceCharge/cbc:PerUnitAmount`.
 * @param context - What is being parsed, used in the error message.
 * @returns The parsed path.
 * @throws {Error} When a step is not a qualified name, an invoice/credit note union or an
 *   attribute, or when its prefix is not `cac`, `cbc` or `ext`.
 * @example
 * ```ts
 * parsePath('cac:InvoicePeriod/cbc:StartTime', 'UBL-CR-012').steps; // [{ names: ['cac:InvoicePeriod'] }, ...]
 * ```
 */
export function parsePath(path: string, context: string): ParsedPath {
  const anywhere = path.startsWith('//');
  const rest = anywhere ? path.slice(2) : path;
  const steps: PathStep[] = [];
  let attribute: string | undefined;

  const parts = splitSteps(rest);
  for (const [index, part] of parts.entries()) {
    const trimmed = part.trim();
    const asAttribute = ATTRIBUTE_STEP.exec(trimmed);
    if (asAttribute !== null) {
      if (index !== parts.length - 1) {
        throw new Error(`${context}: attribute step \`${trimmed}\` is not last in \`${path}\`.`);
      }
      attribute = String(asAttribute[1]);
      continue;
    }
    steps.push(parseStep(trimmed, path, context));
  }

  return { anywhere, attribute, steps };
}

/**
 * Splits a location path at the `/` that separate its steps, leaving the ones inside a predicate
 * (`cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)='VAT']`) or a union alone.
 *
 * @param path - The location path, without a leading `//`.
 * @returns The steps, as written.
 */
function splitSteps(path: string): string[] {
  const steps: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < path.length; index += 1) {
    const char = path.charAt(index);
    if (char === '[' || char === '(') {
      depth += 1;
    } else if (char === ']' || char === ')') {
      depth -= 1;
    } else if (char === '/' && depth === 0) {
      steps.push(path.slice(start, index));
      start = index + 1;
    }
  }
  steps.push(path.slice(start));
  return steps;
}

/**
 * Parses one location step.
 *
 * @param step - The step, e.g. `cac:Item` or `(cac:InvoiceLine|cac:CreditNoteLine)`.
 * @param path - The whole path, used in the error message.
 * @param context - What is being parsed, used in the error message.
 * @returns The step's local names and predicate.
 * @throws {Error} When the step is not a form the tables can express.
 */
function parseStep(step: string, path: string, context: string): PathStep {
  const union = UNION_STEP.exec(step);
  if (union !== null) {
    return {
      names: [union[1], union[2]].map((name) => qualifiedName(String(name), path, context)),
      predicate: undefined,
    };
  }

  const element = ELEMENT_STEP.exec(step);
  if (element === null) {
    throw new Error(
      `${context}: cannot read step \`${step}\` of \`${path}\`. Teach ${GENERATOR} about it.`,
    );
  }
  return { names: [ublName(element, path, context)], predicate: element[3] };
}

/**
 * The qualified name of a union member.
 *
 * @param name - The qualified name, e.g. `cac:InvoiceLine`.
 * @param path - The whole path, used in the error message.
 * @param context - What is being parsed, used in the error message.
 * @returns The qualified name.
 * @throws {Error} When the name is not qualified, or its prefix is not a UBL one.
 */
function qualifiedName(name: string, path: string, context: string): string {
  const element = ELEMENT_STEP.exec(name.trim());
  if (element === null) {
    throw new Error(`${context}: cannot read name \`${name}\` of \`${path}\`.`);
  }
  return ublName(element, path, context);
}

/**
 * The qualified name an element step matched, checked to use a prefix the parser knows the
 * namespace of.
 *
 * @param step - The match of {@link ELEMENT_STEP}.
 * @param path - The whole path, used in the error message.
 * @param context - What is being parsed, used in the error message.
 * @returns The qualified name, without its predicate.
 * @throws {Error} When the prefix is not `cac`, `cbc` or `ext`.
 */
function ublName(step: RegExpExecArray, path: string, context: string): string {
  const prefix = String(step[1]);
  if (!UBL_PREFIXES.has(prefix)) {
    throw new Error(
      `${context}: prefix \`${prefix}\` in \`${path}\` is not cac, cbc or ext. Teach ${GENERATOR} and the parser about it.`,
    );
  }
  return `${prefix}:${String(step[2])}`;
}

/**
 * Expands a parsed path into one segment list per union member.
 *
 * `(cac:InvoiceLine|cac:CreditNoteLine)/cbc:UUID` is one assert about two documents, so it becomes
 * two rows: the parser matches paths, not XPath unions.
 *
 * @param parsed - The parsed path.
 * @returns One list of local names per combination, in document order.
 * @example
 * ```ts
 * expandPath(parsePath('(cac:InvoiceLine|cac:CreditNoteLine)/cbc:UUID', 'x'));
 * // [['cac:InvoiceLine', 'cbc:UUID'], ['cac:CreditNoteLine', 'cbc:UUID']]
 * ```
 */
export function expandPath(parsed: ParsedPath): string[][] {
  let expanded: string[][] = [[]];
  for (const step of parsed.steps) {
    expanded = step.names.flatMap((name) => expanded.map((segments) => [...segments, name]));
  }
  return expanded;
}

/**
 * The marker a path's predicates map to.
 *
 * @param parsed - The parsed path.
 * @param assert - The assert being classified.
 * @returns The marker, or `undefined` when the path has no predicate.
 * @throws {Error} When a predicate has no marker, or the path has more than one.
 */
function predicateSpecial(parsed: ParsedPath, assert: SchAssert): UblCrSpecial | undefined {
  const predicates = parsed.steps
    .map((step) => step.predicate)
    .filter((predicate): predicate is string => predicate !== undefined);

  if (predicates.length === 0) {
    return undefined;
  }
  if (predicates.length > 1) {
    throw new Error(unclassified(assert, 'it has more than one predicate'));
  }

  const special = PREDICATE_SPECIALS[normalizeSpace(String(predicates[0]))];
  if (special === undefined) {
    throw new Error(unclassified(assert, `predicate \`${String(predicates[0])}\` is unknown`));
  }
  return special;
}

/**
 * The error an assert the generator cannot place produces.
 *
 * @param assert - The assert.
 * @param reason - What went wrong.
 * @returns The message.
 */
function unclassified(assert: SchAssert, reason: string): string {
  return `${assert.id}: ${reason}. Test: \`${assert.test}\`. Classify it in ${GENERATOR}.`;
}

/**
 * Splits a Schematron rule context into its alternatives.
 *
 * @param context - The `@context` of the rule.
 * @returns The trimmed alternatives.
 */
function contextAlternatives(context: string): string[] {
  return context.split('|').map((alternative) => alternative.trim());
}

/**
 * Applies the segment quirk of an assert, when it has one: checks that its test is still the one
 * the quirk was written for, and replaces the misnamed element with the one the assert means.
 *
 * @param assert - The assert.
 * @param paths - Its expanded paths, as written.
 * @returns The paths the tables use.
 * @throws {Error} When the assert's test changed upstream.
 */
function applyQuirk(assert: SchAssert, paths: string[][]): string[][] {
  const quirk = SEGMENT_QUIRKS[assert.id];
  if (quirk === undefined) {
    return paths;
  }
  if (quirk.test !== assert.test) {
    throw new Error(unclassified(assert, 'its condition changed upstream'));
  }
  const { corrected, written } = quirk;
  return corrected === undefined
    ? paths
    : paths.map((segments) =>
        segments.map((segment) => (segment === written ? corrected : segment)),
      );
}

/**
 * Turns a `UBL-CR` assert into table rows.
 *
 * @param assert - The assert.
 * @returns One row per union member; attribute rules carry their attribute name.
 * @throws {Error} When the assert is not a forbidden path.
 */
function classifyCr(assert: SchAssert): (UblCrAttributeRule | UblCrRule)[] {
  const conditional = CONDITIONAL_CR[assert.id];
  if (conditional !== undefined) {
    if (conditional.test !== assert.test) {
      throw new Error(unclassified(assert, 'its condition changed upstream'));
    }
    const parsed = parsePath(conditional.path, assert.id);
    return expandPath(parsed).map((segments) => ({
      anywhere: parsed.anywhere,
      id: assert.id,
      segments,
      special: conditional.special,
    }));
  }

  const forbidden = NOT.exec(assert.test);
  if (forbidden === null) {
    throw new Error(unclassified(assert, 'its test is not `not(path)`'));
  }

  const parsed = parsePath(String(forbidden[1]), assert.id);
  const special = predicateSpecial(parsed, assert);
  const { attribute } = parsed;

  return applyQuirk(assert, expandPath(parsed)).map((segments) =>
    attribute === undefined
      ? { anywhere: parsed.anywhere, id: assert.id, segments, special }
      : { anywhere: parsed.anywhere, attribute, id: assert.id, segments, special },
  );
}

/**
 * Splits a test at its top-level `and`.
 *
 * @param test - The test.
 * @returns The two operands, or `undefined` when the test is not a conjunction.
 */
function splitConjunction(test: string): [string, string] | undefined {
  let depth = 0;
  for (let index = 0; index < test.length; index += 1) {
    const char = test.charAt(index);
    if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
    } else if (depth === 0 && test.startsWith(' and ', index)) {
      return [test.slice(0, index).trim(), test.slice(index + ' and '.length).trim()];
    }
  }
  return undefined;
}

/**
 * The part of a `UBL-SR` test the tables count: the whole test, or the count of an assert in
 * {@link SPLIT_SR}, once the condition it is ANDed with is checked to be the one the validator
 * implements.
 *
 * @param assert - The assert.
 * @returns The cap part of the test.
 * @throws {Error} When a split assert is no longer `(count) and (its condition)`.
 */
function capTestOf(assert: SchAssert): string {
  const condition = SPLIT_SR[assert.id];
  if (condition === undefined) {
    return assert.test;
  }
  const operands = splitConjunction(assert.test);
  if (operands === undefined || normalizeSpace(operands[1]) !== normalizeSpace(condition)) {
    throw new Error(unclassified(assert, 'its condition changed upstream'));
  }
  return operands[0];
}

/**
 * Reads the counted path and the bounds of a `UBL-SR` cap.
 *
 * @param assert - The assert.
 * @param test - Its cap part (see {@link capTestOf}).
 * @returns The counted path, as written, how many occurrences it allows and, for
 *   `count(path) = n`, how many it requires.
 * @throws {Error} When the test is not one of the cap forms, when `not(path) or count(path) = 1`
 *   names two paths, or when `count(path) = n` is not listed in {@link LOWER_BOUND_SR}.
 */
function readCap(
  assert: SchAssert,
  test: string,
): { max: number; min: number | undefined; path: string } {
  const atMost = COUNT.exec(test);
  if (atMost !== null) {
    return { max: Number(atMost[2]), min: undefined, path: String(atMost[1]) };
  }

  const absentOrOnce = ABSENT_OR_ONCE.exec(test);
  if (absentOrOnce !== null) {
    const [, absent, counted] = absentOrOnce.map((part) => normalizeSpace(part));
    if (absent !== counted) {
      throw new Error(
        unclassified(
          assert,
          `it tests \`${String(absent)}\` for absence but counts \`${String(counted)}\``,
        ),
      );
    }
    return { max: 1, min: undefined, path: String(counted) };
  }

  const exactly = COUNT_EXACTLY.exec(test);
  if (exactly === null) {
    throw new Error(
      unclassified(
        assert,
        'its test is not `count(path) <= n`, `count(path) = n` or `not(path) or count(path) = 1`',
      ),
    );
  }
  if (!LOWER_BOUND_SR.includes(assert.id)) {
    throw new Error(
      unclassified(
        assert,
        'its test also requires the element. List it in LOWER_BOUND_SR once the parser checks its lower bound',
      ),
    );
  }
  const bound = Number(exactly[2]);
  return { max: bound, min: bound, path: String(exactly[1]) };
}

/**
 * The marker of the predicate a counted path carries.
 *
 * @param counted - The counted path.
 * @param assert - The assert being classified.
 * @returns The marker, or `undefined` when the path has no predicate.
 * @throws {Error} When the path has more than one predicate, one {@link COUNTED_PREDICATES} does
 *   not know, or a known one on another step.
 */
function countedSpecial(counted: ParsedPath, assert: SchAssert): UblSrSpecial | undefined {
  const [first, second] = counted.steps.flatMap((step, index) =>
    step.predicate === undefined ? [] : [{ index, predicate: normalizeSpace(step.predicate) }],
  );
  if (first === undefined) {
    return undefined;
  }
  if (second !== undefined) {
    throw new Error(unclassified(assert, 'the counted path has more than one predicate'));
  }

  const { index, predicate } = first;
  const known = COUNTED_PREDICATES[predicate];
  if (known === undefined) {
    throw new Error(
      unclassified(
        assert,
        `the counted path has a predicate the parser does not evaluate, \`${predicate}\``,
      ),
    );
  }
  if (index !== counted.steps.length - (known.step === 'counted' ? 1 : 2)) {
    throw new Error(
      unclassified(assert, `predicate \`${predicate}\` is not on the ${known.step} step`),
    );
  }
  return known.special;
}

/**
 * Turns a `UBL-SR` assert into table rows.
 *
 * @param assert - The assert.
 * @returns One row per context alternative.
 * @throws {Error} When the assert is not a cardinality cap the tables can express.
 */
function classifySr(assert: SchAssert): UblSrRule[] {
  const { max, min, path } = readCap(assert, capTestOf(assert));

  const counted = parsePath(path, assert.id);
  if (counted.anywhere) {
    throw new Error(unclassified(assert, 'the counted path is a descendant path'));
  }
  if (counted.steps.some((step) => step.names.length > 1)) {
    throw new Error(unclassified(assert, 'the counted path is a union'));
  }
  const special = countedSpecial(counted, assert);
  const childSegments = expandPath(counted).flat();

  const contexts = ruleContexts(assert);
  if (min !== undefined && contexts.some(({ chargeIndicator }) => chargeIndicator !== undefined)) {
    throw new Error(unclassified(assert, 'its lower bound sits on a context with a predicate'));
  }

  return contexts.map(({ chargeIndicator, segments }) => ({
    anywhere: segments.length > 0,
    attribute: counted.attribute,
    chargeIndicator,
    childSegments,
    contextSegments: segments,
    id: assert.id,
    max,
    min,
    special,
  }));
}

/**
 * The contexts a rule fires in: the document element, or one entry per context alternative.
 *
 * @param assert - The assert being classified.
 * @returns The context segments and the `cbc:ChargeIndicator` each one requires.
 * @throws {Error} When the context is neither the document element nor a plain path.
 */
function ruleContexts(
  assert: SchAssert,
): { chargeIndicator: boolean | undefined; segments: string[] }[] {
  if (assert.context === ROOT_CONTEXT) {
    return [{ chargeIndicator: undefined, segments: [] }];
  }
  return contextAlternatives(assert.context).flatMap((alternative) =>
    relativeContext(alternative, assert),
  );
}

/**
 * Reads one alternative of a relative rule context into the segments that select it.
 *
 * A descendant alternative (`//cac:Address`) selects the same elements as a relative one
 * (`cac:Address`): a rule context is a match pattern, which matches at any depth either way.
 *
 * @param alternative - One alternative of the `@context`, e.g. `cac:PaymentMeans`.
 * @param assert - The assert being classified.
 * @returns The context segments and the `cbc:ChargeIndicator` its predicate requires.
 * @throws {Error} When the alternative is absolute or carries an unknown predicate.
 */
function relativeContext(
  alternative: string,
  assert: SchAssert,
): { chargeIndicator: boolean | undefined; segments: string[] }[] {
  if (alternative.startsWith('/') && !alternative.startsWith('//')) {
    throw new Error(unclassified(assert, `context \`${assert.context}\` is not the document`));
  }

  const parsed = parsePath(alternative, assert.id);
  const predicates = parsed.steps
    .map((step) => step.predicate)
    .filter((predicate): predicate is string => predicate !== undefined);

  if (predicates.length > 1) {
    throw new Error(unclassified(assert, 'its context has more than one predicate'));
  }

  const chargeIndicator =
    predicates.length === 0 ? undefined : CONTEXT_PREDICATES[normalizeSpace(String(predicates[0]))];
  if (predicates.length === 1 && chargeIndicator === undefined) {
    throw new Error(
      unclassified(assert, `context predicate \`${String(predicates[0])}\` is unknown`),
    );
  }

  return expandPath(parsed).map((segments) => ({ chargeIndicator, segments }));
}

/**
 * Turns a `UBL-DT` assert into an attribute-table entry.
 *
 * @param assert - The assert.
 * @returns The attribute name and its entry.
 * @throws {Error} When the assert is neither a forbidden attribute nor a known bespoke rule.
 */
function classifyDt(assert: SchAssert): { attribute: string; rule: UblDtAttributeRule } {
  const forbidden = FORBIDDEN_ATTRIBUTE.exec(assert.test);
  if (forbidden !== null) {
    return { attribute: String(forbidden[1]), rule: { allowedOn: undefined, id: assert.id } };
  }

  const except = FORBIDDEN_ATTRIBUTE_EXCEPT.exec(assert.test);
  if (except === null) {
    throw new Error(unclassified(assert, 'its test does not forbid an attribute'));
  }
  if (except[1] !== except[3]) {
    throw new Error(unclassified(assert, 'it counts two different attributes'));
  }
  return {
    attribute: String(except[1]),
    rule: { allowedOn: [String(except[2])], id: assert.id },
  };
}

/**
 * Builds every structural table from the CEN Schematron.
 *
 * @param document - The parsed CEN file.
 * @returns The tables.
 * @throws {Error} When an assert cannot be classified, a bespoke id is no longer in the file, or
 *   two rules claim the same element path.
 * @example
 * ```ts
 * buildStructuralTables(readSchematron('cen')).crElements.length; // 783
 * ```
 */
export function buildStructuralTables(document: SchDocument): StructuralTables {
  const crElements: UblCrRule[] = [];
  const crAttributes: UblCrAttributeRule[] = [];
  const srRules: UblSrRule[] = [];
  const dtAttributes: Record<string, UblDtAttributeRule> = {};
  const ruleInfo: Record<string, UblRuleInfo> = {};

  const asserts = [...document.asserts]
    .filter((assert) => assert.status === 'active')
    .sort((a, b) => compareRuleIds(a.id, b.id));

  for (const assert of asserts) {
    const tabled =
      !BESPOKE_SR.includes(assert.id) ||
      SPLIT_SR[assert.id] !== undefined ||
      MODEL_CHECKED_SR.includes(assert.id);
    if (!tabled || BESPOKE_DT.includes(assert.id)) {
      if (PARSER_WORDED_BESPOKE.includes(assert.id)) {
        ruleInfo[assert.id] = {
          message: stripRuleIdPrefix(assert.id, assert.message),
          severity: severityOf(assert),
        };
      }
      continue;
    }

    if (assert.id.startsWith('UBL-CR-')) {
      requireRootContext(assert);
      for (const rule of classifyCr(assert)) {
        if ('attribute' in rule) {
          crAttributes.push(rule);
        } else {
          crElements.push(rule);
        }
      }
    } else if (assert.id.startsWith('UBL-SR-')) {
      srRules.push(...classifySr(assert));
    } else if (assert.id.startsWith('UBL-DT-')) {
      requireRootContext(assert);
      const { attribute, rule } = classifyDt(assert);
      if (dtAttributes[attribute] !== undefined) {
        throw new Error(unclassified(assert, `attribute \`${attribute}\` is already forbidden`));
      }
      dtAttributes[attribute] = rule;
    } else {
      continue;
    }

    ruleInfo[assert.id] = {
      message: stripRuleIdPrefix(assert.id, assert.message),
      severity: severityOf(assert),
    };
  }

  requireDistinctPaths(crElements);

  return {
    crAttributes,
    crElements,
    dtAttributes,
    dtBespoke: BESPOKE_DT,
    ruleInfo,
    srBespoke: BESPOKE_SR,
    srRules,
  };
}

/**
 * The severity an assert is flagged with.
 *
 * The parser reports a `UBL-CR` overwhelmingly as a warning and a `UBL-SR` as fatal, but two
 * `UBL-CR` asserts are fatal upstream, so the flag is read rather than assumed from the family.
 *
 * @param assert - The assert.
 * @returns Its severity.
 * @throws {Error} When the flag is neither `fatal` nor `warning`.
 */
function severityOf(assert: SchAssert): SpecSeverity {
  if (assert.flag !== 'fatal' && assert.flag !== 'warning') {
    throw new Error(unclassified(assert, `flag \`${assert.flag}\` is neither fatal nor warning`));
  }
  return assert.flag;
}

/**
 * Rejects a bespoke list that no longer matches the pinned Schematron.
 *
 * The lists name the asserts the parser tables deliberately do not cover. If one of those ids
 * disappears upstream the list is stale, and the validator would keep implementing a rule that no
 * longer exists.
 *
 * @param document - The parsed CEN file.
 * @throws {Error} When a listed id is not in the document.
 * @example
 * ```ts
 * requireBespokeRules(readSchematron('cen'));
 * ```
 */
export function requireBespokeRules(document: SchDocument): void {
  const present = new Set(document.asserts.map((assert) => assert.id));
  const missing = [...BESPOKE_SR, ...BESPOKE_DT, ...Object.keys(SEGMENT_QUIRKS)].filter(
    (id) => !present.has(id),
  );

  if (missing.length > 0) {
    throw new Error(
      `The pinned Schematron no longer has ${missing.join(', ')}. Update the bespoke lists in ${GENERATOR}.`,
    );
  }
}

/** The UBL 2.1 schema module that declares the global elements of each prefix the tables use. */
const UBL_ELEMENT_MODULES: Readonly<Record<string, string>> = {
  cac: 'common/UBL-CommonAggregateComponents-2.1.xsd',
  cbc: 'common/UBL-CommonBasicComponents-2.1.xsd',
  ext: 'common/UBL-CommonExtensionComponents-2.1.xsd',
};

/** The local names of the global elements each UBL namespace declares, keyed by prefix. */
export type UblDeclarations = ReadonlyMap<string, ReadonlySet<string>>;

/**
 * Reads the global element declarations of the UBL 2.1 namespaces the tables name elements in.
 *
 * @param read - Reads a file of the `ubl-2.1` spec source by its source-relative path.
 * @returns The declared local names, keyed by prefix.
 * @example
 * ```ts
 * readUblDeclarations((path) => readSpecFile('ubl-2.1', path)).get('cac')?.has('Price'); // true
 * ```
 */
export function readUblDeclarations(read: (path: string) => string): UblDeclarations {
  return new Map<string, ReadonlySet<string>>(
    Object.entries(UBL_ELEMENT_MODULES).map(([prefix, path]) => {
      const names = (parseXml(read(path)).root?.children ?? []).flatMap((child) => {
        const name =
          child instanceof XmlElement && child.name === 'xsd:element'
            ? child.attributes['name']
            : undefined;
        return name === undefined ? [] : [name];
      });
      return [prefix, new Set(names)];
    }),
  );
}

/**
 * Rejects a table segment that the pinned UBL 2.1 schemas do not declare in its prefix's namespace.
 *
 * The parser matches elements by namespace, so such a segment never matches anything. It is an
 * upstream typo, which {@link SEGMENT_QUIRKS} must either correct or record as unreachable.
 *
 * @param tables - The tables.
 * @param declarations - What the UBL 2.1 schemas declare.
 * @throws {Error} When a segment is undeclared and is not an unreachable quirk.
 * @example
 * ```ts
 * requireDeclaredSegments(tables, readUblDeclarations((path) => readSpecFile('ubl-2.1', path)));
 * ```
 */
export function requireDeclaredSegments(
  tables: StructuralTables,
  declarations: UblDeclarations,
): void {
  const rows = [
    ...[...tables.crElements, ...tables.crAttributes].map((rule) => ({
      id: rule.id,
      segments: rule.segments,
    })),
    ...tables.srRules.map((rule) => ({
      id: rule.id,
      segments: [...rule.contextSegments, ...rule.childSegments],
    })),
    ...Object.values(tables.dtAttributes).map((rule) => ({
      id: rule.id,
      segments: rule.allowedOn ?? [],
    })),
  ];

  const undeclared = new Set<string>();
  for (const { id, segments } of rows) {
    const quirk = SEGMENT_QUIRKS[id];
    for (const segment of segments) {
      const colon = segment.indexOf(':');
      const declared = declarations.get(segment.slice(0, colon))?.has(segment.slice(colon + 1));
      const unreachable =
        quirk !== undefined && quirk.corrected === undefined && quirk.written === segment;
      if (declared !== true && !unreachable) {
        undeclared.add(`${id} \`${segment}\``);
      }
    }
  }

  if (undeclared.size > 0) {
    throw new Error(
      `The pinned UBL 2.1 schemas do not declare ${[...undeclared].join(', ')} in that namespace. Correct the segment or record it in SEGMENT_QUIRKS in ${GENERATOR}.`,
    );
  }
}

/**
 * Rejects an assert whose rule does not sit on the document element.
 *
 * @param assert - The assert.
 * @throws {Error} When the context moved.
 */
function requireRootContext(assert: SchAssert): void {
  if (assert.context !== ROOT_CONTEXT) {
    throw new Error(unclassified(assert, `context \`${assert.context}\` is not the document`));
  }
}

/**
 * Rejects two element rules that select the same path, which would make the parser's longest
 * prefix match ambiguous.
 *
 * @param rules - The element rules.
 * @throws {Error} When two rules share a path.
 */
function requireDistinctPaths(rules: readonly UblCrRule[]): void {
  const seen = new Map<string, string>();
  for (const rule of rules) {
    const key = `${rule.anywhere ? '//' : '/'}${rule.segments.join('/')}`;
    const owner = seen.get(key);
    if (owner !== undefined) {
      throw new Error(
        `${owner} and ${rule.id} both forbid \`${key}\`. Disambiguate them in ${GENERATOR}.`,
      );
    }
    seen.set(key, rule.id);
  }
}

/**
 * Quotes a string as a TypeScript literal; prettier normalizes the quotes afterwards.
 *
 * @param value - The string.
 * @returns A double-quoted literal.
 */
function literal(value: string): string {
  return JSON.stringify(value);
}

/**
 * Renders a list of local names as a TypeScript array literal.
 *
 * @param segments - The local names.
 * @returns The array literal.
 */
function segmentList(segments: readonly string[]): string {
  return `[${segments.map(literal).join(', ')}]`;
}

/**
 * Renders one `UBL-CR` row.
 *
 * @param rule - The rule.
 * @returns The object literal.
 */
function crRow(rule: UblCrAttributeRule | UblCrRule): string {
  const fields = [
    ...('attribute' in rule ? [`attribute: ${literal(rule.attribute)}`] : []),
    ...(rule.anywhere ? ['anywhere: true'] : []),
    `id: ${literal(rule.id)}`,
    `segments: ${segmentList(rule.segments)}`,
    ...(rule.special === undefined ? [] : [`special: ${literal(rule.special)}`]),
  ];
  return `  { ${fields.join(', ')} },`;
}

/**
 * Renders one `UBL-SR` row.
 *
 * @param rule - The rule.
 * @returns The object literal.
 */
function srRow(rule: UblSrRule): string {
  const fields = [
    ...(rule.anywhere ? ['anywhere: true'] : []),
    ...(rule.attribute === undefined ? [] : [`attribute: ${literal(rule.attribute)}`]),
    ...(rule.chargeIndicator === undefined
      ? []
      : [`chargeIndicator: ${String(rule.chargeIndicator)}`]),
    `childSegments: ${segmentList(rule.childSegments)}`,
    `contextSegments: ${segmentList(rule.contextSegments)}`,
    `id: ${literal(rule.id)}`,
    `max: ${String(rule.max)}`,
    ...(rule.min === undefined ? [] : [`min: ${String(rule.min)}`]),
    ...(rule.special === undefined ? [] : [`special: ${literal(rule.special)}`]),
  ];
  return `  { ${fields.join(', ')} },`;
}

/**
 * Renders `structural.generated.ts`.
 *
 * @param tables - The tables to render.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param sources - The Schematron file the tables were built from.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderStructural(tables, specProvenance('peppol-bis'), schSources(['cen'], [document]));
 * ```
 */
export function renderStructural(
  tables: StructuralTables,
  provenance: string,
  sources: string,
): string {
  const dtEntries = Object.entries(tables.dtAttributes).sort(([a], [b]) => (a < b ? -1 : 1));

  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${sources}.`,
    `// ${SCHEMATRON_NOTICE}`,
    '',
    "import type { Severity } from '@einvoice-ts/core';",
    '',
    '/**',
    ' * A condition a structural table cannot express on its own.',
    ' *',
    ' * - `ubl-version`: the element is allowed when its value is `2.1`.',
    ' * - `payment-due-date`: the element is allowed in a credit note, forbidden in an invoice.',
    ' * - `document-type-code-130`: forbidden only when the document reference is an invoiced',
    ' *   object identifier (`cbc:DocumentTypeCode` is `130`).',
    ' * - `document-type-code-not-130`: forbidden unless it is.',
    ' */',
    'export type UblCrSpecial =',
    '  | "document-type-code-130"',
    '  | "document-type-code-not-130"',
    '  | "payment-due-date"',
    '  | "ubl-version";',
    '',
    '/** An element the EN 16931 UBL subset does not allow. */',
    'export interface UblCrRule {',
    '  /** When true the path matches at any depth, otherwise from the document element. */',
    '  readonly anywhere?: boolean;',
    '  /** Rule id, e.g. `UBL-CR-012`. */',
    '  readonly id: string;',
    '  /** Qualified element names, outermost first. */',
    '  readonly segments: readonly string[];',
    '  /** A condition that narrows when the rule fires. */',
    '  readonly special?: UblCrSpecial;',
    '}',
    '',
    '/** An attribute the EN 16931 UBL subset does not allow on a given element. */',
    'export interface UblCrAttributeRule extends UblCrRule {',
    '  /** Local name of the forbidden attribute. */',
    '  readonly attribute: string;',
    '}',
    '',
    '/**',
    ' * A predicate of a counted path that a cap table cannot express on its own.',
    ' *',
    ' * - `tax-scheme-vat`: the element counts only when its parent has a `cac:TaxScheme` whose',
    ' *   upper-cased `cbc:ID` is `VAT`.',
    ' * - `tax-scheme-not-vat`: the element counts only when its parent has a `cac:TaxScheme` whose',
    ' *   upper-cased `cbc:ID` is not `VAT`; a tax scheme without one counts, as the empty string.',
    ' * - `scheme-id-not-sepa`: the element counts only when its upper-cased `@schemeID` is not',
    ' *   `SEPA`; an element without one counts, as the empty string.',
    ' */',
    'export type UblSrSpecial = "scheme-id-not-sepa" | "tax-scheme-not-vat" | "tax-scheme-vat";',
    '',
    '/**',
    ' * A cap on how often an element may appear inside each element its context selects, and, for a',
    ' * `count(path) = n` assert, how often it must.',
    ' */',
    'export interface UblSrRule {',
    '  /**',
    '   * When true the context is matched at any depth: `contextSegments` is a *suffix* of the',
    '   * path of the element the cap applies to, not a path from the document element. Every',
    '   * relative Schematron rule context works this way - `UBL-SR-32` caps',
    '   * `cac:TaxCategory/cbc:TaxExemptionReason` inside every `cac:TaxSubtotal`, wherever it sits.',
    '   */',
    '  readonly anywhere?: boolean;',
    '  /** Local name of the attribute being counted, when the rule counts attributes. */',
    '  readonly attribute?: string;',
    '  /** `cbc:ChargeIndicator` the context element must carry, when the rule is about one. */',
    '  readonly chargeIndicator?: boolean;',
    '  /** Qualified element names of the counted path, relative to the context. */',
    '  readonly childSegments: readonly string[];',
    '  /**',
    '   * Qualified element names selecting the context element, outermost first. Empty means the',
    '   * document element; otherwise see `anywhere`.',
    '   */',
    '  readonly contextSegments: readonly string[];',
    '  /** Rule id, e.g. `UBL-SR-08`. */',
    '  readonly id: string;',
    '  /** How many occurrences are allowed. */',
    '  readonly max: number;',
    '  /** How many occurrences are required; absent when none are. */',
    '  readonly min?: number;',
    '  /** A predicate the counted path puts on the counted element or on its parent. */',
    '  readonly special?: UblSrSpecial;',
    '}',
    '',
    '/** An attribute the EN 16931 UBL subset does not allow anywhere. */',
    'export interface UblDtAttributeRule {',
    '  /** Qualified names of the elements that may still carry it. */',
    '  readonly allowedOn?: readonly string[];',
    '  /** Rule id, e.g. `UBL-DT-18`. */',
    '  readonly id: string;',
    '}',
    '',
    '/** What a rule of the tables below says when it fires. */',
    'export interface UblRuleInfo {',
    '  /** The message, verbatim from the Schematron, without its `[id]` prefix. */',
    '  readonly message: string;',
    '  /** The severity the specification flags the rule with. */',
    '  readonly severity: Severity;',
    '}',
    '',
    '/**',
    ` * The ${String(tables.crElements.length)} element paths the EN 16931 UBL subset forbids, one row per`,
    ' * document type: an assert written against `(cac:InvoiceLine|cac:CreditNoteLine)` becomes a row',
    ' * for each. The parser reports the rule of the longest path it matched.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * UBL_CR_TABLE.find((rule) => rule.segments.join('/') === 'cbc:UUID')?.id; // 'UBL-CR-005'",
    ' * ```',
    ' */',
    'export const UBL_CR_TABLE: readonly UblCrRule[] = [',
    ...tables.crElements.map(crRow),
    '];',
    '',
    '/**',
    ` * The ${String(tables.crAttributes.length)} attributes the EN 16931 UBL subset forbids on a specific`,
    ' * element (`UBL-CR-648` to `UBL-CR-679`), as opposed to the ones it forbids everywhere.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * UBL_CR_ATTRIBUTE_TABLE[0]?.attribute; // 'schemeID'",
    ' * ```',
    ' */',
    'export const UBL_CR_ATTRIBUTE_TABLE: readonly UblCrAttributeRule[] = [',
    ...tables.crAttributes.map(crRow),
    '];',
    '',
    '/**',
    ` * The ${String(tables.srRules.length)} cardinality caps of the EN 16931 UBL subset, one row per`,
    ' * context alternative. The parser counts each one per element the context selects, and reports',
    ' * it once for that element.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-08')?.max; // 1",
    ' * ```',
    ' */',
    'export const UBL_SR_TABLE: readonly UblSrRule[] = [',
    ...tables.srRules.map(srRow),
    '];',
    '',
    '/**',
    ' * The attributes the EN 16931 UBL subset forbids everywhere (`UBL-DT-08` to `UBL-DT-28`), keyed',
    ' * by attribute name. `@name` is the exception that proves the rule: it is allowed on',
    ' * `cbc:PaymentMeansCode`, where Peppol uses it for the payment means name.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * UBL_DT_ATTRIBUTE_TABLE['name']; // { allowedOn: ['cbc:PaymentMeansCode'], id: 'UBL-DT-18' }",
    ' * ```',
    ' */',
    'export const UBL_DT_ATTRIBUTE_TABLE: Readonly<Record<string, UblDtAttributeRule>> = {',
    ...dtEntries.map(([attribute, rule]) =>
      rule.allowedOn === undefined
        ? `  ${literal(attribute)}: { id: ${literal(rule.id)} },`
        : `  ${literal(attribute)}: { allowedOn: ${segmentList(rule.allowedOn)}, id: ${literal(rule.id)} },`,
    ),
    '};',
    '',
    '/**',
    ` * What each of the ${String(Object.keys(tables.ruleInfo).length)} rules of the tables above says when it fires: the`,
    ' * Schematron message and the severity it is flagged with, so a structural diagnostic is worded',
    ' * by the specification without the parser depending on the validator. `UBL-DT-01` is worded',
    ' * too: the parser reports it on the amounts inside an element it dropped.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * UBL_RULE_TABLE['UBL-SR-08']?.severity; // 'fatal'",
    ' * ```',
    ' */',
    'export const UBL_RULE_TABLE: Readonly<Record<string, UblRuleInfo>> = {',
    ...Object.entries(tables.ruleInfo)
      .sort(([a], [b]) => compareRuleIds(a, b))
      .map(
        ([id, info]) =>
          `  ${literal(id)}: { message: ${literal(info.message)}, severity: ${literal(info.severity)} },`,
      ),
    '};',
    '',
    '/**',
    ' * The `UBL-SR` rules the parser cannot decide on its own - they compare values, filter with a',
    ' * predicate, count distinct values or require an element - and that the validator implements',
    ' * against the model. `UBL-SR-19`, `20` and `21` are split: the table above counts them, the',
    ' * validator checks that the payee is not the seller. `UBL-SR-12` and `13` are in both: the table',
    ' * above decides a parsed document, the validator one built in code.',
    ' */',
    `export const UBL_SR_BESPOKE_IDS: readonly string[] = [${tables.srBespoke.map(literal).join(', ')}];`,
    '',
    '/**',
    ' * The `UBL-DT` rules that are about a value rather than about an attribute being present, and',
    ' * that the validator implements against the model.',
    ' */',
    `export const UBL_DT_BESPOKE_IDS: readonly string[] = [${tables.dtBespoke.map(literal).join(', ')}];`,
    '',
  ].join('\n');
}

/**
 * The structural-tables generator, as `scripts/codegen.ts` runs it.
 */
export const generateStructural: Generator = {
  name: 'structural',
  outputs: [PARSER_GENERATED_DIR],

  /** @inheritDoc */
  async run() {
    const document = readSchematron('cen');
    requireBespokeRules(document);
    const tables = buildStructuralTables(document);
    requireDeclaredSegments(
      tables,
      readUblDeclarations((path) => readSpecFile('ubl-2.1', path)),
    );

    const source = renderStructural(
      tables,
      specProvenance('peppol-bis'),
      schSources(['cen'], [document]),
    );

    await writeGenerated(STRUCTURAL_PATH, await formatGenerated(STRUCTURAL_PATH, source));
    return [STRUCTURAL_PATH];
  },
};
