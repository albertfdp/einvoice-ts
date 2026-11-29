import { describe, expect, it } from 'vitest';

import { endNotBeforeStart, xsDate, xsDateInstant } from '../../src/engine/dates.ts';
import { LexicalError } from '../../src/engine/issue.ts';

describe('xsDateInstant', () => {
  it('returns the starting instant of an xs:date in minutes since the epoch', () => {
    expect(xsDateInstant('1970-01-01')).toBe(0);
    expect(xsDateInstant(' 1970-01-01Z\n')).toBe(0);
    expect(xsDateInstant('1970-01-01+01:00')).toBe(-60);
    expect(xsDateInstant('1970-01-02-00:30')).toBe(1470);
    expect(xsDateInstant('0099-01-01')).toBeLessThan(xsDateInstant('0099-01-02')!);
    expect(xsDateInstant('-0001-12-31')).toBeLessThan(xsDateInstant('0000-01-01')!);
    expect(xsDateInstant('10000-01-01')).toBeGreaterThan(xsDateInstant('9999-12-31')!);
    expect(xsDateInstant('2016-02-29')).toBeDefined();
  });

  it('returns undefined for anything the xs:date cast rejects', () => {
    expect(xsDateInstant('1970-1-01')).toBeUndefined();
    expect(xsDateInstant('1970-04-31')).toBeUndefined();
    expect(xsDateInstant('2017-02-29')).toBeUndefined();
    expect(xsDateInstant('2017-00-10')).toBeUndefined();
    expect(xsDateInstant('02016-01-01')).toBeUndefined();
    expect(xsDateInstant('275761-01-01')).toBeUndefined();
    expect(xsDateInstant('1970-01-01+15:00')).toBeUndefined();
    expect(xsDateInstant('1970-01-01+14:01')).toBeUndefined();
    expect(xsDateInstant('')).toBeUndefined();
  });
});

describe('xsDate', () => {
  it('casts, or throws a LexicalError naming the text', () => {
    expect(xsDate('1970-01-02')).toBe(1440);
    expect(xsDate(' 1970-01-02+01:00 ')).toBe(1380);
    expect(() => xsDate('2017-02-29')).toThrow(new LexicalError('2017-02-29', 'xs:date'));
    expect(() => xsDate('')).toThrow(LexicalError);
  });
});

describe('endNotBeforeStart', () => {
  it('holds unless both dates are present and the end is earlier', () => {
    expect(endNotBeforeStart({})).toBe(true);
    expect(endNotBeforeStart({ startDate: '2020-01-02' })).toBe(true);
    expect(endNotBeforeStart({ endDate: '2020-01-01' })).toBe(true);
    expect(endNotBeforeStart({ endDate: '2020-01-02', startDate: '2020-01-02' })).toBe(true);
    expect(endNotBeforeStart({ endDate: '2020-01-01', startDate: '2020-01-02' })).toBe(false);
    expect(endNotBeforeStart({ endDate: '2020-01-12Z', startDate: '2020-01-13+02:00' })).toBe(
      false,
    );
  });

  it('throws a LexicalError when a date present does not cast', () => {
    expect(() => endNotBeforeStart({ endDate: 'x', startDate: '2020-01-02' })).toThrow(
      new LexicalError('x', 'xs:date'),
    );
    expect(() => endNotBeforeStart({ endDate: '2020-01-01', startDate: 'x' })).toThrow(
      LexicalError,
    );
  });
});
