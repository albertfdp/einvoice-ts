import { Decimal } from '@einvoice-ts/core';

import type { Returns, XPathFunction } from './functions';
import type { ArithmeticOperator, ComparisonOperator } from './operators';
/**
 * Compiling XPath text into the expression tree the evaluator runs.
 *
 * The grammar is XPath 2.0's, restricted to the subset: XPath 1.0's expressions (paths with every
 * axis but `namespace`, predicates, `or`, `and`, general comparisons, `+`, `-`, `*`, `div`, `mod`,
 * unary minus, `|`), plus sequence expressions (`('B', 'M')`, `()`), any primary expression as a
 * path step (`cac:TaxSubtotal/xs:decimal(cbc:TaxAmount)`, `/*\/(cac:InvoiceLine | cac:CreditNoteLine)`),
 * a predicate on a literal, comments, and what the CEN Schematron adds: the quantified expressions
 * (`some` and `every`) and the value comparisons (`eq`, `ne`, `lt`, `le`, `gt`, `ge`). Names are
 * resolved here, against the namespaces and variables the caller declares: an element name, a
 * function name and its number of arguments, a variable reference.
 *
 * Saxon also rejects some expressions at compile time that would fail when evaluated, and the
 * compiler does too where an operand could otherwise decide around the error: an undeclared
 * variable (`XPST0008`), an arithmetic operand that is a string, a boolean or several items by
 * its form (`XPTY0004`), and an `and` or `or` operand or a predicate that is a sequence of several
 * literals (`FORG0006`).
 *
 * Everything else is a static error that names what it found: `for`, `if`, `let`,
 * `instance of`, `cast`, `castable`, `treat`, `to`, `idiv`, the node comparisons, `intersect`,
 * `except`, `union`, `||`, `!`, `=>`, the namespace axis, XPath 2.0 kind tests and every function
 * outside the library.
 */
import type { AtomicValue } from './values';

import { type Axis, type NodeTest } from './axes';
import { XPathDynamicError, XPathStaticError } from './errors';
import { parsePicture } from './format-number';
import { FN_NAMESPACE, FUNCTIONS, XML_NAMESPACE } from './functions';
import { xpathRegex } from './regex';

/**
 * A compiled expression.
 *
 * @example
 * ```ts
 * const expr: Expr = compileXPath('count(cbc:Note) = 0', { cbc: NS.cbc });
 * ```
 */
export type Expr =
  | {
      /** The range variables, each bound to every item of its sequence in turn. */
      readonly bindings: readonly { readonly name: string; readonly sequence: Expr }[];
      readonly kind: 'quantified';
      readonly quantifier: 'every' | 'some';
      readonly satisfies: Expr;
    }
  | {
      readonly args: readonly Expr[];
      readonly fn: XPathFunction;
      readonly kind: 'call';
    }
  | { readonly base: Expr; readonly kind: 'filter'; readonly predicates: readonly Expr[] }
  | { readonly items: readonly Expr[]; readonly kind: 'sequence' }
  | { readonly kind: 'and' | 'or' | 'union'; readonly left: Expr; readonly right: Expr }
  | {
      readonly kind: 'arithmetic';
      readonly left: Expr;
      readonly operator: ArithmeticOperator;
      readonly right: Expr;
    }
  | {
      readonly kind: 'comparison';
      readonly left: Expr;
      readonly operator: ComparisonOperator;
      readonly right: Expr;
    }
  | { readonly kind: 'context' }
  | { readonly kind: 'literal'; readonly value: AtomicValue }
  | { readonly kind: 'negate'; readonly minus: boolean; readonly operand: Expr }
  | {
      readonly kind: 'path';
      /** Where the path starts: the root of the context node, the context item, or a value. */
      readonly start: 'context' | 'root' | Expr;
      readonly steps: readonly Step[];
    }
  | {
      readonly kind: 'value-comparison';
      readonly left: Expr;
      /** The general comparison of the same meaning: `=` for `eq`, `<` for `lt`. */
      readonly operator: ComparisonOperator;
      readonly right: Expr;
    }
  | {
      readonly kind: 'variable';
      readonly name: string;
      /** Whether it is the range variable of a `some` or `every`, which holds one item. */
      readonly range?: true;
    };

/**
 * A step of a path: an axis step, or any other expression evaluated for each node.
 *
 * @example
 * ```ts
 * const step: Step = { axis: 'child', kind: 'axis', predicates: [], test: { kind: 'node' } };
 * ```
 */
export type Step =
  | {
      readonly axis: Axis;
      readonly kind: 'axis';
      readonly predicates: readonly Expr[];
      readonly test: NodeTest;
    }
  | { readonly expression: Expr; readonly kind: 'expression' };

