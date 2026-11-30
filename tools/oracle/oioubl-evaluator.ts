import { parseXml, XmlDocumentType, XmlElement, XmlText } from '@rgrove/parse-xml';
/**
 * The OIOUBL 2.1 Schematron through the XPath evaluator, without Saxon: a dev-time check that the
 * evaluator of `packages/validator/src/xpath` runs the official rules as the compiled stylesheet
 * does.
 *
 * It reads (never runs) the compiled stylesheets the oracle runs through Saxon, takes each rule's
 * context, variables and checks as data, and runs them with the skeleton's semantics: the
 * patterns in stylesheet order; in each, every element and attribute in document order, checked
 * by the highest-priority rule whose context matches it; an assert fails when its test is false,
 * a report when it is true, and the `xsl:for-each-group` check (W-LIB223) when a group has more
 * than one member. Failed checks come back as the oracle reads Saxon's reports, so the two can be
 * compared. A document with an internal DTD subset is refused rather than run: the tree the
 * evaluator reads drops it, while Saxon applies its attribute defaults, so the two would differ.
 *
 * This is a precursor of the rule-table generator (#92), not part of any package. As a command,
 * prints what it finds on the official examples, or on the XML files it is given:
 * `pnpm exec tsx tools/oracle/oioubl-evaluator.ts [<file.xml>...]`.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { UblDocument, UblElement, UblNode } from '../../packages/core/src/tree.ts';
import type { XPathResult } from '../../packages/validator/src/xpath/evaluate.ts';
import type { Expr } from '../../packages/validator/src/xpath/syntax.ts';
import type { Item, Sequence } from '../../packages/validator/src/xpath/values.ts';
import type { FailedAssert } from './svrl.ts';

import { parseTree } from '../../packages/parser/src/tree.ts';
import { evaluateBoolean, evaluateXPath } from '../../packages/validator/src/xpath/evaluate.ts';
import { compileXPath } from '../../packages/validator/src/xpath/syntax.ts';
import { atomize, isNode, stringOf } from '../../packages/validator/src/xpath/values.ts';
import { readSpecFile } from '../../scripts/lib/spec-files.ts';
import { OIOUBL_STYLESHEETS, oioublDocumentType, oioublExamples, oioublRuleId } from './oioubl.ts';

/** The XSLT namespace prefix the compiled stylesheets use. */
const XSL = 'xsl:';

/** A variable: an XPath, or a sequence constructor of text, `xsl:value-of` and `xsl:choose`. */
type Variable =
  | { readonly content: readonly XmlElement[] | string; readonly name: string }
  | { readonly name: string; readonly select: string };

/** A check of a rule. */
interface Check {
  /** The `xsl:for-each-group` key, for a group check. */
  readonly groupBy?: string;
  /** The id, from the message's bracketed prefix. */
  readonly id: string;
  /** `assert` fails on false, `report` on true, `group` on a group of more than one. */
  readonly kind: 'assert' | 'group' | 'report';
  /** The `xsl:for-each-group` selection, for a group check. */
  readonly select?: string;
  /** The test, for an assert or report. */
  readonly test?: string;
}

/** A rule: a context and its checks. */
interface Rule {
  /** The checks, in stylesheet order. */
  readonly checks: readonly Check[];
  /** The XSLT match pattern. */
  readonly context: string;
  /** The variables, in order. */
  readonly lets: readonly Variable[];
  /** The template priority; within a pattern, the highest matching rule wins. */
  readonly priority: number;
}

/** What the compiled stylesheet of a document type checks. */
export interface OioublRules {
  /**
   * Checks extracted, against `<Error>` sites in the stylesheet (they must be equal), and how many
   * of them are in a pattern the stylesheet never applies (the Invoice rule outside any pattern).
   */
  readonly counts: {
    readonly checks: number;
    readonly errorSites: number;
    readonly unapplied: number;
  };
  /** The top-level variables. */
  readonly globals: readonly Variable[];
  /** The prefixes the stylesheet declares. */
  readonly namespaces: Readonly<Record<string, string>>;
  /** The patterns, in the order the stylesheet runs them, each its rules by priority. */
  readonly patterns: readonly (readonly Rule[])[];
}

