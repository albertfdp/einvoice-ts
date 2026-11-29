import { Decimal, fractionDigits, InvalidDecimalError } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

// Parses a lexical decimal that is known to be valid.
const dec = (raw: string): Decimal => Decimal.from(raw);

// Runs `action` and returns whatever it threw, or `null` when it did not throw.
const captureError = (action: () => unknown): unknown => {
  try {
    action();
  } catch (error) {
    return error;
  }
  return null;
};

// Deterministic 32-bit LCG, so the property-style tests are reproducible.
const lcg = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
};

// Builds a pseudo-random decimal string with up to 6 integer and 4 fraction digits.
const randomDecimal = (next: () => number): string => {
  const sign = next() % 2 === 0 ? '' : '-';
  const integer = String(next() % 1_000_000);
  const scale = next() % 5;
  const fraction = String(next() % 10_000)
    .padStart(4, '0')
    .slice(0, scale);
  return scale === 0 ? `${sign}${integer}` : `${sign}${integer}.${fraction}`;
};

describe('Decimal.parse', () => {
  it.each([
    { expected: '0', raw: '0' },
    { expected: '123', raw: '123' },
    { expected: '-123', raw: '-123' },
    { expected: '123', raw: '+123' },
    { expected: '1.5', raw: '1.5' },
    { expected: '-1.5', raw: '-1.5' },
    { expected: '1.5', raw: '+1.5' },
    { expected: '0.5', raw: '.5' },
    { expected: '0.5', raw: '+.5' },
    { expected: '-0.5', raw: '-.5' },
    { expected: '1', raw: '1.' },
    { expected: '-1', raw: '-1.' },
    { expected: '100.500', raw: '100.500' },
    { expected: '7', raw: '007' },
    { expected: '0.0', raw: '0.0' },
    { expected: '0', raw: '-0' },
    { expected: '0.00', raw: '-00.00' },
  ])('accepts $raw and prints it as $expected', ({ expected, raw }) => {
    expect(Decimal.parse(raw)?.toString()).toBe(expected);
  });

  it.each([
    '',
    ' ',
    '1e3',
    '1E3',
    '1e-3',
    ' 1.0',
    '1.0 ',
    '\n1.0',
    '+',
    '-',
    '.',
    '+.',
    '1.2.3',
    '1,5',
    'abc',
    'NaN',
    'Infinity',
    '--1',
    '1-',
    '1_000',
    '0x10',
    '١٢٣',
  ])('rejects %j', (raw) => {
    expect(Decimal.parse(raw)).toBeNull();
  });

  it('keeps the scale of the lexical form, trailing zeros included', () => {
    expect(Decimal.parse('100.500')?.scale()).toBe(3);
    expect(Decimal.parse('100')?.scale()).toBe(0);
    expect(Decimal.parse('100.')?.scale()).toBe(0);
    expect(Decimal.parse('.500')?.scale()).toBe(3);
  });
});

