import { Decimal } from '@einvoice-ts/core';
/**
 * Every `Decimal` operation the builder computes with, checked for every value up to a bound
 * against a reference built on exact rationals from the XPath 2.0 definitions: `fn:round` (the
 * nearest multiple, halves towards positive infinity), exact `+`, `-`, `*` and comparison, and
 * `div`, which must be exact when the quotient terminates within its scale and within half a unit
 * of its last decimal otherwise.
 *
 * `totals.test.ts` checks the builder with the library's validator, and both use `Decimal`; this
 * file is what makes their agreement mean something. The reference is anchored to Saxon on a
 * sample when Java is present, so the reference is the Schematron's arithmetic, not a reading of
 * it.
 *
 * Bounds: unary operations over every unscaled value |u| <= 2000 at scales 0 to 4, rounding to -3
 * through 5 places; binary operations over every pair with |u| <= 60 at scales 0 to 3.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { prepareOracle } from '../compile.ts';
import { detectJava } from '../java.ts';
import { runProcess } from '../saxon.ts';
import { decimalText } from './domain.ts';

/** A value `unscaled * 10^-scale`, as the reference sees it. */
interface Value {
  readonly scale: number;
  readonly unscaled: bigint;
}

/**
 * Every value with `|unscaled| <= bound` and `scale` from 0 to `maxScale`.
 *
 * @param bound - The largest unscaled magnitude.
 * @param maxScale - The widest scale.
 * @returns The values.
 */
function values(bound: number, maxScale: number): Value[] {
  const all: Value[] = [];
  for (let scale = 0; scale <= maxScale; scale += 1) {
    for (let unscaled = -bound; unscaled <= bound; unscaled += 1) {
      all.push({ scale, unscaled: BigInt(unscaled) });
    }
  }
  return all;
}

/**
 * `10 ** exponent`.
 *
 * @param exponent - Non-negative.
 * @returns The power.
 */
