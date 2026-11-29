/**
 * Domain errors thrown by this library.
 *
 * These describe a problem with the document or the configuration the caller supplied: malformed
 * XML, the wrong document kind, an invalid decimal literal, a broken ruleset definition. Rule
 * violations are never thrown - they are reported as issues. Misusing an API (an out-of-range
 * precision, dividing by zero) raises the standard `RangeError` or `TypeError` instead.
 *
 * The builders count as such an API: an `InvoiceInput` or `CreditNoteInput` is code the caller
 * wrote, so input `createInvoice()` or `createCreditNote()` cannot compute from (a price base
 * quantity of zero, an allowance or charge with no amount to compute) is a `RangeError` or
 * `TypeError`, not an `EInvoiceError`.
 */

import type { Issue, RulesetInfo } from './issue';

/**
 * Base class of every domain error this library throws.
 *
 * `code` is a stable, machine-readable identifier that survives minification and message
 * rewording, so callers can branch on it instead of on the message. Programming mistakes are
 * deliberately *not* part of this hierarchy: calling an operation with an out-of-range precision
 * or dividing by zero raises the standard `RangeError`, and passing a value of the wrong type
 * raises the standard `TypeError`. Catching `EInvoiceError` therefore catches bad input, never a
 * bug in the calling code.
 *
 * @example
 * ```ts
 * import { EInvoiceError } from '@einvoice-ts/core';
 *
 * try {
 *   parseInvoice(xml);
 * } catch (error) {
 *   // A domain error means the document is at fault and carries a code to branch on.
 *   if (error instanceof EInvoiceError) console.error(error.code, error.message);
 *   // Anything else (RangeError, TypeError) means the call itself was wrong: let it through.
 *   else throw error;
 * }
 * ```
 */
export class EInvoiceError extends Error {
  /** Stable, machine-readable identifier of the failure. */
  readonly code: string;

  /**
   * Creates an error with a machine-readable code.
   *
   * @param code - Stable identifier of the failure, for example `EINV-XML-SYNTAX`.
   * @param message - Human-readable description.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'EInvoiceError';
    this.code = code;
  }
}

/**
 * The document is not well-formed XML.
 *
 * Wraps the underlying parser failure (available as `cause`) and points at the offending
 * position in the source text.
 *
 * @example
 * ```ts
 * import { XmlSyntaxError } from '@einvoice-ts/core';
 *
 * throw new XmlSyntaxError('Missing end tag.', { column: 12, excerpt: '<cbc:ID>INV-1', line: 3 });
 * ```
 */
export class XmlSyntaxError extends EInvoiceError {
  declare readonly code: 'EINV-XML-SYNTAX';

  /** 1-based column of the syntax error. */
  readonly column: number;

  /** Source text around the syntax error, for error messages. */
  readonly excerpt: string;

  /** 1-based line of the syntax error. */
  readonly line: number;

  /**
   * Creates an XML syntax error.
   *
   * @param message - Description of the syntax problem, kept verbatim.
   * @param position - Where the document broke, and the source text around it.
   * @param position.column - 1-based column of the syntax error.
   * @param position.excerpt - Source text around the syntax error.
   * @param position.line - 1-based line of the syntax error.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(
    message: string,
    position: { column: number; excerpt: string; line: number },
    options?: ErrorOptions,
  ) {
    super('EINV-XML-SYNTAX', message, options);
    this.name = 'XmlSyntaxError';
    this.column = position.column;
    this.excerpt = position.excerpt;
    this.line = position.line;
  }
}

/**
 * The XML is well-formed but its root element is neither a UBL Invoice nor a UBL CreditNote.
 *
 * @example
 * ```ts
 * import { NS, UnsupportedDocumentError } from '@einvoice-ts/core';
 *
 * throw new UnsupportedDocumentError({ namespace: NS.cac, rootName: 'Order' });
 * ```
 */
export class UnsupportedDocumentError extends EInvoiceError {
  declare readonly code: 'EINV-UNSUPPORTED-DOCUMENT';

  /** Namespace URI of the root element; the empty string when it has none. */
  readonly namespace: string;

  /** Local name of the root element. */
  readonly rootName: string;

  /**
   * Creates an unsupported document error.
   *
   * @param root - The root element that was found.
   * @param root.namespace - Namespace URI of the root element.
   * @param root.rootName - Local name of the root element.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(root: { namespace: string; rootName: string }, options?: ErrorOptions) {
    super(
      'EINV-UNSUPPORTED-DOCUMENT',
      `Unsupported document root {${root.namespace}}${root.rootName}: expected a UBL Invoice or CreditNote.`,
      options,
    );
    this.name = 'UnsupportedDocumentError';
    this.namespace = root.namespace;
    this.rootName = root.rootName;
  }
}

/**
 * A UBL document of the wrong kind was passed to a kind-specific entry point.
 *
 * Thrown for example by `parseInvoice()` when the root element is a CreditNote, and by
 * `validate()` when a document's `kind` is neither. Kinds are spelled as the `kind` discriminant
 * spells them, `Invoice` and `CreditNote`.
 *
 * @example
 * ```ts
 * import { DocumentKindError } from '@einvoice-ts/core';
 *
 * throw new DocumentKindError({ actual: 'CreditNote', expected: 'Invoice' });
 * ```
 */
export class DocumentKindError extends EInvoiceError {
  /**
   * The document kind that was found, for example `CreditNote`, or the phrase no `kind` when the
   * document has none.
   */
  readonly actual: string;

