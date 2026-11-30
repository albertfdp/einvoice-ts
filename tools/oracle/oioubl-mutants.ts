import { XmlSyntaxError } from '@einvoice-ts/core';
/**
 * Mutants of the official OIOUBL 2.1 examples through `validate()` of `einvoice-ts/oioubl` and
 * through the official pipeline (xmllint on the pinned UBL 2.1 schemas, then Saxon on the compiled
 * stylesheets), compared the way `oioubl-evaluator-parity.test.ts` compares the examples: the same
 * failed asserts at the same locations, or, where Saxon stops at a dynamic error, a first
 * `EINV-RULE-ERROR` with the code Saxon stops with; the UBL 2.1 structure step reports an issue
 * exactly where xmllint rejects the mutant; and the same verdict.
 *
 * Two kinds of mutant are counted apart rather than as differences:
 *
 * - one xmllint rejects only for what the signature schemas UBL 2.1 imports declare inside an
 *   extension (`ds:Signature` and its content, which xmllint's lax processing validates): the
 *   structure step does not check those, as `parse()` documents, so every schema error of such a
 *   mutant names an element of a signature namespace and the structure step reports none. Its
 *   rules are still compared with Saxon's;
 * - one `validate()` refuses with an `XmlSyntaxError` (XML that is not namespace-well-formed)
 *   where xmllint rejects it too.
 *
 * Opt-in and slow (minutes for each kind), so no test suite runs it. As a command,
 * `pnpm exec tsx tools/oracle/oioubl-mutants.ts [values|dupgarbage|structure|attributes ...]`
 * (every kind by default) prints how many mutants differ, by signature, writes each difference to
 * `tools/oracle/.cache/reports/oioubl-mutants-<kind>.json` and exits with 1 when any does. It needs
 * Java, as the oracle does; xmllint runs as WebAssembly. The mutants are made in memory from the vendored examples and never
 * written to the repository.
 *
 * The bases are the examples and an enriched invoice and credit note: the examples with
 * allowances and charges on the document, the lines and the prices, exchange rates, a tax
 * currency, a prepaid payment and rounding amounts added, so that rules the examples leave idle
 * have something to check. Every base is valid: the command first runs the bases through xmllint
 * and Saxon and stops when the official pipeline rejects one, since no mutant of a rejected base
 * could show a verdict that differs. The kinds:
 *
 * - `values`: every leaf element's text replaced, by edge cases of numbers for a numeric value
 *   (`-0.00`, `NaN`, `1e2`, `abc`, ...) and of text otherwise;
 * - `dupgarbage`: a second copy of a numeric leaf, before or after it, holding a value that is not
 *   a number, and copies of its enclosing blocks with that value;
 * - `structure`: every element deleted, and duplicated;
 * - `attributes`: every attribute's value replaced, and the attribute removed.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { UblElement } from '../../packages/core/src/tree.ts';
import type { OracleDocument, OracleStylesheet } from './run.ts';
import type { SaxonRuntime } from './saxon.ts';
import type { FailedAssert } from './svrl.ts';

import { SIGNATURE_ELEMENTS } from '../../packages/parser/src/oioubl/schema-set.generated.ts';
import { parseTree } from '../../packages/parser/src/tree.ts';
import { detectJava } from './java.ts';
import { CACHE_DIR, ensureArtifacts, readOracleLock, sha256 } from './lock.ts';
import { runOioublValidate } from './oioubl-evaluator.ts';
import {
  type OioublDocumentType,
  oioublDocumentType,
  oioublExamples,
  oioublStylesheets,
  parseOioublReport,
} from './oioubl.ts';
import { runSaxon } from './saxon.ts';
import { xsdErrors } from './xsd.ts';

/**
 * A kind of mutation.
 *
 * @example
 * ```ts
 * const kind: MutantKind = 'values';
 * ```
 */
export type MutantKind = 'attributes' | 'dupgarbage' | 'structure' | 'values';

/** The kinds, in the order the command runs them. */
export const MUTANT_KINDS: readonly MutantKind[] = [
  'values',
  'dupgarbage',
  'structure',
  'attributes',
];

/**
 * What Saxon said about a mutant: the failed asserts of its report, or the dynamic error it
 * stopped at.
 *
 * @example
 * ```ts
 * const outcome: SaxonOutcome = { code: 'FORG0001', message: 'Cannot convert string "abc" to double' };
 * ```
 */