describe('Decimal.from', () => {
  it.each([
    { expected: '1.5', value: '1.5' },
    { expected: '1.5', value: 1.5 },
    { expected: '3', value: 3n },
    { expected: '-3', value: -3n },
    { expected: '0.1', value: 0.1 },
    { expected: '1.005', value: 1.005 },
    { expected: '0', value: -0 },
    { expected: '9007199254740991', value: Number.MAX_SAFE_INTEGER },
  ])('accepts $value', ({ expected, value }) => {
    expect(Decimal.from(value).toString()).toBe(expected);
  });

  it.each([
    { expected: '1000000000000000000000', value: 1e21 },
    { expected: '-1500000000000000000000', value: -1.5e21 },
    { expected: '0.0000001', value: 1e-7 },
    { expected: '-0.0000000000000000000000001', value: -1e-25 },
    { expected: '0.000000123', value: 1.23e-7 },
  ])('expands the exponent notation of $value', ({ expected, value }) => {
    expect(Decimal.from(value).toString()).toBe(expected);
  });

  it.each(['1e3', '', ' 1.0', '.', 'abc'])('rejects the lexically invalid %j', (raw) => {
    expect(() => Decimal.from(raw)).toThrow(InvalidDecimalError);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects the non-finite %p',
    (value) => {
      expect(() => Decimal.from(value)).toThrow(InvalidDecimalError);
    },
  );

  it('reports the rejected input on the error', () => {
    const lexical = captureError(() => Decimal.from('1e3')) as InvalidDecimalError;
    const nonFinite = captureError(() => Decimal.from(Number.NaN)) as InvalidDecimalError;

    expect(lexical).toBeInstanceOf(InvalidDecimalError);
    expect(lexical.code).toBe('EINV-INVALID-DECIMAL');
    expect(lexical.input).toBe('1e3');
    expect(nonFinite.input).toBe('NaN');
  });
});

describe('Decimal.ZERO and Decimal.ONE', () => {
  it('are the neutral elements of addition and multiplication', () => {
    expect(Decimal.ZERO.toString()).toBe('0');
    expect(Decimal.ONE.toString()).toBe('1');
    expect(Decimal.ZERO.isZero()).toBe(true);
    expect(dec('1.25').add(Decimal.ZERO).toString()).toBe('1.25');
    expect(dec('1.25').mul(Decimal.ONE).toString()).toBe('1.25');
  });
});

describe('add, sub and mul', () => {
  it.each([
    { a: '0.1', b: '0.2', expected: '0.3' },
    { a: '1.50', b: '1.5', expected: '3.00' },
    { a: '-1.5', b: '1.5', expected: '0.0' },
    { a: '99999999999999999999.99', b: '0.01', expected: '100000000000000000000.00' },
    { a: '1', b: '0.0001', expected: '1.0001' },
  ])('adds $a and $b exactly', ({ a, b, expected }) => {
    expect(dec(a).add(dec(b)).toString()).toBe(expected);
  });

  it.each([
    { a: '0.3', b: '0.1', expected: '0.2' },
    { a: '1.5', b: '1.50', expected: '0.00' },
    { a: '0', b: '1.5', expected: '-1.5' },
    { a: '100000000000000000000.00', b: '0.01', expected: '99999999999999999999.99' },
  ])('subtracts $b from $a exactly', ({ a, b, expected }) => {
    expect(dec(a).sub(dec(b)).toString()).toBe(expected);
  });

  it.each([
    { a: '1.5', b: '2.50', expected: '3.750' },
    { a: '-1.5', b: '2', expected: '-3.0' },
    { a: '0.1', b: '0.2', expected: '0.02' },
    { a: '0', b: '12.34', expected: '0.00' },
    {
      a: '123456789.123456789',
      b: '987654321.987654321',
      expected: '121932631356500531.347203169112635269',
    },
  ])('multiplies $a by $b exactly', ({ a, b, expected }) => {
    expect(dec(a).mul(dec(b)).toString()).toBe(expected);
  });

  it('adds the scales when multiplying', () => {
    expect(dec('1.5').mul(dec('2.50')).scale()).toBe(3);
  });

  it('leaves its operands untouched', () => {
    const a = dec('1.5');
    const b = dec('2.5');
    a.add(b);
    a.sub(b);
    a.mul(b);
    expect(a.toString()).toBe('1.5');
    expect(b.toString()).toBe('2.5');
  });
});

describe('div', () => {
  it.each([
    { a: '1', b: '3', expected: '0.333333333333333333' },
    { a: '2', b: '3', expected: '0.666666666666666667' },
    { a: '-1', b: '3', expected: '-0.333333333333333333' },
    { a: '1', b: '-3', expected: '-0.333333333333333333' },
    { a: '-2', b: '-3', expected: '0.666666666666666667' },
    { a: '10', b: '4', expected: '2.500000000000000000' },
  ])('divides $a by $b at 18 digits', ({ a, b, expected }) => {
    expect(dec(a).div(dec(b)).toString()).toBe(expected);
  });

  it('defaults to the largest of 18, the dividend scale and the divisor scale', () => {
    expect(dec('1').div(dec('3')).scale()).toBe(18);
    expect(dec('1.0000000000000000000').div(dec('3')).scale()).toBe(19);
    expect(dec('1').div(dec('3.00000000000000000000')).scale()).toBe(20);
  });

  it.each([
    { a: '1', b: '4', expected: '0.25', scale: 2 },
    { a: '1', b: '8', expected: '0.12', scale: 2 },
    { a: '-1', b: '8', expected: '-0.12', scale: 2 },
    { a: '1', b: '2', expected: '0', scale: 0 },
    { a: '3', b: '2', expected: '1', scale: 0 },
    { a: '-3', b: '2', expected: '-1', scale: 0 },
    { a: '7', b: '2', expected: '3', scale: 0 },
    { a: '0.001', b: '2', expected: '0.00', scale: 2 },
  ])('rounds $a / $b at scale $scale half towards zero', ({ a, b, expected, scale }) => {
    expect(dec(a).div(dec(b), scale).toString()).toBe(expected);
  });

  it('rounds an exact tie at the default scale towards zero', () => {
    expect(dec('1').div(dec('2000000000000000000')).toString()).toBe('0.000000000000000000');
  });

  it('divides wide and rounds afterwards for XPath tie-breaking', () => {
    expect(dec('1').div(dec('8'), 2).toString()).toBe('0.12');
    expect(dec('1').div(dec('8')).round(2).toString()).toBe('0.13');
  });

  it.each(['0', '0.00', '-0'])('throws when dividing by %j', (zero) => {
    expect(() => dec('1').div(dec(zero))).toThrow(RangeError);
  });

  it.each([-1, 1.5, Number.NaN, 1001, 1e9])('rejects the scale %p', (scale) => {
    expect(() => dec('1').div(dec('3'), scale)).toThrow(RangeError);
  });

  it('still accepts the widest supported scale', () => {
    expect(dec('1').div(dec('3'), 1000).scale()).toBe(1000);
  });
});

describe('round', () => {
  it.each([
    { expected: '3', places: 0, value: '2.5' },
    { expected: '-2', places: 0, value: '-2.5' },
    { expected: '2', places: 0, value: '2.4999' },
    { expected: '-2', places: 0, value: '-2.4999' },
    { expected: '3', places: 0, value: '2.5000001' },
    { expected: '-3', places: 0, value: '-2.5000001' },
    { expected: '2', places: 0, value: '1.5' },
    { expected: '-1', places: 0, value: '-1.5' },
    { expected: '1', places: 0, value: '0.5' },
    { expected: '0', places: 0, value: '-0.5' },
    { expected: '0', places: 0, value: '-0.4' },
    { expected: '0', places: 0, value: '0.4' },
    { expected: '100', places: 0, value: '100' },
    { expected: '1.13', places: 2, value: '1.125' },
    { expected: '-1.12', places: 2, value: '-1.125' },
    { expected: '1.12', places: 2, value: '1.115' },
    { expected: '3.14', places: 2, value: '3.1415' },
    { expected: '100.50', places: 2, value: '100.500' },
    { expected: '8500', places: -2, value: '8452' },
    { expected: '2500', places: -2, value: '2450' },
    { expected: '-2400', places: -2, value: '-2450' },
    { expected: '0', places: -2, value: '49' },
  ])('rounds $value at $places places to $expected', ({ expected, places, value }) => {
    expect(dec(value).round(places).toString()).toBe(expected);
  });

  it('rounds to an integer by default', () => {
    expect(dec('2.5').round().toString()).toBe('3');
  });

  it('keeps values that are already short enough, scale included', () => {
    expect(dec('3.5').round(1).toString()).toBe('3.5');
    expect(dec('3.5').round(4).toString()).toBe('3.5');
    expect(dec('3').round(2).toString()).toBe('3');
  });

  it('takes the scale of the requested precision when it rounds', () => {
    expect(dec('1.2345').round(2).scale()).toBe(2);
    expect(dec('1.2345').round(0).scale()).toBe(0);
    expect(dec('8452').round(-2).scale()).toBe(0);
  });

  it.each([1.5, Number.NaN, 1001, -1001, 1e9, -1e9])('rejects the precision %p', (places) => {
    expect(() => dec('1.5').round(places)).toThrow(RangeError);
  });

  it('still accepts the widest supported precision in both directions', () => {
    expect(dec('1.5').round(1000).toString()).toBe('1.5');
    expect(dec('1.5').round(-1000).toString()).toBe('0');
  });
});

describe('toFixed', () => {
  it.each([
    { digits: 2, expected: '2.35', value: '2.345' },
    { digits: 2, expected: '-2.34', value: '-2.345' },
    { digits: 2, expected: '2.00', value: '2' },
    { digits: 2, expected: '0.01', value: '0.005' },
    { digits: 2, expected: '0.00', value: '-0.005' },
    { digits: 0, expected: '3', value: '2.5' },
    { digits: 0, expected: '-2', value: '-2.5' },
    { digits: 4, expected: '1.5000', value: '1.5' },
    { digits: 2, expected: '-1.50', value: '-1.5' },
    { digits: 3, expected: '100.500', value: '100.5' },
  ])('formats $value with $digits digits as $expected', ({ digits, expected, value }) => {
    expect(dec(value).toFixed(digits)).toBe(expected);
  });

  it.each([-1, 1.5, Number.NaN, 1001, 1e9])('rejects the digit count %p', (digits) => {
    expect(() => dec('1.5').toFixed(digits)).toThrow(RangeError);
  });
});

describe('comparison', () => {
  it('ignores the scale', () => {
    expect(dec('100').eq(dec('100.00'))).toBe(true);
    expect(dec('100').cmp(dec('100.00'))).toBe(0);
    expect(dec('0').eq(dec('-0.000'))).toBe(true);
  });

  it.each([
    { a: '1.5', b: '1.50', cmp: 0 },
    { a: '1.5', b: '1.51', cmp: -1 },
    { a: '1.51', b: '1.5', cmp: 1 },
    { a: '-1', b: '0', cmp: -1 },
    { a: '-1.5', b: '-1.50', cmp: 0 },
    { a: '-2', b: '-1', cmp: -1 },
    { a: '0.1', b: '0.10000000000000001', cmp: -1 },
  ])('compares $a with $b as $cmp', ({ a, b, cmp }) => {
    expect(dec(a).cmp(dec(b))).toBe(cmp);
  });

  it('derives the comparison operators from cmp', () => {
    const a = dec('1.5');
    const same = dec('1.500');
    const bigger = dec('1.51');

    expect(a.lt(bigger)).toBe(true);
    expect(a.lt(same)).toBe(false);
    expect(a.le(same)).toBe(true);
    expect(a.le(bigger)).toBe(true);
    expect(bigger.le(a)).toBe(false);
    expect(bigger.gt(a)).toBe(true);
    expect(a.gt(same)).toBe(false);
    expect(a.ge(same)).toBe(true);
    expect(bigger.ge(a)).toBe(true);
    expect(a.ge(bigger)).toBe(false);
    expect(a.eq(bigger)).toBe(false);
  });

  it('sorts through cmp', () => {
    const sorted = [dec('2'), dec('-1.5'), dec('0.10'), dec('1.5')]
      .sort((left, right) => left.cmp(right))
      .map((value) => value.toString());

    expect(sorted).toStrictEqual(['-1.5', '0.10', '1.5', '2']);
  });
});

describe('sign, abs, neg and isZero', () => {
  it.each([
    { expected: 1, value: '1.5' },
    { expected: -1, value: '-1.5' },
    { expected: 0, value: '0' },
    { expected: 0, value: '-0.000' },
  ])('reports the sign of $value as $expected', ({ expected, value }) => {
    expect(dec(value).sign()).toBe(expected);
  });

  it.each([
    { expected: '1.50', value: '-1.50' },
    { expected: '1.50', value: '1.50' },
    { expected: '0.00', value: '-0.00' },
  ])('takes the absolute value of $value', ({ expected, value }) => {
    expect(dec(value).abs().toString()).toBe(expected);
  });

  it.each([
    { expected: '-1.5', value: '1.5' },
    { expected: '1.5', value: '-1.5' },
    { expected: '0.00', value: '0.00' },
  ])('negates $value', ({ expected, value }) => {
    expect(dec(value).neg().toString()).toBe(expected);
  });

  it.each([
    { expected: true, value: '0' },
    { expected: true, value: '-0.0000' },
    { expected: false, value: '0.0001' },
  ])('reports isZero of $value as $expected', ({ expected, value }) => {
    expect(dec(value).isZero()).toBe(expected);
  });
});

describe('toString, scale and toNumber', () => {
  it.each(['0', '0.00', '1.50', '-1.50', '100.500', '0.0001', '-0.0001'])(
    'round-trips the lexical form %j',
    (raw) => {
      expect(dec(raw).toString()).toBe(raw);
    },
  );

  it('pads the integer part when the scale exceeds the digits', () => {
    expect(Decimal.from('0.005').toString()).toBe('0.005');
    expect(Decimal.from('-0.005').toString()).toBe('-0.005');
  });

  it.each([
    { expected: 1.5, value: '1.50' },
    { expected: 0.1, value: '0.1' },
    { expected: -0.25, value: '-0.25' },
    { expected: 0, value: '-0.00' },
    { expected: 1e20, value: '100000000000000000000' },
  ])('converts $value to the number $expected', ({ expected, value }) => {
    expect(dec(value).toNumber()).toBe(expected);
  });

  it('is lossy for values a double cannot hold, unlike the decimal itself', () => {
    const wide = dec('12345678901234567890');

    expect(wide.toString()).toBe('12345678901234567890');
    expect(wide.toNumber()).toBe(1.2345678901234567e19);
  });

  it('reports the scale', () => {
    expect(dec('1.230').scale()).toBe(3);
    expect(dec('123').scale()).toBe(0);
  });
});

describe('fractionDigits', () => {
  it.each([
    { expected: 3, raw: '100.500' },
    { expected: 0, raw: '100' },
    { expected: 4, raw: '100.500 ' },
    { expected: 0, raw: '' },
    { expected: 1, raw: '.5' },
    { expected: 0, raw: '1.' },
    { expected: 3, raw: '1.2.3' },
    { expected: 4, raw: '-0.1234' },
    { expected: 2, raw: 'abc.de' },
  ])('counts $expected fraction digits in $raw', ({ expected, raw }) => {
    expect(fractionDigits(raw)).toBe(expected);
  });

  it('counts characters, not UTF-16 code units', () => {
    expect(fractionDigits('1.\u{1F600}0')).toBe(2);
  });
});

describe('properties', () => {
  const next = lcg(20260910);
  const pairs: [string, string][] = Array.from({ length: 200 }, () => [
    randomDecimal(next),
    randomDecimal(next),
  ]);

  it('round-trips every pair through add and sub', () => {
    for (const [left, right] of pairs) {
      const a = dec(left);
      const b = dec(right);

      expect([left, right, a.add(b).sub(b).eq(a)]).toStrictEqual([left, right, true]);
      expect([left, right, a.sub(b).add(b).eq(a)]).toStrictEqual([left, right, true]);
    }
  });

  it('adds and multiplies commutatively', () => {
    for (const [left, right] of pairs) {
      const a = dec(left);
      const b = dec(right);

      expect([left, right, a.add(b).eq(b.add(a))]).toStrictEqual([left, right, true]);
      expect([left, right, a.mul(b).eq(b.mul(a))]).toStrictEqual([left, right, true]);
    }
  });

  it('distributes multiplication over addition', () => {
    const c = dec('2.75');
    for (const [left, right] of pairs) {
      const a = dec(left);
      const b = dec(right);

      expect([
        left,
        right,
        a
          .add(b)
          .mul(c)
          .eq(a.mul(c).add(b.mul(c))),
      ]).toStrictEqual([left, right, true]);
    }
  });

  it('keeps parse and toString inverse', () => {
    for (const raw of pairs.flat()) {
      const value = dec(raw);

      expect([raw, Decimal.parse(value.toString())?.eq(value)]).toStrictEqual([raw, true]);
    }
  });
});
