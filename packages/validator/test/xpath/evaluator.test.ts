/**
 * The evaluator beyond the conformance table: what is outside the subset (Saxon accepts it, the
 * compiler rejects it naming the construct), variables, the boolean entry point and the casts
 * no expression reaches.
 */
import { Decimal, NS } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { parseTree } from '../../../parser/src/tree.ts';
import { XPathDynamicError, XPathStaticError } from '../../src/xpath/errors.ts';
import { evaluateBoolean, evaluateXPath } from '../../src/xpath/evaluate.ts';
import { compileXPath } from '../../src/xpath/syntax.ts';
import {
  decimalToString,
  doubleToString,
  effectiveBooleanValue,
  string,
  toBoolean,
  toDecimal,
  toDouble,
} from '../../src/xpath/values.ts';
import { NAMESPACES } from './conformance.ts';
import { describeResult } from './describe.ts';

const tree = parseTree(
  `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}"><cbc:ID>INV-1</cbc:ID><cbc:Note>a</cbc:Note><cbc:Note>b</cbc:Note></Invoice>`,
);

/**
 * Compiles an expression, returning the static error it raises.
 *
 * @param xpath - The expression.
 * @returns The error.
 */
function staticError(xpath: string): XPathStaticError {
  try {
    compileXPath(xpath, NAMESPACES);
  } catch (error) {
    if (error instanceof XPathStaticError) {
      return error;
    }
    throw error;
  }
  throw new Error(`${xpath} compiled.`);
}

describe('compileXPath outside the subset', () => {
  it.each([
    ['for $x in cbc:Note return $x', 'The for expression'],
    ['let $x := 1 return $x', 'The let expression'],
    ["if (cbc:ID) then 'a' else 'b'", 'The if expression'],
    ['switch (1) case 1 return 2 default return 3', 'The switch expression'],
    ['typeswitch (1) case xs:integer return 2 default return 3', 'The typeswitch expression'],
    ['cbc:ID/element()', 'The element() test'],
    ['@attribute()', 'The attribute() test'],
    ['document-node()', 'The document-node() test'],
    ['cbc:ID instance of element()', 'The instance operator'],
    ['cbc:ID cast as xs:string', 'The cast operator'],
    ['cbc:ID castable as xs:int', 'The castable operator'],
    ['cbc:ID treat as item()', 'The treat operator'],
    ['1 to 3', 'The to operator'],
    ['5 idiv 2', 'The idiv operator'],
    ['cbc:ID is cbc:ID', 'The is operator'],
    ['cbc:ID << cbc:Note', 'The << operator'],
    ['cbc:ID >> cbc:Note', 'The >> operator'],
    ['cbc:ID intersect cbc:Note', 'The intersect operator'],
    ['cbc:ID except cbc:Note', 'The except operator'],
    ['cbc:ID union cbc:Note', 'The union operator'],
    ["'a' || 'b'", 'The || operator'],
    ['cbc:Note ! string()', 'The ! operator'],
    ["'a' => string()", 'The => operator'],
    ['? 1', 'The ? operator'],
    ['namespace::*', 'The namespace axis'],
  ])('rejects %s', (xpath, construct) => {
    const error = staticError(xpath);
    expect(error.code).toBe('XPST0003');
    expect(error.message).toContain(`${construct} is outside the XPath subset`);
  });

  it('rejects a function outside the library by name', () => {
    const error = staticError("lower-case('A')");
    expect([error.code, error.message]).toEqual([
      'XPST0017',
      'The function lower-case() is outside the XPath subset this evaluator implements.',
    ]);
  });

  it('says how many arguments a function takes', () => {
    expect(staticError('count()').message).toBe('The function count() takes 1 arguments, not 0.');
    expect(staticError("substring('a')").message).toBe(
      'The function substring() takes 2 to 3 arguments, not 1.',
    );
    expect(staticError("concat('a')").message).toBe(
      'The function concat() takes 2 to any number of arguments, not 1.',
    );
  });

  it('points at where the problem starts', () => {
    expect(staticError('cbc:ID and 1 to 3').offset).toBe(13);
    expect(staticError('cbc:ID +').message).toBe(
      'Unexpected end of the expression at offset 8 of "cbc:ID +".',
    );
    expect(staticError('cbc:ID ~').message).toBe(
      'Unexpected character "~" at offset 7 of "cbc:ID ~".',
    );
  });

  it('rejects a literal picture or pattern outside the subset when it compiles', () => {
    expect(staticError("format-number(1, '0.0e0')")).toMatchObject({
      code: 'FODF1310',
      message: expect.stringContaining('exponent pictures are outside the subset') as string,
    });
    expect(staticError("format-number(1, '#.#,#')").message).toContain(
      'grouping in the fractional part is outside the subset',
    );
    for (const pattern of ['\\i', '\\C', '\\p{IsBasicLatin}', '[\\c]']) {
      expect(staticError(`matches('a', '${pattern}')`).code).toBe('FORX0002');
    }
    expect(staticError("matches('a', '[\\i]')").message).toContain(
      'the escape \\i is outside the subset',
    );
    expect(staticError("matches('a', 'a\\')").message).toContain('Invalid regular expression');
  });
});