export type SaxonOutcome =
  | { readonly asserts: readonly FailedAssert[] }
  | { readonly code: string; readonly message: string };

/**
 * A mutant on which `validate()` and the official pipeline differ.
 *
 * @example
 * ```ts
 * const difference: MutantDifference = { evaluator: [], name: 'x', saxon: [], signature: 'asserts differ' };
 * ```
 */
export interface MutantDifference {
  /** What `validate()` found: failed asserts, errors, structure issues, or why it refused. */
  readonly evaluator: unknown;
  /** The mutant's name: its base, and what was changed where. */
  readonly name: string;
  /** What Saxon (or, for the UBL 2.1 verdict, xmllint) said. */
  readonly saxon: unknown;
  /** The class of difference, which groups the mutants in the summary. */
  readonly signature: string;
}

/** The invoice example the enriched invoice is made from. */
const INVOICE = 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml';

/** The credit note example the enriched credit note is made from. */
const CREDIT_NOTE = 'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml';

/** How many documents one Saxon run reads. */
const CHUNK = 1500;

/** The longest enclosing block `dupgarbage` copies, in characters. */
const MAX_BLOCK = 6000;

/** A numeric leaf's value, as the mutations recognize one. */
const NUMERIC = /^-?\d+(?:\.\d+)?$/u;

/** Values a second copy of a numeric leaf holds. */
const GARBAGE = ['abc', '', '-0.00', 'NaN', '1e2', ' 5 '];

/** The tax category the enrichment's allowances and charges carry. */
const TAX_CATEGORY =
  '<cac:TaxCategory><cbc:ID schemeAgencyID="320" schemeID="urn:oioubl:id:taxcategoryid-1.1">StandardRated</cbc:ID><cbc:Percent>25</cbc:Percent><cac:TaxScheme><cbc:ID schemeAgencyID="320" schemeID="urn:oioubl:id:taxschemeid-1.1">63</cbc:ID><cbc:Name>Moms</cbc:Name></cac:TaxScheme></cac:TaxCategory>';

/**
 * The mutants of a base.
 *
 * @param kind - The kind of mutation.
 * @param base - The document mutated.
 * @returns The mutants, each differing from the base, unique by content, in document order.
 * @example
 * ```ts
 * oioublMutants('values', oioublExamples()[0]).length > 0; // true
 * ```
 */