/**
 * The namespaces an expression's prefixes resolve against: prefix to URI. The `xml` prefix is
 * always bound.
 *
 * @example
 * ```ts
 * const namespaces: Namespaces = { cbc: NS.cbc, xs: 'http://www.w3.org/2001/XMLSchema' };
 * ```
 */
export type Namespaces = Readonly<Record<string, string>>;

/** A token of an expression. */
interface Token {
  /** Where it starts in the expression. */
  readonly offset: number;
  /** What kind of token. */
  readonly type: 'end' | 'name' | 'number' | 'string' | 'symbol';
  /** Its text, a string literal's value without the quotes. */
  readonly value: string;
}

/** The axes of the subset; `namespace` is the one XPath axis outside it. */
const AXES: ReadonlySet<string> = new Set<Axis>([
  'ancestor',
  'ancestor-or-self',
  'attribute',
  'child',
  'descendant',
  'descendant-or-self',
  'following',
  'following-sibling',
  'parent',
  'preceding',
  'preceding-sibling',
  'self',
]);

/** The kind tests of the subset. */
const KIND_TESTS: ReadonlySet<string> = new Set([
  'comment',
  'node',
  'processing-instruction',
  'text',
]);

/** Names that are kind tests or keywords before `(`, never function calls. */
const RESERVED_CALLS: ReadonlySet<string> = new Set([
  'attribute',
  'document-node',
  'element',
  'empty-sequence',
  'function',
  'if',
  'item',
  'map',
  'namespace-node',
  'schema-attribute',
  'schema-element',
  'switch',
  'typeswitch',
]);

/** Keywords after an operand that the subset does not have. */
const UNSUPPORTED_OPERATORS: ReadonlySet<string> = new Set([
  'cast',
  'castable',
  'except',
  'idiv',
  'instance',
  'intersect',
  'is',
  'otherwise',
  'to',
  'treat',
  'union',
]);

/** Symbols the subset does not have. */
const UNSUPPORTED_SYMBOLS: ReadonlySet<string> = new Set([
  '!',
  '#',
  ':=',
  '<<',
  '=>',
  '>>',
  '?',
  '{',
  '||',
  '}',
]);

/** The general comparison operators. */
const COMPARISONS: ReadonlySet<string> = new Set(['!=', '<', '<=', '=', '>', '>=']);

/** The value comparison operators, each with the general comparison of the same meaning. */
const VALUE_COMPARISONS: ReadonlyMap<string, ComparisonOperator> = new Map([
  ['eq', '='],
  ['ge', '>='],
  ['gt', '>'],
  ['le', '<='],
  ['lt', '<'],
  ['ne', '!='],
]);

/** Symbols of two characters, tried before one-character symbols. */
const TWO_CHAR_SYMBOLS: ReadonlySet<string> = new Set([
  '!=',
  '..',
  '//',
  '::',
  ':=',
  '<<',
  '<=',
  '=>',
  '>=',
  '>>',
  '||',
]);

/** Symbols of one character. */
const ONE_CHAR_SYMBOLS = '!#$()*+,-./:;<=>?@[]{|}';

/** A name: an NCName, optionally prefixed. */
const NCNAME = /^[\p{L}_][\p{L}\p{N}\p{Mn}\p{Mc}_.\u00B7\u203F\u2040-]*/u;

/** A numeric literal. */
const NUMBER = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/u;

/** A character that starts a name, which may not follow a numeric literal (`5div 2`). */
const NAME_START = /^[\p{L}_]$/u;

/** What the compiler knows of a function's value, by what the function returns. */
const RETURNED: Readonly<Record<Returns, StaticType>> = {
  boolean: { fewest: 1, type: 'xs:boolean' },
  item: { fewest: 1 },
  number: { fewest: 1 },
  optional: { fewest: 0 },
  string: { fewest: 1, type: 'xs:string' },
  uri: { fewest: 1, type: 'xs:anyURI' },
};

/**
 * What the compiler knows of a value before it is computed: the fewest items it has, and the
 * type of its items when that is one no arithmetic operator takes.
 */
interface StaticType {
  /** The fewest items the value can have. */
  readonly fewest: number;
  /** The type of every item, when it is a string, a boolean or an `xs:anyURI`. */
  readonly type?: 'xs:anyURI' | 'xs:boolean' | 'xs:string';
}

/**
 * Compiles an expression.
 *
 * @param source - The expression.
 * @param namespaces - The prefixes it may use.
 * @param variables - The variables in scope, by name as written (without `$`); none by default.
 * @returns The expression tree.
 * @throws {XPathStaticError} `XPST0003` for a syntax error or a construct outside the subset,
 *   `XPST0017` for an unknown function or a wrong number of arguments, `XPST0081` for an unbound
 *   prefix, `XPST0008` for a variable not in scope, and the type errors Saxon reports when it
 *   compiles (`XPTY0004`, `FORG0006`).
 * @example
 * ```ts
 * const expr = compileXPath('cbc:ID = current()/cbc:ID', { cbc: NS.cbc });
 * ```
 */