/** What running the rules over a document found. */
export interface OioublRun {
  /** The failed checks, in report order, as the oracle reads Saxon's report. */
  readonly asserts: readonly FailedAssert[];
  /** How many checks were evaluated. */
  readonly checks: number;
  /** The dynamic errors, one per check that raised one (Saxon stops at the first). */
  readonly errors: readonly {
    readonly code: string;
    readonly id: string;
    readonly message: string;
  }[];
}

/**
 * Extracts the rules of a compiled OIOUBL stylesheet.
 *
 * @param xsl - The stylesheet.
 * @returns The rules, with the self-check counts.
 * @throws {Error} When the stylesheet has a construct the extraction does not know.
 */
export function extractOioublRules(xsl: string): OioublRules {
  const root = parseXml(xsl).root;
  if (root === null) {
    throw new Error('Not a stylesheet.');
  }
  const namespaces = Object.fromEntries(
    Object.entries(root.attributes)
      .filter(([name]) => name.startsWith('xmlns:'))
      .map(([name, uri]) => [name.slice('xmlns:'.length), uri]),
  );
  const templates = elements(root).filter((child) => child.name === `${XSL}template`);
  const order = templates
    .filter(
      (template) =>
        template.attributes['match'] === '/' && template.attributes['mode'] === undefined,
    )
    .flatMap((template) => descendants(template))
    .filter((child) => child.name === `${XSL}apply-templates`)
    .map((child) => child.attributes['mode'] ?? '');
  const rulesByMode = new Map<string, Rule[]>();
  let checks = 0;
  let errorSites = 0;
  for (const template of templates) {
    const mode = template.attributes['mode'] ?? '';
    const priority = Number(template.attributes['priority']);
    if (!/^M\d+$/u.test(mode) || !(priority > 0)) {
      continue;
    }
    errorSites += descendants(template).filter((child) => child.name === 'Error').length;
    const rule = extractRule(template, priority);
    checks += rule.checks.length;
    rulesByMode.set(mode, [...(rulesByMode.get(mode) ?? []), rule]);
  }
  const unapplied = [...rulesByMode]
    .filter(([mode]) => !order.includes(mode))
    .flatMap(([, rules]) => rules)
    .reduce((total, rule) => total + rule.checks.length, 0);
  return {
    counts: { checks, errorSites, unapplied },
    globals: elements(root)
      .filter((child) => child.name === `${XSL}variable`)
      .map(variable),
    namespaces,
    patterns: order.map((mode) =>
      (rulesByMode.get(mode) ?? []).toSorted((a, b) => b.priority - a.priority),
    ),
  };
}

/**
 * Runs the rules over a document.
 *
 * @param rules - The extracted rules.
 * @param xml - The document.
 * @returns The failed checks, the number of checks evaluated and the dynamic errors.
 * @throws {Error} When the document has an internal DTD subset, which the tree does not model.
 */
export function runOioublRules(rules: OioublRules, xml: string): OioublRun {
  if (hasInternalSubset(xml)) {
    throw new Error(
      "The document has an internal DTD subset, which the evaluator's tree does not model: Saxon applies its attribute defaults, the tree drops it.",
    );
  }
  const tree = parseTree(xml);
  const compiled = new Map<string, Expr>();
  // Every variable the stylesheet declares is in scope: Saxon compiled it, so it refers to none
  // that is not.
  const variables = [...rules.globals, ...rules.patterns.flat().flatMap((rule) => rule.lets)].map(
    (definition) => definition.name,
  );
  const compile = (source: string): Expr => {
    let expr = compiled.get(source);
    if (expr === undefined) {
      expr = compileXPath(source, rules.namespaces, variables);
      compiled.set(source, expr);
    }
    return expr;
  };
  const globals = scope(rules.globals, tree.document, undefined, compile);
  const visited = [tree.document, ...walk(tree.root)];
  const asserts: FailedAssert[] = [];
  const errors: { code: string; id: string; message: string }[] = [];
  let checks = 0;
  for (const pattern of rules.patterns) {
    const owner = new Map<UblNode, Rule>();
    for (const rule of pattern) {
      const pattern = rule.context.startsWith('/') ? rule.context : `//(${rule.context})`;
      const matched = evaluateXPath(compile(pattern), { item: tree.document, variable: globals });
      if (!matched.ok) {
        throw matched.error;
      }
      for (const node of matched.value.filter(isNode)) {
        if (!owner.has(node)) {
          owner.set(node, rule);
        }
      }
    }
    for (const node of visited) {
      const rule = owner.get(node);
      if (rule === undefined) {
        continue;
      }
      const variable = scope(rule.lets, node, globals, compile);
      const context = { item: node, variable };
      for (const check of rule.checks) {
        checks += 1;
        const fired = fires(check, context, compile);
        if (!fired.ok) {
          errors.push({ code: fired.error.code, id: check.id, message: fired.error.message });
        } else {
          for (const at of fired.value) {
            const { flag } = oioublRuleId(`[${check.id}]`);
            asserts.push({ flag, id: check.id, location: location(at) });
          }
        }
      }
    }
  }
  return { asserts, checks, errors };
}