export function oioublMutants(kind: MutantKind, base: OracleDocument): OracleDocument[] {
  const source = base.xml.replace(/^﻿/u, '');
  const tree = parseTree(source);
  const mutants: OracleDocument[] = [];
  const add = (what: string, xml: string): void => {
    mutants.push({ name: `${base.name} :: ${what}`, xml });
  };
  const elements = descendants(tree.root);
  for (const element of kind === 'values' || kind === 'dupgarbage'
    ? elements.filter(isLeaf)
    : elements) {
    const text = source.slice(element.start, element.end);
    const open = /^<[^>]*>/u.exec(text)?.[0] ?? '';
    const before = source.slice(0, element.start);
    const after = source.slice(element.end);
    const where = path(element);
    switch (kind) {
      case 'attributes': {
        for (const attribute of element.attributes) {
          const written = new RegExp(`\\s${attribute.name}\\s*=\\s*("[^"]*"|'[^']*')`, 'u');
          const rest = text.slice(open.length);
          for (const value of [
            '',
            'XXX',
            ' ',
            attribute.value.toLowerCase(),
            ` ${attribute.value} `,
            '-0.0',
            '0',
          ]) {
            if (value !== attribute.value) {
              add(
                `${where}/@${attribute.name} := ${JSON.stringify(value)}`,
                `${before}${open.replace(written, ` ${attribute.name}="${escape(value)}"`)}${rest}${after}`,
              );
            }
          }
          add(
            `remove ${where}/@${attribute.name}`,
            `${before}${open.replace(written, '')}${rest}${after}`,
          );
        }
        break;
      }
      case 'dupgarbage': {
        const value = leafText(element);
        if (!NUMERIC.test(value.trim())) {
          break;
        }
        for (const garbage of GARBAGE) {
          const copy = `${open}${garbage}</${element.name}>`;
          add(
            `${where} + following copy ${JSON.stringify(garbage)}`,
            `${source.slice(0, element.end)}${copy}${after}`,
          );
          add(
            `${where} + preceding copy ${JSON.stringify(garbage)}`,
            `${before}${copy}${source.slice(element.start)}`,
          );
        }
        // The enclosing blocks, each copied before and after itself with this leaf not a number.
        for (
          let block = element.parent;
          block.kind === 'element' && block !== tree.root;
          block = block.parent
        ) {
          const blockText = source.slice(block.start, block.end);
          if (blockText.length > MAX_BLOCK) {
            break;
          }
          const copy = `${blockText.slice(0, element.start - block.start)}${open}abc</${element.name}>${blockText.slice(element.end - block.start)}`;
          add(
            `copy of ${path(block)} with ${where} := "abc", after it`,
            `${source.slice(0, block.end)}${copy}${source.slice(block.end)}`,
          );
          add(
            `copy of ${path(block)} with ${where} := "abc", before it`,
            `${source.slice(0, block.start)}${copy}${source.slice(block.start)}`,
          );
        }
        break;
      }
      case 'structure': {
        if (element !== tree.root) {
          add(`delete ${where}`, `${before}${after}`);
          add(`duplicate ${where}`, `${source.slice(0, element.end)}${text}${after}`);
        }
        break;
      }
      case 'values': {
        if (open.endsWith('/>')) {
          break;
        }
        const value = leafText(element);
        for (const replacement of NUMERIC.test(value.trim())
          ? numericValues(value.trim())
          : textValues(value)) {
          if (replacement !== value) {
            add(
              `${where} := ${JSON.stringify(replacement)}`,
              `${before}${open}${escape(replacement)}</${element.name}>${after}`,
            );
          }
        }
        break;
      }
    }
  }
  const seen = new Set<string>([source]);
  return mutants.filter((mutant) => {
    if (seen.has(mutant.xml)) {
      return false;
    }
    seen.add(mutant.xml);
    return true;
  });
}

/**
 * The bases the mutants are made from: the official examples, and the enriched invoice and credit
 * note, which the official pipeline accepts as the examples are.
 *
 * @returns The bases, named by their path in the release, the enriched ones `Enriched invoice` and
 *   `Enriched credit note`.
 * @example
 * ```ts
 * oioublMutantBases().length; // 7
 * ```
 */
export function oioublMutantBases(): OracleDocument[] {
  const examples = oioublExamples();
  const example = (name: string): string => {
    const found = examples.find((candidate) => candidate.name === name);
    /* v8 ignore next 3 -- @preserve: the pinned release has both examples. */
    if (found === undefined) {
      throw new Error(`The release has no ${name}.`);
    }
    return found.xml;
  };
  return [
    ...examples,
    { name: 'Enriched invoice', xml: enrich(example(INVOICE), 'Invoice') },
    { name: 'Enriched credit note', xml: enrich(example(CREDIT_NOTE), 'CreditNote') },
  ];
}

/**
 * Runs documents through Saxon on the compiled stylesheets, many to a run, and reads each one's
 * report or the dynamic error Saxon stopped at on it.
 *
 * @param documents - Invoices and credit notes.
 * @param runtime - Java and the classpath.
 * @param stylesheets - The compiled stylesheet of each document type.
 * @returns What Saxon said about each document, in order.
 * @throws {Error} When Saxon fails otherwise, or leaves a document without a report or an error.
 * @example
 * ```ts
 * saxonOutcomes(mutants, runtime, oioublStylesheets(artifacts.digest));
 * ```
 */
