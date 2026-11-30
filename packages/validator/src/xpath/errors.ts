/**
 * The errors of the XPath evaluator: a static error when an expression is not in the subset or
 * not valid XPath, and a dynamic error when evaluating it fails.
 *
 * The codes are the W3C error codes Saxon raises for the same expression, so a dynamic error can
 * be compared with the official stylesheet's run.
 */

/**
 * The code of a static error: `XPST0003` for a syntax error or a construct outside the subset,
 * `XPST0017` for an unknown function or a wrong number of arguments, `XPST0081` for an unbound
 * prefix, and `FODF1310` or `FORX0002` for a literal `format-number()` picture or `matches()`
 * pattern that is invalid or outside the subset (the code Saxon raises for it).
 *
 * @example
 * ```ts
 * const code: XPathStaticErrorCode = 'XPST0017';
 * ```
 */
export type XPathStaticErrorCode =
  | 'FODF1310'
  | 'FORG0006'
  | 'FORX0002'
  | 'XPST0003'
  | 'XPST0008'
  | 'XPST0017'
  | 'XPST0081'
  | 'XPTY0004';

/**
 * The code of a dynamic error.
 *
 * `FOAR0001` division by zero, `FOCA0002` a cast of NaN or infinity to an integer or decimal,
 * `FODF1310` an invalid `format-number()` picture, `FODT0001` a year an `xs:date` cannot hold,
 * `FORG0001` a value that cannot be cast,
 * `FORG0006` an argument of the wrong type (the effective boolean value of several atomic values,
 * the sum of strings), `FORX0002` an invalid regular expression or one outside the subset,
 * `XPST0008` an unbound variable, `XPTY0004` a type error, `XPTY0018` a path whose last step
 * mixes nodes and atomic values, `XPTY0019` a path step after atomic values, `XPTY0020` an axis
 * step from an atomic value, and `XXXX9999`, Saxon's code when a regular expression exceeds its
 * backtracking limit, for one that runs out of the engine's stack on a value.
 *
 * @example
 * ```ts
 * const code: XPathDynamicErrorCode = 'FORG0001';
 * ```
 */
export type XPathDynamicErrorCode =
  | 'FOAR0001'
  | 'FOCA0002'
  | 'FODF1310'
  | 'FODT0001'
  | 'FORG0001'
  | 'FORG0006'
  | 'FORX0002'
  | 'XPST0008'
  | 'XPTY0004'
  | 'XPTY0018'
  | 'XPTY0019'
  | 'XPTY0020'
  | 'XXXX9999';

/**
 * An expression the evaluator cannot compile: not valid XPath, or a construct outside the subset,
 * which the message names.
 *
 * @example
 * ```ts
 * try {
 *   compileXPath('for $x in a return $x', {});
 * } catch (error) {
 *   if (error instanceof XPathStaticError) console.error(error.code, error.message);
 * }
 * ```
 */
export class XPathStaticError extends Error {
  /** The W3C error code. */
  readonly code: XPathStaticErrorCode;

  /** Offset in the expression where the problem starts. */
  readonly offset: number;

  /**
   * Creates a static error.
   *
   * @param code - The W3C error code.
   * @param message - What is wrong, naming the construct.
   * @param offset - Offset in the expression where the problem starts.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(code: XPathStaticErrorCode, message: string, offset: number, options?: ErrorOptions) {
    super(message, options);
    this.name = 'XPathStaticError';
    this.code = code;
    this.offset = offset;
  }
}

/**
 * A dynamic error, raised while evaluating an expression and returned as a typed result by the
 * evaluator's entry points.
 *
 * @example
 * ```ts
 * throw new XPathDynamicError('FORG0001', "Cannot cast 'abc' to xs:double.");
 * ```
 */
export class XPathDynamicError extends Error {
  /** The W3C error code. */
  readonly code: XPathDynamicErrorCode;

  /**
   * Creates a dynamic error.
   *
   * @param code - The W3C error code.
   * @param message - What failed.
   * @param options - Standard error options, in particular `cause`.
   */
  constructor(code: XPathDynamicErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'XPathDynamicError';
    this.code = code;
  }
}