describe('evaluateXPath', () => {
  const root = tree.root;

  it('reads variables, by name as written', () => {
    const one = { ok: true, value: [{ type: 'xs:integer', value: Decimal.ONE }] } as const;
    const variable = (name: string): typeof one | undefined => (name === 'p:one' ? one : undefined);
    const declared = ['p:one', 'two'];
    expect(
      describeResult(
        evaluateXPath(compileXPath('$p:one + 1', {}, declared), { item: root, variable }),
      ),
    ).toEqual(['xs:integer 2']);
    expect(
      describeResult(
        evaluateXPath(compileXPath('$ p:one', {}, declared), { item: root, variable }),
      ),
    ).toEqual(['xs:integer 1']);
  });

  it('rejects a variable not in scope when it compiles, and one without a value when evaluated', () => {
    expect(staticError('$p:one').code).toBe('XPST0008');
    expect(staticError('true() or $two').offset).toBe(10);
    const two = compileXPath('$two', {}, ['two']);
    expect(describeResult(evaluateXPath(two, { item: root, variable: () => undefined }))).toEqual([
      'error XPST0008',
    ]);
    expect(describeResult(evaluateXPath(two, { item: root }))).toEqual(['error XPST0008']);
    const ranged = compileXPath('some $x in 1 satisfies $x = $two', {}, ['two']);
    expect(describeResult(evaluateXPath(ranged, { item: root }))).toEqual(['error XPST0008']);
  });

  it('evaluates a variable as a path step for every node, in order', () => {
    const variable = (): { ok: true; value: readonly [{ type: 'xs:string'; value: string }] } => ({
      ok: true,
      value: [{ type: 'xs:string', value: 'v' }],
    });
    expect(
      describeResult(
        evaluateXPath(compileXPath('cbc:Note/$v', NAMESPACES, ['v']), { item: root, variable }),
      ),
    ).toEqual(['xs:string v', 'xs:string v']);
  });

  it('starts a path from a variable', () => {
    const variable = (): { ok: true; value: readonly [typeof root] } => ({
      ok: true,
      value: [root],
    });
    expect(
      describeResult(
        evaluateXPath(compileXPath('$doc/cbc:Note[2]', NAMESPACES, ['doc']), {
          item: root,
          variable,
        }),
      ),
    ).toEqual(['element /Invoice[1]/cbc:Note[2]']);
  });

  it('raises the error a variable evaluated to', () => {
    const failure = new XPathDynamicError('FORG0001', 'Cannot cast.');
    const result = evaluateXPath(compileXPath('$broken = 1', {}, ['broken']), {
      item: root,
      variable: () => ({ error: failure, ok: false }),
    });
    expect(result).toEqual({ error: failure, ok: false });
  });

  it('takes current() from the context, and the context item when there is none', () => {
    const current = evaluateXPath(compileXPath('current()', {}), {
      current: tree.document,
      item: root,
    });
    expect(describeResult(current)).toEqual(['document /']);
    expect(describeResult(evaluateXPath(compileXPath('current()', {}), { item: root }))).toEqual([
      'element /Invoice[1]',
    ]);
  });

  it('evaluates over an atomic context item', () => {
    const item = { type: 'xs:string', value: 'abc' } as const;
    expect(describeResult(evaluateXPath(compileXPath('string-length()', {}), { item }))).toEqual([
      'xs:integer 3',
    ]);
    expect(describeResult(evaluateXPath(compileXPath('cbc:ID', NAMESPACES), { item }))).toEqual([
      'error XPTY0020',
    ]);
    expect(describeResult(evaluateXPath(compileXPath('/', NAMESPACES), { item }))).toEqual([
      'error XPTY0020',
    ]);
  });

  it('returns a dynamic picture or pattern error as a result', () => {
    expect(
      describeResult(
        evaluateXPath(compileXPath("format-number(1, concat('0.0e', '0'))", {}), { item: root }),
      ),
    ).toEqual(['error FODF1310']);
    expect(
      describeResult(
        evaluateXPath(compileXPath("matches('a', concat('\\', 'i'))", {}), { item: root }),
      ),
    ).toEqual(['error FORX0002']);
  });
});