export function saxonOutcomes(
  documents: readonly OracleDocument[],
  runtime: SaxonRuntime,
  stylesheets: Readonly<Record<OioublDocumentType, OracleStylesheet>>,
): SaxonOutcome[] {
  const outcomes: SaxonOutcome[] = Array.from({ length: documents.length });
  const types = documents.map((document) => oioublDocumentType(document.xml));
  for (const type of Object.keys(stylesheets) as OioublDocumentType[]) {
    const indexes = documents.flatMap((_document, index) => (types[index] === type ? [index] : []));
    for (let at = 0; at < indexes.length; at += CHUNK) {
      const chunk = indexes.slice(at, at + CHUNK);
      const work = mkdtempSync(join(tmpdir(), 'einv-oioubl-mutants-'));
      try {
        mkdirSync(join(work, 'in'));
        mkdirSync(join(work, 'out'));
        // Files are named by content, so two mutants can never share a report.
        const keys = chunk.map((index) => sha256(documents[index]?.xml ?? ''));
        chunk.forEach((index, i) => {
          writeFileSync(join(work, 'in', `${keys[i] ?? ''}.xml`), documents[index]?.xml ?? '');
        });
        const { status, stderr } = runSaxon(runtime, [
          `-s:${join(work, 'in')}`,
          `-xsl:${stylesheets[type].path}`,
          `-o:${join(work, 'out')}`,
        ]);
        if (status !== 0 && status !== 2) {
          throw new Error(`Saxon exited with ${String(status)}:\n${stderr.slice(0, 2000)}`);
        }
        const failures = saxonFailures(stderr);
        chunk.forEach((index, i) => {
          const key = keys[i] ?? '';
          const report = join(work, 'out', `${key}.xml`);
          const failure = failures.get(key);
          if (existsSync(report) && statSync(report).size > 0) {
            outcomes[index] = { asserts: parseOioublReport(readFileSync(report, 'utf8')) };
          } else if (failure === undefined) {
            throw new Error(
              `Saxon left ${documents[index]?.name ?? key} without a report or an error.`,
            );
          } else {
            outcomes[index] = failure;
          }
        });
      } finally {
        rmSync(work, { force: true, recursive: true });
      }
    }
  }
  return outcomes;
}

/**
 * The dynamic errors a Saxon run over a directory stopped at, from its standard error: each
 * failed document ends a block with `While processing <file>`, and its error is the last
 * `  CODE  message` line before that.
 *
 * @param stderr - Saxon's standard error.
 * @returns The error of each failed document, by file name without `.xml`.
 * @example
 * ```ts
 * saxonFailures('  FORG0001  Cannot convert\nWhile processing ab12.xml').get('ab12'); // { code: 'FORG0001', ... }
 * ```
 */
export function saxonFailures(stderr: string): Map<string, { code: string; message: string }> {
  const failures = new Map<string, { code: string; message: string }>();
  let error = { code: '?', message: '' };
  for (const line of stderr.split('\n')) {
    const coded = /^\s+([A-Z]{4}\d{4})\s+(.*)$/u.exec(line);
    if (coded !== null) {
      error = { code: coded[1] ?? '?', message: coded[2] ?? '' };
    }
    const done = /While processing (.+)\.xml/u.exec(line);
    if (done !== null) {
      failures.set(done[1] ?? '', error);
      error = { code: '?', message: '' };
    }
  }
  return failures;
}

/** The namespaces of the signature schemas UBL 2.1 imports. */
const SIGNATURE_NAMESPACES: ReadonlySet<string> = new Set(Object.keys(SIGNATURE_ELEMENTS));

/**
 * Whether xmllint's schema errors are all about elements of the signature schemas UBL 2.1
 * imports, which the structure step does not check inside an extension.
 *
 * @param errors - xmllint's schema errors of a document.
 * @returns `true` when there is at least one and each names an element of a signature namespace.
 * @example
 * ```ts
 * insideSignatures(["Element '{http://www.w3.org/2000/09/xmldsig#}DigestValue': 'x' is not a valid value"]); // true
 * ```
 */
export function insideSignatures(errors: readonly string[]): boolean {
  return (
    errors.length > 0 &&
    errors.every((message) => {
      const namespace = /Element '\{([^}]*)\}/u.exec(message)?.[1];
      return namespace !== undefined && SIGNATURE_NAMESPACES.has(namespace);
    })
  );
}

/**
 * Compares `validate()` with the official pipeline on mutants.
 *
 * @param mutants - The mutants.
 * @param outcomes - What Saxon said about each, in order.
 * @param xsd - What xmllint said about each, in order: its schema errors, none for a valid one.
 *   Without it, the UBL 2.1 verdicts and the overall verdicts are not compared.
 * @returns The mutants on which they differ, how many xmllint rejects only for what the
 *   signature schemas declare in an extension (whose rules are still compared), how many
 *   `validate()` refuses as XML that is not namespace-well-formed where xmllint rejects them too,
 *   and on how many Saxon stopped.
 * @example
 * ```ts
 * compareMutants(mutants, saxonOutcomes(mutants, runtime, stylesheets)).differences.length; // 0
 * ```
 */
