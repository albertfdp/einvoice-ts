/**
 * The CEN Schematron through the XPath evaluator, without Saxon: the shadow run that proves the
 * evaluator of `packages/validator/src/xpath` on Peppol's corpus before OIOUBL depends on it.
 *
 * At test time, the pinned `CEN-EN16931-UBL.sch` is compiled into a rule table (its patterns, each
 * pattern's rules with their context, and each rule's asserts with their id, flag and test), which
 * stays in memory: nothing of it is written, exported or published. The table runs with the
 * semantics of the stylesheet SchXslt2 compiles from the same file, which the oracle runs through
 * Saxon:
 *
 * - every pattern is active (the schema names no default phase, so the phase is `#ALL`);
 * - the document node and every element and attribute are visited in document order (an element,
 *   then its attributes, then its children);
 * - on each node, each pattern fires the first of its rules whose context matches the node, the
 *   patterns in schema order;
 * - an assert fails when the effective boolean value of its test is false, and is reported at the
 *   rule's context node as `fn:path()` writes it, which is the SVRL `location`;
 * - a dynamic error stops the document, in a test or in a rule context alike: Saxon writes no
 *   report, and the evaluator returns the errors it raised, those of the rule contexts first.
 *
 * A rule context is an XSLT pattern, a union of paths. A node matches it when it is one of the
 * nodes the pattern selects from the document node: an absolute path as it is, a relative one as
 * `//(path)`, which is what a pattern of child and attribute steps means. The contexts are matched
 * once per document, before the nodes are visited, so a document on which both a context and a
 * test raise an error has the context's error first, where Saxon meets the two in document order.
 *
 * As a command, prints what the evaluator finds on XML files:
 * `pnpm exec tsx tools/oracle/cen-evaluator.ts <file.xml>...`.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { UblElement, UblNode, UblTree } from '../../packages/core/src/tree.ts';
import type { Expr, Step } from '../../packages/validator/src/xpath/syntax.ts';
import type { FailedAssert } from './svrl.ts';

import { parseTree } from '../../packages/parser/src/tree.ts';
import { evaluateBoolean, evaluateXPath } from '../../packages/validator/src/xpath/evaluate.ts';
import { compileXPath } from '../../packages/validator/src/xpath/syntax.ts';
import { isNode } from '../../packages/validator/src/xpath/values.ts';
import { SCH_FILES } from '../../scripts/codegen/lib/sch.ts';
import { readSpecFile } from '../../scripts/lib/spec-files.ts';

/** Schematron's namespace. */
const SCH_NS = 'http://purl.oclc.org/dsdl/schematron';

/** An assert of a rule. */
export interface SchematronAssert {
  /** The flag: `fatal` or `warning`. */
  readonly flag: string;
  /** The rule id. */
  readonly id: string;
  /** The test, which must hold. */
  readonly test: string;
}

/** A rule: a context and its asserts. */
export interface SchematronRule {
  /** The asserts, in schema order. */
  readonly asserts: readonly SchematronAssert[];
  /** The XSLT pattern the rule applies to. */
  readonly context: string;
}

/** A pattern: rules of which the first matching one fires on a node. */
export interface SchematronPattern {
  /** The pattern's id. */
  readonly id: string;
  /** The rules, in schema order. */
  readonly rules: readonly SchematronRule[];
}

/** The rule table of a Schematron file. */
export interface SchematronTable {
  /** The prefixes the schema declares (`<ns>`). */
  readonly namespaces: Readonly<Record<string, string>>;
  /** The patterns, in schema order. */
  readonly patterns: readonly SchematronPattern[];
}

/** A dynamic error the evaluator raised while running the table. */
export interface EvaluatorError {
  /** The W3C error code. */
  readonly code: string;
  /** The rule id of the assert, or `(context)` for a rule context. */
  readonly id: string;
  /** Where it was raised, as `fn:path()` writes it. */
  readonly location: string;
  /** The evaluator's message. */
  readonly message: string;
}

/** What running the table over a document found. */
export interface TableRun {
  /** The failed asserts, in report order, as the oracle reads an SVRL report. */
  readonly asserts: readonly FailedAssert[];
  /** How many asserts were evaluated. */
  readonly checks: number;
  /** The dynamic errors, in evaluation order; Saxon stops at the first. */
  readonly errors: readonly EvaluatorError[];
}

/** The id an error in a rule context is recorded under. */
export const CONTEXT_ERROR_ID = '(context)';

/**
 * Compiles a Schematron file into its rule table. Only what the pinned CEN file uses is read:
 * `<ns>`, `<pattern>`, `<rule context>` and `<assert>`; any other element in a pattern or rule
 * (`<let>`, `<report>`, an abstract pattern, `<extends>`) is an error rather than skipped.
 *
 * @param sch - The Schematron file.
 * @returns The rule table.
 * @throws {Error} When the file uses a construct the table does not hold.
 */