/**
 * Whether a document's type declaration has an internal subset.
 *
 * @param xml - The document.
 * @returns `true` when it declares one, even an empty one.
 */
function hasInternalSubset(xml: string): boolean {
  return (
    xml.includes('<!DOCTYPE') &&
    parseXml(xml.replace(/^\uFEFF/u, ''), { preserveDocumentType: true }).children.some(
      (node) => node instanceof XmlDocumentType && node.internalSubset !== null,
    )
  );
}

/**
 * Whether a check fails on a node, and where it reports.
 *
 * @param check - The check.
 * @param context - The rule's context node and variables.
 * @param context.item - The context node.
 * @param context.variable - The variables in scope.
 * @param compile - Compiles an expression.
 * @returns The nodes it reports on (none when it holds), or the dynamic error it raised.
 */
function fires(
  check: Check,
  context: { item: UblNode; variable: (name: string) => undefined | XPathResult<Sequence> },
  compile: (source: string) => Expr,
): XPathResult<readonly UblNode[]> {
  if (check.kind === 'group') {
    const items = evaluateXPath(compile(check.select ?? ''), context);
    if (!items.ok) {
      return items;
    }
    const groups = new Map<string, UblNode[]>();
    for (const item of items.value.filter(isNode)) {
      const keys = evaluateXPath(compile(check.groupBy ?? ''), { ...context, item });
      if (!keys.ok) {
        return keys;
      }
      for (const key of new Set(atomize(keys.value).map(stringOf))) {
        groups.set(key, [...(groups.get(key) ?? []), item]);
      }
    }
    const reported = [...groups.values()]
      .filter((group) => group.length > 1)
      .map((group) => group[0]);
    return { ok: true, value: reported.filter((node): node is UblNode => node !== undefined) };
  }
  const result = evaluateBoolean(compile(check.test ?? ''), context);
  if (!result.ok) {
    return result;
  }
  return { ok: true, value: result.value === (check.kind === 'report') ? [context.item] : [] };
}

/**
 * The variables of a scope, each evaluated on first use in the scope's context, over an outer
 * scope.
 *
 * @param variables - The variables.
 * @param item - The context item they are evaluated in.
 * @param outer - The enclosing scope.
 * @param compile - Compiles an expression.
 * @returns The lookup.
 */
function scope(
  variables: readonly Variable[],
  item: UblNode,
  outer: ((name: string) => undefined | XPathResult<Sequence>) | undefined,
  compile: (source: string) => Expr,
): (name: string) => undefined | XPathResult<Sequence> {
  const values = new Map<string, XPathResult<Sequence>>();
  const definitions = new Map(variables.map((definition) => [definition.name, definition]));
  const lookup = (name: string): undefined | XPathResult<Sequence> => {
    const definition = definitions.get(name);
    if (definition === undefined) {
      return outer?.(name);
    }
    let value = values.get(name);
    if (value === undefined) {
      value =
        'select' in definition
          ? evaluateXPath(compile(definition.select), { item, variable: lookup })
          : temporaryTree(definition.content, { item, variable: lookup }, compile);
      values.set(name, value);
    }
    return value;
  };
  return lookup;
}

/**
 * The value of a variable with content: a temporary document holding the text the content
 * produces, as XSLT builds it.
 *
 * @param content - Literal text, or the content's instructions.
 * @param context - Where it is evaluated.
 * @param context.item - The context item.
 * @param context.variable - The variables in scope.
 * @param compile - Compiles an expression.
 * @returns The document node, or the dynamic error the content raised.
 */