export function compileXPath(
  source: string,
  namespaces: Namespaces,
  variables: readonly string[] = [],
): Expr {
  return new Parser(source, namespaces, new Set(variables)).parse();
}

/** A recursive descent parser over the tokens of one expression. */
class Parser {
  /** The prefixes the expression may use. */
  readonly #namespaces: Namespaces;

  /** Index of the current token. */
  #position = 0;

  /** The range variables of the quantified expressions being parsed, innermost last. */
  readonly #ranges: string[] = [];

  /** The expression. */
  readonly #source: string;

  /** The tokens of the expression, ending with an `end` token. */
  readonly #tokens: readonly Token[];

  /** The variables the caller declares. */
  readonly #variables: ReadonlySet<string>;

  /**
   * Tokenizes an expression.
   *
   * @param source - The expression.
   * @param namespaces - The prefixes it may use.
   * @param variables - The variables in scope.
   */
  constructor(source: string, namespaces: Namespaces, variables: ReadonlySet<string>) {
    this.#source = source;
    this.#namespaces = namespaces;
    this.#variables = variables;
    this.#tokens = tokenize(source);
  }

  /**
   * Parses the whole expression.
   *
   * @returns The expression tree.
   */
  parse(): Expr {
    const expr = this.#expr();
    const token = this.#peek();
    if (token.type !== 'end') {
      throw this.#unexpected(token);
    }
    return expr;
  }