export function compareMutants(
  mutants: readonly OracleDocument[],
  outcomes: readonly SaxonOutcome[],
  xsd?: readonly (readonly string[])[],
): { differences: MutantDifference[]; outside: number; refused: number; stopped: number } {
  const differences: MutantDifference[] = [];
  let outside = 0;
  let refused = 0;
  let stopped = 0;
  for (const [index, mutant] of mutants.entries()) {
    const saxon = outcomes[index];
    /* v8 ignore next 3 -- @preserve: saxonOutcomes has an outcome for every document. */
    if (saxon === undefined) {
      throw new Error(`No outcome for ${mutant.name}.`);
    }
    let run;
    try {
      run = runOioublValidate(mutant.xml);
    } catch (error) {
      if (error instanceof XmlSyntaxError && (xsd?.[index]?.length ?? 0) > 0) {
        refused += 1;
        continue;
      }
      differences.push({
        evaluator: String(error),
        name: mutant.name,
        saxon,
        signature: 'validate() refuses the document',
      });
      continue;
    }
    const schema = xsd?.[index];
    if (schema !== undefined && !(run.structure.length === 0 && insideSignatures(schema))) {
      const valid = schema.length === 0;
      if (valid !== (run.structure.length === 0)) {
        differences.push({
          evaluator: run.structure.map((issue) => `${issue.id} ${issue.xpath}`),
          name: mutant.name,
          saxon: schema,
          signature: `UBL 2.1 verdicts differ: xmllint ${valid ? 'accepts' : 'rejects'}, the structure step ${valid ? 'rejects' : 'accepts'}`,
        });
        continue;
      }
      const official =
        valid && 'asserts' in saxon && saxon.asserts.every((entry) => entry.flag !== 'fatal');
      if (official !== run.ok) {
        differences.push({
          evaluator: { asserts: run.asserts.map(describe), errors: run.errors, ok: run.ok },
          name: mutant.name,
          saxon,
          signature: `verdicts differ: the official pipeline ${official ? 'accepts' : 'rejects'}, validate() ${run.ok ? 'accepts' : 'rejects'}`,
        });
        continue;
      }
    } else if (schema !== undefined) {
      outside += 1;
    }
    const [first] = run.errors;
    if ('code' in saxon) {
      stopped += 1;
      if (first === undefined) {
        differences.push({
          evaluator: run.asserts.map(describe),
          name: mutant.name,
          saxon,
          signature: `Saxon stops (${saxon.code}), validate() reports`,
        });
      } else if (first.code !== saxon.code) {
        differences.push({
          evaluator: run.errors.slice(0, 3),
          name: mutant.name,
          saxon,
          signature: `error codes differ: Saxon ${saxon.code}, validate() ${first.code}`,
        });
      }
      continue;
    }
    const theirs = saxon.asserts.map(describe);
    if (first !== undefined) {
      differences.push({
        evaluator: run.errors.slice(0, 3),
        name: mutant.name,
        saxon: theirs,
        signature: `validate() stops (${first.code} in ${first.id}), Saxon reports`,
      });
      continue;
    }
    const mine = run.asserts.map(describe);
    if (JSON.stringify(mine) !== JSON.stringify(theirs)) {
      const ids = (asserts: readonly string[], other: readonly string[]): string =>
        [
          ...new Set(
            asserts.filter((entry) => !other.includes(entry)).map((entry) => entry.split(' ')[1]),
          ),
        ].join(', ');
      differences.push({
        evaluator: mine,
        name: mutant.name,
        saxon: theirs,
        signature: `asserts differ: validate()'s only [${ids(mine, theirs)}], Saxon's only [${ids(theirs, mine)}]`,
      });
    }
  }
  return { differences, outside, refused, stopped };
}

/**
 * A failed assert as one string: flag, id and location.
 *
 * @param entry - The failed assert.
 * @returns `fatal F-INV147 /Invoice[1]/...`.
 */
function describe(entry: FailedAssert): string {
  return `${entry.flag} ${entry.id} ${entry.location}`;
}

