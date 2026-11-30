/**
 * The XPath conformance table: expressions with the values Saxon gives them, over two small
 * documents.
 *
 * The validator's tests run every case through the evaluator (`conformance.test.ts`), and the
 * oracle runs every case through Saxon-HE, one small stylesheet per case
 * (`tools/oracle/xpath-conformance.test.ts`), so the evaluator and Saxon agree on each of them.
 *
 * A result is written one item per string: an atomic value as its type and canonical string
 * (`xs:decimal 1.5`), a node as its kind and the official Schematron's location of it
 * (`element /Invoice[1]/cbc:ID[1]`), a dynamic or static error as `error` and its code. A test
 * case evaluates its expression as a test, as the compiled Schematron evaluates an assert, and
 * its result is the effective boolean value (`xs:boolean true`).
 *
 * A known difference states Saxon's result (which the oracle checks), the evaluator's (which the
 * validator's tests check) and why they differ, so that every difference is written down and
 * tested.
 */
import { NS } from '@einvoice-ts/core';

/** The prefixes every case may use. */
export const NAMESPACES: Readonly<Record<string, string>> = {
  cac: NS.cac,
  cbc: NS.cbc,
  doc: NS.invoice,
  xs: 'http://www.w3.org/2001/XMLSchema',
};

/** The documents the cases run over. */
export const DOCUMENTS = {
  /** An invoice with untyped values of every kind the cases need. */
  invoice: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}" xml:lang="da-DK">
  <cbc:ID>INV-1</cbc:ID>
  <cbc:IssueDate>2026-11-30</cbc:IssueDate>
  <cbc:Note>  first   note  </cbc:Note>
  <cbc:Note languageID="en">second</cbc:Note>
  <cbc:DocumentCurrencyCode listAgencyID="6">DKK</cbc:DocumentCurrencyCode>
  <!-- a comment -->
  <?pi data?>
  <cac:AllowanceCharge>
    <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
    <cbc:Amount currencyID="DKK">10.00</cbc:Amount>
  </cac:AllowanceCharge>
  <cac:AllowanceCharge>
    <cbc:ChargeIndicator>true</cbc:ChargeIndicator>
    <cbc:Amount currencyID="DKK">2.50</cbc:Amount>
  </cac:AllowanceCharge>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="DKK">25.33</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="DKK">100.50</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="DKK">25.125</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>StandardRated</cbc:ID><cbc:Percent>25</cbc:Percent></cac:TaxCategory>
    </cac:TaxSubtotal>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="DKK">0.1</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="DKK">0.2</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>ZeroRated</cbc:ID><cbc:Percent>0</cbc:Percent></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA"> 2 </cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="DKK">abc</cbc:LineExtensionAmount>
  </cac:InvoiceLine>
  <cac:InvoiceLine>
    <cbc:ID>2</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">1e3</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">1.005</cbc:LineExtensionAmount>
  </cac:InvoiceLine>
  <cac:InvoiceLine>
    <cbc:ID>3</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">-0.5</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="DKK">0.30</cbc:LineExtensionAmount>
  </cac:InvoiceLine>
</Invoice>
`,
  /** Other prefixes than the stylesheet's, an element in no namespace, and non-ASCII text. */
  prefixed: `<ubl:Invoice xmlns:ubl="${NS.invoice}" xmlns:a="${NS.cac}" xmlns:b="${NS.cbc}">
  <b:ID>X\u{1D11E}Y</b:ID>
  <b:Note>\u0661\u0662\u0663</b:Note>
  <b:Note>\uFFFD</b:Note>
  <a:Party><b:Name>Ab</b:Name></a:Party>
  <b:Empty flag="1"/>
  <a:Bare/>
  <plain>no namespace</plain>
</ubl:Invoice>
`,
  /** Three lines, the second of which has an amount that is not a number. */
  lines: `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount>10.00</cbc:LineExtensionAmount></cac:InvoiceLine>
  <cac:InvoiceLine><cbc:ID>2</cbc:ID><cbc:LineExtensionAmount>abc</cbc:LineExtensionAmount></cac:InvoiceLine>
  <cac:InvoiceLine><cbc:ID>3</cbc:ID><cbc:LineExtensionAmount>30.00</cbc:LineExtensionAmount></cac:InvoiceLine>
  <cbc:Note>abc</cbc:Note>
  <cbc:ID>5</cbc:ID>
</Invoice>
`,
  /** Untyped numbers at the edges: negative zeros, NaN, values that are not numbers, pairs. */
  numbers: `<numbers>
  <negativeZero>-0.00</negativeZero>
  <zero>0.00</zero>
  <integerNegativeZero> -0 </integerNegativeZero>
  <nan>NaN</nan>
  <infinity>INF</infinity>
  <bad>abc</bad>
  <good>5</good>
  <large>9007199254740993</large>
  <pair>1</pair>
  <pair>2</pair>
  <badSecond>1</badSecond>
  <badSecond>abc</badSecond>
  <badFirst>abc</badFirst>
  <badFirst>1</badFirst>
  <badThird>1</badThird>
  <badThird>2</badThird>
  <badThird>abc</badThird>
</numbers>
`,
  /** Three lines, the last of which has an amount that is not a number, after an ID and a note. */
  late: `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">
  <cbc:ID>5</cbc:ID>
  <cbc:Note>abc</cbc:Note>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount>10.00</cbc:LineExtensionAmount></cac:InvoiceLine>
  <cac:InvoiceLine><cbc:ID>2</cbc:ID><cbc:LineExtensionAmount>20.00</cbc:LineExtensionAmount></cac:InvoiceLine>
  <cac:InvoiceLine><cbc:ID>3</cbc:ID><cbc:LineExtensionAmount>abc</cbc:LineExtensionAmount></cac:InvoiceLine>
</Invoice>
`,
  /** Lines in groups, one inside another, with amounts that are not numbers after good ones. */
  nested: `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">
  <cac:Group>
    <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:Amount>10.00</cbc:Amount><cbc:Amount>abc</cbc:Amount></cac:InvoiceLine>
    <cac:InvoiceLine><cbc:ID>2</cbc:ID><cbc:Amount>20.00</cbc:Amount></cac:InvoiceLine>
  </cac:Group>
  <cac:Group>
    <cac:InvoiceLine><cbc:ID>3</cbc:ID><cbc:Amount>abc</cbc:Amount><cac:Group><cac:InvoiceLine><cbc:ID>4</cbc:ID><cbc:Amount>30.00</cbc:Amount></cac:InvoiceLine></cac:Group></cac:InvoiceLine>
  </cac:Group>
</Invoice>
`,
  /** Three lines whose last amount is not a number, among elements before and after them. */
  ending: `<r><good>5</good><bad>abc</bad><line><id>1</id><amount>10</amount></line><line><id>2</id><amount>20</amount></line><line><id>3</id><amount>abc</amount></line><n>1</n><n>2</n><e/></r>
`,
  /** The same, the first amount not a number. */
  leading: `<r><good>5</good><bad>abc</bad><line><id>1</id><amount>abc</amount></line><line><id>2</id><amount>10</amount></line><line><id>3</id><amount>20</amount></line><n>1</n><n>2</n><e/></r>
`,
  /** Untyped zeros of both signs, NaN and the infinities, which Saxon compares with numbers. */
  signed: `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}">
  <cbc:Zero>-0.00</cbc:Zero>
  <cbc:Zero>0.00</cbc:Zero>
  <cbc:Exponent>-0e0</cbc:Exponent>
  <cbc:NaN>NaN</cbc:NaN>
  <cbc:Infinity>INF</cbc:Infinity>
  <cbc:Infinity>-INF</cbc:Infinity>
</Invoice>
`,
} as const;

/**
 * A case of the table.
 *
 * @example
 * ```ts
 * const example: ConformanceCase = { expected: ['xs:integer 3'], xpath: '1 + 2' };
 * ```
 */
export interface ConformanceCase {
  /** An expression selecting the context node (and `current()`) from the document node. */
  readonly context: string;
  /** Why the evaluator's result differs from Saxon's, for a known difference. */
  readonly difference?: string;
  /** The document the case runs over. */
  readonly document: keyof typeof DOCUMENTS;
  /** The evaluator's result where it is a known difference from Saxon's (`expected`). */
  readonly evaluator?: readonly string[];
  /** Saxon's result, one string per item: `type value`, `kind location` or `error CODE`. */
  readonly expected: readonly string[];
  /** Whether the expression is evaluated as a test, to its effective boolean value. */
  readonly test?: true;
  /** The expression. */
  readonly xpath: string;
}

/**
 * A case.
 *
 * @param xpath - The expression.
 * @param expected - Saxon's result: one item or several, or `error CODE`.
 * @param options - Where it runs: the document (the invoice by default) and the context node
 *   (the document element by default), and whether it is a test; for a known difference, the
 *   evaluator's result and why it differs.
 * @param options.context - An expression selecting the context node from the document node.
 * @param options.difference - Why the evaluator's result differs from Saxon's.
 * @param options.document - The document.
 * @param options.evaluator - The evaluator's result, where it differs from Saxon's.
 * @param options.test - Whether the expression is evaluated as a test.
 * @returns The case.
 */
function c(
  xpath: string,
  expected: readonly string[] | string,
  options: {
    context?: string;
    difference?: string;
    document?: keyof typeof DOCUMENTS;
    evaluator?: readonly string[];
    test?: true;
  } = {},
): ConformanceCase {
  return {
    context: options.context ?? '/*',
    ...(options.difference === undefined ? {} : { difference: options.difference }),
    document: options.document ?? 'invoice',
    ...(options.evaluator === undefined ? {} : { evaluator: options.evaluator }),
    expected: typeof expected === 'string' ? [expected] : expected,
    ...(options.test === undefined ? {} : { test: options.test }),
    xpath,
  };
}

/**
 * The context of the cases about one invoice line.
 *
 * @param n - The line's position.
 * @returns The case options.
 */
const LINE = (n: number): { context: string } => ({ context: `/*/cac:InvoiceLine[${String(n)}]` });

/** The prefixed document, as the context of a case. */
const PREFIXED = { document: 'prefixed' } as const;

/**
 * A regular expression outside the evaluator's subset (`regex.ts`): Saxon answers, and the
 * evaluator rejects the pattern with `FORX0002`.
 *
 * @param construct - What puts it outside.
 * @param why - Why it is outside.
 * @returns The case's options.
 */
function outside(
  construct: string,
  why = "JavaScript's engine would answer differently from Saxon",
): { difference: string; evaluator: readonly string[] } {
  return {
    difference: `${construct} is outside the subset of regular expressions: ${why}.`,
    evaluator: ['error FORX0002'],
  };
}

/** A quantifier on `^` or `$`. */
const QUANTIFIED_ANCHOR = outside('A quantifier on ^ or $');

/** A quantifier on what can match the empty string. */
const EMPTY_REPEAT = outside('A quantifier on what can match the empty string');

/** `^` where a character can have been matched before it. */
const ANCHOR_AFTER = outside('^ where a character can have been matched before it');

/** A reluctant quantifier on what has no fixed length. */
const RELUCTANT = outside('A reluctant quantifier on what has no fixed length');

/** A back-reference to a group inside a repeat. */
const REPEATED_GROUP = outside('A back-reference to a group inside a repeat');

/** A repeat whose repetitions can divide one text in more than one way. */
const AMBIGUOUS = outside(
  'A repeat whose repetitions can divide one text in more than one way',
  'on long values Saxon gives up with XXXX9999, and JavaScript takes exponential time',
);

/** The document of lines whose last amount is not a number, as the context of a case. */
const ENDING = { document: 'ending' } as const;

/** The same, for a case evaluated as a test. */
const ENDING_TEST = { document: 'ending', test: true } as const;

/** The document of lines whose first amount is not a number, for a case evaluated as a test. */
const LEADING_TEST = { document: 'leading', test: true } as const;

/** The document of signed zeros, NaN and infinities, as the context of a case. */
const SIGNED = { document: 'signed' } as const;

/** The document of lines, for a case evaluated for its items. */
const LINES = { document: 'lines' } as const;

/** The document of lines, for a case evaluated as a test. */
const LINES_TEST = { document: 'lines', test: true } as const;

/** The document of untyped numbers, as the context of a case. */
const NUMBERS = { document: 'numbers' } as const;

/** The document of untyped numbers, for a case evaluated as a test. */
const NUMBERS_TEST = { document: 'numbers', test: true } as const;

/** The document of signed zeros, for a case evaluated as a test. */
const SIGNED_TEST = { document: 'signed', test: true } as const;

/** The document whose last line is not a number, for a case evaluated for its items. */
const LATE = { document: 'late' } as const;

/** The document whose last line is not a number, for a case evaluated as a test. */
const LATE_TEST = { document: 'late', test: true } as const;

/** The first line's ID of that document, as the context of a case. */
const LATE_ID = { context: '/*/cac:InvoiceLine[1]/cbc:ID', document: 'late' } as const;

/** The first line's ID of that document, for a case evaluated as a test. */
const LATE_ID_TEST = { ...LATE_ID, test: true } as const;

/** The document of nested groups of lines, for a case evaluated for its items. */
const NESTED = { document: 'nested' } as const;

/** The document of nested groups of lines, for a case evaluated as a test. */
const NESTED_TEST = { document: 'nested', test: true } as const;

/** The locations the cases select, as the official Schematron writes them. */
const AT = {
  amount2: 'element /Invoice[1]/cac:AllowanceCharge[2]/cbc:Amount[1]',
  id: 'element /Invoice[1]/cbc:ID[1]',
  issueDate: 'element /Invoice[1]/cbc:IssueDate[1]',
  line: (n: number): string => `element /Invoice[1]/cac:InvoiceLine[${String(n)}]`,
  lineId: (n: number): string => `element /Invoice[1]/cac:InvoiceLine[${String(n)}]/cbc:ID[1]`,
  note: (n: number): string => `element /Invoice[1]/cbc:Note[${String(n)}]`,
  root: 'element /Invoice[1]',
  subtotal: (n: number): string =>
    `element /Invoice[1]/cac:TaxTotal[1]/cac:TaxSubtotal[${String(n)}]`,
  taxCategoryId: (n: number): string =>
    `element /Invoice[1]/cac:TaxTotal[1]/cac:TaxSubtotal[${String(n)}]/cac:TaxCategory[1]/cbc:ID[1]`,
};