function ten(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

/**
 * Floor division for a positive divisor.
 *
 * @param numerator - Any integer.
 * @param divisor - Positive.
 * @returns `floor(numerator / divisor)`.
 */
function floorDiv(numerator: bigint, divisor: bigint): bigint {
  const quotient = numerator / divisor;
  return numerator % divisor !== 0n && numerator < 0n ? quotient - 1n : quotient;
}

/**
 * XPath `fn:round($x, $p)`: the multiple of `10^-p` nearest `x`, halves towards positive infinity,
 * i.e. `floor(x * 10^p + 1/2)`.
 *
 * @param value - `x`.
 * @param places - `p`, possibly negative.
 * @returns The multiplier `k` of `10^-p`.
 */
function xpathRound(value: Value, places: number): bigint {
  const numerator = places >= 0 ? value.unscaled * ten(places) : value.unscaled;
  const denominator = places >= 0 ? ten(value.scale) : ten(value.scale - places);
  return floorDiv(2n * numerator + denominator, 2n * denominator);
}

/**
 * Two values on a common scale.
 *
 * @param left - One value.
 * @param right - The other.
 * @returns Both unscaled values at the larger scale, and that scale.
 */
function aligned(left: Value, right: Value): [bigint, bigint, number] {
  const scale = Math.max(left.scale, right.scale);
  return [
    left.unscaled * ten(scale - left.scale),
    right.unscaled * ten(scale - right.scale),
    scale,
  ];
}

/**
 * The text of a value.
 *
 * @param value - The value.
 * @returns Its lexical form.
 */
function textOf(value: Value): string {
  return decimalText(value.unscaled, value.scale);
}

/**
 * The library's decimal of a value.
 *
 * @param value - The value.
 * @returns The `Decimal`.
 */
function decimalOf(value: Value): Decimal {
  return Decimal.from(textOf(value));
}

/**
 * Whether `quotient` (an unscaled value at `scale`) is `numerator / denominator` exactly when that
 * terminates within `scale` decimals, and within half a unit of the last decimal otherwise.
 *
 * @param quotient - The library's result, unscaled.
 * @param scale - Its scale.
 * @param numerator - The exact quotient's numerator.
 * @param denominator - Its denominator, positive.
 * @returns `true` when the quotient is acceptable.
 */
function quotientHolds(
  quotient: bigint,
  scale: number,
  numerator: bigint,
  denominator: bigint,
): boolean {
  const scaled = numerator * ten(scale);
  const error = quotient * denominator - scaled;
  if (scaled % denominator === 0n) {
    return error === 0n;
  }
  return 2n * (error < 0n ? -error : error) <= denominator;
}

/**
 * The unscaled value and scale of a `Decimal`'s text.
 *
 * @param decimal - The decimal.
 * @returns Its value.
 */
function valueOf(decimal: Decimal): Value {
  const text = decimal.toString();
  const point = text.indexOf('.');
  return point === -1
    ? { scale: 0, unscaled: BigInt(text) }
    : { scale: text.length - point - 1, unscaled: BigInt(text.replace('.', '')) };
}

const UNARY = values(2000, 4);
const BINARY = values(60, 3);

describe('Decimal against the XPath reference, for every value in the bound', () => {
  it('parses and prints every value unchanged, and reads a number as its shortest decimal', () => {
    for (const value of UNARY) {
      const text = textOf(value);
      expect(Decimal.parse(text)?.toString()).toBe(text);
      expect(Decimal.from(Number(text)).eq(Decimal.from(text))).toBe(true);
    }
  });

  it('rounds like fn:round, keeping a value that is already short enough', () => {
    for (const value of UNARY) {
      const decimal = decimalOf(value);
      for (let places = -3; places <= 5; places += 1) {
        const rounded = xpathRound(value, places);
        const expected =
          value.scale <= places
            ? textOf(value)
            : places >= 0
              ? decimalText(rounded, places)
              : decimalText(rounded * ten(-places), 0);
        expect(decimal.round(places).toString(), `${textOf(value)}.round(${String(places)})`).toBe(
          expected,
        );
      }
    }
  });

  it('formats with toFixed like fn:round, padded to the requested decimals', () => {
    for (const value of UNARY) {
      const decimal = decimalOf(value);
      for (let digits = 0; digits <= 5; digits += 1) {
        const expected =
          value.scale <= digits
            ? decimalText(value.unscaled * ten(digits - value.scale), digits)
            : decimalText(xpathRound(value, digits), digits);
        expect(decimal.toFixed(digits), `${textOf(value)}.toFixed(${String(digits)})`).toBe(
          expected,
        );
      }
    }
  });

  it('adds, subtracts, multiplies and compares exactly, and divides within half a unit', () => {
    const wrong: string[] = [];
    for (const left of BINARY) {
      const a = decimalOf(left);
      for (const right of BINARY) {
        const b = decimalOf(right);
        const [x, y, scale] = aligned(left, right);
        const label = `${textOf(left)} ? ${textOf(right)}`;
        if (a.add(b).toString() !== decimalText(x + y, scale)) wrong.push(`add: ${label}`);
        if (a.sub(b).toString() !== decimalText(x - y, scale)) wrong.push(`sub: ${label}`);
        const product = decimalText(left.unscaled * right.unscaled, left.scale + right.scale);
        if (a.mul(b).toString() !== product) wrong.push(`mul: ${label}`);
        const order = x === y ? 0 : x > y ? 1 : -1;
        if (a.cmp(b) !== order) wrong.push(`cmp: ${label}`);
        if (right.unscaled === 0n) continue;
        // a / b = (ua * 10^sb) / (ub * 10^sa), with a positive denominator.
        const sign = right.unscaled < 0n ? -1n : 1n;
        const numerator = sign * left.unscaled * ten(right.scale);
        const denominator = sign * right.unscaled * ten(left.scale);
        for (const quotient of [a.div(b), a.div(b, 0), a.div(b, 2)]) {
          const { scale: qScale, unscaled } = valueOf(quotient);
          if (!quotientHolds(unscaled, qScale, numerator, denominator)) {
            wrong.push(`div: ${label} = ${quotient.toString()}`);
          }
        }
      }
    }
    expect(wrong.slice(0, 20), `${String(wrong.length)} wrong results`).toEqual([]);
  });
});

const java = detectJava();

describe('the XPath reference against Saxon', () => {
  if (!java.found) {
    it(`did not run: no usable Java runtime (${java.reason})`, () => {
      expect(java.found).toBe(false);
    });
    return;
  }

  // Every 37th unary value and every 101st pair: the Schematron idioms the rules use
  // (`round(x * 10 * 10) div 100`, `round(x)`) and terminating divisions.
  it('agrees with Saxon on a sample of the bound', async () => {
    const { runtime } = await prepareOracle(java.java);
    const cases: { expected: Decimal; expression: string }[] = [];
    UNARY.filter((_, index) => index % 37 === 0).forEach((value) => {
      const text = textOf(value);
      cases.push(
        {
          expected: Decimal.from(decimalText(xpathRound(value, 2), 2)),
          expression: `round(xs:decimal('${text}') * 10 * 10) div 100`,
        },
        {
          expected: Decimal.from(xpathRound(value, 0)),
          expression: `round(xs:decimal('${text}'))`,
        },
      );
    });
    BINARY.forEach((left, i) => {
      BINARY.forEach((right, j) => {
        if ((i * BINARY.length + j) % 101 !== 0 || right.unscaled === 0n) return;
        const quotient = decimalOf(left).div(decimalOf(right));
        const { scale } = valueOf(quotient);
        const sign = right.unscaled < 0n ? -1n : 1n;
        const numerator = sign * left.unscaled * ten(right.scale);
        const denominator = sign * right.unscaled * ten(left.scale);
        if ((numerator * ten(scale)) % denominator !== 0n) return;
        cases.push({
          expected: quotient,
          expression: `xs:decimal('${textOf(left)}') div xs:decimal('${textOf(right)}')`,
        });
      });
    });

    const work = mkdtempSync(join(tmpdir(), 'einvoice-decimal-'));
    try {
      const query = join(work, 'cases.xq');
      writeFileSync(
        query,
        `string-join((${cases.map(({ expression }) => expression).join(',\n')}) ! string(.), '&#10;')`,
      );
      const output = join(work, 'answers.txt');
      const { status, stderr } = runProcess(runtime.java, [
        '-cp',
        runtime.classpath,
        'net.sf.saxon.Query',
        '!method=text',
        `-q:${query}`,
        `-o:${output}`,
      ]);
      if (status !== 0) {
        throw new Error(`Saxon exited with ${String(status)}:\n${stderr}`);
      }
      const answers = readFileSync(output, 'utf8').trim().split('\n');
      expect(answers).toHaveLength(cases.length);
      const disagreements = cases.flatMap(({ expected, expression }, index) => {
        const answer = answers[index] ?? '';
        return Decimal.from(answer).eq(expected)
          ? []
          : [`${expression}: Saxon ${answer}, reference ${expected.toString()}`];
      });
      expect(disagreements).toEqual([]);
    } finally {
      rmSync(work, { force: true, recursive: true });
    }
  });
});