/**
 * An example with optional structures added, its totals kept consistent: a note, a tax and a
 * payment currency with their exchange rates, an invoice period, a prepaid payment (an invoice
 * only), a document charge and allowance that cancel out, rounding amounts, a tax amount in the tax
 * currency, and on the first line a note, a free-of-charge indicator, an allowance and a price
 * allowance. The official pipeline accepts the result, as it accepts the example.
 *
 * @param xml - The invoice or credit note example.
 * @param kind - Which one it is.
 * @returns The enriched document.
 */
function enrich(xml: string, kind: 'CreditNote' | 'Invoice'): string {
  const allowance = (
    id: string,
    charge: boolean,
    factor: string,
    amount: string,
    base: string,
    category = TAX_CATEGORY,
  ): string =>
    `<cac:AllowanceCharge><cbc:ID>${id}</cbc:ID><cbc:ChargeIndicator>${String(charge)}</cbc:ChargeIndicator><cbc:AllowanceChargeReason>Gebyr</cbc:AllowanceChargeReason><cbc:MultiplierFactorNumeric>${factor}</cbc:MultiplierFactorNumeric><cbc:SequenceNumeric>1</cbc:SequenceNumeric><cbc:Amount currencyID="DKK">${amount}</cbc:Amount><cbc:BaseAmount currencyID="DKK">${base}</cbc:BaseAmount>${category}</cac:AllowanceCharge>`;
  const rate = (name: string): string =>
    `<cac:${name}><cbc:SourceCurrencyCode>DKK</cbc:SourceCurrencyCode><cbc:SourceCurrencyBaseRate>1.0000</cbc:SourceCurrencyBaseRate><cbc:TargetCurrencyCode>EUR</cbc:TargetCurrencyCode><cbc:TargetCurrencyBaseRate>1.0000</cbc:TargetCurrencyBaseRate><cbc:CalculationRate>7.4500</cbc:CalculationRate><cbc:MathematicOperatorCode>divide</cbc:MathematicOperatorCode><cbc:Date>2005-11-20</cbc:Date></cac:${name}>`;
  const amount = (name: string, value: string): string =>
    `<cbc:${name} currencyID="DKK">${value}</cbc:${name}>`;
  const currency = '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>';
  const cost = '<cbc:AccountingCost>5250124502</cbc:AccountingCost>';
  const taxAmount = amount('TaxAmount', '1262.50');
  const quantity = `<cbc:${kind === 'Invoice' ? 'Invoiced' : 'Credited'}Quantity unitCode="EA">1.00</cbc:${kind === 'Invoice' ? 'Invoiced' : 'Credited'}Quantity>`;
  const lineAmount = amount('LineExtensionAmount', '5000.00');
  const factor = '<cbc:OrderableUnitFactorRate>1</cbc:OrderableUnitFactorRate>';
  const prepaid =
    kind === 'Invoice'
      ? `<cac:PrepaidPayment><cbc:ID>1</cbc:ID>${amount('PaidAmount', '100.00')}<cbc:ReceivedDate>2005-11-10</cbc:ReceivedDate></cac:PrepaidPayment>`
      : '';
  const charges = `${allowance('1', true, '0.10', '10.00', '100.00')}${allowance('2', false, '0.10', '10.00', '100.00')}`;
  const rates = `${rate('TaxExchangeRate')}${rate('PaymentExchangeRate')}`;
  // An invoice pays 100.00 in advance: 6312.50 with 0.50 rounding is 6313.00, 6213.00 to pay.
  const payable = kind === 'Invoice' ? '6213.00' : '6313.00';
  const edits: readonly (readonly [string, string, number?])[] = [
    [
      currency,
      `<cbc:Note languageID="da">note</cbc:Note>${currency}<cbc:TaxCurrencyCode>EUR</cbc:TaxCurrencyCode><cbc:PaymentCurrencyCode>EUR</cbc:PaymentCurrencyCode>`,
    ],
    [
      cost,
      `${cost}<cbc:LineCountNumeric>2</cbc:LineCountNumeric><cac:InvoicePeriod><cbc:StartDate>2005-11-01</cbc:StartDate><cbc:EndDate>2005-11-30</cbc:EndDate></cac:InvoicePeriod>`,
    ],
    [
      '<cac:TaxTotal>',
      `${kind === 'Invoice' ? `${prepaid}${charges}${rates}` : `${rates}${charges}`}<cac:TaxTotal>`,
    ],
    [taxAmount, `${taxAmount}${amount('RoundingAmount', '0.50')}`],
    [
      taxAmount,
      `${taxAmount}<cbc:CalculationSequenceNumeric>1</cbc:CalculationSequenceNumeric><cbc:TransactionCurrencyTaxAmount currencyID="EUR">169.46</cbc:TransactionCurrencyTaxAmount>`,
      2,
    ],
    [
      amount('TaxInclusiveAmount', '6312.50'),
      `${amount('TaxInclusiveAmount', '6313.00')}${amount('AllowanceTotalAmount', '10.00')}${amount('ChargeTotalAmount', '10.00')}${kind === 'Invoice' ? amount('PrepaidAmount', '100.00') : ''}${amount('PayableRoundingAmount', '0.50')}`,
    ],
    [amount('PayableAmount', '6312.50'), amount('PayableAmount', payable)],
    [quantity, `<cbc:Note>line note</cbc:Note>${quantity}`],
    [lineAmount, `${lineAmount}<cbc:FreeOfChargeIndicator>false</cbc:FreeOfChargeIndicator>`],
    [factor, `${factor}${allowance('4', false, '0.01', '50.00', '5000.00', '')}`],
    // A line allowance goes before the line's tax total on an invoice line, after it on a credit
    // note line.
    kind === 'Invoice'
      ? ['<cac:TaxTotal>', `${allowance('3', false, '0.02', '100.00', '5000.00')}<cac:TaxTotal>`, 2]
      : ['<cac:Item>', `${allowance('3', false, '0.02', '100.00', '5000.00')}<cac:Item>`],
    ...(kind === 'Invoice'
      ? [[amount('Amount', '6312.50'), amount('Amount', payable)] as const]
      : []),
  ];
  return edits.reduce((text, [from, to, occurrence = 1]) => {
    const parts = text.split(from);
    /* v8 ignore next 3 -- @preserve: the pinned examples have every anchor. */
    if (parts.length <= occurrence) {
      throw new Error(
        `The ${kind} example has ${String(parts.length - 1)} ${from}, not ${String(occurrence)}.`,
      );
    }
    return `${parts.slice(0, occurrence).join(from)}${to}${parts.slice(occurrence).join(from)}`;
  }, xml);
}