  /**
   * Consumes a symbol if it is the current token.
   *
   * @param symbol - The symbol.
   * @returns Whether it was consumed.
   */
  #accept(symbol: string): boolean {
    if (!this.#isSymbol(symbol)) {
      return false;
    }
    this.#position += 1;
    return true;
  }

  /**
   * Consumes a keyword (a name in operator position) if it is the current token.
   *
   * @param keyword - The keyword.
   * @returns Whether it was consumed.
   */
  #acceptKeyword(keyword: string): boolean {
    const token = this.#peek();
    if (token.type !== 'name' || token.value !== keyword) {
      return false;
    }
    this.#position += 1;
    return true;
  }

  /**
   * AdditiveExpr ::= MultiplicativeExpr (("+" | "-") MultiplicativeExpr)*
   *
   * @returns The expression.
   */
  #additive(): Expr {
    let left = this.#multiplicative();
    for (;;) {
      const token = this.#peek();
      if (token.type !== 'symbol' || (token.value !== '+' && token.value !== '-')) {
        return left;
      }
      this.#position += 1;
      left = this.#arithmetic(left, token.value, this.#multiplicative(), token);
    }
  }

  /**
   * AndExpr ::= ComparisonExpr ("and" ComparisonExpr)*
   *
   * @returns The expression.
   */
  #and(): Expr {
    let left = this.#comparison();
    for (let token = this.#peek(); this.#acceptKeyword('and'); token = this.#peek()) {
      left = {
        kind: 'and',
        left: this.#condition(left, token),
        right: this.#condition(this.#comparison(), token),
      };
    }
    return left;
  }

  /**
   * An arithmetic expression, its operands checked as Saxon checks them when it compiles.
   *
   * @param left - The left operand.
   * @param operator - The operator.
   * @param right - The right operand.
   * @param token - The operator's token, for the error offset.
   * @returns The expression.
   */
  #arithmetic(left: Expr, operator: ArithmeticOperator, right: Expr, token: Token): Expr {
    return {
      kind: 'arithmetic',
      left: this.#operand(left, token),
      operator,
      right: this.#operand(right, token),
    };
  }

  /**
   * An axis step's predicates, after its axis and node test.
   *
   * @param axis - The axis.
   * @param test - The node test.
   * @returns The step.
   */
  #axisStep(axis: Axis, test: NodeTest): Step {
    return { axis, kind: 'axis', predicates: this.#predicates(), test };
  }

  /**
   * FunctionCall ::= QName "(" (ExprSingle ("," ExprSingle)*)? ")", resolved against the library.
   *
   * @param token - The function name.
   * @returns The call.
   */
  #call(token: Token): Expr {
    const [prefix, local] = splitName(token.value);
    if (prefix === undefined && RESERVED_CALLS.has(local)) {
      throw this.#unsupported(
        token,
        ['if', 'switch', 'typeswitch'].includes(local)
          ? `the ${local} expression`
          : `the ${local}() test`,
      );
    }
    this.#expect('(');
    const args: Expr[] = [];
    if (!this.#accept(')')) {
      do {
        args.push(this.#exprSingle());
      } while (this.#accept(','));
      this.#expect(')');
    }
    const namespace = prefix === undefined ? FN_NAMESPACE : this.#resolve(prefix, token);
    const fn = FUNCTIONS.get(`Q{${namespace}}${local}`);
    if (fn === undefined) {
      throw new XPathStaticError(
        'XPST0017',
        `The function ${token.value}() is outside the XPath subset this evaluator implements.`,
        token.offset,
      );
    }
    const [min, max] = fn.arity;
    if (args.length < min || args.length > max) {
      throw new XPathStaticError(
        'XPST0017',
        `The function ${token.value}() takes ${min === max ? String(min) : `${String(min)} to ${max === Infinity ? 'any number of' : String(max)}`} arguments, not ${String(args.length)}.`,
        token.offset,
      );
    }
    this.#checkLiteralArguments(fn, args, token);
    return { args, fn, kind: 'call' };
  }

  /**
   * Checks a literal `format-number()` picture and a literal `matches()` pattern now, so that
   * one outside the subset fails the compilation rather than every evaluation.
   *
   * @param fn - The function.
   * @param args - Its arguments.
   * @param token - The function name, for the error offset.
   */
  #checkLiteralArguments(fn: XPathFunction, args: readonly Expr[], token: Token): void {
    const literal = args[1];
    if (literal?.kind !== 'literal' || literal.value.type !== 'xs:string') {
      return;
    }
    try {
      if (fn.name === 'format-number') {
        parsePicture(literal.value.value);
      } else if (fn.name === 'matches') {
        xpathRegex(literal.value.value);
      }
    } catch (error) {
      // Both raise nothing but an XPathDynamicError coded FODF1310 or FORX0002.
      const { code, message } = error as XPathDynamicError & { code: 'FODF1310' | 'FORX0002' };
      throw new XPathStaticError(code, message, token.offset, { cause: error });
    }
  }

  /**
   * ComparisonExpr ::= AdditiveExpr ((GeneralComp | ValueComp) AdditiveExpr)?, which does not
   * chain.
   *
   * @returns The expression.
   */
  #comparison(): Expr {
    const left = this.#additive();
    const token = this.#peek();
    const value = token.type === 'name' ? VALUE_COMPARISONS.get(token.value) : undefined;
    if (value === undefined && !isGeneralComparison(token)) {
      return left;
    }
    this.#position += 1;
    const right = this.#additive();
    const after = this.#peek();
    if (
      isGeneralComparison(after) ||
      (after.type === 'name' && VALUE_COMPARISONS.has(after.value))
    ) {
      throw this.#syntax(after, 'a comparison cannot be the operand of another comparison');
    }
    return value === undefined
      ? { kind: 'comparison', left, operator: token.value as ComparisonOperator, right }
      : { kind: 'value-comparison', left, operator: value, right };
  }

  /**
   * An expression whose effective boolean value is taken (an `and` or `or` operand, a
   * predicate), checked as Saxon checks it when it compiles: a sequence of several literals has
   * none.
   *
   * @param expr - The expression.
   * @param token - The operator or bracket, for the error offset.
   * @returns The expression.
   * @throws {XPathStaticError} `FORG0006` for a sequence of several literals.
   */
  #condition(expr: Expr, token: Token): Expr {
    if (expr.kind === 'sequence' && expr.items.length > 1 && expr.items.every(isConstant)) {
      throw new XPathStaticError(
        'FORG0006',
        `A sequence of ${String(expr.items.length)} literals has no effective boolean value.`,
        token.offset,
      );
    }
    return expr;
  }

  /**
   * Consumes a symbol that must come next.
   *
   * @param symbol - The symbol.
   */
  #expect(symbol: string): void {
    if (!this.#accept(symbol)) {
      throw this.#syntax(this.#peek(), `expected ${symbol}`);
    }
  }

  /**
   * Consumes a keyword that must come next.
   *
   * @param keyword - The keyword.
   */
  #expectKeyword(keyword: string): void {
    if (!this.#acceptKeyword(keyword)) {
      throw this.#syntax(this.#peek(), `expected ${keyword}`);
    }
  }

  /**
   * Expr ::= ExprSingle ("," ExprSingle)*
   *
   * @returns The expression.
   */
  #expr(): Expr {
    const first = this.#exprSingle();
    if (!this.#isSymbol(',')) {
      return first;
    }
    const items = [first];
    while (this.#accept(',')) {
      items.push(this.#exprSingle());
    }
    return { items, kind: 'sequence' };
  }

  /**
   * ExprSingle ::= QuantifiedExpr | OrExpr, rejecting the XPath 2.0 expressions outside the
   * subset.
   *
   * @returns The expression.
   */
  #exprSingle(): Expr {
    const token = this.#peek();
    if (token.type === 'name' && this.#peek(1).value === '$') {
      if (token.value === 'every' || token.value === 'some') {
        this.#position += 1;
        return this.#quantified(token.value);
      }
      if (token.value === 'for' || token.value === 'let') {
        throw this.#unsupported(token, `the ${token.value} expression`);
      }
    }
    return this.#or();
  }

  /**
   * Whether the current token is a symbol.
   *
   * @param symbol - The symbol.
   * @returns Whether it is.
   */
  #isSymbol(symbol: string): boolean {
    const token = this.#peek();
    return token.type === 'symbol' && token.value === symbol;
  }

  /**
   * A kind test, after its name: `node()`, `text()`, `comment()`,
   * `processing-instruction(target?)`.
   *
   * @param token - The name.
   * @returns The node test.
   */
  #kindTest(token: Token): NodeTest {
    if (!KIND_TESTS.has(token.value)) {
      throw this.#unsupported(token, `the ${token.value}() test`);
    }
    this.#expect('(');
    let target: string | undefined;
    const argument = this.#peek();
    if (
      token.value === 'processing-instruction' &&
      (argument.type === 'name' || argument.type === 'string')
    ) {
      target = argument.value;
      this.#position += 1;
    }
    this.#expect(')');
    return token.value === 'processing-instruction'
      ? { kind: 'processing-instruction', target }
      : { kind: token.value as 'comment' | 'node' | 'text' };
  }

  /**
   * The steps after the first: each `/` or `//` and the step after it.
   *
   * @returns The steps.
   */
  #moreSteps(): Step[] {
    const steps: Step[] = [];
    for (;;) {
      if (this.#accept('//')) {
        steps.push(DESCENDANT_OR_SELF);
      } else if (!this.#accept('/')) {
        return steps;
      }
      steps.push(this.#step());
    }
  }

  /**
   * MultiplicativeExpr ::= UnionExpr (("*" | "div" | "mod") UnionExpr)*
   *
   * @returns The expression.
   */
  #multiplicative(): Expr {
    let left = this.#union();
    for (;;) {
      const token = this.#peek();
      let operator: ArithmeticOperator;
      if (token.type === 'symbol' && token.value === '*') {
        operator = '*';
      } else if (token.type === 'name' && (token.value === 'div' || token.value === 'mod')) {
        operator = token.value;
      } else {
        return left;
      }
      this.#position += 1;
      left = this.#arithmetic(left, operator, this.#union(), token);
    }
  }

  /**
   * NodeTest ::= KindTest | NameTest
   *
   * @returns The node test, with its names resolved.
   */
  #nodeTest(): NodeTest {
    const token = this.#peek();
    if (token.type === 'symbol' && token.value === '*') {
      this.#position += 1;
      return { kind: 'name', local: undefined, namespace: undefined };
    }
    if (token.type !== 'name') {
      throw this.#unexpected(token);
    }
    this.#position += 1;
    if (this.#isSymbol('(')) {
      return this.#kindTest(token);
    }
    const [prefix, local] = splitName(token.value);
    if (prefix === '*') {
      return { kind: 'name', local, namespace: undefined };
    }
    return {
      kind: 'name',
      local: local === '*' ? undefined : local,
      namespace: prefix === undefined ? '' : this.#resolve(prefix, token),
    };
  }

  /**
   * OrExpr ::= AndExpr ("or" AndExpr)*
   *
   * @returns The expression.
   */
  /**
   * An operand of an arithmetic operator or a sign, checked as Saxon checks it when it compiles:
   * one that is a string, a boolean, an `xs:anyURI` or several items by its form cannot be one.
   *
   * @param operand - The operand.
   * @param token - The operator, for the error message and offset.
   * @returns The operand.
   * @throws {XPathStaticError} `XPTY0004` when it cannot be an operand.
   */
  #operand(operand: Expr, token: Token): Expr {
    const { fewest, type } = staticType(operand);
    if (fewest > 1 || type !== undefined) {
      throw new XPathStaticError(
        'XPTY0004',
        `The ${token.value} operator takes at most one number, not ${type ?? `a sequence of ${String(fewest)} or more`}.`,
        token.offset,
      );
    }
    return operand;
  }

  /**
   * OrExpr ::= AndExpr ("or" AndExpr)*
   *
   * @returns The expression.
   */
  #or(): Expr {
    let left = this.#and();
    for (let token = this.#peek(); this.#acceptKeyword('or'); token = this.#peek()) {
      left = {
        kind: 'or',
        left: this.#condition(left, token),
        right: this.#condition(this.#and(), token),
      };
    }
    return left;
  }

  /**
   * PathExpr ::= "/" RelativePathExpr? | "//" RelativePathExpr | RelativePathExpr
   *
   * @returns The expression.
   */
  #path(): Expr {
    if (this.#accept('/')) {
      return {
        kind: 'path',
        start: 'root',
        steps: this.#startsStep() ? this.#relativeSteps() : [],
      };
    }
    if (this.#accept('//')) {
      return { kind: 'path', start: 'root', steps: [DESCENDANT_OR_SELF, ...this.#relativeSteps()] };
    }
    const first = this.#step();
    const rest = this.#isSymbol('/') || this.#isSymbol('//') ? this.#moreSteps() : [];
    if (first.kind === 'axis') {
      return { kind: 'path', start: 'context', steps: [first, ...rest] };
    }
    return rest.length === 0
      ? first.expression
      : { kind: 'path', start: first.expression, steps: rest };
  }

  /**
   * The token at an offset from the current one.
   *
   * @param ahead - How far ahead.
   * @returns The token; an `end` token at and past the end.
   */
  #peek(ahead = 0): Token {
    return this.#tokens[this.#position + ahead] ?? END;
  }

  /**
   * Predicate ::= "[" Expr "]", zero or more.
   *
   * @returns The predicates.
   */
  #predicates(): Expr[] {
    const predicates: Expr[] = [];
    for (let token = this.#peek(); this.#accept('['); token = this.#peek()) {
      predicates.push(this.#condition(this.#expr(), token));
      this.#expect(']');
    }
    return predicates;
  }

  /**
   * PrimaryExpr ::= Literal | VarRef | ParenthesizedExpr | ContextItemExpr | FunctionCall
   *
   * @returns The expression.
   */
  #primary(): Expr {
    const token = this.#peek();
    this.#position += 1;
    if (token.type === 'string') {
      return { kind: 'literal', value: { type: 'xs:string', value: token.value } };
    }
    if (token.type === 'number') {
      return { kind: 'literal', value: numberLiteral(token.value) };
    }
    if (token.type === 'name') {
      return this.#call(token);
    }
    switch (token.value) {
      case '$': {
        const name = this.#peek();
        if (name.type !== 'name') {
          throw this.#unexpected(name);
        }
        this.#position += 1;
        if (!this.#variables.has(name.value) && !this.#ranges.includes(name.value)) {
          throw new XPathStaticError(
            'XPST0008',
            `The variable $${name.value} is not declared.`,
            token.offset,
          );
        }
        return this.#ranges.includes(name.value)
          ? { kind: 'variable', name: name.value, range: true }
          : { kind: 'variable', name: name.value };
      }
      case '(': {
        if (this.#accept(')')) {
          return { items: [], kind: 'sequence' };
        }
        const expr = this.#expr();
        this.#expect(')');
        return expr;
      }
      case '.': {
        return { kind: 'context' };
      }
      default: {
        this.#position -= 1;
        throw token.type === 'symbol' && UNSUPPORTED_SYMBOLS.has(token.value)
          ? this.#unsupported(token, `the ${token.value} operator`)
          : this.#unexpected(token);
      }
    }
  }

  /**
   * QuantifiedExpr ::= ("some" | "every") "$" VarName "in" ExprSingle ("," "$" VarName "in"
   * ExprSingle)* "satisfies" ExprSingle, after the keyword.
   *
   * @param quantifier - The keyword.
   * @returns The expression.
   */
  #quantified(quantifier: 'every' | 'some'): Expr {
    const bindings: { name: string; sequence: Expr }[] = [];
    do {
      this.#expect('$');
      const name = this.#peek();
      if (name.type !== 'name') {
        throw this.#unexpected(name);
      }
      this.#position += 1;
      this.#expectKeyword('in');
      // A range variable is in scope in the bindings after its own and in the test.
      bindings.push({ name: name.value, sequence: this.#exprSingle() });
      this.#ranges.push(name.value);
    } while (this.#accept(','));
    this.#expectKeyword('satisfies');
    const satisfies = this.#exprSingle();
    this.#ranges.length -= bindings.length;
    return { bindings, kind: 'quantified', quantifier, satisfies };
  }

  /**
   * RelativePathExpr ::= StepExpr (("/" | "//") StepExpr)*
   *
   * @returns The steps.
   */
  #relativeSteps(): Step[] {
    return [this.#step(), ...this.#moreSteps()];
  }

  /**
   * Resolves a prefix.
   *
   * @param prefix - The prefix.
   * @param token - The name it is part of, for the error offset.
   * @returns The namespace URI.
   */
  #resolve(prefix: string, token: Token): string {
    const namespace = prefix === 'xml' ? XML_NAMESPACE : this.#namespaces[prefix];
    if (namespace === undefined) {
      throw new XPathStaticError('XPST0081', `The prefix ${prefix} is not bound.`, token.offset);
    }
    return namespace;
  }

  /**
   * Whether the current token can start a step, which makes a leading `/` the start of a path
   * rather than the root alone.
   *
   * @returns Whether a step follows.
   */
  #startsStep(): boolean {
    const token = this.#peek();
    return (
      token.type === 'name' ||
      token.type === 'number' ||
      token.type === 'string' ||
      (token.type === 'symbol' && ['$', '(', '*', '.', '..', '@'].includes(token.value))
    );
  }

  /**
   * StepExpr ::= AxisStep | FilterExpr
   *
   * @returns The step: an axis step, or a filter expression to evaluate for each node.
   */
  #step(): Step {
    const token = this.#peek();
    const next = this.#peek(1);
    if (this.#accept('..')) {
      return this.#axisStep('parent', { kind: 'node' });
    }
    if (this.#accept('@')) {
      return this.#axisStep('attribute', this.#nodeTest());
    }
    if (token.type === 'name' && next.value === '::') {
      if (!AXES.has(token.value)) {
        throw token.value === 'namespace'
          ? this.#unsupported(token, 'the namespace axis')
          : this.#syntax(token, `there is no ${token.value} axis`);
      }
      this.#position += 2;
      return this.#axisStep(token.value as Axis, this.#nodeTest());
    }
    if (
      (token.type === 'name' && (next.value !== '(' || KIND_TESTS.has(token.value))) ||
      (token.type === 'symbol' && token.value === '*')
    ) {
      return this.#axisStep('child', this.#nodeTest());
    }
    const primary = this.#primary();
    const predicates = this.#predicates();
    return {
      expression: predicates.length === 0 ? primary : { base: primary, kind: 'filter', predicates },
      kind: 'expression',
    };
  }

  /**
   * A syntax error.
   *
   * @param token - Where it is.
   * @param reason - What is wrong.
   * @returns The error.
   */
  #syntax(token: Token, reason: string): XPathStaticError {
    return new XPathStaticError(
      'XPST0003',
      `${reason.charAt(0).toUpperCase()}${reason.slice(1)} at offset ${String(token.offset)} of ${JSON.stringify(this.#source)}.`,
      token.offset,
    );
  }

  /**
   * UnaryExpr ::= ("-" | "+")* PathExpr, followed by none of the operators outside the subset.
   *
   * @returns The expression.
   */
  #unary(): Expr {
    const token = this.#peek();
    if (token.type === 'symbol' && (token.value === '-' || token.value === '+')) {
      this.#position += 1;
      return {
        kind: 'negate',
        minus: token.value === '-',
        operand: this.#operand(this.#unary(), token),
      };
    }
    const expr = this.#path();
    const after = this.#peek();
    if (
      (after.type === 'name' && UNSUPPORTED_OPERATORS.has(after.value)) ||
      (after.type === 'symbol' && UNSUPPORTED_SYMBOLS.has(after.value))
    ) {
      throw this.#unsupported(after, `the ${after.value} operator`);
    }
    return expr;
  }

  /**
   * The error of a token where it cannot be.
   *
   * @param token - The token.
   * @returns The error.
   */
  #unexpected(token: Token): XPathStaticError {
    return this.#syntax(
      token,
      token.type === 'end'
        ? 'unexpected end of the expression'
        : `unexpected ${JSON.stringify(token.value)}`,
    );
  }

  /**
   * UnionExpr ::= UnaryExpr ("|" UnaryExpr)*
   *
   * @returns The expression.
   */
  #union(): Expr {
    let left = this.#unary();
    while (this.#accept('|')) {
      left = { kind: 'union', left, right: this.#unary() };
    }
    return left;
  }

  /**
   * The error of a construct outside the subset.
   *
   * @param token - Where it starts.
   * @param construct - What it is.
   * @returns The error.
   */
  #unsupported(token: Token, construct: string): XPathStaticError {
    return this.#syntax(
      token,
      `${construct} is outside the XPath subset this evaluator implements`,
    );
  }
}