export function extractSchematron(sch: string): SchematronTable {
  const root = parseXml(sch).root;
  if (root?.name !== 'schema' || root.attributes['xmlns'] !== SCH_NS) {
    throw new Error('Not an ISO Schematron schema.');
  }
  if (root.attributes['defaultPhase'] !== undefined) {
    throw new Error('A default phase is not supported: every pattern runs.');
  }
  const namespaces: Record<string, string> = {};
  const patterns: SchematronPattern[] = [];
  for (const child of elements(root)) {
    switch (child.name) {
      case 'ns': {
        namespaces[child.attributes['prefix'] ?? ''] = child.attributes['uri'] ?? '';
        break;
      }
      case 'pattern': {
        patterns.push(pattern(child));
        break;
      }
      case 'phase':
      case 'title': {
        break;
      }
      default: {
        throw new Error(`Unsupported <${child.name}> in the schema.`);
      }
    }
  }
  return { namespaces, patterns };
}

/**
 * Runs a rule table over a document.
 *
 * @param table - The rule table.
 * @param xml - The document.
 * @returns The failed asserts, the number of asserts evaluated and the dynamic errors.
 * @throws {XPathStaticError} When an expression of the table is outside the evaluator's subset.
 */
export function runSchematronTable(table: SchematronTable, xml: string): TableRun {
  return runOnTree(compiledTable(table), parseTree(xml));
}

/** A rule with its context and tests compiled. */
export interface CompiledRule {
  /** The asserts, each with its compiled test. */
  readonly asserts: readonly (SchematronAssert & { readonly expr: Expr })[];
  /** The rule's context, as written. */
  readonly context: string;
  /** What selects the nodes the context matches, from the document node. */
  readonly matches: Expr;
  /** The pattern the rule belongs to. */
  readonly pattern: string;
}

/** Compiled tables, so that each expression compiles once. */
const compiledTables = new WeakMap<SchematronTable, readonly CompiledRule[]>();

/**
 * The rules of a table in priority order (the patterns in schema order, each pattern's rules in
 * order), compiled.
 *
 * @param table - The rule table.
 * @returns The compiled rules.
 * @throws {XPathStaticError} When an expression is outside the evaluator's subset.
 */
export function compiledTable(table: SchematronTable): readonly CompiledRule[] {
  let compiled = compiledTables.get(table);
  if (compiled === undefined) {
    compiled = table.patterns.flatMap((entry) =>
      entry.rules.map((rule) => ({
        asserts: rule.asserts.map((check) => ({
          ...check,
          expr: compileXPath(check.test, table.namespaces),
        })),
        context: rule.context,
        matches: patternSelection(compileXPath(rule.context, table.namespaces)),
        pattern: entry.id,
      })),
    );
    compiledTables.set(table, compiled);
  }
  return compiled;
}

/** The step `//` stands for. */
const DESCENDANT_OR_SELF: Step = {
  axis: 'descendant-or-self',
  kind: 'axis',
  predicates: [],
  test: { kind: 'node' },
};

/**
 * What selects the nodes an XSLT pattern matches, from the document node: each alternative of a
 * union that is an absolute path as it is, any other as `//(alternative)`.
 *
 * @param pattern - The pattern, compiled as an expression.
 * @returns The selection.
 */
function patternSelection(pattern: Expr): Expr {
  if (pattern.kind === 'union') {
    return {
      kind: 'union',
      left: patternSelection(pattern.left),
      right: patternSelection(pattern.right),
    };
  }
  if (pattern.kind === 'path' && pattern.start === 'root') {
    return pattern;
  }
  return {
    kind: 'path',
    start: 'root',
    steps: [DESCENDANT_OR_SELF, { expression: pattern, kind: 'expression' }],
  };
}

/**
 * Runs compiled rules over a parsed document.
 *
 * @param rules - The rules, in priority order.
 * @param tree - The document.
 * @returns The failed asserts, the number of asserts evaluated and the dynamic errors.
 */