/**
 * Edge cases of a numeric value.
 *
 * @param value - The value, trimmed.
 * @returns Its replacements.
 */
function numericValues(value: string): string[] {
  return [
    '-0.00',
    '-0.0',
    '-0',
    'abc',
    '',
    ' ',
    ` ${value} `,
    'NaN',
    'INF',
    '1e2',
    `+${value}`,
    '0',
    '0.00',
    '-1',
    '0.005',
    `${value.includes('.') ? value : `${value}.0`}0`,
    '1,5',
    '.5',
    '5.',
    '99999999999999999999.99',
    '1.005',
    '0.125',
    `-${value}`,
    '1.0E2',
    '0x10',
    `0${value}`,
  ];
}

/**
 * Edge cases of a text value.
 *
 * @param value - The value.
 * @returns Its replacements.
 */
function textValues(value: string): string[] {
  return [
    '',
    ' ',
    ` ${value} `,
    'x',
    value.toLowerCase(),
    value.toUpperCase(),
    '0',
    'true',
    'false',
    '1',
    `${value}\n`,
    'é\u{1D11E}',
  ];
}

/**
 * The elements of a subtree, in document order.
 *
 * @param root - The subtree's element.
 * @returns It and its descendant elements.
 */
function descendants(root: UblElement): UblElement[] {
  return [
    root,
    ...root.children.flatMap((child) => (child.kind === 'element' ? descendants(child) : [])),
  ];
}

/**
 * Whether an element has no child element.
 *
 * @param element - The element.
 * @returns `true` for a leaf.
 */
function isLeaf(element: UblElement): boolean {
  return element.children.every((child) => child.kind !== 'element');
}

/**
 * A leaf element's text.
 *
 * @param element - The leaf.
 * @returns Its text nodes, joined.
 */
function leafText(element: UblElement): string {
  return element.children.map((child) => (child.kind === 'text' ? child.value : '')).join('');
}

