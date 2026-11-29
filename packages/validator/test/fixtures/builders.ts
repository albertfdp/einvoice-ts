/**
 * Fixture builders and rule matchers for the per-family table tests.
 *
 * `baseInvoice()` and `baseCreditNote()` are the official Peppol base examples
 * (`rules/examples/base-example.xml` and `base-creditnote-correction.xml`), read from the pinned
 * artefacts and parsed with `@einvoice-ts/parser`, so a fixture is never hand-typed and can never
 * drift from the specification. `patch()` mutates a copy along a dotted path; `fail()` / `pass()`
 * describe what a rule should do with the result.
 */
import type { ModelPath, UncheckedCreditNote, UncheckedInvoice } from '@einvoice-ts/core';

import { pathToString } from '@einvoice-ts/core';
import { parseCreditNote, parseInvoice } from '@einvoice-ts/parser';

import type { ValidationResult } from '../../src/index.ts';

import { readSpecFile } from '../../../../scripts/lib/spec-files.ts';

const BASE_INVOICE = parseInvoice(
  readSpecFile('peppol-bis', 'rules/examples/base-example.xml'),
).document;

const BASE_CREDIT_NOTE = parseCreditNote(
  readSpecFile('peppol-bis', 'rules/examples/base-creditnote-correction.xml'),
).document;

/**
 * A fresh copy of the official base invoice example.
 *
 * @returns The invoice.
 */
export function baseInvoice(): UncheckedInvoice {
  return structuredClone(BASE_INVOICE);
}

/**
 * A fresh copy of the official base credit note example.
 *
 * @returns The credit note.
 */
export function baseCreditNote(): UncheckedCreditNote {
  return structuredClone(BASE_CREDIT_NOTE);
}

/**
 * Splits a dotted path (`invoiceLine[0].price.priceAmount.value`) into model path segments.
 *
 * @param path - The path, dotted or already split.
 * @returns The segments.
 */
function segmentsOf(path: ModelPath | string): (number | string)[] {
  if (typeof path !== 'string') {
    return [...path];
  }
  return path.split('.').flatMap((part) => {
    const match = /^([^[\]]+)((?:\[\d+\])*)$/.exec(part);
    if (match === null) {
      throw new Error(`Bad path segment \`${part}\` in \`${path}\`.`);
    }
    const indexes = [...match[2]!.matchAll(/\d+/g)].map((index) => Number(index[0]));
    return [match[1]!, ...indexes];
  });
}

/**
 * A deep copy of a document with one value replaced (or removed, with `undefined`).
 *
 * Intermediate aggregates and arrays are created as needed, so a patch can add an element the
 * base example does not have.
 *
 * @param document - The document; not mutated.
 * @param path - Where to write, as a dotted path or model path.
 * @param value - The new value; `undefined` deletes the property.
 * @returns The patched copy.
 */
export function patch<T extends object>(document: T, path: ModelPath | string, value: unknown): T {
  const copy = structuredClone(document);
  const segments = segmentsOf(path);
  const last = segments.pop();
  if (last === undefined) {
    throw new Error('An empty path cannot be patched.');
  }
  let target: Record<string, unknown> | unknown[] = copy as Record<string, unknown>;
  for (const [index, segment] of segments.entries()) {
    const holder = target;
    let next = holder[segment as string];
    if (next === undefined || typeof next !== 'object' || next === null) {
      next = typeof segments[index + 1] === 'number' || typeof last === 'number' ? [] : {};
      holder[segment as string] = next;
    }
    target = next as Record<string, unknown>;
  }
  const holder = target;
  if (value === undefined) {
    if (Array.isArray(target) && typeof last === 'number') {
      target.splice(last, 1);
    } else {
      Reflect.deleteProperty(holder, String(last));
    }
  } else {
    holder[last as string] = value;
  }
  return copy;
}

/** What a table test expects of one rule. */
export interface Expectation {
  /** Where the failure must be reported, as a rendered model path; unchecked when omitted. */
  readonly at?: string;
  /** The rule id. */
  readonly id: string;
  /** Whether the rule must fail or pass. */
  readonly kind: 'fail' | 'pass';
}

/**
 * Expects the rule to report at least one issue, optionally at a given path.
 *
 * @param id - The rule id.
 * @param options - Where the issue must point.
 * @param options.at - The rendered model path, e.g. `legalMonetaryTotal.payableAmount`.
 * @returns The expectation.
 */
export function fail(id: string, options: { readonly at?: string } = {}): Expectation {
  return { id, kind: 'fail', ...(options.at === undefined ? {} : { at: options.at }) };
}

/**
 * Expects the rule to report nothing.
 *
 * @param id - The rule id.
 * @returns The expectation.
 */
export function pass(id: string): Expectation {
  return { id, kind: 'pass' };
}

/**
 * Checks a validation result against an expectation.
 *
 * @param result - The result.
 * @param expectation - What one rule should have done.
 * @returns A description of the mismatch, or `undefined` when the expectation holds.
 */
export function check(result: ValidationResult, expectation: Expectation): string | undefined {
  const issues = result.issues.filter((issue) => issue.id === expectation.id);
  if (expectation.kind === 'pass') {
    return issues.length === 0
      ? undefined
      : `${expectation.id} should pass but was reported at ${issues
          .map((issue) => pathToString(issue.path))
          .join(', ')}`;
  }
  if (issues.length === 0) {
    return `${expectation.id} should fail but was not reported`;
  }
  if (
    expectation.at !== undefined &&
    !issues.some((issue) => issue.pathString === expectation.at)
  ) {
    return `${expectation.id} should fail at ${expectation.at} but was reported at ${issues
      .map((issue) => issue.pathString)
      .join(', ')}`;
  }
  return undefined;
}

/**
 * Every mismatch between a result and a list of expectations; empty when all hold.
 *
 * @param result - The result.
 * @param expectations - What the rules should have done.
 * @returns The mismatches.
 */
export function mismatches(
  result: ValidationResult,
  expectations: readonly Expectation[],
): string[] {
  return expectations.flatMap((expectation) => {
    const mismatch = check(result, expectation);
    return mismatch === undefined ? [] : [mismatch];
  });
}