/** Every case. */
export const CONFORMANCE: readonly ConformanceCase[] = [
  // Literals and the canonical strings of numbers.
  c('1', 'xs:integer 1'),
  c('1.50', 'xs:decimal 1.5'),
  c('2.00', 'xs:decimal 2'),
  c('.5', 'xs:decimal 0.5'),
  c('1.5e0', 'xs:double 1.5'),
  c('1e6', 'xs:double 1.0E6'),
  c('999999e0', 'xs:double 999999'),
  c('1234567e0', 'xs:double 1.234567E6'),
  c('0.000001e0', 'xs:double 0.000001'),
  c('1e-7', 'xs:double 1.0E-7'),
  c('-1.5e-7', 'xs:double -1.5E-7'),
  c('12345678901234567890e0', 'xs:double 1.2345678901234567E19'),
  // Saxon's digits are Steele and White's free-format ones, which are not always the shortest:
  // 1e23 has a leading zero, and a 17-digit value can end in another digit. Saxon writes the
  // smallest subnormal double as Java does.
  c('1e23', 'xs:double 0.9999999999999999E23'),
  c('7.97e21', 'xs:double 7.969999999999999E21'),
  c('9.09849027428327745e14', 'xs:double 9.098490274283277E14'),
  c('1e21', 'xs:double 1.0E21'),
  c('-4.35e21', 'xs:double -4.35E21'),
  c('1.7976931348623157e308', 'xs:double 1.7976931348623157E308'),
  c('2.2250738585072014e-308', 'xs:double 2.2250738585072014E-308'),
  c('5e-324', 'xs:double 4.9E-324'),
  c('999999.9999999999e0', 'xs:double 999999.9999999999'),
  c('0.0100000000000000002e0', 'xs:double 0.01'),
  c('0.00999e0', 'xs:double 0.00999'),
  c('1e16 div 3', 'xs:double 3.3333333333333335E15'),
  c('-0e0', 'xs:double -0'),
  c("'it''s'", "xs:string it's"),
  c('"say ""hi"""', 'xs:string say "hi"'),
  c('(: a (: nested :) comment :) 1', 'xs:integer 1'),

  // Arithmetic and numeric type promotion.
  c('1 + 2', 'xs:integer 3'),
  c('1 + 2.5', 'xs:decimal 3.5'),
  c('1 + 2.5e0', 'xs:double 3.5'),
  c('0.1 + 0.2', 'xs:decimal 0.3'),
  c('0.1e0 + 0.2e0', 'xs:double 0.30000000000000004'),
  c('2 * 3.5', 'xs:decimal 7'),
  c('1 - 2 - 3', 'xs:integer -4'),
  c('2 + 3 * 4', 'xs:integer 14'),
  c('-2 * 3', 'xs:integer -6'),
  c('--1', 'xs:integer 1'),
  c('-(1.5)', 'xs:decimal -1.5'),
  c('5 div 2', 'xs:decimal 2.5'),
  c('1 div 3', 'xs:decimal 0.333333333333333333'),
  c('2 div 3', 'xs:decimal 0.666666666666666667'),
  c('10 div 4.0', 'xs:decimal 2.5'),
  c('1 div 0', 'error FOAR0001'),
  c('1.5 div 0.0', 'error FOAR0001'),
  c('1 div 0e0', 'xs:double INF'),
  c('1e0 - 2', 'xs:double -1'),
  c('59 mod 30', 'xs:integer 29'),
  c('-59 mod 30', 'xs:integer -29'),
  c('-()', []),
  c('-1 div 0e0', 'xs:double -INF'),
  c('0 div 0e0', 'xs:double NaN'),
  c('7 mod 3', 'xs:integer 1'),
  c('-7 mod 3', 'xs:integer -1'),
  c('7 mod -3', 'xs:integer 1'),
  c('7.5 mod 2', 'xs:decimal 1.5'),
  c('-7.5e0 mod 2', 'xs:double -1.5'),
  c('5 mod 0', 'error FOAR0001'),
  c('5e0 mod 0', 'xs:double NaN'),
  c('count(cac:InvoiceLine) * 2 - 1', 'xs:integer 5'),
  c('() + 1', []),
  c('1 - ()', []),
  c('(1, 2) + 1', 'error XPTY0004'),
  c("'a' + 1", 'error XPTY0004'),
  c('true() + 1', 'error XPTY0004'),
  c("+'1'", 'error XPTY0004'),
  c('cbc:InvoicedQuantity + 1', 'xs:double 3', LINE(1)),
  c('-cbc:InvoicedQuantity', 'xs:double -2', LINE(1)),
  c('+cbc:InvoicedQuantity', 'xs:double 2', LINE(1)),
  c('cbc:InvoicedQuantity * 2', 'xs:double 2000', LINE(2)),
  c('cbc:LineExtensionAmount * 3', 'xs:double 3.0149999999999997', LINE(2)),
  c('xs:decimal(cbc:LineExtensionAmount) * 3', 'xs:decimal 3.015', LINE(2)),
  c('cbc:LineExtensionAmount + 1', 'error FORG0001', LINE(1)),
  c('-cbc:ID', 'error FORG0001'),
  c('cac:InvoiceLine/cbc:ID + 1', 'error XPTY0004'),
  // A decimal quotient keeps max(18, scale(a) - scale(b) + 18) decimals, rounded half down, as
  // Saxon divides. A decimal's scale ignores its trailing zeros (300.0 has scale -2); an integer's
  // is 0, unless one of the two integers is negative or 2^31 or more.
  c('0.1 div 3', 'xs:decimal 0.0333333333333333333'),
  c("xs:decimal('1') div xs:decimal('300')", 'xs:decimal 0.00333333333333333333'),
  c('1 div 300.0', 'xs:decimal 0.00333333333333333333'),
  c('1 div 300', 'xs:decimal 0.003333333333333333'),
  c('-1 div 300', 'xs:decimal -0.00333333333333333333'),
  c('1 div 3000000000', 'xs:decimal 0.000000000333333333333333333'),
  c('1 div 100000000000000000000', 'xs:decimal 0.00000000000000000001'),
  c('0.5 div 1000000000000000000', 'xs:decimal 0.0000000000000000005'),
  c('1 div 3.0000000000000000000000', 'xs:decimal 0.333333333333333333'),
  c('(1 div 4) div 3', 'xs:decimal 0.08333333333333333333'),
  c("xs:decimal('-0.5') div 3", 'xs:decimal -0.1666666666666666667'),
  c('0.000003 div 524288', 'xs:decimal 0.000000000005722045898437'),
  c('-3 div 524288', 'xs:decimal -0.000005722045898437'),
  c('round(0.01 * 49.99999999999999995 div 100 * 100)', 'xs:decimal 0'),
  // Two integers from 0 to 2^31 - 1 that divide exactly give an xs:integer.
  c('6 div 3', 'xs:integer 2'),
  c('0 div 5', 'xs:integer 0'),
  c("xs:int('6') div xs:int('3')", 'xs:integer 2'),
  c('2147483646 div 2', 'xs:integer 1073741823'),
  c('count(cbc:Note) div 2', 'xs:integer 1'),
  c('(6 div 3) + 1', 'xs:integer 3'),
  c("xs:decimal('0.00') div 3", 'xs:decimal 0'),
  c('2147483648 div 2', 'xs:decimal 1073741824'),
  c('-6 div 3', 'xs:decimal -2'),
  c('6 div -3', 'xs:decimal -2'),
  // The operands one at a time, as Saxon takes them: the left one is atomized, checked for one
  // item and cast, then the right one, which is not evaluated when the left one is empty. An
  // operand that is a string, a boolean or several items by its form fails at compile time.
  c('bad * missing', 'error FORG0001', NUMBERS),
  c('missing * xs:decimal(bad)', [], NUMBERS),
  c('missing - (good * bad)', [], NUMBERS),
  c('missing * (1 div 0)', [], NUMBERS),
  c('missing + pair', [], NUMBERS),
  c('bad + pair', 'error FORG0001', NUMBERS),
  c('pair + bad', 'error XPTY0004', NUMBERS),
  c('pair + missing', 'error XPTY0004', NUMBERS),
  c('badSecond + 1', 'error XPTY0004', NUMBERS),
  c('bad - (missing * good) < -1.00', 'error FORG0001', NUMBERS),
  c('missing - (good * bad) < -1.00', 'xs:boolean false', NUMBERS),
  c("bad + 'a'", 'error XPTY0004', NUMBERS),
  c("missing + 'a'", 'error XPTY0004', NUMBERS),
  c("'a' + missing", 'error XPTY0004', NUMBERS),
  c("bad + ('a')", 'error XPTY0004', NUMBERS),
  c("bad + 'a'[1]", 'error XPTY0004', NUMBERS),
  c('missing + (1, 2)', 'error XPTY0004', NUMBERS),
  c("missing + ('a', 'b')", 'error XPTY0004', NUMBERS),
  c('//comment() + 1', 'error XPTY0004'),
  c('-(//comment())', 'error XPTY0004'),
  c('. * 2', 'xs:double 2000', { context: '/*/cac:InvoiceLine[2]/cbc:InvoicedQuantity' }),
  c("missing + -'a'", 'error XPTY0004', NUMBERS),
  c('bad + true()', 'error XPTY0004', NUMBERS),
  c('bad + (1 = 1)', 'error XPTY0004', NUMBERS),
  c('bad + (good and good)', 'error XPTY0004', NUMBERS),
  c('bad + (good or good)', 'error XPTY0004', NUMBERS),
  c('bad + (1, 2)[1]', 'error FORG0001', NUMBERS),
  c('good + (1, 2)[2]', 'xs:double 7', NUMBERS),
  c("bad + concat('a', 'b')", 'error XPTY0004', NUMBERS),
  c('bad + namespace-uri()', 'error XPTY0004', NUMBERS),
  c('bad + count(pair)', 'error FORG0001', NUMBERS),
  c('bad + sum(pair)', 'error FORG0001', NUMBERS),
  c('bad + current()', 'error FORG0001', NUMBERS),
  // A numeric argument casts its first two items before it checks that there is one.
  c("format-number(badSecond, '0')", 'error FORG0001', NUMBERS),
  c("format-number(badFirst, '0')", 'error FORG0001', NUMBERS),
  c("format-number(badThird, '0')", 'error XPTY0004', NUMBERS),
  c('format-number(badSecond, missing)', 'error FORG0001', NUMBERS),
  c('format-number(good, missing)', 'error XPTY0004', NUMBERS),
  c('abs(badSecond)', 'error FORG0001', NUMBERS),
  c('round(badFirst)', 'error FORG0001', NUMBERS),
  c('ceiling(badThird)', 'error XPTY0004', NUMBERS),
  c("substring('abcd', badSecond)", 'error FORG0001', NUMBERS),
  c("substring('abcd', 1, badSecond)", 'error FORG0001', NUMBERS),
  c('xs:decimal(badSecond)', 'error XPTY0004', NUMBERS),
  c('number(badSecond)', 'error XPTY0004', NUMBERS),

  // General comparisons, with the untyped conversions.
  c("cbc:ID = 'INV-1'", 'xs:boolean true'),
  c("cbc:Note = 'second'", 'xs:boolean true'),
  c("cbc:Note != 'second'", 'xs:boolean true'),
  c("cbc:Note = ('x', 'second')", 'xs:boolean true'),
  c("cbc:Nothing != 'x'", 'xs:boolean false'),
  c('cbc:Nothing = cbc:Nothing', 'xs:boolean false'),
  c("cbc:Note[1] = '  first   note  '", 'xs:boolean true'),
  c('cbc:ID = cbc:ID', 'xs:boolean true'),
  c('cac:InvoiceLine/cbc:ID = 2', 'xs:boolean true'),
  c("cac:InvoiceLine/cbc:ID = '2'", 'xs:boolean true'),
  c("cac:InvoiceLine[3]/cbc:ID > '10'", 'xs:boolean true'),
  c('cac:InvoiceLine[3]/cbc:ID > 10', 'xs:boolean false'),
  c('cac:InvoiceLine[1]/cbc:ID < cac:InvoiceLine[3]/cbc:ID', 'xs:boolean true'),
  c('cac:TaxTotal/cac:TaxSubtotal/cbc:TaxableAmount > 100', 'xs:boolean true'),
  c('cac:TaxTotal/cac:TaxSubtotal/cbc:TaxableAmount >= 100.5', 'xs:boolean true'),
  c('cac:TaxTotal/cac:TaxSubtotal/cbc:TaxableAmount <= 0.1', 'xs:boolean true'),
  c('cbc:ID = 1', 'error FORG0001'),
  c('cac:InvoiceLine/cbc:LineExtensionAmount = 1.005', 'error FORG0001'),
  c("cac:InvoiceLine/cbc:LineExtensionAmount = 'abc'", 'xs:boolean true'),
  c('cac:AllowanceCharge/cbc:ChargeIndicator = false()', 'xs:boolean true'),
  c('cac:AllowanceCharge[2]/cbc:ChargeIndicator = true()', 'xs:boolean true'),
  c('cbc:ID = true()', 'error FORG0001'),
  c("'1' = 1", 'error XPTY0004'),
  c("'abc' < 'abd'", 'xs:boolean true'),
  c("'ab' < 'abc'", 'xs:boolean true'),
  c("'abc' < 'ab'", 'xs:boolean false'),
  c("//comment() = ' a comment '", 'xs:boolean true'),
  c('//comment() = 1', 'error XPTY0004'),
  c('true() > false()', 'xs:boolean true'),
  c('1 = 1.0', 'xs:boolean true'),
  c('1 = 1e0', 'xs:boolean true'),
  c('0.1 + 0.2 = 0.3', 'xs:boolean true'),
  c('0.1e0 + 0.2e0 = 0.3', 'xs:boolean false'),
  c("xs:double('NaN') = xs:double('NaN')", 'xs:boolean false'),
  c("xs:double('NaN') != xs:double('NaN')", 'xs:boolean true'),
  c('(1, 2) = (2, 3)', 'xs:boolean true'),
  c('(1, 2) != (1, 2)', 'xs:boolean true'),
  c('() = ()', 'xs:boolean false'),
  c("/doc:Invoice/child::cbc:Note[2] < '\u{1D11E}'", 'xs:boolean true', PREFIXED),
  c("'\uFFFD' < '\u{1D11E}'", 'xs:boolean true'),
  // An untyped value against a number, as Saxon compares them: as doubles in the order of Java's
  // Double.compare (a negative zero below zero, NaN above every number), an integer of up to 15
  // digits exactly against an integer, and against NaN only != holds, without a cast.
  c('negativeZero = 0', 'xs:boolean false', NUMBERS),
  c('negativeZero != 0', 'xs:boolean true', NUMBERS),
  c('negativeZero < 0', 'xs:boolean true', NUMBERS),
  c('negativeZero >= 0', 'xs:boolean false', NUMBERS),
  c('0 > negativeZero', 'xs:boolean true', NUMBERS),
  c('negativeZero = 0e0', 'xs:boolean false', NUMBERS),
  c('negativeZero = -0e0', 'xs:boolean true', NUMBERS),
  c('negativeZero <= 0.0', 'xs:boolean true', NUMBERS),
  c('negativeZero < 1.5', 'xs:boolean true', NUMBERS),
  c('zero = 0', 'xs:boolean true', NUMBERS),
  c('zero > -0e0', 'xs:boolean true', NUMBERS),
  c('integerNegativeZero = 0', 'xs:boolean true', NUMBERS),
  c("integerNegativeZero = xs:int('0')", 'xs:boolean true', NUMBERS),
  c('integerNegativeZero < 0.0', 'xs:boolean true', NUMBERS),
  c('integerNegativeZero = 0e0', 'xs:boolean false', NUMBERS),
  c('xs:decimal(negativeZero) = 0', 'xs:boolean true', NUMBERS),
  c('number(negativeZero) = 0', 'xs:boolean true', NUMBERS),
  c('count((negativeZero, zero, integerNegativeZero)[. = 0])', 'xs:integer 2', NUMBERS),
  c('nan > 0', 'xs:boolean true', NUMBERS),
  c('0 < nan', 'xs:boolean true', NUMBERS),
  c('nan >= 1.5', 'xs:boolean true', NUMBERS),
  c("nan > xs:double('INF')", 'xs:boolean true', NUMBERS),
  c('nan = 0', 'xs:boolean false', NUMBERS),
  c('nan != 0', 'xs:boolean true', NUMBERS),
  c('number(nan) > 0', 'xs:boolean false', NUMBERS),
  c("nan = number('x')", 'xs:boolean false', NUMBERS),
  c("bad != number('x')", 'xs:boolean true', NUMBERS),
  c("bad = xs:double('NaN')", 'xs:boolean false', NUMBERS),
  c('bad < 0', 'error FORG0001', NUMBERS),
  c('infinity > 1e308', 'xs:boolean true', NUMBERS),
  c('large = 9007199254740992', 'xs:boolean true', NUMBERS),
  c('large > 9007199254740992', 'xs:boolean false', NUMBERS),

  // An untyped value against a number: Saxon casts it to xs:double and orders the two as Java's
  // Double.compare does, so a negative zero is below zero and not equal to it, and NaN is above
  // every number; a NaN number satisfies only !=. Typed doubles compare as IEEE 754 says.
  c('cbc:Zero[1] >= 0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] >= 0.0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] >= 0e0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] = 0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] != 0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] <= 0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] < 0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] > 0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] < xs:int(0)', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] = -0.0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] = -0e0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] > -0e0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] >= -1', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] <= -0.000001', 'xs:boolean false', SIGNED),
  c('0 <= cbc:Zero[1]', 'xs:boolean false', SIGNED),
  c('0 > cbc:Zero[1]', 'xs:boolean true', SIGNED),
  c('-0e0 = cbc:Zero[1]', 'xs:boolean true', SIGNED),
  c('cbc:Zero[2] = 0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[2] = -0e0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[2] <= -0e0', 'xs:boolean false', SIGNED),
  c('cbc:Zero[2] > -0e0', 'xs:boolean true', SIGNED),
  c('cbc:Zero = 0', 'xs:boolean true', SIGNED),
  c('cbc:Zero[1] = cbc:Zero[2]', 'xs:boolean false', SIGNED),
  c('cbc:Zero[1] < cbc:Zero[2]', 'xs:boolean true', SIGNED),
  c("cbc:Zero[1] = '-0.00'", 'xs:boolean true', SIGNED),
  c('cbc:Exponent >= 0', 'xs:boolean false', SIGNED),
  c('cbc:Exponent < 0', 'xs:boolean true', SIGNED),
  c('xs:double(cbc:Zero[1]) >= 0', 'xs:boolean true', SIGNED),
  c('xs:double(cbc:Zero[1]) < 0', 'xs:boolean false', SIGNED),
  c('number(cbc:Zero[1]) < 0', 'xs:boolean false', SIGNED),
  c('sum(cbc:Zero[1]) >= 0', 'xs:boolean true', SIGNED),
  c('-0e0 < 0', 'xs:boolean false'),
  c('-0e0 = 0', 'xs:boolean true'),
  c('cbc:NaN > 1', 'xs:boolean true', SIGNED),
  c('cbc:NaN >= 1', 'xs:boolean true', SIGNED),
  c('cbc:NaN < 1', 'xs:boolean false', SIGNED),
  c('cbc:NaN = 1', 'xs:boolean false', SIGNED),
  c('cbc:NaN != 1', 'xs:boolean true', SIGNED),
  c('1 < cbc:NaN', 'xs:boolean true', SIGNED),
  c("cbc:NaN > xs:double('INF')", 'xs:boolean true', SIGNED),
  c("cbc:NaN <= xs:double('INF')", 'xs:boolean false', SIGNED),
  c("cbc:NaN = xs:double('NaN')", 'xs:boolean false', SIGNED),
  c("cbc:NaN != xs:double('NaN')", 'xs:boolean true', SIGNED),
  c("xs:double('NaN') = cbc:NaN", 'xs:boolean false', SIGNED),
  c("xs:double('NaN') >= cbc:NaN", 'xs:boolean false', SIGNED),
  c("cbc:Infinity[1] < xs:double('NaN')", 'xs:boolean false', SIGNED),
  c("cbc:Infinity[1] != xs:double('NaN')", 'xs:boolean true', SIGNED),
  c("cbc:Infinity[1] = xs:double('INF')", 'xs:boolean true', SIGNED),
  c('cbc:Infinity[2] < -1e308', 'xs:boolean true', SIGNED),
  c('cbc:NaN = cbc:NaN', 'xs:boolean true', SIGNED),
  c('cbc:NaN >= cbc:Infinity[1]', 'xs:boolean true', SIGNED),

  // and, or and the effective boolean value.
  c('true() and false()', 'xs:boolean false'),
  c('false() or true()', 'xs:boolean true'),
  c('false() and xs:decimal(cbc:ID) = 1', 'xs:boolean false'),
  c('true() or xs:decimal(cbc:ID) = 1', 'xs:boolean true'),
  // Saxon evaluates the left operand first, and the right one even when the left fails: a right
  // operand that decides the result (true for or, false for and) wins over the left's error.
  c('xs:decimal(cbc:ID) = 1 or true()', 'xs:boolean true'),
  c("cbc:ID = 1 or cbc:Note = 'second'", 'xs:boolean true'),
  c("xs:decimal(cbc:ID) = 1 or cbc:Note = 'x'", 'error FORG0001'),
  c('xs:decimal(cbc:ID) = 1 or count(cbc:Note) div 0 = 1', 'error FOAR0001'),
  c('count(cbc:Note) div 0 = 1 or xs:decimal(cbc:ID) = 1', 'error FORG0001'),
  c("cbc:Note = 'second' or xs:decimal(cbc:ID) = 1", 'xs:boolean true'),
  c('cbc:Nothing or xs:decimal(cbc:ID) = 1', 'error FORG0001'),
  c("xs:decimal(cbc:ID) = 1 and cbc:Note = 'x'", 'xs:boolean false'),
  c('xs:decimal(cbc:ID) = 1 and cbc:Note', 'error FORG0001'),
  c('xs:decimal(cbc:ID) = 1 and count(cbc:Note) div 0 = 1', 'error FOAR0001'),
  c('cbc:Note and xs:decimal(cbc:ID) = 1', 'error FORG0001'),
  c('(xs:decimal(cbc:ID) = 1 or true()) and xs:decimal(cbc:ID) = 2', 'error FORG0001'),
  c("count(cbc:Note[xs:decimal(.) = 1 or . = 'second'])", 'error FORG0001'),
  c('count(cbc:Note[xs:decimal(.) = 1 or true()])', 'xs:integer 2'),
  c("boolean('')", 'xs:boolean false'),
  c("boolean('0')", 'xs:boolean true'),
  c('boolean(0)', 'xs:boolean false'),
  c('boolean(0.0)', 'xs:boolean false'),
  c("boolean(xs:double('NaN'))", 'xs:boolean false'),
  c('boolean(cbc:Nothing)', 'xs:boolean false'),
  c('boolean(cbc:Note)', 'xs:boolean true'),
  c("boolean(('a', 'b'))", 'error FORG0006'),
  c('boolean((cbc:ID, 1))', 'xs:boolean true'),
  c('not(())', 'xs:boolean true'),
  c('not(1)', 'xs:boolean false'),
  c('not(cbc:Note)', 'xs:boolean false'),
  c('exists(cbc:Note)', 'xs:boolean true'),
  c('exists(())', 'xs:boolean false'),
  c('count(cbc:Note)', 'xs:integer 2'),
  c('count(())', 'xs:integer 0'),
  c('count((cbc:ID, cbc:ID))', 'xs:integer 2'),
  // An operand of and or or, or a predicate, that is a sequence of several literals has no
  // effective boolean value, which Saxon reports at compile time; the other operand cannot win.
  c('(1, 2) or true()', 'error FORG0006'),
  c('true() or (1, 2)', 'error FORG0006'),
  c("('a', 1) and false()", 'error FORG0006'),
  c('(-1, 2) or true()', 'error FORG0006'),
  c('(true(), false()) or true()', 'error FORG0006'),
  c('cbc:Nothing[(1, 2)]', 'error FORG0006'),
  c('(1 + 1, 2) or true()', 'xs:boolean true'),
  c('((1, 2), 3) or true()', 'xs:boolean true'),
  c('not((1, 2)) or true()', 'xs:boolean true'),
  c("('a', 'b')[2] or true()", 'xs:boolean true'),

  // Paths, axes and predicates.
  c('/', 'document /'),
  c('/..', []),
  c('/doc:Invoice', AT.root),
  c('.', AT.root),
  c('./cbc:ID', AT.id),
  c('cbc:ID/.', AT.id),
  c('self::doc:Invoice', AT.root),
  c('self::cbc:ID', []),
  c('/*/cbc:Note', [AT.note(1), AT.note(2)]),
  c('//cbc:ID', [
    AT.id,
    AT.taxCategoryId(1),
    AT.taxCategoryId(2),
    AT.lineId(1),
    AT.lineId(2),
    AT.lineId(3),
  ]),
  c('count(.//cbc:ID[1])', 'xs:integer 6'),
  c('(.//cbc:ID)[1]', AT.id),
  c('cbc:Note[2]/@languageID', 'attribute /Invoice[1]/cbc:Note[2]/@languageID'),
  c('cbc:Note[2]/@languageID/..', AT.note(2)),
  c('cbc:Note[last()]', AT.note(2)),
  c('cbc:Note[position() = 1]', AT.note(1)),
  c('cbc:Note[1.0]', AT.note(1)),
  c('cbc:Note[1e0]', AT.note(1)),
  c('cbc:Note[0.5]', []),
  c("cbc:Note['x']", [AT.note(1), AT.note(2)]),
  c('cbc:Note[@languageID]', AT.note(2)),
  c('cbc:Note[@languageID][1]', AT.note(2)),
  c(
    'cac:InvoiceLine[cbc:ID = 2]/cbc:LineExtensionAmount/@currencyID',
    'attribute /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]/@currencyID',
  ),
  c('(cac:InvoiceLine/cbc:ID)[last()]', AT.lineId(3)),
  c('cac:InvoiceLine/cbc:ID[last()]', [AT.lineId(1), AT.lineId(2), AT.lineId(3)]),
  c('cac:InvoiceLine[3]/preceding-sibling::*[1]', AT.line(2)),
  c('cac:InvoiceLine[3]/preceding-sibling::cac:InvoiceLine', [AT.line(1), AT.line(2)]),
  c('(cac:InvoiceLine[3]/preceding-sibling::cac:InvoiceLine)[1]', AT.line(1)),
  c('cac:InvoiceLine[1]/following-sibling::*[1]', AT.line(2)),
  c('cbc:ID/following-sibling::*[1]', AT.issueDate),
  c('cac:InvoiceLine[3]/ancestor::*', AT.root),
  c('cac:TaxTotal/cac:TaxSubtotal[1]/cbc:TaxAmount/ancestor-or-self::*[2]', AT.subtotal(1)),
  c('cac:TaxTotal/cac:TaxSubtotal[1]/cbc:TaxAmount/ancestor::node()[last()]', 'document /'),
  c('cac:TaxTotal/cac:TaxSubtotal[2]/preceding::cbc:TaxAmount', [
    'element /Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1]',
    'element /Invoice[1]/cac:TaxTotal[1]/cac:TaxSubtotal[1]/cbc:TaxAmount[1]',
  ]),
  c(
    'cac:TaxTotal/cac:TaxSubtotal[2]/preceding::*[1]',
    AT.taxCategoryId(1).replace('cbc:ID', 'cbc:Percent'),
  ),
  c('cbc:ID/following::cbc:ID[1]', AT.taxCategoryId(1)),
  c('count(cac:InvoiceLine[2]/following::*)', 'xs:integer 4'),
  c('count(cbc:Note[2]/@languageID/following::cbc:Note)', 'xs:integer 0'),
  c('count(cbc:Note[2]/@languageID/preceding::*)', 'xs:integer 3'),
  c('cac:TaxTotal/descendant::cbc:ID', [AT.taxCategoryId(1), AT.taxCategoryId(2)]),
  c('count(descendant-or-self::node())', 'xs:integer 111'),
  c('count(//text())', 'xs:integer 71'),
  c('count(//comment())', 'xs:integer 1'),
  c('//comment()', 'comment /Invoice[1]/comment()[1]'),
  c(
    '//processing-instruction()',
    'processing-instruction /Invoice[1]/processing-instruction(pi)[1]',
  ),
  c(
    "//processing-instruction('pi')",
    'processing-instruction /Invoice[1]/processing-instruction(pi)[1]',
  ),
  c('//processing-instruction(other)', []),
  c('cbc:Note[1]/text()', 'text /Invoice[1]/cbc:Note[1]/text()[1]'),
  c('cbc:Note[1]/child::node()', 'text /Invoice[1]/cbc:Note[1]/text()[1]'),
  c('count(@*)', 'xs:integer 1'),
  c('@xml:lang', 'attribute /Invoice[1]/@xml:lang'),
  c(
    'cbc:DocumentCurrencyCode/@*/parent::node()',
    'element /Invoice[1]/cbc:DocumentCurrencyCode[1]',
  ),
  c('cbc:ID/attribute::node()', []),
  c('count(cbc:ID/text()/attribute::*)', 'xs:integer 0'),
  c('@xml:lang/following-sibling::node()', []),
  c('@xml:lang/preceding-sibling::node()', []),
  c('/following-sibling::node()', []),
  c('count(/following::node())', 'xs:integer 0'),
  c('count(/preceding::node())', 'xs:integer 0'),
  c('/doc:Invoice/cac:Party/following::*[1]', 'element /ubl:Invoice[1]/b:Empty[1]', PREFIXED),
  c('/doc:Invoice/cbc:Empty/@flag/following::*[1]', 'element /ubl:Invoice[1]/a:Bare[1]', PREFIXED),
  c(
    '/doc:Invoice/cbc:Empty/@flag/preceding::*[1]',
    'element /ubl:Invoice[1]/a:Party[1]/b:Name[1]',
    PREFIXED,
  ),
  c('count(/doc:Invoice/cac:Bare/following::*)', 'xs:integer 1', PREFIXED),
  c('*:ID', AT.id),
  c('cbc:*[1]', AT.id),
  c('count(cac:*)', 'xs:integer 6'),
  c('count(*)', 'xs:integer 11'),
  c('count(div)', 'xs:integer 0'),
  c('count(div div div)', 'xs:integer 0'),
  c('cbc:IssueDate | cbc:ID', [AT.id, AT.issueDate]),
  c('cbc:ID | cbc:ID', AT.id),
  c('cbc:ID | 1', 'error XPTY0004'),
  c('/*/(cac:InvoiceLine | cac:AllowanceCharge)/cbc:*[1]', [
    'element /Invoice[1]/cac:AllowanceCharge[1]/cbc:ChargeIndicator[1]',
    'element /Invoice[1]/cac:AllowanceCharge[2]/cbc:ChargeIndicator[1]',
    AT.lineId(1),
    AT.lineId(2),
    AT.lineId(3),
  ]),
  c('cac:InvoiceLine/(cbc:InvoicedQuantity, cbc:ID)', [
    AT.lineId(1),
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:InvoicedQuantity[1]',
    AT.lineId(2),
    'element /Invoice[1]/cac:InvoiceLine[2]/cbc:InvoicedQuantity[1]',
    AT.lineId(3),
    'element /Invoice[1]/cac:InvoiceLine[3]/cbc:InvoicedQuantity[1]',
  ]),
  c('cac:InvoiceLine/xs:decimal(cbc:ID)', ['xs:decimal 1', 'xs:decimal 2', 'xs:decimal 3']),
  c('cac:InvoiceLine/cbc:ID/string()', ['xs:string 1', 'xs:string 2', 'xs:string 3']),
  c('cac:InvoiceLine/(1, cbc:ID)', 'error XPTY0018'),
  c('(cbc:ID/string())/x', 'error XPTY0019'),
  c("'abc'/cbc:ID", 'error XPTY0019'),
  c("('a')[cbc:ID]", 'error XPTY0020'),
  c("'[^\\d]+'[.]", 'xs:string [^\\d]+'),
  c("''[.]", []),
  c('(1, 2, 3)[. > 1]', ['xs:integer 2', 'xs:integer 3']),
  c('(1, 2, 3)[2]', 'xs:integer 2'),
  c('(4, 5, 6)[position() = last()]', 'xs:integer 6'),
  c("('a', 'b')[. = 'b']", 'xs:string b'),
  c('()', []),
  c("(1, 'a', ())", ['xs:integer 1', 'xs:string a']),
  c('((1, 2), 3)', ['xs:integer 1', 'xs:integer 2', 'xs:integer 3']),
  c('current()', AT.root),
  c('cac:InvoiceLine[cbc:ID = current()/cac:InvoiceLine[2]/cbc:ID]', AT.line(2)),
  c(
    '../cac:TaxSubtotal[cac:TaxCategory/cbc:ID = current()/cac:TaxCategory/cbc:ID]',
    AT.subtotal(2),
    {
      context: '/*/cac:TaxTotal/cac:TaxSubtotal[2]',
    },
  ),
  c('count(following-sibling::*[local-name() = local-name(current())])', 'xs:integer 1', {
    context: '/*/cbc:Note[1]',
  }),
  c("concat(local-name(..), ' > ', name(.))", 'xs:string Invoice > cbc:ID', {
    context: '/*/cbc:ID',
  }),

  // String functions.
  c('string()', 'xs:string   first   note  ', { context: '/*/cbc:Note[1]' }),
  c('string(1.50)', 'xs:string 1.5'),
  c('string(1e6)', 'xs:string 1.0E6'),
  c('string(-0e0)', 'xs:string -0'),
  c('string(true())', 'xs:string true'),
  c('string(())', 'xs:string '),
  c('string((1, 2))', 'error XPTY0004'),
  c('string(cbc:Note[2]/@languageID)', 'xs:string en'),
  c('string(cac:AllowanceCharge[1])', 'xs:string \n    false\n    10.00\n  '),
  c("contains(string(/), 'INV-1')", 'xs:boolean true'),
  c("contains(string(/), 'a comment') or contains(string(/), 'data')", 'xs:boolean false'),
  c('(1)[string-length() = 1]', 'xs:integer 1'),
  c("('a b ')[normalize-space() = 'a b']", 'xs:string a b '),
  c("string(xs:decimal('0001.2300'))", 'xs:string 1.23'),
  c("string(xs:double('1e-6'))", 'xs:string 0.000001'),
  c("concat('a', 1, 1.50, true(), ())", 'xs:string a11.5true'),
  c("concat(cbc:Note[2], '-', cbc:ID)", 'xs:string second-INV-1'),
  c("concat(cbc:Note, 'x')", 'error XPTY0004'),
  c("contains(cbc:ID, 'NV')", 'xs:boolean true'),
  c("contains('', '')", 'xs:boolean true'),
  c("contains((), 'a')", 'xs:boolean false'),
  c('contains(cbc:ID, 1)', 'error XPTY0004'),
  c("starts-with(cbc:ID, 'INV')", 'xs:boolean true'),
  c("ends-with(cbc:DocumentCurrencyCode, 'KK')", 'xs:boolean true'),
  c("ends-with('abc', '')", 'xs:boolean true'),
  c("ends-with(local-name(), 'Amount')", 'xs:boolean true', {
    context: '/*/cac:AllowanceCharge[1]/cbc:Amount',
  }),
  c("substring-before('2026-11-30', '-')", 'xs:string 2026'),
  c("substring-after('2026-11-30', '-')", 'xs:string 11-30'),
  c("substring-after('abc', '')", 'xs:string abc'),
  c("substring-before('abc', '')", 'xs:string '),
  c("substring-after('abc', 'x')", 'xs:string '),
  c("substring-before('abc', 'x')", 'xs:string '),
  c("substring('12345', 2, 3)", 'xs:string 234'),
  c("substring('12345', 2)", 'xs:string 2345'),
  c("substring('12345', 1.5, 2.6)", 'xs:string 234'),
  c("substring('12345', 0, 3)", 'xs:string 12'),
  c("substring('12345', 5, -3)", 'xs:string '),
  c("substring('12345', -3, 5)", 'xs:string 1'),
  c("substring('12345', 0 div 0e0, 3)", 'xs:string '),
  c("substring('12345', 1, 1 div 0e0)", 'xs:string 12345'),
  c("substring('12345', -42, 1 div 0e0)", 'xs:string 12345'),
  c("substring('12345', -1 div 0e0, 1 div 0e0)", 'xs:string '),
  // Positions as Saxon computes them, in 64- and 32-bit integers: a start past the length
  // (5.4 for a length of 5) gives the empty string, and so does an end past 2^63.
  c("substring('12345', 2, 1e300)", 'xs:string '),
  c("substring('12345', 2, 9223372036854775807)", 'xs:string '),
  c("substring('12345', 1, 99999999999999999999)", 'xs:string '),
  c("substring('12345', 2, 4294967296)", 'xs:string '),
  c("substring('12345', 2, 4294967300)", 'xs:string 2345'),
  c("substring('12345', -2147483648, 2147483650)", 'xs:string '),
  c("substring('12345', -4294967296, 4294967298)", 'xs:string 1'),
  c("substring('12345', 2, 2147483646)", 'xs:string 2345'),
  c("substring('12345', 5.4)", 'xs:string '),
  c("substring('12345', xs:decimal('5.4'))", 'xs:string '),
  c("substring('12345', 5.4, 1)", 'xs:string '),
  c("substring('12345', 4.6, 1)", 'xs:string 5'),
  c("substring('12345', 99999999999999999999)", 'xs:string '),
  c("substring('12345', -99999999999999999999)", 'xs:string 12345'),
  c("substring('12345', 1, 0.4)", 'xs:string '),
  c("substring('12345', 2.5, 1)", 'xs:string 3'),
  c("substring('12345', 6)", 'xs:string '),
  c("substring('12345', 6, 1)", 'xs:string '),
  c("substring('12345', 1, number('x'))", 'xs:string '),
  c("substring('12345', 2.4, -0.4)", 'xs:string '),
  c("substring('12345', -1e300, 1e300)", 'xs:string '),
  c("substring('abc', '1')", 'error XPTY0004'),
  c("substring('abc', ())", 'error XPTY0004'),
  c('substring(/doc:Invoice/cbc:ID, 2, 1)', 'xs:string \u{1D11E}', PREFIXED),
  c('string-length(/doc:Invoice/cbc:ID)', 'xs:integer 3', PREFIXED),
  c("string-length('')", 'xs:integer 0'),
  c('string-length()', 'xs:integer 16', { context: '/*/cbc:Note[1]' }),
  c('normalize-space(cbc:Note[1])', 'xs:string first note'),
  c('normalize-space()', 'xs:string first note', { context: '/*/cbc:Note[1]' }),
  c("normalize-space('\u00A0a\u00A0')", 'xs:string \u00A0a\u00A0'),
  c("translate('abcabc', 'abc', 'AB')", 'xs:string ABAB'),
  c("translate('aaa', 'aa', 'xy')", 'xs:string xxx'),
  c("translate('X\u{1D11E}Y', '\u{1D11E}', '-')", 'xs:string X-Y'),
  c("translate((), 'b', 'c')", 'xs:string '),
  c("translate('abc', (), 'b')", 'error XPTY0004'),
  c("translate('abc', 'b', ())", 'error XPTY0004'),
  c("translate('abc', cbc:Nothing, 'b')", 'error XPTY0004'),

  // Numeric functions.
  c('number(cbc:ID)', 'xs:double NaN'),
  c("number(' 12 ')", 'xs:double 12'),
  c("number('1e3')", 'xs:double 1000'),
  c("number('INF')", 'xs:double INF'),
  c("number('1.')", 'xs:double 1'),
  c("number('-')", 'xs:double NaN'),
  c("number('0x10')", 'xs:double NaN'),
  c('number(())', 'xs:double NaN'),
  c('number(true())', 'xs:double 1'),
  c('number(false())', 'xs:double 0'),
  c('number(1.50)', 'xs:double 1.5'),
  c('number()', 'xs:double 2', { context: '/*/cac:InvoiceLine[1]/cbc:InvoicedQuantity' }),
  c('sum(())', 'xs:integer 0'),
  c('sum(cbc:Nothing)', 'xs:integer 0'),
  c('sum((1, 2))', 'xs:integer 3'),
  c('sum((1, 2.5))', 'xs:decimal 3.5'),
  c('sum((1, 2.5e0))', 'xs:double 3.5'),
  c('sum(cac:AllowanceCharge/cbc:Amount)', 'xs:double 12.5'),
  c('sum(cac:TaxTotal/cac:TaxSubtotal/cbc:TaxAmount)', 'xs:double 25.325'),
  c('sum(cac:TaxTotal/cac:TaxSubtotal/xs:decimal(cbc:TaxAmount))', 'xs:decimal 25.325'),
  c('sum(cac:TaxTotal/cac:TaxSubtotal/cbc:TaxableAmount)', 'xs:double 100.6'),
  c('sum(cac:InvoiceLine/cbc:LineExtensionAmount)', 'error FORG0001'),
  c("sum(('a', 'b'))", 'error FORG0006'),
  c('round(2.5)', 'xs:decimal 3'),
  c('round(-2.5)', 'xs:decimal -2'),
  c('round(2.4999)', 'xs:decimal 2'),
  c('round(2.5e0)', 'xs:double 3'),
  c('round(-2.5e0)', 'xs:double -2'),
  c('round(-0.4e0)', 'xs:double -0'),
  c('round(0.49999999999999994e0)', 'xs:double 0'),
  c('round(3)', 'xs:integer 3'),
  c("round(xs:int('3'))", 'xs:int 3'),
  c("floor(xs:int('3'))", 'xs:int 3'),
  c("ceiling(xs:int('-3'))", 'xs:int -3'),
  c("abs(xs:int('3'))", 'xs:int 3'),
  c("-xs:int('3')", 'xs:integer -3'),
  c("+xs:int('3')", 'xs:integer 3'),
  c("sum(xs:int('3'))", 'xs:int 3'),
  c("sum((xs:int('3'), xs:int('4')))", 'xs:integer 7'),
  c('round(cbc:InvoicedQuantity)', 'xs:double -0', LINE(3)),
  c('round(())', []),
  c("round('1')", 'error XPTY0004'),
  c('round(1.005 * 100) div 100', 'xs:decimal 1.01'),
  c('round(1.005e0 * 100) div 100', 'xs:double 1'),
  c(
    'round(xs:decimal(cbc:Percent) * xs:decimal(../cbc:TaxableAmount) div 10) div 10',
    'xs:decimal 25.1',
    { context: '/*/cac:TaxTotal/cac:TaxSubtotal[1]/cac:TaxCategory' },
  ),
  c('floor(-1.5)', 'xs:decimal -2'),
  c('floor(1.5e0)', 'xs:double 1'),
  c('floor(-0.5e0)', 'xs:double -1'),
  c('floor(7)', 'xs:integer 7'),
  c('ceiling(1.2)', 'xs:decimal 2'),
  c('ceiling(-1.2)', 'xs:decimal -1'),
  c('ceiling(-0.5e0)', 'xs:double -0'),
  c('abs(-1.50)', 'xs:decimal 1.5'),
  c('abs(-2)', 'xs:integer 2'),
  c('abs(-0e0)', 'xs:double 0'),
  c('abs(cbc:InvoicedQuantity)', 'xs:double 0.5', LINE(3)),
  c("abs(xs:int('-5'))", 'xs:integer 5'),
  c(
    'abs(sum(cac:TaxSubtotal/cbc:TaxAmount/xs:decimal(.)) - xs:decimal(cbc:TaxAmount))',
    'xs:decimal 0.005',
    { context: '/*/cac:TaxTotal' },
  ),

  // Constructor functions.
  c("xs:decimal('1.50')", 'xs:decimal 1.5'),
  c("xs:decimal(' 1.50 ')", 'xs:decimal 1.5'),
  c("xs:decimal('.5')", 'xs:decimal 0.5'),
  c("xs:decimal('5.')", 'xs:decimal 5'),
  c("xs:decimal('+1')", 'xs:decimal 1'),
  c("xs:decimal('-0.0')", 'xs:decimal 0'),
  c("xs:decimal('1e3')", 'error FORG0001'),
  c("xs:decimal('')", 'error FORG0001'),
  c('xs:decimal(cbc:ID)', 'error FORG0001'),
  c('xs:decimal(())', []),
  c('xs:decimal(cbc:Nothing)', []),
  c('xs:decimal(cac:InvoiceLine/cbc:ID)', 'error XPTY0004'),
  c('xs:decimal(0.1e0)', 'xs:decimal 0.1000000000000000055511151231257827021181583404541015625'),
  c('xs:decimal(1e20)', 'xs:decimal 100000000000000000000'),
  c("xs:decimal(xs:double('INF'))", 'error FOCA0002'),
  c('xs:decimal(0e0)', 'xs:decimal 0'),
  c('xs:decimal(-0.5e0)', 'xs:decimal -0.5'),
  c('xs:decimal(5e-324) > 0', 'xs:boolean true'),
  c('xs:decimal(-5e-324) < 0', 'xs:boolean true'),
  c('xs:decimal(1, 2)', 'error XPST0017'),
  c('xs:decimal(true())', 'xs:decimal 1'),
  c('xs:decimal(cbc:Amount)', 'xs:decimal 2.5', { context: '/*/cac:AllowanceCharge[2]' }),
  c("xs:double('1e3')", 'xs:double 1000'),
  c("xs:double(' INF ')", 'xs:double INF'),
  c("xs:double('-INF')", 'xs:double -INF'),
  c("xs:double('+INF')", 'xs:double INF'),
  c("xs:double('NaN')", 'xs:double NaN'),
  c("xs:double('nan')", 'error FORG0001'),
  c("xs:double('1.5E+2')", 'xs:double 150'),
  c("xs:double('')", 'error FORG0001'),
  c("xs:double('0x1')", 'error FORG0001'),
  c("xs:double('\u0661')", 'error FORG0001'),
  c('xs:double(1.005)', 'xs:double 1.005'),
  c('xs:double(true())', 'xs:double 1'),
  c('xs:double(cbc:InvoicedQuantity)', 'xs:double 1000', LINE(2)),
  c("xs:int('5')", 'xs:int 5'),
  c("xs:int(' -5 ')", 'xs:int -5'),
  c("xs:int('+7')", 'xs:int 7'),
  c("xs:int('2147483647')", 'xs:int 2147483647'),
  c("xs:int('-2147483648')", 'xs:int -2147483648'),
  c("xs:int('2147483648')", 'error FORG0001'),
  c("xs:int('1.0')", 'error FORG0001'),
  c('xs:int(1.9)', 'xs:int 1'),
  c('xs:int(-1.9)', 'xs:int -1'),
  c('xs:int(1.9e0)', 'xs:int 1'),
  c("xs:int(xs:double('NaN'))", 'error FOCA0002'),
  c('xs:int(1e10)', 'error FORG0001'),
  c('xs:int(true())', 'xs:int 1'),
  c('xs:int(count(cbc:Note) = 2)', 'xs:int 1'),
  c('xs:int(cbc:InvoicedQuantity)', 'xs:int 2', LINE(1)),
  c('xs:int(3) + 1', 'xs:integer 4'),
  c(
    '2 <= count(cbc:Note) and not(xs:int(xs:int(count(cbc:Note/@languageID)) = count(cbc:Note)))',
    'xs:boolean true',
  ),

  // format-number(), rounding half to even.
  c("format-number(1234567.891, '#,##0.00')", 'xs:string 1,234,567.89'),
  c("format-number(1234567.891, '#,###,##0')", 'xs:string 1,234,568'),
  c("format-number(1234567, '#,##,##0')", 'xs:string 12,34,567'),
  c("format-number(12, '0000')", 'xs:string 0012'),
  c("format-number(12.3456, '0.0#')", 'xs:string 12.35'),
  c("format-number(0, '#.##')", 'xs:string .0'),
  c("format-number(0, '#.00')", 'xs:string .00'),
  c("format-number(0, '#0.00')", 'xs:string 0.00'),
  c("format-number(0.5, '#.00')", 'xs:string .50'),
  c("format-number(-0.5, '#.00')", 'xs:string -.50'),
  c("format-number(-0e0, '0')", 'xs:string -0'),
  c("format-number(-0.001, '#.##')", 'xs:string -.0'),
  c("format-number(2.675, '0.00')", 'xs:string 2.68'),
  c("format-number(2.665, '0.00')", 'xs:string 2.66'),
  c("format-number(2.5, '0')", 'xs:string 2'),
  c("format-number(3.5, '0')", 'xs:string 4'),
  c("format-number(2.675e0, '0.00')", 'xs:string 2.68'),
  c("format-number(1.005e0, '0.00')", 'xs:string 1.00'),
  c("format-number(1.015e0, '0.00')", 'xs:string 1.02'),
  c("format-number(0.125e0, '0.00')", 'xs:string 0.12'),
  c("format-number(0.135e0, '0.00')", 'xs:string 0.14'),
  c("format-number(1e20, '#,##0.00')", 'xs:string 100,000,000,000,000,000,000.00'),
  c("format-number(1e23, '0')", 'xs:string 100000000000000000000000'),
  c("format-number(0.1e0 + 0.2e0, '0.00000000000000000000')", 'xs:string 0.30000000000000004000'),
  c("format-number(5e-324, '0.00')", 'xs:string 0.00'),
  c("format-number(1 div 3, '0.000')", 'xs:string 0.333'),
  c("format-number(12, '#%')", 'xs:string 1200%'),
  c("format-number(0.125, '0.0%')", 'xs:string 12.5%'),
  c("format-number(12, '#\u2030')", 'xs:string 12000\u2030'),
  c("format-number(12, 'abc#def')", 'xs:string abc12def'),
  c("format-number(12, 'a e b #')", 'xs:string a e b 12'),
  c("format-number(-12, '#;(#)')", 'xs:string (12)'),
  c("format-number(12, '#;(#)')", 'xs:string 12'),
  c("format-number(12, '.##')", 'xs:string 12.0'),
  c("format-number(12, '#.')", 'xs:string 12'),
  c("format-number(xs:double('NaN'), '0')", 'xs:string NaN'),
  c("format-number(xs:double('INF'), '0')", 'xs:string Infinity'),
  c("format-number(xs:double('-INF'), '#a')", 'xs:string -Infinitya'),
  c("format-number((), '0.00')", 'xs:string NaN'),
  c("format-number(cbc:Amount, '##.00')", 'xs:string 2.50', {
    context: '/*/cac:AllowanceCharge[2]',
  }),
  c("format-number(sum(cac:AllowanceCharge/cbc:Amount), '#0.00')", 'xs:string 12.50'),
  c("format-number(cbc:LineExtensionAmount, '#,##0.00')", 'error FORG0001', LINE(1)),
  c("format-number(cbc:LineExtensionAmount, '#,##0.00')", 'xs:string 1.00', LINE(2)),
  c("format-number(xs:decimal(cbc:LineExtensionAmount), '#,##0.00')", 'xs:string 1.00', LINE(2)),
  c("format-number('1', '0')", 'error XPTY0004'),
  c("format-number(12, '#,')", 'error FODF1310'),
  c("format-number(12, '#.,##')", 'error FODF1310'),
  c("format-number(12, '0#')", 'error FODF1310'),
  c("format-number(12, '#;#;#')", 'error FODF1310'),
  c("format-number(12, 'abc')", 'error FODF1310'),
  c("format-number(12, '#.0#0')", 'error FODF1310'),
  c("format-number(12, '#.#.#')", 'error FODF1310'),
  c("format-number(12, '#%%')", 'error FODF1310'),
  c("format-number(12, '#a#')", 'error FODF1310'),
  c("format-number(12, '#,,#')", 'error FODF1310'),
  c("format-number(12, '0a0')", 'error FODF1310'),
  // A negative sub-picture formats with its own digits and grouping, and no minus sign.
  c("format-number(-1234.5, '#.#;#')", 'xs:string 1234'),
  c("format-number(-1234.56, '#,##0.0;-#')", 'xs:string -1235'),
  c("format-number(-1234.5, '0;0.000')", 'xs:string 1234.500'),
  c("format-number(-1234567, '#,##0;(#,##,##0)')", 'xs:string (12,34,567)'),
  c("format-number(-12, '000;0')", 'xs:string 12'),
  c("format-number(-1234.5, '#.##;#%')", 'xs:string 123450%'),
  // Grouping repeats only when the picture has no room for a separator it does not show.
  c("format-number(1234567, '#####,0')", 'xs:string 123456,7'),
  c("format-number(1234567, '#######,##0')", 'xs:string 1234,567'),
  c("format-number(1234567, '##,##0')", 'xs:string 1,234,567'),
  c("format-number(1234567, '#,0,00')", 'xs:string 1234,5,67'),
  // An exponent separator with no exponent digit after it is dropped; before a passive
  // character it is passive too.
  c("format-number(1234.5, '0e')", 'xs:string 1234'),
  c("format-number(1234.5, '0.00e')", 'xs:string 1234.50'),
  c("format-number(-1234.5, '0;0e')", 'xs:string 1234'),
  c("format-number(1234.5, '%0e')", 'xs:string %123450'),
  c("format-number(1234.5, '0ee')", 'xs:string 1234e'),
  c("format-number(1234.5, '0ex')", 'xs:string 1234ex'),
  c("format-number(1234.5, 'e0')", 'xs:string e1234'),
  c("format-number(1234.5, '0e#')", 'error FODF1310'),
  c("format-number(1234.5, '0e%')", 'error FODF1310'),
  c("format-number(1234.5, '0e.')", 'error FODF1310'),
  c("format-number(1234.5, '0e,')", 'error FODF1310'),
  c('format-number(12, string(cbc:Nothing))', 'error FODF1310'),

  // matches(), with XPath's character classes.
  c("matches('abc', '[^\\d]+')", 'xs:boolean true'),
  c("matches('123', '[^\\d]+')", 'xs:boolean false'),
  c("matches('\u0661\u0662\u0663', '[^\\d]+')", 'xs:boolean false'),
  c("matches(/doc:Invoice/child::cbc:Note[1], '^\\d+$')", 'xs:boolean true', PREFIXED),
  c("matches('1a', '^\\d')", 'xs:boolean true'),
  c("matches('a1', '^\\d')", 'xs:boolean false'),
  c("matches('a1', '\\D\\d')", 'xs:boolean true'),
  c("matches('', 'a*')", 'xs:boolean true'),
  c("matches('a\u2028b', 'a.b')", 'xs:boolean true'),
  c("matches('a b', 'a\\sb')", 'xs:boolean true'),
  c("matches('a\u00A0b', 'a\\sb')", 'xs:boolean false'),
  c("matches('a\u00A0b', 'a\\Sb')", 'xs:boolean true'),
  c("matches('_', '\\w')", 'xs:boolean false'),
  c("matches('\u00E9', '\\w')", 'xs:boolean true'),
  c("matches('-', '\\W')", 'xs:boolean true'),
  c("matches('a-', '[\\W]')", 'xs:boolean true'),
  c("matches('a b', '[\\s]')", 'xs:boolean true'),
  c("matches('5', '[\\d]')", 'xs:boolean true'),
  c("matches('a', '[\\D]')", 'xs:boolean true'),
  c("matches('\u00E9', '\\p{Ll}')", 'xs:boolean true'),
  c("matches('ab\u000A', 'b$')", 'xs:boolean false'),
  c("matches('abc', 'B')", 'xs:boolean false'),
  c("matches('a.c', 'a\\.c')", 'xs:boolean true'),
  c("matches('aXc', 'a\\.c')", 'xs:boolean false'),
  c("matches('aaa', '^a{2,3}$')", 'xs:boolean true'),
  c("matches('abab', '^(ab)\\1$')", 'xs:boolean true'),
  c("matches(cbc:ID, 'INV-\\d')", 'xs:boolean true'),
  c("matches((), 'a')", 'xs:boolean false'),
  c("matches('a', ())", 'error XPTY0004'),
  c("matches('abc', '(')", 'error FORX0002'),
  c("matches('abc', string(cbc:Nothing))", 'xs:boolean true'),
  c("matches('abc', concat('(', ''))", 'error FORX0002'),

  // XPath's regular expressions read by XPath's grammar, both ways from JavaScript's.
  c("matches('2026-11-30', '^\\d{4}\\-\\d{2}\\-\\d{2}$')", 'xs:boolean true'),
  c("matches('a-b', 'a\\-b')", 'xs:boolean true'),
  c("matches('a$', 'a\\$')", 'xs:boolean true'),
  c("matches('a^', 'a\\^')", 'xs:boolean true'),
  c("matches('a{', 'a\\{')", 'xs:boolean true'),
  c("matches('|', '\\|')", 'xs:boolean true'),
  c("matches('\\', '\\\\')", 'xs:boolean true'),
  c("matches('a\tb', 'a\\tb')", 'xs:boolean true'),
  c("matches('a b', 'a\\nb')", 'xs:boolean false'),
  c("matches('a', '#')", 'xs:boolean false'),
  c("matches('a', '(?:a)')", 'xs:boolean true'),
  c("matches('aa', '(a)\\1')", 'xs:boolean true'),
  c("matches('aa0', '(a)\\10')", 'xs:boolean true'),
  c("matches('aaaaaaaaaaa', '(a)(a)(a)(a)(a)(a)(a)(a)(a)(a)\\10')", 'xs:boolean true'),
  c("matches('aa', 'a{2}')", 'xs:boolean true'),
  c("matches('aa', 'a{1,}')", 'xs:boolean true'),
  c("matches('ab', 'a*?b')", 'xs:boolean true'),
  c("matches('ab', 'a{1}?b')", 'xs:boolean true'),
  c("matches('a', '|a')", 'xs:boolean true'),
  c("matches('', '()')", 'xs:boolean true'),
  c("matches('a', '\\P{Lu}')", 'xs:boolean true'),
  c("matches('a', '\\p{Cn}')", 'xs:boolean false'),
  c("matches('a', '\\p{C}')", 'xs:boolean false'),
  c("matches('\u{1D11E}', '^.$')", 'xs:boolean true'),
  c("matches('5', '[\\d-x]')", 'xs:boolean true'),
  c("matches('-', '[\\d-x]')", 'xs:boolean true'),
  c("matches('x', '[\\d-x]')", 'xs:boolean true'),
  c("matches('w', '[\\d-x]')", 'xs:boolean false'),
  c("matches('-', '[\\s-\\d]')", 'xs:boolean true'),
  c("matches('-', '[\\p{L}-a]')", 'xs:boolean true'),
  c("matches('-', '[-]')", 'xs:boolean true'),
  c("matches('-', '[-a-]')", 'xs:boolean true'),
  c("matches('-', '[a-c-]')", 'xs:boolean true'),
  c("matches('a', '[^-a]')", 'xs:boolean false'),
  c("matches('-', '[a-c-e-g]')", 'xs:boolean true'),
  c("matches('f', '[a-c-e-g]')", 'xs:boolean true'),
  c("matches('d', '[a-c-e-g]')", 'xs:boolean false'),
  c("matches('y', '[\\d-x-z]')", 'xs:boolean true'),
  c("matches('-', '[\\-]')", 'xs:boolean true'),
  c("matches('b', '[a\\-c]')", 'xs:boolean false'),
  c("matches('.', '[\\--/]')", 'xs:boolean true'),
  c("matches('[', '[\\[]')", 'xs:boolean true'),
  c("matches('a', '[\\]a]')", 'xs:boolean true'),
  c("matches('\\', '[\\\\]')", 'xs:boolean true'),
  c("matches('a', '[\\n]')", 'xs:boolean false'),
  c("matches('a', '[^\\p{N}]')", 'xs:boolean true'),
  c("matches('a', '[\\P{N}]')", 'xs:boolean true'),
  c("matches('\u{1D11E}', '[\u{1D11E}-\u{1D120}]')", 'xs:boolean true'),
  c("matches('ab', 'a\\b')", 'error FORX0002'),
  c("matches('ab', 'a\\B')", 'error FORX0002'),
  c("matches('a', '\\u0061')", 'error FORX0002'),
  c("matches('a', '\\x61')", 'error FORX0002'),
  c("matches('a/b', 'a\\/b')", 'error FORX0002'),
  c("matches('a', '\\0')", 'error FORX0002'),
  c("matches('a', '\\k')", 'error FORX0002'),
  c("matches('a', '\\')", 'error FORX0002'),
  c("matches('ab', 'a(?=b)')", 'error FORX0002'),
  c("matches('ab', '(?<=a)b')", 'error FORX0002'),
  c("matches('ab', '(?<n>a)b')", 'error FORX0002'),
  c("matches('a', '(?i)a')", 'error FORX0002'),
  c("matches('aa', '(a)\\2')", 'error FORX0002'),
  c("matches('a', '\\1(a)')", 'error FORX0002'),
  c("matches('a', '(a\\1)')", 'error FORX0002'),
  c("matches('a', '\\p{Letter}')", 'error FORX0002'),
  c("matches('a', '\\p{Script=Latin}')", 'error FORX0002'),
  c("matches('a', '\\p{Cs}')", 'error FORX0002'),
  c("matches('a', '\\p{L')", 'error FORX0002'),
  c("matches('a', '\\p')", 'error FORX0002'),
  c("matches('a', 'a{,2}')", 'error FORX0002'),
  c("matches('a', 'a{')", 'error FORX0002'),
  c("matches('a', 'a}')", 'error FORX0002'),
  c("matches('a', 'a]')", 'error FORX0002'),
  c("matches('a', 'a)')", 'error FORX0002'),
  c("matches('a', 'a**')", 'error FORX0002'),
  c("matches('ab', 'a++b')", 'error FORX0002'),
  c("matches('a', '[^]')", 'error FORX0002'),
  c("matches('a', '[]')", 'error FORX0002'),
  c("matches('a', '[]a]')", 'error FORX0002'),
  c("matches('a', '[a')", 'error FORX0002'),
  c("matches('a', '[a\\')", 'error FORX0002'),
  c("matches('a', '[a[b]')", 'error FORX0002'),
  c("matches('a', '[a-\\d]')", 'error FORX0002'),
  c("matches('b', '[z-a]')", 'error FORX0002'),
  c("matches('-', '[--]')", 'error FORX0002'),
  c("matches('-', '[--a]')", 'error FORX0002'),
  c("matches('-', '[a--]')", 'error FORX0002'),
  c("matches('-', '[\\d--]')", 'error FORX0002'),
  c("matches('a', '[\\b]')", 'error FORX0002'),
  c("matches('a', '[\\ ]')", 'error FORX0002'),
  c("matches('a', '[\\1]')", 'error FORX0002'),

  // Regular expressions: what JavaScript's engine answers differently from Saxon is outside the
  // subset, rejected with FORX0002, and each such case is a known difference. A quantifier on ^ or $
  // (Saxon reads one that allows none as the empty string, one that needs one as the anchor).
  c('matches("a", "^*a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "^?a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("ba", "^?a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "$?")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "a$+")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "^{1}a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("ba", "^{2}a")', 'xs:boolean false', QUANTIFIED_ANCHOR),
  c('matches("a", "^{0}a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "(^a|b)$?")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("a", "^??a")', 'error FORX0002'),
  c('matches("a", "a$*?")', 'error FORX0002'),
  c('matches("a", "^+?a")', 'xs:boolean true', QUANTIFIED_ANCHOR),
  c('matches("ba", "^+a")', 'xs:boolean false', QUANTIFIED_ANCHOR),
  c('matches("a", "x|^*a")', 'xs:boolean true', QUANTIFIED_ANCHOR),

  // A back-reference takes as many digits as name a group opened before it, which must be closed,
  // and an unset group matches the empty string. One to a group inside a repeat is outside the
  // subset: Saxon's answers there keep a capture that JavaScript's engine drops when it steps back.
  c('matches("abcdefghija0", "(a)(b(c(d(e(f(g(h(i(j\\10)))))))))")', 'error FORX0002'),
  c('matches("aaaaaaaaaaa0", "(a)(a)(a)(a)(a)(a)(a)(a)(a)(a\\10)")', 'error FORX0002'),
  c('matches("abcdefghijj", "(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)\\10")', 'xs:boolean true'),
  c('matches("aa0", "(a)\\10")', 'xs:boolean true'),
  c('matches("aa", "\\1(a)")', 'error FORX0002'),
  c('matches("aa", "(a\\1)")', 'error FORX0002'),
  c('matches("aa", "(a)\\1")', 'xs:boolean true'),
  c('matches("ab", "(a)\\1")', 'xs:boolean false'),
  c('matches("abab", "(ab)\\1")', 'xs:boolean true'),
  c('matches("a", "(a)|\\1")', 'xs:boolean true'),
  c('matches("a", "(a)|b\\1")', 'xs:boolean true'),
  c('matches("xx", "(x)?\\1")', 'xs:boolean true'),
  c('matches("a", "^((a)|b)*\\2$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("ba", "^((a)|b)*\\2$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("aa", "^((a)|b)*\\2$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("bb", "^((a)|b)*\\2$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("aba", "^(a|b)*\\1$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("a", "^(a)*\\1$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("", "^(a)*\\1$")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("xyx", "(x)(y)?\\1")', 'xs:boolean true'),

  // A reluctant quantifier on what has no fixed length is outside the subset: Saxon then misses
  // matches with fewer repetitions ((-\\d*)??-[a-z] does not match "-b"). On a fixed length it agrees.
  c('matches("a-b", "(-\\d*)??-[a-z]")', 'xs:boolean false', RELUCTANT),
  c('matches("-b", "(-\\d*)??-[a-z]")', 'xs:boolean false', RELUCTANT),
  c('matches("-1-b", "(-\\d*)??-[a-z]")', 'xs:boolean true', RELUCTANT),
  c('matches("a-b", "(-)??-b")', 'xs:boolean true'),
  c('matches("aa", "(a{2,})*?a{2,}")', 'xs:boolean false', RELUCTANT),
  c('matches("aaa", "(a{2,})*?a{2,}")', 'xs:boolean false', RELUCTANT),
  c('matches("aaaa", "(a{2,})*?a{2,}")', 'xs:boolean false', RELUCTANT),
  c('matches("ab", "(.{2,})*?.{2,}")', 'xs:boolean false', RELUCTANT),
  c('matches("aa", "(a+)*?a{2,}")', 'xs:boolean false', RELUCTANT),
  c('matches("ab", "(a|ab)*?b")', 'xs:boolean true', RELUCTANT),
  c('matches("b", "(a|ab)+?b")', 'xs:boolean false', RELUCTANT),
  c('matches("abb", "(ab|a)+?b$")', 'xs:boolean true', RELUCTANT),
  c('matches("aab", "a??ab")', 'xs:boolean true'),
  c('matches("ab", "a*?b")', 'xs:boolean true'),
  c('matches("aaab", "(?:a|b)*?b")', 'xs:boolean true'),
  c('matches("a", "(a*)??a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aab", "(a*)*?b")', 'xs:boolean true', EMPTY_REPEAT),

  // ^ where a character can have been matched before it is outside the subset: Saxon misses the
  // match where what comes before ^ matches nothing (a*^ does not match "a"). A repeat before $ or
  // before what it cannot start with agrees.
  c('matches("a", "a*^")', 'xs:boolean false', ANCHOR_AFTER),
  c('matches("", "a*^")', 'xs:boolean true', ANCHOR_AFTER),
  c('matches("a", "a?^")', 'xs:boolean false', ANCHOR_AFTER),
  c('matches("x", "x??^")', 'xs:boolean false', ANCHOR_AFTER),
  c('matches("ba", "(^)*a")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("a", "(^)*a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aa", "a+$")', 'xs:boolean true'),
  c('matches("aa", "a*$")', 'xs:boolean true'),
  c('matches("ab", "a*b")', 'xs:boolean true'),
  c('matches("aab", "[a-c]*b")', 'xs:boolean true'),
  c('matches("abc", "\\w*c")', 'xs:boolean true'),
  c('matches("a1", "\\d*1")', 'xs:boolean true'),
  c('matches("x", "x*$")', 'xs:boolean true'),
  c('matches("ab", "a*(b)")', 'xs:boolean true'),
  c('matches("ab", "(a)*b")', 'xs:boolean true'),
  c('matches("aaa", "a{2}a")', 'xs:boolean true'),
  c('matches("aa", "a*?^")', 'xs:boolean false', ANCHOR_AFTER),
  c('matches("ab", "a(^)*b")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("ab", "a(^)*")', 'xs:boolean false', EMPTY_REPEAT),

  // A quantifier on what can match the empty string is outside the subset, even ? and {1}: Saxon's
  // answers differ from JavaScript's there, and a reluctant one of the empty string reaches Saxon's
  // backtracking limit (XXXX9999).
  c('matches("a", "()*a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "(|)+a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "(?:)*?a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "a()+?b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("", "^()*?$")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("-", "(|)+?-")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aa", "a()+?b")', 'error XXXX9999', EMPTY_REPEAT),
  c('matches("a", "(){0,1}?a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("b", "(^){0,3}?b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "(^){0,3}?b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "(a(^)*)b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "()")', 'xs:boolean true'),
  c('matches("", "(^)+")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "a(^)?")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("a", "(a|)+")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aaa", "(a|)*b")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("a", "((a)|)*b")', 'xs:boolean false', EMPTY_REPEAT),

  // \\d is Saxon's Nd, of about Unicode 6, whatever the runtime: the Sinhala Lith digits (Unicode 7)
  // are not digits, as in Saxon.
  c('matches("෧෨෩", "^\\d+$")', 'xs:boolean false'),
  c('matches("෧෨෩", "[^\\d]+")', 'xs:boolean true'),
  c('matches("١٢٣", "^\\d+$")', 'xs:boolean true'),
  c('matches("𝟘", "^\\d$")', 'xs:boolean true'),
  c('matches("𑁦", "^\\d$")', 'xs:boolean true'),
  c('matches("𐴰", "^\\d$")', 'xs:boolean false'),
  c('matches("꧰", "\\D")', 'xs:boolean true'),
  c('matches("1෬", "^\\d\\D$")', 'xs:boolean true'),
  c('matches("෬", "[\\d]")', 'xs:boolean false'),
  c('matches("෬", "[^\\D]")', 'xs:boolean false'),
  c('matches("5", "[\\d-x]")', 'xs:boolean true'),
  c('matches("෬", "[\\P{Nd}]")', 'xs:boolean true'),
  c('matches("෬", "\\p{Nd}")', 'xs:boolean false'),
  c('matches("෬", "\\P{N}")', 'xs:boolean true'),

  // Quantifiers and their counts, on a literal after others and on groups within a sequence.
  c('matches("b", "a{0}b")', 'xs:boolean true'),
  c('matches("b", "a{0,0}b")', 'xs:boolean true'),
  c('matches("a", "a{3,2}")', 'error FORX0002'),
  c('matches("a", "a{2")', 'error FORX0002'),
  c('matches("a", "a{2,3x}")', 'error FORX0002'),
  c('matches("a", "a{,3}")', 'error FORX0002'),
  c('matches("a", "a{99999999999}")', 'error FORX0002'),
  c('matches("ab", "abc*")', 'xs:boolean true'),
  c('matches("abcc", "abc{2}")', 'xs:boolean true'),
  c('matches("a", "\\r|a")', 'xs:boolean true'),
  c('matches("xab", "x(?:a*b)")', 'xs:boolean true'),
  c('matches("abx", "(?:a*b)x")', 'xs:boolean true'),
  c('matches("abcd", "(?:a*b)(?:c*d)")', 'xs:boolean true'),
  c('matches("aaa", "(a)\\1*")', 'xs:boolean true'),
  c('matches("abxa", "(ab).\\1")', 'xs:boolean false'),
  c('matches("a", "(?x)")', 'error FORX0002'),
  c('matches("a", "a)")', 'error FORX0002'),
  c('matches("a", "(a")', 'error FORX0002'),

  // A repeat before what it can or cannot start with, before a choice, and of groups that can or
  // cannot match the empty string.
  c('matches("ababc", "(?:ab)*c")', 'xs:boolean true'),
  c('matches("c", "(?:a?b?)*c")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "(?:^())*a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "a(?:$())*")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("a", "(?:^$)*a")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("aab", "(?:(a)\\1)*b")', 'xs:boolean true', REPEATED_GROUP),
  c('matches("ab", "a*(?:b|c)")', 'xs:boolean true'),
  c('matches("ab", "a*b+")', 'xs:boolean true'),
  c('matches("abcbc", "a*(?:bc){2}")', 'xs:boolean true'),
  c('matches("abb", "a*b{2}?")', 'xs:boolean true'),
  c('matches("acd", "a*(?:b|cd)+")', 'xs:boolean true'),
  c('matches("ac", "[ab]*[cd]")', 'xs:boolean true'),
  c('matches("aa", "a*.")', 'xs:boolean true'),
  c('matches("1A", "\\d*\\p{Lu}")', 'xs:boolean true'),
  c('matches("aab", "a*(?:a|b)")', 'xs:boolean true'),
  c('matches("ab", "(?:a|b)*b")', 'xs:boolean true'),

  // Repeats of what has no one length, greedy and reluctant, and of what has length zero.
  c('matches("abc", "(?:a*b)*c")', 'xs:boolean true'),
  c('matches("aaa", "a{2,}?a")', 'xs:boolean true'),
  c('matches("a", "a{2,3}?")', 'xs:boolean false'),
  c('matches("aab", "(ab|a)*b")', 'xs:boolean true'),
  c('matches("abc", "(a|bc)+$")', 'xs:boolean true'),
  c('matches("abcd", "(?:a|bc){2,3}d")', 'xs:boolean true'),
  c('matches("abac", "(a|ab){2}c")', 'xs:boolean true'),
  c('matches("aab", "(a|^)*b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("", "(a|bc)*")', 'xs:boolean true'),
  c('matches("abc", "(?:a|bc){3}")', 'xs:boolean false'),
  c('matches("abca", "^(a|bc)*$")', 'xs:boolean true'),
  c('matches("abcbcd", "(a|bc){1,2}?d")', 'xs:boolean true', RELUCTANT),
  c('matches("abcd", "(a|bc){2,}?d")', 'xs:boolean true', RELUCTANT),
  c('matches("d", "(a|bc)*?d")', 'xs:boolean true', RELUCTANT),
  c('matches("b", "(?:a|^)*b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aaab", "(a*a)ab")', 'xs:boolean true'),
  c('matches("a", "((^)(^)*)a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "(x(^)*)a|ab")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ba", "(a|^)*a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("aaa", "(a|aa)*$")', 'xs:boolean true'),
  c('matches("abab", "(?:ab|a)*?$")', 'xs:boolean true', RELUCTANT),
  c('matches("aa", "(?:a|){2,}b")', 'xs:boolean false', EMPTY_REPEAT),
  c('matches("bcbc", "(?:a|bc){2}?$")', 'xs:boolean true', RELUCTANT),

  // What a repeat before a choice can start with, and a reluctant repeat that cannot have its least.
  c('matches("acd", "a*(?:b|c*d)")', 'xs:boolean true'),
  c('matches("a", "a*(?:b|c?d?)")', 'xs:boolean true'),
  c('matches("ac", "a*(?:b|(c))")', 'xs:boolean true'),
  c('matches("abc", "a{2,3}?b|c")', 'xs:boolean true'),
  c('matches("aab", "a{2,3}?b|c")', 'xs:boolean true'),
  c('matches("aac", "a*(?:a|c*d)c")', 'xs:boolean true'),
  c('matches("aa", "a*(?:b|(a))")', 'xs:boolean true'),

  // A reluctant repeat a character after it can continue: it stays reluctant, and needs its least.
  c('matches("abc", "a{2,3}?a|c")', 'xs:boolean true'),
  c('matches("aaa", "a{2,3}?a|c")', 'xs:boolean true'),

  // \\S and \\w in a class, and class subtraction, which must end its class.
  c('matches("a", "^[\\S]$")', 'xs:boolean true'),
  c('matches(" ", "^[\\S]$")', 'xs:boolean false'),
  c('matches("a", "^[\\w]$")', 'xs:boolean true'),
  c('matches("-", "^[\\w]$")', 'xs:boolean false'),
  c('matches("\\n", "^[\\s\\S]$")', 'xs:boolean false'),
  c('matches("-", "^[\\w\\W]$")', 'xs:boolean true'),
  c('matches("a", "[^\\S]")', 'xs:boolean false'),
  c('matches("b", "^[a-z-[aeiou]]$")', 'xs:boolean true'),
  c('matches("a", "^[a-z-[aeiou]]$")', 'xs:boolean false'),
  c('matches("a", "^[^a-z-[aeiou]]$")', 'xs:boolean false'),
  c('matches("1", "^[^a-z-[aeiou]]$")', 'xs:boolean true'),
  c('matches("a", "^[a-z-[^a]]$")', 'xs:boolean true'),
  c('matches("b", "^[a-z-[^a]]$")', 'xs:boolean false'),
  c('matches("5", "^[\\d-[5]]$")', 'xs:boolean false'),
  c('matches("6", "^[\\d-[5]]$")', 'xs:boolean true'),
  c('matches("a", "[a-[a]]")', 'xs:boolean false'),
  c('matches("a", "[a-z-[aeiou]x]")', 'error FORX0002'),
  c('matches("e", "^[a-z-[aeiou-[e]]]$")', 'xs:boolean true'),
  c('matches("i", "^[a-z-[aeiou-[e]]]$")', 'xs:boolean false'),
  c('matches("-", "[-[a]]")', 'error FORX0002'),
  c('matches("a", "[\\p{L}-[a-z]]")', 'xs:boolean false'),
  c('matches("A", "^[\\p{L}-[a-z]]$")', 'xs:boolean true'),
  c('matches("෬", "[\\P{Nd}-[a]]")', 'xs:boolean true'),
  c('matches("a", "[a-[]]")', 'error FORX0002'),
  c('matches("a", "[a-[b]")', 'error FORX0002'),

  // The regular expressions of the pinned Peppol Schematron, on values either way.
  c('matches("+49 30 1234", ".*([0-9].*){3,}.*")', 'xs:boolean true'),
  c('matches("ab1c2", ".*([0-9].*){3,}.*")', 'xs:boolean false'),
  c('matches("1\n2\n3", ".*([0-9].*){3,}.*")', 'xs:boolean false'),
  c('matches("a@b.example", "^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$")', 'xs:boolean true'),
  c('matches("a@b", "^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$")', 'xs:boolean false'),
  c('matches("a@b..c", "^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$")', 'xs:boolean false'),
  c('matches("a b@c.d", "^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$")', 'xs:boolean false'),
  c(
    'matches("#SKONTO#TAGE=14#PROZENT=2.00#", "(^|\\r?\\n)#(SKONTO)#TAGE=([0-9]+#PROZENT=[0-9]+\\.[0-9]{2})(#BASISBETRAG=-?[0-9]+\\.[0-9]{2})?#$")',
    'xs:boolean true',
  ),
  c(
    'matches("x\r\n#SKONTO#TAGE=7#PROZENT=1.50#BASISBETRAG=-10.00#", "(^|\\r?\\n)#(SKONTO)#TAGE=([0-9]+#PROZENT=[0-9]+\\.[0-9]{2})(#BASISBETRAG=-?[0-9]+\\.[0-9]{2})?#$")',
    'xs:boolean true',
  ),
  c(
    'matches("x#SKONTO#TAGE=14#PROZENT=2.00#", "(^|\\r?\\n)#(SKONTO)#TAGE=([0-9]+#PROZENT=[0-9]+\\.[0-9]{2})(#BASISBETRAG=-?[0-9]+\\.[0-9]{2})?#$")',
    'xs:boolean false',
  ),
  c('matches("https://example.org", "^([a-zA-Z])([a-zA-Z0-9+.-])+:.*")', 'xs:boolean true'),
  c('matches("1http:", "^([a-zA-Z])([a-zA-Z0-9+.-])+:.*")', 'xs:boolean false'),
  c('matches("h:", "^([a-zA-Z])([a-zA-Z0-9+.-])+:.*")', 'xs:boolean false'),
  c(
    'matches("1/1/1999x", "^(0?[1-9]|[12][0-9]|3[01])[-\\\\/ ]?(0?[1-9]|1[0-2])[-\\\\/ ]?(19|20)[0-9]{2}")',
    'xs:boolean true',
  ),
  c(
    'matches("32-12-2026", "^(0?[1-9]|[12][0-9]|3[01])[-\\\\/ ]?(0?[1-9]|1[0-2])[-\\\\/ ]?(19|20)[0-9]{2}")',
    'xs:boolean false',
  ),
  c('matches("0123", "^[1-9]([0-9]*)")', 'xs:boolean false'),
  c('matches(" \n", "^\\s*\\n")', 'xs:boolean true'),
  c('matches("a\n", "^\\s*\\n")', 'xs:boolean false'),

  // What can match the empty string anywhere is dropped from either end of a pattern, and a repeat
  // at an end keeps its least count: the answer is the same. Saxon gives up on (a+)+$, which the
  // evaluator runs as a+$.
  c('matches("abc", ".*|x")', 'xs:boolean true'),
  c('matches("12", "^\\d{2,}")', 'xs:boolean true'),
  c('matches("ba", "(a+)+$")', 'xs:boolean true'),
  c('matches("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!", "(a+)+$")', 'error XXXX9999', {
    difference:
      'Saxon gives up after 10,000,000 steps back with XXXX9999; the evaluator runs (a+)+$ as a+$, which matches the same strings, and answers.',
    evaluator: ['xs:boolean false'],
  }),

  // A repeat whose repetitions can divide one text in more than one way is outside the subset; a
  // counted repeat of a choice, and one whose repetitions divide a text one way, are not.
  c('matches("123", "^(\\d+\\.?)+$")', 'xs:boolean true', AMBIGUOUS),
  c('matches("aaa", "^(a|a)*$")', 'xs:boolean true', AMBIGUOUS),
  c('matches("ab", "^(?:a|ab|b)+$")', 'xs:boolean true', AMBIGUOUS),
  c('matches("aaaa", "^(a|aa){3}$")', 'xs:boolean true'),
  c('matches("abab", "^(a|ab)+$")', 'xs:boolean true'),

  // A repeat around a choice that can match the empty string, ? on what can, and what agrees: a
  // back-reference to a group in a choice or under ?, ^ after what matches nothing, a reluctant
  // quantifier on what has a fixed length.
  c('matches("ab", "(a+b|)*a")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "(a*)?b")', 'xs:boolean true', EMPTY_REPEAT),
  c('matches("ab", "((a)|b)\\2")', 'xs:boolean true'),
  c('matches("aab", "(a)?\\1b")', 'xs:boolean true'),
  c('matches("aaba", "(a*)b\\1")', 'xs:boolean true'),
  c('matches("xa", "(^|x)a")', 'xs:boolean true'),
  c('matches("b", "x{0}^b")', 'xs:boolean true'),
  c('matches("aab", "a{2,3}?b")', 'xs:boolean true'),
  c('matches("ad", "(a|b)??d")', 'xs:boolean true'),

  // A hyphen after a character and before a class subtraction is a hyphen.
  c('matches("-", "^[a--[a]]$")', 'xs:boolean true'),
  c('matches("a", "^[a--[a]]$")', 'xs:boolean false'),
  c('matches("b", "^[ab--[a]]$")', 'xs:boolean true'),
  c('matches(",", "[+--[,]]")', 'xs:boolean false'),
  c('matches("c", "^[^a--[a]]$")', 'xs:boolean true'),

  // Items evaluated as Saxon pulls them, over lines of which the second is not a number: a test,
  // exists(), a predicate, [n], a comparison or a quantifier stops at the item that decides, an
  // order-insensitive consumer reads paths unsorted, a comparison reads an operand Saxon knows to
  // hold one item first and two others in turn, and E[false()] and () fold.
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'error FORG0001', LINES),
  c(
    'exists(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('exists(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])', 'xs:boolean true', LINES),
  c(
    'not(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean false',
    LINES_TEST,
  ),
  c('boolean(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])', 'xs:boolean true', LINES),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = 10', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = 10', 'xs:boolean true', LINES),
  c('10 = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = 30', 'error FORG0001', LINES_TEST),
  c('30 = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)', 'error FORG0001', LINES_TEST),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = (10, xs:decimal(cbc:Note))',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(10, xs:decimal(cbc:Note)) = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(30, xs:decimal(cbc:Note)) = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = (30, xs:decimal(cbc:Note))',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][1]/cbc:ID',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    LINES,
  ),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[1]', 'xs:decimal 10', LINES),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[2]', 'error FORG0001', LINES),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[0]', [], LINES),
  c('exists((cbc:ID, xs:decimal(cbc:Note)))', 'xs:boolean true', LINES),
  c('(cbc:ID, xs:decimal(cbc:Note))[1]', 'element /Invoice[1]/cbc:ID[1]', LINES),
  c('(xs:decimal(cbc:Note), cbc:ID)[2]', 'error FORG0001', LINES),
  c('cbc:ID[xs:decimal(../cbc:Note) = 1][false()]', [], LINES),
  c('cbc:ID[false()][xs:decimal(../cbc:Note) = 1]', [], LINES),
  c('count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])', 'error FORG0001', LINES),
  c('//cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'xs:boolean true', LINES_TEST),
  c('/*/cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'xs:boolean true', LINES_TEST),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5]', 'xs:boolean true', LINES_TEST),
  c('//cbc:LineExtensionAmount[xs:decimal(.) > 5]', 'xs:boolean true', LINES_TEST),
  c('descendant::cbc:LineExtensionAmount[xs:decimal(.) > 5]', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 20]', 'error FORG0001', LINES_TEST),
  c('cac:InvoiceLine[cbc:LineExtensionAmount > 5]', 'xs:boolean true', LINES_TEST),
  c(
    'some $x in cac:InvoiceLine satisfies xs:decimal($x/cbc:LineExtensionAmount) > 5',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'some $x in (cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)) satisfies $x > 5',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'every $x in (cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)) satisfies $x > 20',
    'xs:boolean false',
    LINES_TEST,
  ),
  c(
    'string(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][1]/cbc:ID)',
    'xs:string 1',
    LINES,
  ),
  c('boolean((1, xs:decimal(cbc:Note)))', 'error FORG0001', LINES_TEST),
  c('(1, xs:decimal(cbc:Note))', 'error FORG0001', LINES_TEST),
  c('(cbc:ID, xs:decimal(cbc:Note))', 'xs:boolean true', LINES_TEST),
  c('string((cbc:ID, xs:decimal(cbc:Note)))', 'error FORG0001', LINES),
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][2]', 'error FORG0001', LINES_TEST),
  c(
    'cac:InvoiceLine[position() = 1][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][position() = 1]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][last()]',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'exists(cbc:ID | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[1] eq 10',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[exists(cbc:LineExtensionAmount[xs:decimal(.) > 5])]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'not(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = 10)',
    'xs:boolean false',
    LINES_TEST,
  ),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > 5', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) != 10', 'error FORG0001', LINES_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) < 5', 'error FORG0001', LINES_TEST),
  c('sum(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)) > 0', 'error FORG0001', LINES_TEST),
  c('cac:InvoiceLine/cbc:LineExtensionAmount > 5', 'xs:boolean true', LINES_TEST),
  c("cac:InvoiceLine/cbc:LineExtensionAmount = '10.00'", 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine/cbc:LineExtensionAmount = 10', 'xs:boolean true', LINES_TEST),
  c('cac:InvoiceLine/cbc:LineExtensionAmount = 30', 'error FORG0001', LINES_TEST),
  c('xs:decimal(cbc:Note) = 1 or exists(cbc:ID)', 'xs:boolean true', LINES_TEST),
  c(
    'cac:InvoiceLine/cbc:ID[xs:decimal(../cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('*[xs:decimal(.) > 0]', 'xs:boolean true', LINES_TEST),
  c('cbc:*[xs:decimal(.) > 0]', 'error FORG0001', LINES_TEST),
  c(
    '(cac:InvoiceLine | cbc:ID)[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID | cbc:LineExtensionAmount)[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('./cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'xs:boolean true', LINES_TEST),
  c(
    'self::*/cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][cbc:ID]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[cbc:ID][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5 and cbc:ID]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount)]', 'error FORG0001', LINES_TEST),
  c(
    'cac:InvoiceLine[cbc:ID = 1][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[cbc:ID = 2][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'error FORG0001',
    LINES_TEST,
  ),
  c('cac:InvoiceLine[1]/xs:decimal(cbc:LineExtensionAmount)', 'xs:decimal 10', LINES),
  c(
    'count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]) > 0',
    'error FORG0001',
    LINES_TEST,
  ),
  c('() = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Nothing = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('1 = (xs:decimal(cbc:Note), 1)', 'error FORG0001', LINES_TEST),
  c('(1, xs:decimal(cbc:Note)) = (2, 1)', 'error FORG0001', LINES_TEST),
  c('(xs:decimal(cbc:Note))[1.5]', [], LINES),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[last()]', 'error FORG0001', LINES),
  c(
    'exists((cbc:ID, cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]))',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:ID',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cbc:ID | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cbc:Note, cbc:ID) | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/cbc:ID[. = 1]/../cbc:LineExtensionAmount[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[cbc:ID][1][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('cac:InvoiceLine/@*[xs:decimal(.) > 5]', 'xs:boolean false', LINES_TEST),
  c(
    'cac:InvoiceLine/self::*[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'descendant::*/self::cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/cbc:ID/following-sibling::cbc:LineExtensionAmount[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)[. > 5]', 'error FORG0001', LINES_TEST),
  c(
    'cac:InvoiceLine[last()][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(xs:decimal(cbc:LineExtensionAmount) div count(../cac:InvoiceLine))[. > 1]',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(xs:decimal(cbc:LineExtensionAmount) * last()) > 1',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'boolean(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'not(not(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]))',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('xs:decimal(cbc:Note) = xs:decimal(cbc:Nothing)', 'error FORG0001', LINES_TEST),
  c('xs:decimal(cbc:Nothing) = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = xs:decimal(cbc:Note)',
    'error FORG0001',
    LINES_TEST,
  ),
  c('cbc:Nothing = (xs:decimal(cbc:Note), 1)', 'error FORG0001', LINES_TEST),
  c('(cbc:Nothing, cbc:Nothing) = (xs:decimal(cbc:Note), 1)', 'error FORG0001', LINES_TEST),
  c('cac:InvoiceLine/cbc:ID = (5, xs:decimal(cbc:Note))', 'error FORG0001', LINES_TEST),
  c('cbc:ID = (5, xs:decimal(cbc:Note))', 'xs:boolean true', LINES_TEST),
  c('(cbc:ID, cbc:Note) = (6, 5, xs:decimal(cbc:Note))', 'error FORG0001', LINES_TEST),
  c('(cbc:ID, cbc:Note) = (5, 6)', 'xs:boolean true', LINES_TEST),
  c('(cbc:Note, cbc:ID) = (6, 5)', 'error FORG0001', LINES_TEST),
  c('(5, xs:decimal(cbc:Note)) = (6, 5)', 'error FORG0001', LINES_TEST),
  c('(6, 5) = (5, xs:decimal(cbc:Note))', 'xs:boolean true', LINES_TEST),
  c('(1, 2) = (3, xs:decimal(cbc:Note), 2)', 'error FORG0001', LINES_TEST),
  c('(1, 2, 3) = (4, 5, 1)', 'xs:boolean true', LINES_TEST),
  c('(1, xs:decimal(cbc:Note), 3) = (4, 1)', 'error FORG0001', LINES_TEST),
  c('(4, 1) = (1, xs:decimal(cbc:Note))', 'xs:boolean true', LINES_TEST),
  c('cbc:ID/@x = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('@x = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Nothing[1] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing)[1] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('.. = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('self::cbc:X = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c(
    'cbc:Nothing = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = cbc:Nothing',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'xs:decimal(cbc:Nothing) = cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)',
    'xs:boolean false',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[2]/xs:decimal(cbc:LineExtensionAmount) = xs:decimal(cbc:Nothing)',
    'error FORG0001',
    LINES_TEST,
  ),
  c('xs:decimal(cbc:Nothing) != (xs:decimal(cbc:Note), 1)', 'xs:boolean false', LINES_TEST),
  c('count(cbc:Nothing) = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('(cbc:Nothing, 1)[2] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('xs:decimal(cbc:Note) = ()', 'xs:boolean false', LINES_TEST),
  c('cbc:Note = 1', 'error FORG0001', LINES_TEST),
  c('1 = cbc:Note', 'error FORG0001', LINES_TEST),
  c('cbc:Note = (1, 2)', 'error FORG0001', LINES_TEST),
  c('xs:decimal(cbc:Nothing) eq xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('xs:decimal(cbc:Note) eq xs:decimal(cbc:Nothing)', 'error FORG0001', LINES_TEST),
  c('xs:decimal(cbc:Note) eq ()', 'xs:boolean false', LINES_TEST),
  c('() eq xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Nothing eq xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Note eq xs:decimal(cbc:Nothing)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, cbc:Nothing)[2] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, cbc:Nothing)[1] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Nothing[2] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing)[2] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:ID | cbc:Nothing)[1] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('(cbc:Nothing | cbc:Nothing)[1] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('cbc:Nothing/cbc:X[2] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c(
    'cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID = 1',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'exists(cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'some $x in cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] satisfies true()',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'count(cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]) > 0',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][1]',
    'element /Invoice[1]/cac:InvoiceLine[1]',
    LINES,
  ),
  c(
    "cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] = 'x'",
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    "'110.00' = cac:InvoiceLine/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]",
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:LineExtensionAmount, cbc:ID)[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5][1]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'exists(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'not(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5])',
    'xs:boolean false',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[cbc:ID/following-sibling::cbc:LineExtensionAmount[xs:decimal(.) > 5]]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5]]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    "cac:InvoiceLine/cbc:ID/following-sibling::cbc:LineExtensionAmount[xs:decimal(.) > 5] = '10.00'",
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine/cbc:ID/following-sibling::cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LINES,
  ),
  c(
    '(cbc:Note, cac:InvoiceLine)[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cbc:ID, cac:InvoiceLine)[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cbc:ID, cac:InvoiceLine)[xs:decimal(cbc:LineExtensionAmount) > 5][1]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cbc:ID, cac:InvoiceLine)[cbc:LineExtensionAmount][xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('(.)/cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]', 'xs:boolean true', LINES_TEST),
  c(
    'cac:InvoiceLine[1]/../cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'some $x in cac:InvoiceLine/cbc:ID/following-sibling::cbc:LineExtensionAmount[xs:decimal(.) > 5] satisfies true()',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'some $x in cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5] satisfies true()',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'every $x in cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5] satisfies false()',
    'xs:boolean false',
    LINES_TEST,
  ),
  c(
    'exists(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5] | cbc:Nothing)',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'exists(cbc:Nothing | cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5] | cbc:Nothing',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'count(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5]) ge 0',
    'error FORG0001',
    LINES_TEST,
  ),
  c('cac:InvoiceLine/(., 1)', 'error XPTY0018', LINES_TEST),
  c(
    'boolean(cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5])',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine/(cbc:LineExtensionAmount, cbc:ID)[1]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:LineExtensionAmount[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5]/..',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[cbc:ID = 1]/(cbc:ID, cbc:LineExtensionAmount)[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine/cbc:ID/following-sibling::cbc:LineExtensionAmount)[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c('(1, cbc:Nothing)[2] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c("(cbc:Nothing, 'a')[2] = xs:decimal(cbc:Note)", 'error FORG0001', LINES_TEST),
  c('(cbc:ID, cbc:Nothing)[2] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, cbc:ID)[2] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, 1)[2] eq xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, 1, 2)[3] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),
  c('(1, 2)[3] = xs:decimal(cbc:Note)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, 1)[1] = xs:decimal(cbc:Nothing)', 'xs:boolean false', LINES_TEST),
  c('(cbc:Nothing, cbc:ID/xs:decimal(.))[2] = xs:decimal(cbc:Note)', 'error FORG0001', LINES_TEST),

  // A <, <=, > or >= between two operands Saxon does not know to hold one item, one of them
  // numeric, is min() against max(): both are read whole, untyped values cast to doubles and NaN
  // left out, and an empty left side makes it false without the right one read. The two values then
  // compare as values: a negative zero equals zero.
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > (5, 6)', 'error FORG0001', LATE_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > (5, 6)', 'error FORG0001', LATE),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) >= (5, 6)', 'error FORG0001', LATE_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) < (50, 60)', 'error FORG0001', LATE_TEST),
  c('(5, 6) < cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)', 'error FORG0001', LATE_TEST),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > cac:InvoiceLine/xs:decimal(cbc:ID)',
    'error FORG0001',
    LATE_TEST,
  ),
  c('cac:InvoiceLine/cbc:LineExtensionAmount > (5, 6)', 'error FORG0001', LATE_TEST),
  c(
    'cac:InvoiceLine/cbc:LineExtensionAmount > cac:InvoiceLine/xs:decimal(cbc:ID)',
    'error FORG0001',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine/cbc:LineExtensionAmount > cac:InvoiceLine/cbc:ID',
    'xs:boolean true',
    LATE_TEST,
  ),
  c('cac:InvoiceLine/cbc:LineExtensionAmount > (5, 6.0)', 'error FORG0001', LATE_TEST),
  c('cac:InvoiceLine/cbc:LineExtensionAmount > (5, 1e0)', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/cbc:LineExtensionAmount > (cbc:ID, 5)', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > 5', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) = (10, 6)', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) != (10, 6)', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/number(cbc:LineExtensionAmount) > (5, 6)', 'xs:boolean true', LATE_TEST),
  c('cac:InvoiceLine/(cbc:LineExtensionAmount * 2) > (5, 6)', 'error FORG0001', LATE_TEST),
  c(
    'cbc:Missing > cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount)',
    'xs:boolean false',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount) > cbc:Missing/xs:decimal(.)',
    'error FORG0001',
    LATE_TEST,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[. < 15] > (5, 6)',
    'error FORG0001',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[position() < 3]/xs:decimal(cbc:LineExtensionAmount) > (5, 25)',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[position() < 3]/xs:decimal(cbc:LineExtensionAmount) < (5, 25)',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[position() < 3]/xs:decimal(cbc:LineExtensionAmount) < (5, 8)',
    'xs:boolean false',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[position() < 3]/xs:decimal(cbc:LineExtensionAmount) >= (20, 30)',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[position() < 3]/xs:decimal(cbc:LineExtensionAmount) <= (5, 10)',
    'xs:boolean true',
    LATE_TEST,
  ),
  c('cbc:Zero < (0, 0)', 'xs:boolean false', SIGNED_TEST),
  c('cbc:Zero <= (-1, -0.0)', 'xs:boolean true', SIGNED_TEST),
  c('cbc:Zero > (-1, -2)', 'xs:boolean true', SIGNED_TEST),
  c('(cbc:NaN, cbc:Zero) > (-1, -2)', 'xs:boolean true', SIGNED_TEST),
  c('(cbc:NaN, cbc:NaN) > (-1, -2)', 'xs:boolean false', SIGNED_TEST),
  c('cbc:Infinity > (1, 2)', 'xs:boolean true', SIGNED_TEST),
  c('cbc:Infinity < (1, 2)', 'xs:boolean true', SIGNED_TEST),
  c('pair > (0, 1)', 'xs:boolean true', NUMBERS_TEST),
  c("pair < (xs:double('NaN'), 1.5)", 'xs:boolean true', NUMBERS_TEST),
  c("pair < (xs:double('NaN'), xs:double('NaN'))", 'xs:boolean false', NUMBERS_TEST),
  c('(pair, pair) >= (2, 3)', 'xs:boolean true', NUMBERS_TEST),
  c('pair > (good, good)/xs:decimal(.)', 'xs:boolean false', NUMBERS_TEST),
  c('badThird > (0, 1)', 'error FORG0001', NUMBERS_TEST),
  c('badFirst > (0, 1)', 'error FORG0001', NUMBERS_TEST),
  c('pair/string(.) > (0, 1)', 'error XPTY0004', NUMBERS_TEST),

  // A union read by position: each side holds its next node, the left side first, a side reads
  // on past a node the other holds, and the side a node is taken from reads its next node first.
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note)[1]',
    'element /Invoice[1]/cbc:Note[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note)[1]',
    'error FORG0001',
    LINES,
  ),
  c(
    '(cbc:Note | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'error FORG0001',
    LINES,
  ),
  c(
    '(cac:InvoiceLine[1] | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]/cbc:ID',
    'error FORG0001',
    LINES,
  ),
  c(
    '(cac:InvoiceLine | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]/cbc:ID',
    'error FORG0001',
    LINES,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note)[1]',
    'error FORG0001',
    LINES_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cbc:Note | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'element /Invoice[1]/cbc:Note[1]',
    LATE,
  ),
  c(
    '(cbc:Note | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[2]',
    'element /Invoice[1]/cac:InvoiceLine[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[1] | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]/cbc:ID',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note)[1]',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:Note',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 15] | cbc:Note)[1]',
    'element /Invoice[1]/cbc:Note[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cbc:ID)[1]',
    'element /Invoice[1]/cbc:ID[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[2] | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'error FORG0001',
    LATE,
  ),

  // An operand of one item reads two items; one that selects nodes reads up to four as an
  // operator's operand and as the argument of a constructor function, concat() or number().
  c('abs(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)', 'error XPTY0004', LATE),
  c(
    'upper-case(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)',
    'error XPTY0004',
    LATE,
  ),
  c(
    'substring("abc", cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)',
    'error XPTY0004',
    LATE,
  ),
  c(
    'string(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)',
    'error XPTY0004',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID, 1) + 1',
    'error XPTY0004',
    LATE,
  ),
  c(
    'concat(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID, "x")',
    'error FORG0001',
    LATE,
  ),
  c(
    'number(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)',
    'error FORG0001',
    LATE,
  ),
  c(
    'xs:decimal(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID)',
    'error FORG0001',
    LATE,
  ),
  c('cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]/cbc:ID + 1', 'error FORG0001', LATE),

  // A path through ancestor:: or ..: Saxon counts .. as possibly several nodes and sorts the
  // steps after it that leave the subtree, which reads them whole.
  c(
    '(ancestor::doc:Invoice/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LATE_ID,
  ),
  c(
    '(ancestor::doc:Invoice//cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LATE_ID,
  ),
  c(
    '(ancestor-or-self::doc:Invoice/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LATE_ID,
  ),
  c(
    '(../following-sibling::cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'error FORG0001',
    LATE_ID,
  ),
  c(
    '(../../cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE_ID,
  ),
  c(
    '(../cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE_ID,
  ),
  c(
    '(ancestor::doc:Invoice[1]/cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE_ID,
  ),
  c(
    '(/*/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE_ID,
  ),
  c(
    "string((ancestor::doc:Invoice/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]) = '10.00'",
    'error FORG0001',
    LATE_ID_TEST,
  ),
  c(
    'exists(ancestor::doc:Invoice/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])',
    'xs:boolean true',
    LATE_ID_TEST,
  ),

  // Predicates on position() that Saxon rewrites: one position read up to it, the positions up to
  // one read no further, none kept read nothing, and X[position() = 1] is one item.
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() = 1]', 'xs:decimal 10', LATE),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() < 3]',
    ['xs:decimal 10', 'xs:decimal 20'],
    LATE,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() <= 2]',
    ['xs:decimal 10', 'xs:decimal 20'],
    LATE,
  ),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[1 = position()]', 'xs:decimal 10', LATE),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[2 > position()]', 'xs:decimal 10', LATE),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[not(position() > 2)]',
    ['xs:decimal 10', 'xs:decimal 20'],
    LATE,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[not(position() >= 3)]',
    ['xs:decimal 10', 'xs:decimal 20'],
    LATE,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() eq 2]',
    'xs:decimal 20',
    LATE,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() < 2.5]',
    ['xs:decimal 10', 'xs:decimal 20'],
    LATE,
  ),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() <= 0]', [], LATE),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() = 0]', [], LATE),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() > 1]',
    'error FORG0001',
    LATE,
  ),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() = (1, 2)]',
    'error FORG0001',
    LATE,
  ),
  c('(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() = 1.5]', [], LATE),
  c(
    'cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5][position() = 1]',
    'element /Invoice[1]/cac:InvoiceLine[1]',
    LATE,
  ),
  c('cbc:Missing[position() = 1] = xs:decimal(cbc:Note)', 'xs:boolean false', LATE_TEST),
  c(
    '(cac:InvoiceLine/xs:decimal(cbc:LineExtensionAmount))[position() = 1] = 10',
    'xs:boolean true',
    LATE_TEST,
  ),

  // Steps Saxon reads in order without sorting: from one node, within the subtree of peers, after
  // a sort; (E)/step as E/step; descendant::x/y from the context item as
  // child::*/descendant::y[parent::x]; (a, b) of child steps as peers.
  c(
    '(cac:InvoiceLine[1]/following-sibling::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[1]/following-sibling::cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[2]',
    LATE,
  ),
  c(
    '(cbc:Note/following-sibling::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[3]/preceding-sibling::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '((cac:InvoiceLine)/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '((cac:InvoiceLine | cbc:Note)/self::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '((cac:InvoiceLine, cbc:Note)/self::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '((cbc:ID, cbc:Note)/../cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine/cbc:LineExtensionAmount/../cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine/following-sibling::cac:InvoiceLine/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cbc:ID/following-sibling::cbc:Note/following-sibling::cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]',
    'error FORG0001',
    LATE,
  ),
  c(
    '(self::doc:Invoice/*/cbc:LineExtensionAmount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine/cbc:LineExtensionAmount/text()/..[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    LATE,
  ),
  c('(cac:InvoiceLine/@*)[1]', [], LATE),
  c(
    '(cac:InvoiceLine/(@*, *)[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c(
    '(descendant::cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    NESTED,
  ),
  c(
    '(.//cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    NESTED,
  ),
  c(
    '(descendant::cac:InvoiceLine[cbc:ID]/cbc:Amount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    NESTED,
  ),
  c(
    '(descendant::*/cbc:Amount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    NESTED,
  ),
  c('(//cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]', 'error FORG0001', NESTED),
  c(
    '(descendant-or-self::cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    NESTED,
  ),
  c('(descendant::cac:InvoiceLine/cbc:Amount[1][xs:decimal(.) > 5])[1]', 'error FORG0001', NESTED),
  c(
    '(descendant::cac:InvoiceLine[1]/cbc:Amount[xs:decimal(.) > 5])[1]',
    'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    NESTED,
  ),
  c(
    '(cac:Group/descendant::cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    NESTED,
  ),
  c(
    '(descendant::cac:InvoiceLine/cbc:Amount)',
    [
      'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
      'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[2]',
      'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[2]/cbc:Amount[1]',
      'element /Invoice[1]/cac:Group[2]/cac:InvoiceLine[1]/cbc:Amount[1]',
      'element /Invoice[1]/cac:Group[2]/cac:InvoiceLine[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:Amount[1]',
    ],
    NESTED,
  ),
  c(
    'descendant::cac:InvoiceLine/cbc:ID',
    [
      'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:Group[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:Group[2]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:Group[2]/cac:InvoiceLine[1]/cac:Group[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    ],
    NESTED,
  ),
  c(
    '(descendant::cac:Group/cac:InvoiceLine/cbc:Amount[xs:decimal(.) > 5])[1]',
    'error FORG0001',
    NESTED,
  ),

  // A range variable holds one item, so a path from it reads in order.
  c(
    "some $l in cac:Group/cac:InvoiceLine satisfies string(($l/cbc:Amount[xs:decimal(.) > 5])[1]) = '10.00'",
    'xs:boolean true',
    NESTED_TEST,
  ),
  c(
    'some $l in //cac:InvoiceLine satisfies ($l/cbc:Amount[xs:decimal(.) > 5])[1]/../cbc:ID = 1',
    'xs:boolean true',
    NESTED_TEST,
  ),
  c(
    'every $l in cac:Group[1]/cac:InvoiceLine[1] satisfies count(($l/cbc:Amount[xs:decimal(.) > 5])[1]) = 1',
    'xs:boolean true',
    NESTED_TEST,
  ),
  c('some $l in cac:Group/cac:InvoiceLine satisfies $l = $l', 'xs:boolean true', NESTED_TEST),

  // Unions Saxon merges into one step read in document order (a | b, x/a | x/b, x[p] | x[q] as
  // x[p or q]) under a test, exists(), not(), count() and boolean(), but reads left side first as a
  // comparison operand, a quantifier's binding or in a predicate.
  c('exists((cbc:Note | cbc:ID)/xs:decimal(.))', 'xs:boolean true', LATE_TEST),
  c('exists((cbc:Note | cbc:ID)[xs:decimal(.) > 1])', 'xs:boolean true', LATE_TEST),
  c('(cbc:Note | cbc:ID)/xs:decimal(.) = 5', 'error FORG0001', LATE_TEST),
  c('5 = (cbc:Note | cbc:ID)/xs:decimal(.)', 'error FORG0001', LATE_TEST),
  c('(cbc:Note | cbc:ID)/xs:decimal(.) > (1, 2)', 'error FORG0001', LATE_TEST),
  c('some $x in (cbc:Note | cbc:ID)/xs:decimal(.) satisfies $x = 5', 'error FORG0001', LATE_TEST),
  c('cac:InvoiceLine[(../cbc:Note | ../cbc:ID)/xs:decimal(.)]', 'error FORG0001', LATE_TEST),
  c('cac:InvoiceLine[(../cbc:Note | ../cbc:ID)/xs:decimal(.) = 5]', 'error FORG0001', LATE_TEST),
  c('not((cbc:Note | cbc:ID)/xs:decimal(.))', 'error FORG0001', LATE_TEST),
  c('boolean((cbc:Note | cbc:ID)/xs:decimal(.))', 'error FORG0001', LATE_TEST),
  c('count((cbc:Note | cbc:ID)/xs:decimal(.)) = 1', 'error FORG0001', LATE_TEST),
  c('(cbc:Note | cbc:ID)/xs:decimal(.) and true()', 'error FORG0001', LATE_TEST),
  c('(cbc:Note | cbc:ID)[1]', 'element /Invoice[1]/cbc:ID[1]', LATE),
  c('(cbc:Note | cbc:ID)/xs:decimal(.)', 'error FORG0001', LATE),
  c(
    '(cac:InvoiceLine/cbc:ID | cac:InvoiceLine/cbc:LineExtensionAmount)[xs:decimal(.) > 5][1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
    LATE,
  ),
  c('(@a | @b)', [], LATE),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 15])[1]/cbc:ID',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 15] | cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])[1]/cbc:ID',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[1] | cac:InvoiceLine[2])[2]/cbc:ID',
    'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
    LATE,
  ),
  c(
    '(cac:InvoiceLine[cbc:ID] | cbc:Note[cbc:ID])',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]',
      'element /Invoice[1]/cac:InvoiceLine[3]',
    ],
    LATE,
  ),
  c(
    '(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5] | cac:InvoiceLine)[1]',
    'error FORG0001',
    LATE,
  ),

  // count(X) as a test is exists(X), but not inside not(); an operand Saxon knows is empty folds the
  // comparison without the other operand read.
  c(
    'count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5])',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'boolean(count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]))',
    'xs:boolean true',
    LATE,
  ),
  c(
    'count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]) and true()',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]) or false()',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    'not(count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]))',
    'error FORG0001',
    LATE_TEST,
  ),
  c(
    'count(cac:InvoiceLine[xs:decimal(cbc:LineExtensionAmount) > 5]) > 0',
    'error FORG0001',
    LATE_TEST,
  ),
  c('xs:decimal(cbc:Note) = cac:InvoiceLine[0]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) eq cac:InvoiceLine[0]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) = cac:InvoiceLine[1.5]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) = cac:InvoiceLine[position() = 0]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) = (cac:InvoiceLine)[0]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) = cac:InvoiceLine[false()]', 'xs:boolean false', LATE_TEST),
  c('xs:decimal(cbc:Note) = cac:InvoiceLine[0]/cbc:ID', 'xs:boolean false', LATE_TEST),
  c('cac:InvoiceLine[0] = xs:decimal(cbc:Note)', 'xs:boolean false', LATE_TEST),
  c('.. = cbc:ID', 'xs:boolean false', LATE_ID_TEST),
  c('xs:decimal(../../cbc:Note) = ..', 'error FORG0001', LATE_ID_TEST),

  // Unary plus of a double is 0e0 + x, so a negative zero becomes zero.
  c('+1', 'xs:integer 1', NUMBERS),
  c('+1.50', 'xs:decimal 1.5', NUMBERS),
  c('+xs:decimal("1.50")', 'xs:decimal 1.5', NUMBERS),
  c('+good', 'xs:double 5', NUMBERS),
  c('-good', 'xs:double -5', NUMBERS),
  c('+negativeZero', 'xs:double 0', NUMBERS),
  c('-negativeZero', 'xs:double 0', NUMBERS),
  c('+xs:double("-0")', 'xs:double 0', NUMBERS),
  c('-xs:double("-0")', 'xs:double 0', NUMBERS),
  c('1 div +negativeZero', 'xs:double INF', NUMBERS),
  c('+(1, 2)[1]', 'xs:integer 1', NUMBERS),
  c('+xs:int("3")', 'xs:integer 3', NUMBERS),
  c('+bad', 'error FORG0001', NUMBERS),
  c('+()', [], NUMBERS),
  c('-(1.5)', 'xs:decimal -1.5', NUMBERS),

  // round(), floor(), ceiling() and abs() of one item Saxon knows is one fail to cast an untyped
  // value with XPTY0004.
  c('round(bad[1])', 'error XPTY0004', NUMBERS),
  c('round(bad)', 'error FORG0001', NUMBERS),
  c('floor(bad[1])', 'error XPTY0004', NUMBERS),
  c('abs(bad[1])', 'error XPTY0004', NUMBERS),
  c('ceiling(bad[1])', 'error XPTY0004', NUMBERS),
  c('round(.)', 'error XPTY0004', NUMBERS),
  c('round(bad[position() = 1])', 'error XPTY0004', NUMBERS),
  c('format-number(bad[1], "0")', 'error FORG0001', NUMBERS),
  c('format-number(bad, "0")', 'error FORG0001', NUMBERS),
  c('substring("abc", bad[1])', 'error FORG0001', NUMBERS),
  c('substring("abc", bad)', 'error FORG0001', NUMBERS),
  c('substring("abc", 1, bad[1])', 'error XPTY0004', {
    ...NUMBERS,
    difference:
      'Saxon casts the length of substring() as one item, as for round(); the evaluator does not.',
    evaluator: ['error FORG0001'],
  }),
  c('number(bad[1])', 'xs:double NaN', NUMBERS),
  c('sum(bad[1])', 'error FORG0001', NUMBERS),

  // count(X) tested as exists(X).
  c('not(count(pair))', 'xs:boolean false', NUMBERS_TEST),
  c('not(count(badThird[xs:decimal(.) > 0]))', 'error FORG0001', NUMBERS_TEST),
  c('count(badThird[xs:decimal(.) > 0])', 'xs:boolean true', NUMBERS_TEST),
  c('boolean(count(badThird[xs:decimal(.) > 0]))', 'xs:boolean true', NUMBERS),
  c('count(badThird[xs:decimal(.) > 0]) or false()', 'xs:boolean true', NUMBERS_TEST),
  c('count(badThird[xs:decimal(.) > 0]) and true()', 'xs:boolean true', NUMBERS_TEST),
  c(
    'some $x in pair satisfies count(../badThird[xs:decimal(.) > 0])',
    'xs:boolean false',
    NUMBERS_TEST,
  ),

  // An operand that takes one item reads two, enough to reject several; an atomized one of nodes
  // is read again from the start, up to four items, for Saxon's error message, but for a sequence
  // expression, whose items Saxon atomizes one by one.
  c('(good, good, xs:decimal(bad)) eq 5', 'error XPTY0004', NUMBERS_TEST),
  c('(good, badThird) + 1', 'error XPTY0004', NUMBERS),
  c('badThird + 1', 'error XPTY0004', NUMBERS),
  c('badThird[xs:decimal(.) > 0] + 1', 'error FORG0001', NUMBERS),
  c('string(badThird[xs:decimal(.) > 0])', 'error XPTY0004', NUMBERS),
  c('number(badThird[xs:decimal(.) > 0])', 'error FORG0001', NUMBERS),

  // An xs:date year beyond 2147483647 either way overflows (FODT0001), checked before the day.
  c('string(xs:date("2147483647-01-01"))', 'xs:string 2147483647-01-01', NUMBERS),
  c('string(xs:date("2147483648-01-01"))', 'error FODT0001', NUMBERS),
  c('string(xs:date("-2147483647-01-01"))', 'xs:string -2147483647-01-01', NUMBERS),
  c('string(xs:date("-2147483648-01-01"))', 'error FODT0001', NUMBERS),
  c('string(xs:date("99999999999-01-01"))', 'error FODT0001', NUMBERS),
  c('string(xs:date("25252734927766555-06-07"))', 'error FODT0001', NUMBERS),
  c('xs:date("2147483648-01-01") > xs:date("2026-01-01")', 'error FODT0001', NUMBERS),
  c('xs:date("2147483648-02-30")', 'error FODT0001', NUMBERS),
  c('xs:date("2147483648-13-01")', 'error FODT0001', NUMBERS),
  c('xs:date("02147483648-01-01")', 'error FORG0001', NUMBERS),
  c('string(xs:date("-0000-01-01"))', 'xs:string 0000-01-01', NUMBERS),
  c('string(xs:date("0000-01-01"))', 'xs:string 0000-01-01', NUMBERS),

  // What Saxon knows of an operand: numeric types through arithmetic, rounding and sequences of one
  // numeric type, merged node tests, the order of a sequence of steps, and the values min() and max()
  // cannot compare.
  c(
    'some $v in (1, 2) satisfies cac:InvoiceLine/(cbc:ID + $v) > (5, 6)',
    'xs:boolean false',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine/(xs:decimal(cbc:LineExtensionAmount) * 2) > (5, 6)',
    'error FORG0001',
    LATE_TEST,
  ),
  c(
    'some $v in (1, 2) satisfies cac:InvoiceLine/(round($v) + 1) > (5, 6)',
    'xs:boolean false',
    LATE_TEST,
  ),
  c(
    'cac:InvoiceLine/round(xs:decimal(cbc:LineExtensionAmount)) > (5, 6)',
    'error FORG0001',
    LATE_TEST,
  ),
  c('cac:InvoiceLine/abs(cbc:LineExtensionAmount) > (5, 6)', 'error FORG0001', LATE_TEST),
  c("cac:InvoiceLine/cbc:LineExtensionAmount > ('a', 'b')", 'xs:boolean true', LATE_TEST),
  c("cac:InvoiceLine/cbc:LineExtensionAmount > (1, 'b')", 'xs:boolean true', LATE_TEST),
  c(
    'some $v in cac:InvoiceLine satisfies cac:InvoiceLine/cbc:LineExtensionAmount > ($v, $v)',
    'xs:boolean true',
    LATE_TEST,
  ),
  c(
    '(cbc:Note | cbc:ID)/text()',
    ['text /Invoice[1]/cbc:ID[1]/text()[1]', 'text /Invoice[1]/cbc:Note[1]/text()[1]'],
    LATE,
  ),
  c('(text() | cbc:ID)/..', 'element /Invoice[1]', LATE),
  c(
    '(cbc:ID[1], cbc:Note)/text()',
    ['text /Invoice[1]/cbc:ID[1]/text()[1]', 'text /Invoice[1]/cbc:Note[1]/text()[1]'],
    LATE,
  ),
  c(
    '(cac:InvoiceLine/cbc:ID | cbc:Note/cbc:ID)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
    ],
    LATE,
  ),
  c('(cbc:ID | @cbc:x)', 'element /Invoice[1]/cbc:ID[1]', LATE),
  c('(cbc:ID | cac:InvoiceLine)/..', 'element /Invoice[1]', LATE),
  c('(good, 1, bad)[xs:decimal(.) > 0] + 1', 'error FORG0001', NUMBERS),
  c('(good, 1, bad)[. != "z"] + 1', 'error XPTY0004', NUMBERS),
  c('(good, 1)[. != "z"] + 1', 'error XPTY0004', NUMBERS),
  c('(pair, "x") > (1, 2)', 'error FORG0006', NUMBERS_TEST),
  c('(pair, true()) > (1, 2)', 'error FORG0006', NUMBERS_TEST),
  c('pair > (xs:date("2026-01-01"), 1)', 'error FORG0001', NUMBERS_TEST),
  c('(xs:date("2026-01-01"), xs:date("2026-01-02")) > (1, 2)', 'error XPTY0004', NUMBERS_TEST),
  c('(true(), false()) > (1, 2)', 'error XPTY0004', NUMBERS_TEST),

  // A merged step on an axis that does not select peers.
  c(
    '(descendant::text() | descendant::cbc:ID)/..',
    [
      'element /Invoice[1]',
      'element /Invoice[1]/cbc:ID[1]',
      'element /Invoice[1]/cbc:Note[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:LineExtensionAmount[1]',
    ],
    LATE,
  ),
  c(
    '(descendant::cbc:ID | descendant::text())/../..',
    [
      'document /',
      'element /Invoice[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]',
      'element /Invoice[1]/cac:InvoiceLine[3]',
    ],
    LATE,
  ),
  c(
    '(descendant::text() | descendant::comment())/..',
    [
      'element /Invoice[1]',
      'element /Invoice[1]/cbc:ID[1]',
      'element /Invoice[1]/cbc:Note[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:LineExtensionAmount[1]',
    ],
    LATE,
  ),

  // Shapes no pinned test has, where Saxon reads differently from the evaluator. A position range
  // over a sequence constructor: Saxon reads the sequence whole.
  c('(line/xs:decimal(amount), 5)[position() <= 1]', 'error FORG0001', {
    ...ENDING,
    difference:
      'Saxon reads the sequence constructor whole before it keeps the positions up to one; the evaluator stops at the first item.',
    evaluator: ['xs:decimal 10'],
  }),
  c('(5, line[xs:decimal(amount) > 5])[position() < 2]', 'error FORG0001', {
    ...ENDING,
    difference:
      'Saxon reads the sequence constructor whole before it keeps the positions up to one; the evaluator stops at the first item.',
    evaluator: ['xs:integer 5'],
  }),
  c('(line/xs:decimal(amount), 5)[position() = 1]', 'xs:decimal 10', ENDING),
  // A path Saxon sorts, inside a sequence constructor that a test or exists() reads.
  c('(line/amount/..[xs:decimal(amount) > 5], n)', 'error FORG0001', {
    ...ENDING_TEST,
    difference:
      'Saxon sorts the path through .. in the sequence constructor, which reads it whole; the evaluator reads its first node and stops.',
    evaluator: ['xs:boolean true'],
  }),
  c('boolean((descendant-or-self::*/amount[xs:decimal(.) > 5], line/id))', 'error FORG0001', {
    ...ENDING,
    difference:
      'Saxon sorts the path in the sequence constructor, which reads it whole; the evaluator reads its first node and stops.',
    evaluator: ['xs:boolean true'],
  }),
  // An inequality whose numeric side is a nested sequence constructor.
  c('(5.5, (line/amount/xs:decimal(.), ())) > n', 'error FORG0001', {
    ...ENDING_TEST,
    difference:
      'Saxon knows the left side is numeric through the nested sequence constructor and compares max() with min(), which reads it whole; the evaluator compares pairs and stops at the first that holds.',
    evaluator: ['xs:boolean true'],
  }),
  // A union as a test, of three operands or with an operand Saxon does not read first.
  c('line[xs:decimal(amount) > 100] | bad | good', 'xs:boolean true', {
    ...ENDING_TEST,
    difference:
      'Saxon finds a node of the other operands without reading the lines; the evaluator reads the first operand first.',
    evaluator: ['error FORG0001'],
  }),
  c('(line, n)[xs:decimal(amount) > 100] | good', 'xs:boolean true', {
    ...ENDING_TEST,
    difference:
      'Saxon finds good without reading the filtered sequence; the evaluator reads the first operand first.',
    evaluator: ['error FORG0001'],
  }),
  c('line/amount/..[xs:decimal(amount) > 5] | line/id', 'xs:boolean true', {
    ...LEADING_TEST,
    difference:
      'Saxon finds an id without reading the path through ..; the evaluator reads the first operand first.',
    evaluator: ['error FORG0001'],
  }),
  c('line[xs:decimal(amount) > 5] | line[1]', 'xs:boolean true', {
    ...LEADING_TEST,
    difference:
      'Saxon finds the first line without testing its amount; the evaluator reads the first operand first.',
    evaluator: ['error FORG0001'],
  }),
  c('not((line[xs:decimal(amount) > 15], line/amount) | good)', 'xs:boolean false', {
    ...LEADING_TEST,
    difference:
      'Saxon finds a node of the other operands without testing the first amount; the evaluator reads the first operand first.',
    evaluator: ['error FORG0001'],
  }),
  c('line[xs:decimal(amount) > 100] | good', 'error FORG0001', ENDING_TEST),
  // not() of a reverse axis mapped to values.
  c('not(e/preceding-sibling::line/xs:decimal(amount))', 'error FORG0006', {
    ...ENDING_TEST,
    difference:
      'Saxon reads the two numbers first and fails on their effective boolean value (FORG0006); the evaluator reads the nearest line first, whose amount is not a number (FORG0001).',
    evaluator: ['error FORG0001'],
  }),
  c('not(e/preceding::amount/xs:decimal(.))', 'error FORG0006', {
    ...ENDING_TEST,
    difference:
      'Saxon reads the two numbers first and fails on their effective boolean value (FORG0006); the evaluator reads the nearest amount first, which is not a number (FORG0001).',
    evaluator: ['error FORG0001'],
  }),
  c('not(line/xs:decimal(amount))', 'error FORG0006', ENDING_TEST),
  // What Saxon's optimizer knows without reading the sequence.
  c('exists((line/xs:decimal(amount), 0))', 'xs:boolean true', {
    ...LEADING_TEST,
    difference:
      'Saxon knows the sequence holds the item 0 without reading it; the evaluator reads its first item.',
    evaluator: ['error FORG0001'],
  }),
  c('every $x in line[xs:decimal(amount) > 100] satisfies exists($x)', 'xs:boolean true', {
    ...ENDING_TEST,
    difference:
      'Saxon knows exists($x) holds for every binding without reading them; the evaluator reads them.',
    evaluator: ['error FORG0001'],
  }),

  // Characters Saxon's tables, of about Unicode 6, do not know: a category no pinned Schematron
  // reaches has no table of Saxon's, and follows the runtime; upper-case() follows the runtime but
  // where either result is ASCII.
  c('matches("\u1C90", "^\\p{Lu}$")', 'xs:boolean false', {
    difference:
      "No pinned Schematron reaches \\p{Lu}, so it has no table of Saxon's characters and follows the runtime, whose Unicode has Georgian Mtavruli capitals (Unicode 11).",
    evaluator: ['xs:boolean true'],
  }),
  c('upper-case("\u10D0")', 'xs:string \u10D0', {
    difference:
      "upper-case() follows the runtime, whose Unicode upper-cases Georgian (Unicode 11); Saxon's tables leave it. Where either result is ASCII they agree.",
    evaluator: ['xs:string \u1C90'],
  }),
  c('upper-case("VAT\u00DF\u0131\uFB00")', 'xs:string VATSSIFF'),

  // Saxon lifts an operand that does not depend on a range variable out of the quantifier and
  // evaluates it first; the evaluator does not.
  c(
    'some $x in cac:InvoiceLine satisfies ($x/cbc:ID = 1 or (1, xs:decimal(cbc:Note)))',
    'error FORG0001',
    {
      ...LATE_TEST,
      difference:
        'Saxon evaluates (1, xs:decimal(cbc:Note)) once, before the quantifier, as it does not depend on $x.',
      evaluator: ['xs:boolean true'],
    },
  ),
  c(
    'some $x in cac:InvoiceLine satisfies ($x/cbc:ID = 1 or xs:decimal(../cbc:Note) = 1)',
    'xs:boolean true',
    LATE_TEST,
  ),

  // How the evaluator reads each kind of expression as a predicate, a path step and a union
  // operand: which select by position, which give nodes in order, which give at most one item.
  c(
    '//cbc:ID[current()]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    '//cbc:ID[.]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c('//cbc:ID[cbc:Nothing[1]]', [], LINES),
  c('//cbc:ID[1 + 1]', [], LINES),
  c('//cbc:ID[-1]', [], LINES),
  c(
    "//cbc:ID['a']",
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    '//cbc:ID[../cbc:LineExtensionAmount]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    '//cbc:ID[(.., .)]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c('//cbc:ID[(1, 2)]', 'error FORG0006', LINES),
  c("//cbc:ID[('a', 'b')]", 'error FORG0006', LINES),
  c("//cbc:ID[(1, 'a')]", 'error FORG0006', LINES),
  c(
    '//cbc:ID[cbc:Nothing | .]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c('//cbc:ID[xs:decimal(.)]', 'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]', LINES),
  c('//cbc:ID[. = 1 and true()]', 'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]', LINES),
  c(
    '//cbc:ID[some $y in . satisfies $y = 1]',
    'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
    LINES,
  ),
  c('//cbc:ID[-xs:decimal(.) = -1]', 'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]', LINES),
  c("//cbc:ID[. eq '1']", 'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]', LINES),
  c('//cbc:ID[not(position() = 1)]', [], LINES),
  c(
    '//cbc:ID[string(.)]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c('(cac:InvoiceLine[1] | cbc:ID)[1]', 'element /Invoice[1]/cac:InvoiceLine[1]', LINES),
  c(
    '(cac:InvoiceLine)[1] | cbc:ID',
    ['element /Invoice[1]/cac:InvoiceLine[1]', 'element /Invoice[1]/cbc:ID[1]'],
    LINES,
  ),
  c('. | cbc:ID', ['element /Invoice[1]', 'element /Invoice[1]/cbc:ID[1]'], LINES),
  c(
    '(cbc:ID, cbc:Note) | cbc:ID',
    ['element /Invoice[1]/cbc:Note[1]', 'element /Invoice[1]/cbc:ID[1]'],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID/..)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]',
      'element /Invoice[1]/cac:InvoiceLine[3]',
    ],
    LINES,
  ),
  c('cac:InvoiceLine/(/*/cbc:ID)', 'element /Invoice[1]/cbc:ID[1]', LINES),
  c(
    'cac:InvoiceLine/(cbc:ID/xs:decimal(.))',
    ['xs:decimal 1', 'xs:decimal 2', 'xs:decimal 3'],
    LINES,
  ),
  c("cac:InvoiceLine/(cbc:ID/'a')", ['xs:string a', 'xs:string a', 'xs:string a'], LINES),
  c('cac:InvoiceLine/(cbc:Nothing, 1)', ['xs:integer 1', 'xs:integer 1', 'xs:integer 1'], LINES),
  c(
    'cac:InvoiceLine/(1, 2)',
    [
      'xs:integer 1',
      'xs:integer 2',
      'xs:integer 1',
      'xs:integer 2',
      'xs:integer 1',
      'xs:integer 2',
    ],
    LINES,
  ),
  c('cac:InvoiceLine/(1 | cbc:ID)', 'error XPTY0004', LINES),
  c('cac:InvoiceLine/current()', 'element /Invoice[1]', LINES),
  c(
    'cac:InvoiceLine/(cbc:ID | cbc:ID/text())',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'text /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]/text()[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'text /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]/text()[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'text /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]/text()[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(.//cbc:ID)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID)[1]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID, cbc:LineExtensionAmount)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:LineExtensionAmount[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:LineExtensionAmount, cbc:ID)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:LineExtensionAmount[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:LineExtensionAmount[1]',
    ],
    LINES,
  ),
  c(
    "cac:InvoiceLine/(xs:decimal(cbc:ID), 'a')",
    ['xs:decimal 1', 'xs:string a', 'xs:decimal 2', 'xs:string a', 'xs:decimal 3', 'xs:string a'],
    LINES,
  ),
  c('cac:InvoiceLine/(. , 1)', 'error XPTY0018', LINES),
  c('cbc:Note[(1, 2)]', 'error FORG0006', LINES),
  c("cbc:Note[('a', 'b')]", 'error FORG0006', LINES),
  c('cbc:Note[(1, 2)]', 'error FORG0006', LINES_TEST),
  c("cbc:Note[(string(), 'x')]", 'error FORG0006', LINES),
  c('cbc:Note[(string-length(), cbc:Nothing, 1)]', 'error FORG0006', LINES_TEST),
  c('cbc:Note[(cbc:Nothing, 1)]', 'xs:boolean true', LINES_TEST),
  c(
    'cac:InvoiceLine/(cbc:ID | ../cbc:Note)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:Note[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/cbc:ID/(.., .)',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]',
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
    ],
    LINES,
  ),
  c(
    'cac:InvoiceLine/(cbc:ID/.., cbc:LineExtensionAmount)[xs:decimal(cbc:LineExtensionAmount) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '(cac:InvoiceLine, cbc:Note)/cbc:LineExtensionAmount[xs:decimal(.) > 5]',
    'xs:boolean true',
    LINES_TEST,
  ),
  c(
    '//cbc:ID[(..)[1]]',
    [
      'element /Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]',
      'element /Invoice[1]/cac:InvoiceLine[3]/cbc:ID[1]',
      'element /Invoice[1]/cbc:ID[1]',
    ],
    LINES,
  ),
  c('cac:InvoiceLine/(/)', 'document /', LINES),

  // Name functions and names as written.
  c('name()', 'xs:string Invoice'),
  c('name(cbc:ID)', 'xs:string cbc:ID'),
  c('local-name(cbc:ID)', 'xs:string ID'),
  c('namespace-uri(cbc:ID)', `xs:anyURI ${NS.cbc}`),
  c('namespace-uri()', `xs:anyURI ${NS.invoice}`),
  c(`namespace-uri() = '${NS.invoice}'`, 'xs:boolean true'),
  c('namespace-uri() = cbc:ID', 'xs:boolean false'),
  c("namespace-uri() < 'v'", 'xs:boolean true'),
  c('namespace-uri() = 1', 'error XPTY0004'),
  c('string(namespace-uri())', `xs:string ${NS.invoice}`),
  c("concat(namespace-uri(), '')", `xs:string ${NS.invoice}`),
  c("contains(namespace-uri(), 'Invoice')", 'xs:boolean true'),
  c('boolean(namespace-uri(cbc:Nothing))', 'xs:boolean false'),
  c('number(namespace-uri())', 'xs:double NaN'),
  c('xs:double(namespace-uri())', 'error XPTY0004'),
  c('xs:decimal(namespace-uri())', 'error XPTY0004'),
  c('xs:int(namespace-uri())', 'error XPTY0004'),
  c('round(namespace-uri())', 'error XPTY0004'),
  c('sum(namespace-uri())', 'error FORG0006'),
  c('name(@xml:lang)', 'xs:string xml:lang'),
  c('local-name(@xml:lang)', 'xs:string lang'),
  c('namespace-uri(@xml:lang)', 'xs:anyURI http://www.w3.org/XML/1998/namespace'),
  c('name(cbc:Nothing)', 'xs:string '),
  c('local-name(cbc:Nothing)', 'xs:string '),
  c('name(/)', 'xs:string '),
  c('name(//processing-instruction())', 'xs:string pi'),
  c('local-name(//processing-instruction())', 'xs:string pi'),
  c('local-name(//comment())', 'xs:string '),
  c('namespace-uri(//comment())', 'xs:anyURI '),
  c('name(cbc:Note)', 'error XPTY0004'),
  c('name(1)', 'error XPTY0004'),
  c("(1)[name() = '']", 'error XPTY0004'),
  c('name(/*)', 'xs:string ubl:Invoice', PREFIXED),
  c('name(/doc:Invoice/cbc:ID)', 'xs:string b:ID', PREFIXED),
  c('/doc:Invoice/cac:Party/cbc:Name', 'element /ubl:Invoice[1]/a:Party[1]/b:Name[1]', PREFIXED),
  c('/doc:Invoice/plain', 'element /ubl:Invoice[1]/plain[1]', PREFIXED),
  c('/doc:Invoice/*:plain', 'element /ubl:Invoice[1]/plain[1]', PREFIXED),
  c('namespace-uri(/doc:Invoice/plain)', 'xs:anyURI ', PREFIXED),
  c('count(/doc:Invoice/cbc:*)', 'xs:integer 4', PREFIXED),
  c("lang('da')", 'xs:boolean true'),
  c("lang('DA')", 'xs:boolean true'),
  c("lang('da-dk')", 'xs:boolean true', { context: '/*/cbc:ID' }),
  c("lang('dk')", 'xs:boolean false'),
  c("(1)[lang('da')]", 'error XPTY0004'),
  c("cbc:ID/@x/lang('da')", []),
  c("lang('da')", 'xs:boolean false', PREFIXED),

  // upper-case(), which the CEN Schematron applies to tax scheme ids.
  c("upper-case('abcß')", 'xs:string ABCSS'),
  c("upper-case('ǆﬁı')", 'xs:string ǄFII'),
  c('upper-case(cbc:ID)', 'xs:string INV-1'),
  c('upper-case(/doc:Invoice/cbc:ID)', 'xs:string X\u{1D11E}Y', PREFIXED),
  c('upper-case(cbc:Nothing)', 'xs:string '),
  c('upper-case(())', 'xs:string '),
  c("normalize-space(upper-case(' vat ')) = 'VAT'", 'xs:boolean true'),
  c('upper-case(1)', 'error XPTY0004'),
  c('upper-case(cbc:Note)', 'error XPTY0004'),
  c("upper-case('a', 'b')", 'error XPST0017'),

  // Quantified expressions: the bindings in order, stopping at the first item that decides.
  c('every $x in cbc:Note satisfies $x', 'xs:boolean true'),
  c("some $x in cbc:Note satisfies $x = 'second'", 'xs:boolean true'),
  c("every $x in cbc:Note satisfies $x = 'second'", 'xs:boolean false'),
  c('some $x in () satisfies $x', 'xs:boolean false'),
  c('every $x in () satisfies $x', 'xs:boolean true'),
  c('every $x in (1, 2), $y in ($x, 3) satisfies $y > 0', 'xs:boolean true'),
  c('some $x in (1, 2), $y in ($x * 10) satisfies $y = 20', 'xs:boolean true'),
  c("some $x in (1, 'a') satisfies $x = 1", 'xs:boolean true'),
  c("every $x in (1, 'a') satisfies $x = 1", 'error XPTY0004'),
  c("some $x in ('a', 1) satisfies $x = 1", 'error XPTY0004'),
  c(
    'every $x in cac:InvoiceLine satisfies xs:decimal($x/cbc:LineExtensionAmount) > 0',
    'error FORG0001',
  ),
  c(
    'some $x in cac:InvoiceLine satisfies xs:decimal($x/cbc:LineExtensionAmount) > 1',
    'error FORG0001',
  ),
  c(
    'every $c in cbc:DocumentCurrencyCode satisfies exists(//cbc:Amount[@currencyID = $c])',
    'xs:boolean true',
  ),
  c("every $a in //cbc:LineExtensionAmount/@currencyID satisfies $a = 'DKK'", 'xs:boolean false'),
  c("every $x in cbc:Note satisfies $x/../cbc:ID = 'INV-1'", 'xs:boolean true'),
  c('every $x in (1, 2) satisfies ($x, $x)', 'error FORG0006'),
  c('some $x in (3, 4) satisfies position() = 1', 'xs:boolean true'),
  c('every $x in 1 satisfies every $x in 2 satisfies $x = 2', 'xs:boolean true'),
  c('some $x in (1, 2) satisfies $x eq 2', 'xs:boolean true'),
  c('every $x in (1, 2) satisfies $x, 3', ['xs:boolean true', 'xs:integer 3']),
  c('some $x in 1 satisfies $y', 'error XPST0008'),
  c('some $x in $x satisfies 1', 'error XPST0008'),
  c('(some $x in 1 satisfies $x) and $x', 'error XPST0008'),
  c('(every $x in 1, $y in 2 satisfies $y) or $y', 'error XPST0008'),
  c('some $a in 1 satisfies', 'error XPST0003'),
  c('every x in 1 satisfies x', 'error XPST0003'),
  c('some $x in (1) return $x', 'error XPST0003'),
  c('some $1 in 1 satisfies 1', 'error XPST0003'),
  c('every $x in 1, y in 2 satisfies 1', 'error XPST0003'),
  c('cbc:ID $x', 'error XPST0003'),

  // Value comparisons: one item a side, an untyped value compared as a string.
  c('1 eq 1', 'xs:boolean true'),
  c('1 eq 1.0', 'xs:boolean true'),
  c('1 eq 1e0', 'xs:boolean true'),
  c('count(cbc:Note) eq 2', 'xs:boolean true'),
  c('1 ne 1', 'xs:boolean false'),
  c("'a' lt 'b'", 'xs:boolean true'),
  c("'b' le 'a'", 'xs:boolean false'),
  c('2 gt 1', 'xs:boolean true'),
  c('2 ge 3', 'xs:boolean false'),
  c("xs:double('NaN') eq xs:double('NaN')", 'xs:boolean false'),
  c("xs:double('NaN') ne xs:double('NaN')", 'xs:boolean true'),
  c('true() eq true()', 'xs:boolean true'),
  c("cbc:ID eq 'INV-1'", 'xs:boolean true'),
  c("namespace-uri() eq 'x'", 'xs:boolean false'),
  c("cbc:InvoicedQuantity eq ' 2 '", 'xs:boolean true', LINE(1)),
  c('() eq 1', []),
  c('cbc:Nothing eq 1', []),
  c('(1 eq 1) = true()', 'xs:boolean true'),
  c('cbc:InvoicedQuantity eq 2', 'error XPTY0004', LINE(1)),
  c('(1, 2) eq 1', 'error XPTY0004'),
  c("cbc:Note eq 'x'", 'error XPTY0004'),
  c('true() eq 1', 'error XPTY0004'),
  c("'1' eq 1", 'error XPTY0004'),
  c('1 eq 1 eq 1', 'error XPST0003'),
  c('1 eq 1 = true()', 'error XPST0003'),
  c('1 = 1 eq true()', 'error XPST0003'),
  c('1 eq', 'error XPST0003'),
  c('eq 1', 'error XPST0003'),

  // xs:date: the lexical forms Saxon accepts, the canonical string and comparisons. Saxon gives a
  // date without a timezone the machine's, so no case compares a date with one and without.
  c("xs:date('2026-11-30')", 'xs:date 2026-11-30'),
  c("xs:date(' 2026-11-30 ')", 'xs:date 2026-11-30'),
  c('xs:date(cbc:IssueDate)', 'xs:date 2026-11-30'),
  c("xs:date(xs:date('2026-11-30'))", 'xs:date 2026-11-30'),
  c("xs:date('2026-11-30Z')", 'xs:date 2026-11-30Z'),
  c("xs:date('2026-11-30+00:00')", 'xs:date 2026-11-30Z'),
  c("xs:date('2026-11-30-00:00')", 'xs:date 2026-11-30Z'),
  c("xs:date('2026-11-30-14:00')", 'xs:date 2026-11-30-14:00'),
  c("xs:date('2026-11-30+14:59')", 'xs:date 2026-11-30+14:59'),
  c("xs:date('2026-11-30+00:30')", 'xs:date 2026-11-30+00:30'),
  c("xs:date('2024-02-29')", 'xs:date 2024-02-29'),
  c("xs:date('2000-02-29')", 'xs:date 2000-02-29'),
  c("xs:date('0000-02-29')", 'xs:date 0000-02-29'),
  c("xs:date('-0000-01-01')", 'xs:date 0000-01-01'),
  c("xs:date('-0001-01-01')", 'xs:date -0001-01-01'),
  c("xs:date('12026-11-30')", 'xs:date 12026-11-30'),
  c("xs:date('-12026-11-30')", 'xs:date -12026-11-30'),
  c('xs:date(())', []),
  c("xs:date('2026-02-29')", 'error FORG0001'),
  c("xs:date('2100-02-29')", 'error FORG0001'),
  c("xs:date('-0001-02-29')", 'error FORG0001'),
  c("xs:date('2026-11-31')", 'error FORG0001'),
  c("xs:date('2026-13-01')", 'error FORG0001'),
  c("xs:date('2026-00-01')", 'error FORG0001'),
  c("xs:date('2026-11-00')", 'error FORG0001'),
  c("xs:date('2026-1-01')", 'error FORG0001'),
  c("xs:date('01000-01-01')", 'error FORG0001'),
  c("xs:date('999-01-01')", 'error FORG0001'),
  c("xs:date('+2026-11-30')", 'error FORG0001'),
  c("xs:date('2026-11-30T00:00:00')", 'error FORG0001'),
  c("xs:date('2026-11-30z')", 'error FORG0001'),
  c("xs:date('2026-11-30+15:00')", 'error FORG0001'),
  c("xs:date('2026-11-30+14:60')", 'error FORG0001'),
  c("xs:date('2026-11-30+1:00')", 'error FORG0001'),
  c('xs:date(cbc:Note[1])', 'error FORG0001'),
  c('xs:date(cbc:Note)', 'error XPTY0004'),
  c('xs:date(1)', 'error XPTY0004'),
  c("string(xs:date('2026-11-30+01:00'))", 'xs:string 2026-11-30+01:00'),
  c("concat(xs:date('2026-11-30'), '')", 'xs:string 2026-11-30'),
  c("(xs:date('2026-11-30'), 1)[1]", 'xs:date 2026-11-30'),
  c("xs:date('2026-11-30') = xs:date('2026-11-30')", 'xs:boolean true'),
  c("xs:date('2026-11-30') != xs:date('2026-12-01')", 'xs:boolean true'),
  c("xs:date('2026-11-30') lt xs:date('2026-12-01')", 'xs:boolean true'),
  c("xs:date(cbc:IssueDate) >= xs:date('2026-11-29')", 'xs:boolean true'),
  c("xs:date('2026-11-30') = (xs:date('2026-11-29'), xs:date('2026-11-30'))", 'xs:boolean true'),
  c("xs:date('2026-11-30Z') = xs:date('2026-11-30+00:00')", 'xs:boolean true'),
  c("xs:date('2026-11-30+01:00') < xs:date('2026-11-30Z')", 'xs:boolean true'),
  c("xs:date('2026-12-01+14:00') = xs:date('2026-11-30-10:00')", 'xs:boolean true'),
  c("xs:date('2026-12-01+14:00') eq xs:date('2026-11-30-10:00')", 'xs:boolean true'),
  c("xs:date('-0001-12-31') < xs:date('0000-01-01')", 'xs:boolean true'),
  c("xs:date('-0002-12-31') < xs:date('-0001-01-01')", 'xs:boolean true'),
  c("xs:date('1970-01-01Z') > xs:date('1969-12-31Z')", 'xs:boolean true'),
  c("xs:date('2026-11-30') = cbc:IssueDate", 'xs:boolean true'),
  c("cbc:IssueDate < xs:date('2026-12-01')", 'xs:boolean true'),
  c("xs:date('2026-11-30') eq ()", []),
  c("xs:date('2026-11-30') eq cbc:IssueDate", 'error XPTY0004'),
  c("xs:date(cbc:IssueDate) = '2026-11-30'", 'error XPTY0004'),
  c('xs:date(cbc:IssueDate) > cbc:ID', 'error FORG0001'),
  c("xs:date('2026-11-30') = (cbc:ID, cbc:IssueDate)", 'error FORG0001'),
  c("xs:date('2026-11-30') = true()", 'error XPTY0004'),
  c("xs:date('2026-11-30') = 2026", 'error XPTY0004'),
  c("number(xs:date('2026-11-30'))", 'xs:double NaN'),
  c("boolean(xs:date('2026-11-30'))", 'error FORG0006'),
  c("not(xs:date('2026-11-30'))", 'error FORG0006'),
  c("xs:decimal(xs:date('2026-11-30'))", 'error XPTY0004'),
  c("xs:double(xs:date('2026-11-30'))", 'error XPTY0004'),
  c("xs:int(xs:date('2026-11-30'))", 'error XPTY0004'),
  c("xs:date('2026-11-30') + 1", 'error XPTY0004'),
  c("-xs:date('2026-11-30')", 'error XPTY0004'),
  c("sum(xs:date('2026-11-30'))", 'error FORG0006'),
  c("starts-with(xs:date('2026-11-30'), '2')", 'error XPTY0004'),
  c("string-length(xs:date('2026-11-30'))", 'error XPTY0004'),
  c("format-number(xs:date('2026-11-30'), '0')", 'error XPTY0004'),
  c("upper-case(xs:date('2026-11-30'))", 'error XPTY0004'),

  // Static errors Saxon raises too.
  c('1 = 1 = 1', 'error XPST0003'),
  c('1 2', 'error XPST0003'),
  c('1 +', 'error XPST0003'),
  c('cbc:ID[', 'error XPST0003'),
  c('cbc:ID/', 'error XPST0003'),
  c('@', 'error XPST0003'),
  c('$', 'error XPST0003'),
  c(')', 'error XPST0003'),
  c("'abc", 'error XPST0003'),
  c('(: unterminated', 'error XPST0003'),
  c('1 ^ 2', 'error XPST0003'),
  c('nosuch::cbc:ID', 'error XPST0003'),
  c('cbc:1', 'error XPST0003'),
  c('count(*:1)', 'error XPST0003'),
  c('processing-instruction(1)', 'error XPST0003'),
  c("concat('a')", 'error XPST0017'),
  c('count()', 'error XPST0017'),
  c('count(1, 2)', 'error XPST0017'),
  c('substring()', 'error XPST0017'),
  c('nosuch()', 'error XPST0017'),
  c('foo:bar()', 'error XPST0081'),
  c('foo:ID', 'error XPST0081'),
  c('$undeclared', 'error XPST0008'),
  // An undeclared variable fails the compilation, so no operand can decide around it.
  c('$undeclared or count(cbc:Note) = 2', 'error XPST0008'),
  c('true() or $undeclared', 'error XPST0008'),
  c('false() and $undeclared', 'error XPST0008'),
  // A numeric literal may not run into a name.
  c('5div 2', 'error XPST0003'),
  c('5.div 2', 'error XPST0003'),
  c('1.5E1div 1', 'error XPST0003'),
  c('5mod 2', 'error XPST0003'),
  c('5and true()', 'error XPST0003'),
  c('5x', 'error XPST0003'),
  c('5.', 'xs:decimal 5'),
  c('1.e2', 'xs:double 100'),
  c('(5)div 2', 'xs:decimal 2.5'),
];
