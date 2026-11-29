import { describe, expect, it } from 'vitest';

import {
  abn,
  checkCF,
  checkCodiceIPA,
  checkPIVAseIT,
  dkCvr,
  dkPNumber,
  dkSeNumber,
  gln,
  luhnSe,
  luMatricule,
  luVat,
  mod11,
  mod97Be,
  nlKvk,
  nlOin,
  nlVat,
  tinGr,
} from '../src/identifiers/index.ts';

describe('u:gln', () => {
  it.each([
    ['5901234123457', true],
    ['9482348239847239874', true],
    ['5790000435951', true],
    ['5901234123456', false],
    ['0', true],
    ['1', false],
    ['12', false],
    ['', false],
    ['59012341234ab', false],
  ])('%s -> %s', (value, expected) => {
    expect(gln(value)).toBe(expected);
  });
});

describe('u:mod11', () => {
  it.each([
    ['987654325', true],
    ['987654321', false],
    ['000000000', false],
    ['0', false],
    ['12345678x', false],
    ['1234567890123', false],
    ['1234567890125', true],
  ])('%s -> %s', (value, expected) => {
    expect(mod11(value)).toBe(expected);
  });
});

describe('u:mod97-0208', () => {
  it.each([
    ['0123456749', true],
    ['0123456748', false],
    ['012345674', false],
    ['01234567491', false],
    ['012345674a', false],
  ])('%s -> %s', (value, expected) => {
    expect(mod97Be(value)).toBe(expected);
  });
});

describe('u:checkSEOrgnr', () => {
  it.each([
    ['5560125790', true],
    ['5560125791', false],
    ['556012579', false],
    ['556012579x', false],
    ['55601257901', true],
    ['2021005489', true],
  ])('%s -> %s', (value, expected) => {
    expect(luhnSe(value)).toBe(expected);
  });
});

describe('u:abn', () => {
  it.each([
    ['51824753556', true],
    ['51824753557', false],
    ['5182475355', false],
    ['5182475355a', false],
  ])('%s -> %s', (value, expected) => {
    expect(abn(value)).toBe(expected);
  });
});

describe('u:TinVerification', () => {
  it.each([
    ['090000045', true],
    ['090000044', false],
    ['0900000450', true],
    ['09000004', false],
    ['09000004x', false],
    ['x90000045', false],
  ])('%s -> %s', (value, expected) => {
    expect(tinGr(value)).toBe(expected);
  });
});

describe('u:checkCF', () => {
  it.each([
    ['RSSMRA85M01H501Z', true],
    ['rssmra85m01h501z', true],
    ['RSSMRA+5M01H501Z', true],
    ['RSSMRA85M01H50+Z', false],
    ['RSSMRA85M01H501', false],
    ['RSSMR185M01H501Z', false],
    ['RSSMRA8XM01H501Z', false],
    ['RSSMRA85101H501Z', false],
    ['RSSMRA85MX1H501Z', false],
    ['RSSMRA85M01H50XZ', false],
    ['RSSMRA85M01H5011', false],
    // `castable as xs:integer` collapses whitespace first, so ' 5' and ' 1' are integers ...
    ['RSSMRA 5M01H501Z', true],
    ['RSSMRA85M 1H501Z', true],
    // ... but a lone space collapses to nothing, which is not
    ['RSSMRA85M01H50 Z', false],
    // string-length() and substring() count code points: an astral character is one position
    ['RSSMRA85M01H\u{1F600}01Z', true],
    ['RSSMRA85M01H501\u{1F600}', false],
    ['01234567890', true],
    ['+1234567890', true],
    ['0123456789x', false],
    ['0123456789', false],
  ])('%s -> %s', (value, expected) => {
    expect(checkCF(value)).toBe(expected);
  });
});

describe('u:checkPIVAseIT', () => {
  it.each([
    ['IT01234567897', true],
    ['it01234567897', true],
    ['IT00000000000', true],
    ['IT01234567890', false],
    ['IT0123456789', false],
    ['IT0123456789x', false],
    ['IT+1234567897', false],
    ['It01234567890', true],
    ['FR12345678901', true],
    ['', true],
  ])('%s -> %s', (value, expected) => {
    expect(checkPIVAseIT(value)).toBe(expected);
  });
});

describe('u:checkCodiceIPA', () => {
  it.each([
    ['UFY8Y2', true],
    ['ufy8y2', true],
    ['UF8Y2', false],
    ['UF-8Y2', false],
    ['UFY8Y2A', false],
  ])('%s -> %s', (value, expected) => {
    expect(checkCodiceIPA(value)).toBe(expected);
  });
});

describe('Danish formats', () => {
  it('checks CVR, P and SE numbers on the raw text', () => {
    expect(dkCvr('DK12345678')).toBe(true);
    expect(dkCvr('12345678')).toBe(true);
    expect(dkCvr('DK1234567')).toBe(false);
    expect(dkCvr(' 12345678')).toBe(false);
    expect(dkCvr('SE12345678')).toBe(false);
    expect(dkPNumber('1234567890')).toBe(true);
    expect(dkPNumber('DK12345678')).toBe(false);
    expect(dkSeNumber('DK12345678')).toBe(true);
    expect(dkSeNumber('12345678')).toBe(false);
  });
});

describe('Dutch formats', () => {
  it('checks KVK, OIN and VAT identifiers', () => {
    expect(nlKvk('12345678')).toBe(true);
    expect(nlKvk('1234567')).toBe(false);
    expect(nlOin('00000001234567890000')).toBe(true);
    expect(nlOin('0000000123456789000')).toBe(false);
    expect(nlVat('NL123456789B01')).toBe(true);
    expect(nlVat('NL123456789B1')).toBe(false);
    expect(nlVat('nl123456789B01')).toBe(false);
  });
});

describe('u:mod89-LU_VAT', () => {
  it.each([
    ['LU15027442', true],
    ['LU00000000', true],
    ['LU00008900', true],
    ['LU00000101', true],
    ['LU15027443', false],
    ['LU1502744', false],
    ['lu15027442', false],
    ['BE15027442', false],
  ])('%s -> %s', (value, expected) => {
    expect(luVat(value)).toBe(expected);
  });
});

describe('u:check-lux-0240', () => {
  it.each([
    ['19902200013', true],
    ['19902200014', false],
    ['19999900006', true],
    ['20002200040', true],
    ['20002200041', false],
    ['20002400015', true],
    ['20002400016', true],
    ['20002400017', false],
    ['20002400040', true],
    ['20002400090', true],
    ['20002400091', true],
    ['20001900014', false],
    ['2000190001', false],
    ['2000190001a', false],
  ])('%s -> %s', (value, expected) => {
    expect(luMatricule(value)).toBe(expected);
  });
});