describe('evaluateBoolean', () => {
  it('returns the effective boolean value', () => {
    expect(evaluateBoolean(compileXPath('cbc:Note', NAMESPACES), { item: tree.root })).toEqual({
      ok: true,
      value: true,
    });
    expect(evaluateBoolean(compileXPath("''", NAMESPACES), { item: tree.root })).toEqual({
      ok: true,
      value: false,
    });
  });

  it('returns a dynamic error, that of the effective boolean value included', () => {
    const result = evaluateBoolean(compileXPath("('a', 'b')", NAMESPACES), { item: tree.root });
    expect(result.ok ? undefined : result.error.code).toBe('FORG0006');
    const cast = evaluateBoolean(compileXPath('cbc:ID = 1', NAMESPACES), { item: tree.root });
    expect(cast.ok ? undefined : cast.error.code).toBe('FORG0001');
  });
});

describe('effective boolean values no expression reaches', () => {
  it('is false for the empty sequence and true for one starting with a node', () => {
    // The evaluator stops before both, reading no more than Saxon does.
    expect(effectiveBooleanValue([])).toBe(false);
    expect(effectiveBooleanValue([tree.root, string('a')])).toBe(true);
  });
});

describe('substring', () => {
  it('keeps the rest of the string where Saxon fails with an internal error', () => {
    // Saxon-HE 12.10 cuts the end 2^31 + 1 to 32 bits, before the start, and throws a Java
    // StringIndexOutOfBoundsException.
    expect(
      describeResult(
        evaluateXPath(compileXPath("substring('12345', 2, xs:double('INF'))", NAMESPACES), {
          item: tree.root,
        }),
      ),
    ).toEqual(['xs:string 2345']);
  });
});

describe('doubleToString', () => {
  it('writes a subnormal double as Java 19 and later write it', () => {
    // Java 17 and 18 write some of these otherwise, so the oracle's table has only 5e-324, which
    // Saxon writes as a constant.
    expect(doubleToString(4.9e-322)).toBe('4.9E-322');
    expect(doubleToString(1e-323)).toBe('9.9E-324');
    expect(doubleToString(-1e-310)).toBe('-1.0E-310');
  });
});

describe('casts no expression reaches', () => {
  it('casts strings and booleans', () => {
    expect(toBoolean({ type: 'xs:string', value: ' true ' })).toBe(true);
    expect(toBoolean({ type: 'xs:string', value: '0' })).toBe(false);
    expect(() => toBoolean({ type: 'xs:string', value: 'yes' })).toThrow(XPathDynamicError);
    expect(toDouble({ type: 'xs:boolean', value: false })).toBe(0);
    expect(decimalToString(toDecimal({ type: 'xs:boolean', value: false }))).toBe('0');
  });

  it('casts no xs:anyURI to a boolean', () => {
    expect(() => toBoolean({ type: 'xs:anyURI', value: 'urn:x' })).toThrow(
      expect.objectContaining({ code: 'XPTY0004' }) as Error,
    );
  });
});

describe('casts of long values', () => {
  const run = ' '.repeat(300_000);
  const zeros = '0'.repeat(300_000);
  const long = parseTree(
    `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}"><cbc:A>1${run}1</cbc:A><cbc:B>true${run}x</cbc:B><cbc:D>2020-01-01${run}x</cbc:D><cbc:Z>0.${zeros}1</cbc:Z><cbc:W>1${zeros}1</cbc:W></Invoice>`,
  );

  it.each([
    ['xs:decimal(cbc:A)', ['error FORG0001']],
    ['number(cbc:A)', ['xs:double NaN']],
    ['xs:int(cbc:A)', ['error FORG0001']],
    ['cbc:A = 1', ['error FORG0001']],
    ['cbc:B = true()', ['error FORG0001']],
    ['xs:date(cbc:D)', ['error FORG0001']],
    ['string-length(string(xs:decimal(cbc:Z)))', ['xs:integer 300003']],
    ['xs:decimal(cbc:Z) div 1 >= 0', ['xs:boolean true']],
    ['xs:decimal(cbc:W) div 1 > 0', ['xs:boolean true']],
  ])('evaluates %s in linear time', (xpath, expected) => {
    const expr = compileXPath(xpath, NAMESPACES);
    const start = performance.now();
    const result = evaluateXPath(expr, { item: long.root });

    expect(performance.now() - start).toBeLessThan(500);
    expect(describeResult(result)).toEqual(expected);
  });
});

describe('children of one name', () => {
  it('selects 100,000 children of one name in linear time', { timeout: 60_000 }, () => {
    const many = parseTree(
      `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}">${'<cbc:Note>n</cbc:Note>'.repeat(100_000)}<cbc:ID>1</cbc:ID></Invoice>`,
    );
    const start = performance.now();
    const result = evaluateXPath(compileXPath('count(cbc:Note) + count(cbc:ID)', NAMESPACES), {
      item: many.root,
    });

    // Copying the list of a name for each child of that name took 8 s here.
    expect(performance.now() - start).toBeLessThan(3000);
    expect(describeResult(result)).toEqual(['xs:integer 100001']);
  });
});