/** The step `//` stands for. */
const DESCENDANT_OR_SELF: Step = {
  axis: 'descendant-or-self',
  kind: 'axis',
  predicates: [],
  test: { kind: 'node' },
};

/** The token past the last. */
const END: Token = { offset: 0, type: 'end', value: '' };

/**
 * Whether a token is a general comparison operator.
 *
 * @param token - The token.
 * @returns `true` for `=`, `!=`, `<`, `<=`, `>` and `>=`.
 */
function isGeneralComparison(token: Token): boolean {
  return token.type === 'symbol' && COMPARISONS.has(token.value);
}

/**
 * Splits a name into its prefix and local part.
 *
 * @param name - The name: `local`, `prefix:local`, `prefix:*` or `*:local`.
 * @returns The prefix (`undefined` when there is none) and the local part.
 */
function splitName(name: string): [string | undefined, string] {
  const colon = name.indexOf(':');
  return colon === -1 ? [undefined, name] : [name.slice(0, colon), name.slice(colon + 1)];
}

/**
 * What the compiler knows of an expression's value.
 *
 * @param expr - The expression.
 * @returns The fewest items it has, and their type when that is a string, a boolean or an
 *   `xs:anyURI`.
 */
function staticType(expr: Expr): StaticType {
  switch (expr.kind) {
    case 'and':
    case 'comparison':
    case 'or': {
      return RETURNED.boolean;
    }
    case 'call': {
      return RETURNED[expr.fn.returns];
    }
    case 'context': {
      return RETURNED.item;
    }
    case 'filter': {
      const { type } = staticType(expr.base);
      return type === undefined ? RETURNED.optional : { fewest: 0, type };
    }
    case 'literal': {
      return expr.value.type === 'xs:string' ? RETURNED.string : RETURNED.number;
    }
    case 'sequence': {
      const items = expr.items.map(staticType);
      const type = items[0]?.type;
      const fewest = items.reduce((sum, item) => sum + item.fewest, 0);
      return type !== undefined && items.every((item) => item.type === type)
        ? { fewest, type }
        : { fewest };
    }
    default: {
      return RETURNED.optional;
    }
  }
}