function runOnTree(rules: readonly CompiledRule[], tree: UblTree): TableRun {
  const errors: EvaluatorError[] = [];
  const matched = rules.map((rule) => {
    const selected = evaluateXPath(rule.matches, { item: tree.document });
    if (selected.ok) {
      return new Set(selected.value.filter(isNode));
    }
    errors.push({
      code: selected.error.code,
      id: CONTEXT_ERROR_ID,
      location: '/',
      message: `${rule.context}: ${selected.error.message}`,
    });
    return new Set<UblNode>();
  });
  const asserts: FailedAssert[] = [];
  let checks = 0;
  for (const node of [tree.document, ...walk(tree.root)]) {
    const fired = new Set<string>();
    for (const [index, rule] of rules.entries()) {
      if (fired.has(rule.pattern) || matched[index]?.has(node) !== true) {
        continue;
      }
      fired.add(rule.pattern);
      const location = fnPath(node);
      for (const check of rule.asserts) {
        checks += 1;
        const result = evaluateBoolean(check.expr, { item: node });
        if (!result.ok) {
          errors.push({
            code: result.error.code,
            id: check.id,
            location,
            message: result.error.message,
          });
        } else if (!result.value) {
          asserts.push({ flag: check.flag, id: check.id, location });
        }
      }
    }
  }
  return { asserts, checks, errors };
}

/**
 * The location of a node as `fn:path()` writes it, which is how SchXslt2 writes an SVRL
 * `location`: `/Q{uri}local[n]` per element (its position among the siblings of the same
 * expanded name), then `@local` or `@Q{uri}local` for an attribute, `/` for the document node.
 *
 * @param node - The node.
 * @returns The location.
 * @throws {Error} For a node no rule context of a Schematron selects (text, comment, processing
 *   instruction).
 */
export function fnPath(node: UblNode): string {
  switch (node.kind) {
    case 'attribute': {
      const name = node.namespace === '' ? node.local : `Q{${node.namespace}}${node.local}`;
      return `${fnPath(node.parent)}/@${name}`;
    }
    case 'document': {
      return '/';
    }
    case 'element': {
      const siblings = node.parent.children.filter(
        (sibling): sibling is UblElement =>
          sibling.kind === 'element' &&
          sibling.local === node.local &&
          sibling.namespace === node.namespace,
      );
      const parent = node.parent.kind === 'document' ? '' : fnPath(node.parent);
      return `${parent}/Q{${node.namespace}}${node.local}[${String(siblings.indexOf(node) + 1)}]`;
    }
    default: {
      throw new Error(`No location for a ${node.kind} node.`);
    }
  }
}

/**
 * The elements and attributes of a subtree, in the order SchXslt2's templates visit them.
 *
 * @param element - The subtree's root.
 * @returns The element, its attributes, then its descendants'.
 */
function walk(element: UblElement): UblNode[] {
  return [
    element,
    ...element.attributes,
    ...element.children.flatMap((child) => (child.kind === 'element' ? walk(child) : [])),
  ];
}

/**
 * A `<pattern>`.
 *
 * @param element - The element.
 * @returns The pattern.
 * @throws {Error} When it is abstract or holds anything but rules.
 */
function pattern(element: XmlElement): SchematronPattern {
  if (element.attributes['abstract'] !== undefined || element.attributes['is-a'] !== undefined) {
    throw new Error('Abstract patterns are not supported.');
  }
  return {
    id: element.attributes['id'] ?? '',
    rules: elements(element).map((child) => {
      if (child.name !== 'rule') {
        throw new Error(`Unsupported <${child.name}> in a pattern.`);
      }
      return rule(child);
    }),
  };
}

/**
 * A `<rule>`.
 *
 * @param element - The element.
 * @returns The rule.
 * @throws {Error} When it has no context or holds anything but asserts.
 */
function rule(element: XmlElement): SchematronRule {
  const context = element.attributes['context'];
  if (context === undefined) {
    throw new Error('A rule without a context is not supported.');
  }
  return {
    asserts: elements(element).map((child) => {
      const { flag, id, test } = child.attributes;
      if (child.name !== 'assert' || flag === undefined || id === undefined || test === undefined) {
        throw new Error(`Unsupported <${child.name}> in the rule for ${context}.`);
      }
      return { flag, id, test };
    }),
    context,
  };
}

/**
 * The child elements of an element.
 *
 * @param element - The element.
 * @returns Its child elements.
 */
function elements(element: XmlElement): XmlElement[] {
  return element.children.filter((child): child is XmlElement => child instanceof XmlElement);
}

/**
 * The rule table of the pinned CEN Schematron.
 *
 * @returns The table.
 * @throws {Error} When the `peppol-bis` source has not been fetched.
 */
export function cenTable(): SchematronTable {
  return extractSchematron(readSpecFile('peppol-bis', SCH_FILES.cen));
}

/* v8 ignore start -- @preserve: the command-line entry point. */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const table = cenTable();
  for (const file of process.argv.slice(2)) {
    const run = runSchematronTable(table, readFileSync(file, 'utf8'));
    console.log(
      `${file}: ${String(run.checks)} asserts evaluated, ${String(run.asserts.length)} failed, ${String(run.errors.length)} evaluator errors`,
    );
    for (const entry of [...run.asserts, ...run.errors]) {
      console.log(`  ${JSON.stringify(entry)}`);
    }
  }
}
/* v8 ignore stop */