function temporaryTree(
  content: readonly XmlElement[] | string,
  context: { item: Item; variable: (name: string) => undefined | XPathResult<Sequence> },
  compile: (source: string) => Expr,
): XPathResult<Sequence> {
  const text =
    typeof content === 'string'
      ? { ok: true as const, value: content }
      : instructions(content, context, compile);
  if (!text.ok) {
    return text;
  }
  const document: { children: UblNode[]; kind: 'document'; order: number; parent: undefined } = {
    children: [],
    kind: 'document',
    order: 0,
    parent: undefined,
  };
  if (text.value !== '') {
    document.children.push({
      end: 0,
      kind: 'text',
      order: 1,
      parent: document as UblDocument,
      start: 0,
      value: text.value,
    });
  }
  return { ok: true, value: [document as UblDocument] };
}

/**
 * The text a sequence constructor of `xsl:choose`, `xsl:value-of` and `xsl:text` produces.
 *
 * @param content - The instructions.
 * @param context - Where they are evaluated.
 * @param context.item - The context item.
 * @param context.variable - The variables in scope.
 * @param compile - Compiles an expression.
 * @returns The text, or the dynamic error an instruction raised.
 */
function instructions(
  content: readonly XmlElement[],
  context: { item: Item; variable: (name: string) => undefined | XPathResult<Sequence> },
  compile: (source: string) => Expr,
): XPathResult<string> {
  let text = '';
  for (const instruction of content) {
    if (instruction.name === `${XSL}value-of`) {
      const value = evaluateXPath(compile(instruction.attributes['select'] ?? ''), context);
      if (!value.ok) {
        return value;
      }
      text += atomize(value.value).map(stringOf).join(' ');
    } else if (instruction.name === `${XSL}text`) {
      text += instruction.text;
    } else if (instruction.name === `${XSL}choose`) {
      for (const branch of elements(instruction)) {
        const test = branch.attributes['test'];
        const taken =
          test === undefined
            ? { ok: true as const, value: true }
            : evaluateBoolean(compile(test), context);
        if (!taken.ok) {
          return taken;
        }
        if (taken.value) {
          const inner = branch.children.some((child) => child instanceof XmlElement)
            ? instructions(elements(branch), context, compile)
            : { ok: true as const, value: branch.text };
          if (!inner.ok) {
            return inner;
          }
          text += inner.value;
          break;
        }
      }
    } else {
      throw new Error(`Unsupported <${instruction.name}> in a variable.`);
    }
  }
  return { ok: true, value: text };
}

/**
 * Extracts a rule template.
 *
 * @param template - The `xsl:template`.
 * @param priority - Its priority.
 * @returns The rule.
 * @throws {Error} When the template holds an instruction the extraction does not know.
 */
function extractRule(template: XmlElement, priority: number): Rule {
  const lets: Variable[] = [];
  const checks: Check[] = [];
  for (const child of elements(template)) {
    switch (child.name) {
      case `${XSL}apply-templates`: {
        break;
      }
      case `${XSL}choose`: {
        const when = elements(child).find((branch) => branch.name === `${XSL}when`);
        checks.push({ id: checkId(child), kind: 'assert', test: when?.attributes['test'] ?? '' });
        break;
      }
      case `${XSL}for-each-group`: {
        checks.push({
          groupBy: child.attributes['group-by'] ?? '',
          id: checkId(child),
          kind: 'group',
          select: child.attributes['select'] ?? '',
        });
        break;
      }
      case `${XSL}if`: {
        checks.push({ id: checkId(child), kind: 'report', test: child.attributes['test'] ?? '' });
        break;
      }
      case `${XSL}variable`: {
        lets.push(variable(child));
        break;
      }
      default: {
        throw new Error(
          `Unsupported <${child.name}> in the rule for ${template.attributes['match'] ?? ''}.`,
        );
      }
    }
  }
  return { checks, context: template.attributes['match'] ?? '', lets, priority };
}

/**
 * The id of a check: the bracketed prefix of its `<Error>`'s description.
 *
 * @param element - The instruction holding the `<Error>`.
 * @returns The id.
 * @throws {Error} When there is no `<Error>` or no id.
 */