/**
 * Whether an expression is a literal as Saxon sees one when it compiles: a string or number, a
 * signed number, `true()` or `false()`.
 *
 * @param expr - The expression.
 * @returns `true` for a literal.
 */
function isConstant(expr: Expr): boolean {
  switch (expr.kind) {
    case 'call': {
      return expr.args.length === 0 && (expr.fn.name === 'true' || expr.fn.name === 'false');
    }
    case 'literal': {
      return true;
    }
    case 'negate': {
      return isConstant(expr.operand);
    }
    default: {
      return false;
    }
  }
}

/**
 * The value of a numeric literal: an integer, a decimal (with a point) or a double (with an
 * exponent).
 *
 * @param text - The literal.
 * @returns The atomic value.
 */
function numberLiteral(text: string): AtomicValue {
  if (/[Ee]/u.test(text)) {
    return { type: 'xs:double', value: Number(text) };
  }
  return { type: text.includes('.') ? 'xs:decimal' : 'xs:integer', value: Decimal.from(text) };
}

/**
 * Splits an expression into tokens. Whitespace and comments (`(: ... :)`, nested) separate them.
 *
 * @param source - The expression.
 * @returns The tokens, ending with an `end` token.
 * @throws {XPathStaticError} `XPST0003` for an unterminated literal or comment, or a character
 *   that starts no token.
 */