  declare readonly code: 'EINV-DOCUMENT-KIND';

  /** The document kind the caller asked for, for example `Invoice`. */
  readonly expected: string;

  /**
   * Creates a document kind error.
   *
   * @param kinds - The document kinds involved in the mismatch.
   * @param kinds.actual - The document kind that was found.
   * @param kinds.expected - The document kind the caller asked for.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(kinds: { actual: string; expected: string }, options?: ErrorOptions) {
    super(
      'EINV-DOCUMENT-KIND',
      `Document kind mismatch: expected ${kinds.expected}, found ${kinds.actual}.`,
      options,
    );
    this.name = 'DocumentKindError';
    this.actual = kinds.actual;
    this.expected = kinds.expected;
  }
}

/**
 * A value could not be read as a decimal number.
 *
 * Thrown by `Decimal.from()`; parsing document content uses `Decimal.parse()`, which reports a
 * lexically invalid value as an issue instead of throwing.
 *
 * @example
 * ```ts
 * import { Decimal, InvalidDecimalError } from '@einvoice-ts/core';
 *
 * try {
 *   Decimal.from('1e3');
 * } catch (error) {
 *   if (error instanceof InvalidDecimalError) console.error(error.input); // '1e3'
 * }
 * ```
 */
export class InvalidDecimalError extends EInvoiceError {
  declare readonly code: 'EINV-INVALID-DECIMAL';

  /** The rejected value, as it was supplied. */
  readonly input: string;

  /**
   * Creates an invalid decimal error.
   *
   * @param input - The value that is not a lexical XSD decimal.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(input: string, options?: ErrorOptions) {
    super(
      'EINV-INVALID-DECIMAL',
      `Invalid decimal: ${JSON.stringify(input)} is not a lexical XSD decimal.`,
      options,
    );
    this.name = 'InvalidDecimalError';
    this.input = input;
  }
}

/**
 * A ruleset definition or composition is broken: duplicate or unknown rule ids, a `disable` or
 * `override` that names nothing earlier in the list, a required ruleset that is missing or
 * listed later, a ruleset listed twice, an empty composition, or a rule id defined again after
 * an earlier ruleset disabled it.
 *
 * @example
 * ```ts
 * import { RulesetError } from '@einvoice-ts/core';
 *
 * throw new RulesetError('Unknown rule id BR-99 in disable.', 'acme-cius');
 * ```
 */
export class RulesetError extends EInvoiceError {
  declare readonly code: 'EINV-RULESET';

  /** Id of the ruleset that is broken; `''` when the composition is empty. */
  readonly rulesetId: string;

  /**
   * Creates a ruleset error.
   *
   * @param message - What is wrong with the ruleset.
   * @param rulesetId - Id of the offending ruleset.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(message: string, rulesetId: string, options?: ErrorOptions) {
    super('EINV-RULESET', message, options);
    this.name = 'RulesetError';
    this.rulesetId = rulesetId;
  }
}

/**
 * A document did not pass validation.
 *
 * Thrown only by `assertValid()`; `validate()` returns the issues instead.
 *
 * @example
 * ```ts
 * import { ValidationError } from '@einvoice-ts/core';
 *
 * try {
 *   assertValid(invoice);
 * } catch (error) {
 *   if (error instanceof ValidationError) console.error(error.issues.length);
 * }
 * ```
 */
export class ValidationError extends EInvoiceError {
  declare readonly code: 'EINV-VALIDATION';

  /** Every issue found, warnings included. A copy, so the caller cannot change it afterwards. */
  readonly issues: readonly Issue[];

  /** The ruleset the document was validated against. */
  readonly ruleset: RulesetInfo;

  /**
   * Creates a validation error summarising the fatal issues.
   *
   * @param issues - Every issue found, warnings included. Copied, not kept by reference.
   * @param ruleset - The ruleset the document was validated against.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(issues: readonly Issue[], ruleset: RulesetInfo, options?: ErrorOptions) {
    const fatalIds = issues.filter((issue) => issue.severity === 'fatal').map((issue) => issue.id);
    const summary =
      fatalIds.length === 0
        ? 'no fatal issues'
        : `${String(fatalIds.length)} fatal issue(s): ${fatalIds.join(', ')}`;
    super(
      'EINV-VALIDATION',
      `Validation against ${ruleset.id}@${ruleset.version} failed with ${summary}.`,
      options,
    );
    this.name = 'ValidationError';
    this.issues = [...issues];
    this.ruleset = ruleset;
  }
}