function checkId(element: XmlElement): string {
  const error = descendants(element).find((child) => child.name === 'Error');
  const description =
    error === undefined
      ? undefined
      : descendants(error).find((child) => child.name === 'Description');
  return oioublRuleId(description === undefined ? '' : textOf(description)).id;
}

/**
 * An `xsl:variable`.
 *
 * @param element - The element.
 * @returns The variable.
 */
function variable(element: XmlElement): Variable {
  const name = element.attributes['name'] ?? '';
  const select = element.attributes['select'];
  if (select !== undefined) {
    return { name, select };
  }
  const content = elements(element);
  return { content: content.length === 0 ? element.text : content, name };
}

/**
 * The location of a node as the compiled stylesheets write it: each element ancestor-or-self as
 * `/name[position among the siblings of that name]`.
 *
 * @param node - The node.
 * @returns The location; an attribute is located at its element.
 */
export function location(node: UblNode): string {
  const steps: string[] = [];
  for (let step: UblNode | undefined = node; step !== undefined; step = step.parent) {
    if (step.kind === 'element') {
      const { name } = step;
      const siblings = step.parent.children.filter(
        (sibling): sibling is UblElement => sibling.kind === 'element' && sibling.name === name,
      );
      steps.unshift(`/${name}[${String(siblings.indexOf(step) + 1)}]`);
    }
  }
  return steps.join('');
}

/**
 * The elements and attributes of a subtree, in document order: what the skeleton visits.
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
 * The child elements of an element.
 *
 * @param element - The element.
 * @returns Its child elements.
 */
function elements(element: XmlElement): XmlElement[] {
  return element.children.filter((child): child is XmlElement => child instanceof XmlElement);
}

/**
 * The descendant elements of an element, in document order.
 *
 * @param element - The element.
 * @returns Its descendants.
 */
function descendants(element: XmlElement): XmlElement[] {
  return elements(element).flatMap((child) => [child, ...descendants(child)]);
}

/**
 * The text of an element, `xsl:text` included and `xsl:value-of` left out.
 *
 * @param element - The element.
 * @returns The text.
 */
function textOf(element: XmlElement): string {
  return element.children
    .map((child) =>
      child instanceof XmlText
        ? child.text
        : child instanceof XmlElement && child.name === `${XSL}text`
          ? child.text
          : '',
    )
    .join('');
}

/**
 * The rules of both document types, from the pinned release.
 *
 * @returns The rules of each type.
 * @throws {Error} When the `oioubl` source has not been fetched.
 */
export function oioublRules(): Record<keyof typeof OIOUBL_STYLESHEETS, OioublRules> {
  return {
    CreditNote: extractOioublRules(readSpecFile('oioubl', OIOUBL_STYLESHEETS.CreditNote)),
    Invoice: extractOioublRules(readSpecFile('oioubl', OIOUBL_STYLESHEETS.Invoice)),
  };
}

/* v8 ignore start -- @preserve: the command-line entry point. */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rules = oioublRules();
  for (const [type, table] of Object.entries(rules)) {
    console.log(
      `${type}: ${String(table.patterns.length)} patterns, ${String(table.patterns.flat().length)} rules, ${String(table.counts.checks)} checks (${String(table.counts.errorSites)} <Error> sites, ${String(table.counts.unapplied)} in a pattern the stylesheet never applies)`,
    );
  }
  const files = process.argv.slice(2);
  const documents =
    files.length === 0
      ? oioublExamples()
      : files.map((file) => ({ name: file, xml: readFileSync(file, 'utf8') }));
  for (const document of documents) {
    const started = performance.now();
    const run = runOioublRules(rules[oioublDocumentType(document.xml)], document.xml);
    const fatal = run.asserts.filter((entry) => entry.flag === 'fatal').length;
    console.log(
      `${document.name}: ${String(run.checks)} checks evaluated, ${String(fatal)} fatal, ${String(run.asserts.length - fatal)} warnings, ${String(run.errors.length)} evaluator errors (${(performance.now() - started).toFixed(0)} ms)`,
    );
    for (const entry of [...run.asserts, ...run.errors]) {
      console.log(`  ${JSON.stringify(entry)}`);
    }
  }
}
/* v8 ignore stop */
