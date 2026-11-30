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
 * (`element /Invoice[1]/cbc:ID[1]`), a dynamic or static error as `error` and its code.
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
  /** The document the case runs over. */
  readonly document: keyof typeof DOCUMENTS;
  /** The result, one string per item: `type value`, `kind location` or `error CODE`. */
  readonly expected: readonly string[];
  /** The expression. */
  readonly xpath: string;
}

/**
 * A case.
 *
 * @param xpath - The expression.
 * @param expected - The result: one item or several, or `error CODE`.
 * @param options - Where it runs: the document (the invoice by default) and the context node
 *   (the document element by default).
 * @param options.context - An expression selecting the context node from the document node.
 * @param options.document - The document.
 * @returns The case.
 */
function c(
  xpath: string,
  expected: readonly string[] | string,
  options: { context?: string; document?: keyof typeof DOCUMENTS } = {},
): ConformanceCase {
  return {
    context: options.context ?? '/*',
    document: options.document ?? 'invoice',
    expected: typeof expected === 'string' ? [expected] : expected,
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

/** The document of untyped numbers, as the context of a case. */
const NUMBERS = { document: 'numbers' } as const;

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