/**
 * Where an element is, with names as written and positions among same-named siblings.
 *
 * @param element - The element.
 * @returns `Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]`.
 */
function path(element: UblElement): string {
  const position =
    element.parent.children
      .filter((child) => child.kind === 'element' && child.name === element.name)
      .indexOf(element) + 1;
  const step = `${element.name}[${String(position)}]`;
  return element.parent.kind === 'element' ? `${path(element.parent)}/${step}` : step;
}

/**
 * Escapes text for element content and attribute values.
 *
 * @param text - The text.
 * @returns The text with `&`, `<` and `"` escaped.
 */
function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

/* v8 ignore start -- @preserve: the command, which needs Java; the unit tests cover its parts. */
/**
 * The command: mutants of the kinds given, compared, and the differences printed and written.
 *
 * @param kinds - The kinds, all when none are given.
 * @returns The exit code: 1 when any mutant differs.
 */
async function main(kinds: readonly string[]): Promise<number> {
  const unknown = kinds.filter((kind) => !(MUTANT_KINDS as readonly string[]).includes(kind));
  if (unknown.length > 0) {
    console.error(`Unknown kinds ${unknown.join(', ')}; the kinds are ${MUTANT_KINDS.join(', ')}.`);
    return 2;
  }
  const java = detectJava();
  if (!java.found) {
    console.error(`No usable Java runtime: ${java.reason}`);
    return 2;
  }
  const artifacts = await ensureArtifacts(readOracleLock());
  const runtime = { classpath: artifacts.classpath, java: java.java };
  const stylesheets = oioublStylesheets(artifacts.digest);
  const bases = oioublMutantBases();
  // A mutant of a base the official pipeline rejects cannot show a verdict that differs.
  const baseSchema = await xsdErrors(bases);
  const rejected = saxonOutcomes(bases, runtime, stylesheets).flatMap((outcome, index) => {
    const name = bases[index]?.name ?? '';
    const fatal =
      'code' in outcome
        ? [outcome.code]
        : outcome.asserts.filter((entry) => entry.flag === 'fatal');
    return (baseSchema.get(name)?.length ?? 0) > 0 || fatal.length > 0 ? [name] : [];
  });
  if (rejected.length > 0) {
    console.error(`The official pipeline rejects the bases ${rejected.join(', ')}.`);
    return 2;
  }
  let differing = 0;
  for (const kind of kinds.length === 0 ? MUTANT_KINDS : (kinds as readonly MutantKind[])) {
    const mutants = bases.flatMap((base) => oioublMutants(kind, base));
    const schema = await xsdErrors(
      mutants.map((mutant, index) => ({ name: String(index), xml: mutant.xml })),
    );
    const { differences, outside, refused, stopped } = compareMutants(
      mutants,
      saxonOutcomes(mutants, runtime, stylesheets),
      mutants.map((_mutant, index) => schema.get(String(index)) ?? []),
    );
    const reports = join(CACHE_DIR, 'reports');
    mkdirSync(reports, { recursive: true });
    writeFileSync(
      join(reports, `oioubl-mutants-${kind}.json`),
      `${JSON.stringify(differences, null, 1)}\n`,
    );
    console.log(
      `${kind}: ${String(mutants.length)} mutants of ${String(bases.length)} bases, xmllint rejected ${String([...schema.values()].filter((errors) => errors.length > 0).length)} (${String(outside)} only for what the signature schemas declare, ${String(refused)} refused as not namespace-well-formed), Saxon stopped on ${String(stopped)}, ${String(differences.length)} differ`,
    );
    const bySignature = new Map<string, MutantDifference[]>();
    for (const difference of differences) {
      bySignature.set(difference.signature, [
        ...(bySignature.get(difference.signature) ?? []),
        difference,
      ]);
    }
    for (const [signature, group] of [...bySignature].toSorted(
      (a, b) => b[1].length - a[1].length,
    )) {
      console.log(`  ${String(group.length)} × ${signature}`);
      for (const difference of group.slice(0, 3)) {
        console.log(`      ${difference.name}`);
      }
    }
    differing += differences.length;
  }
  return differing === 0 ? 0 : 1;
}
/* v8 ignore stop */

/* v8 ignore start -- @preserve: the command-line entry point. */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main(process.argv.slice(2));
}
/* v8 ignore stop */