function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let offset = 0;
  const fail = (reason: string): XPathStaticError =>
    new XPathStaticError(
      'XPST0003',
      `${reason} at offset ${String(offset)} of ${JSON.stringify(source)}.`,
      offset,
    );
  while (offset < source.length) {
    const char = source.charAt(offset);
    const rest = source.slice(offset);
    if (/[\t\n\r ]/u.test(char)) {
      offset += 1;
      continue;
    }
    if (rest.startsWith('(:')) {
      let depth = 0;
      let index = offset;
      do {
        if (source.startsWith('(:', index)) {
          depth += 1;
          index += 2;
        } else if (source.startsWith(':)', index)) {
          depth -= 1;
          index += 2;
        } else if (index >= source.length) {
          throw fail('Unterminated comment');
        } else {
          index += 1;
        }
      } while (depth > 0);
      offset = index;
      continue;
    }
    if (char === "'" || char === '"') {
      let value = '';
      let index = offset + 1;
      for (;;) {
        if (index >= source.length) {
          throw fail('Unterminated string literal');
        }
        const next = source.charAt(index);
        if (next === char) {
          if (source.charAt(index + 1) !== char) {
            break;
          }
          index += 1;
        }
        value += next;
        index += 1;
      }
      tokens.push({ offset, type: 'string', value });
      offset = index + 1;
      continue;
    }
    const number = NUMBER.exec(rest)?.[0];
    if (number !== undefined) {
      tokens.push({ offset, type: 'number', value: number });
      offset += number.length;
      if (NAME_START.test(source.charAt(offset))) {
        throw fail('A numeric literal runs into a name');
      }
      continue;
    }
    const name = NCNAME.exec(rest)?.[0];
    if (name !== undefined || rest.startsWith('*:')) {
      let value = name ?? '*';
      const after = source.slice(offset + value.length);
      // prefix:local, prefix:* or *:local, but never the :: of an axis.
      if (after.startsWith(':') && !after.startsWith('::')) {
        const local =
          after.slice(1).startsWith('*') && name !== undefined
            ? '*'
            : NCNAME.exec(after.slice(1))?.[0];
        if (local !== undefined) {
          value = `${value}:${local}`;
        }
      }
      if (value !== '*') {
        tokens.push({ offset, type: 'name', value });
        offset += value.length;
        continue;
      }
    }
    const two = rest.slice(0, 2);
    const symbol = TWO_CHAR_SYMBOLS.has(two)
      ? two
      : ONE_CHAR_SYMBOLS.includes(char)
        ? char
        : undefined;
    if (symbol === undefined) {
      throw fail(`Unexpected character ${JSON.stringify(char)}`);
    }
    tokens.push({ offset, type: 'symbol', value: symbol });
    offset += symbol.length;
  }
  tokens.push({ offset, type: 'end', value: '' });
  return tokens;
}
