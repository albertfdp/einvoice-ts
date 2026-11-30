/**
 * The OIOUBL 2.1 Schematron through the XPath evaluator, without Saxon: a dev-time check that the
 * generated rule table (`packages/validator/src/generated/oioubl.rules.generated.ts`, written by
 * `pnpm codegen` from the compiled stylesheets the oracle runs through Saxon) runs the official
 * rules as the compiled stylesheet does.
 *
 * It runs the table with the skeleton's semantics: the patterns in stylesheet order; in each,
 * every element and attribute in document order, checked by the highest-priority rule whose
 * context matches it; an assert fails when its test is false, a report when it is true, and the
 * `xsl:for-each-group` check (W-LIB223) once per group of more than one node. Failed checks come
 * back as the oracle reads Saxon's reports, with their messages, so the two can be compared. A
 * document with an internal DTD subset is refused rather than run: the tree the evaluator reads
 * drops it, while Saxon applies its attribute defaults, so the two would differ.
 *
 * A message is the text Saxon writes for it with the stylesheet's own whitespace collapsed: each
 * run of whitespace the stylesheet writes is one space, none at either end of the message, and a
 * value is written as it is. Saxon writes a value between the line break and indentation of the
 * text around it, so an empty value leaves one run of the stylesheet's whitespace there, one
 * space, and a message ending with an empty value ends with no space. That equals
 * `normalize-space()` of Saxon's text, its `[id]` dropped, unless a value itself holds a run of
 * whitespace or starts or ends with one, which both keep.
 *
 * A precursor of the validator's own run of the table (#92), not part of any package. As a
 * command, prints what it finds on the official examples, or on the XML files it is given:
 * `pnpm exec tsx tools/oracle/oioubl-evaluator.ts [<file.xml>...]`.
 */
import { parseXml, XmlDocumentType } from '@rgrove/parse-xml';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { UblDocument, UblElement, UblNode } from '../../packages/core/src/tree.ts';
import type {
  MessagePart,
  RuleTables,
  TableCheck,
  TableVariable,
} from '../../packages/validator/src/rule-table.ts';
import type { XPathResult } from '../../packages/validator/src/xpath/evaluate.ts';
import type { Expr } from '../../packages/validator/src/xpath/syntax.ts';
import type { Item, Sequence } from '../../packages/validator/src/xpath/values.ts';
import type { OioublDocumentType } from './oioubl.ts';
import type { FailedAssert } from './svrl.ts';

import { parseTree } from '../../packages/parser/src/tree.ts';
import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import { evaluateBoolean, evaluateXPath } from '../../packages/validator/src/xpath/evaluate.ts';
import { compileXPath } from '../../packages/validator/src/xpath/syntax.ts';
import { atomize, isNode, stringOf } from '../../packages/validator/src/xpath/values.ts';
import { oioublDocumentType, oioublExamples } from './oioubl.ts';

/** The variables in scope, by name. */
type Variables = (name: string) => undefined | XPathResult<Sequence>;

/** Where an expression is evaluated. */
interface Context {
  /** The context item. */
  readonly item: Item;
  /** The variables in scope. */
  readonly variable: Variables;
}

/** A failed check, as the oracle reads Saxon's report, with its message. */
export interface OioublFailure extends FailedAssert {
  /** The message, its values filled in. */
  readonly message: string;
}

/** What running the rules over a document found. */
export interface OioublRun {
  /** The failed checks, in report order. */
  readonly asserts: readonly OioublFailure[];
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
 * Runs the rule table of a document type over a document.
 *
 * @param type - The document type, whose table runs.
 * @param xml - The document.
 * @param tables - The rule tables; the generated OIOUBL tables by default.
 * @returns The failed checks, the number of checks evaluated and the dynamic errors.
 * @throws {Error} When the document has an internal DTD subset, which the tree does not model,
 *   or a rule's context cannot be evaluated, or refers to a check the table lacks.
 */
export function runOioublRules(
  type: OioublDocumentType,
  xml: string,
  tables: RuleTables<OioublDocumentType> = OIOUBL_RULES,
): OioublRun {
  if (hasInternalSubset(xml)) {
    throw new Error(
      "The document has an internal DTD subset, which the evaluator's tree does not model: Saxon applies its attribute defaults, the tree drops it.",
    );
  }
  const table = tables.documents[type];
  const tree = parseTree(xml);
  const compiled = new Map<string, Expr>();
  // Every variable the stylesheet declares is in scope: Saxon compiled it, so it refers to none
  // that is not.
  const variables = [
    ...table.globals,
    ...[...table.patterns.flat(), ...table.unapplied].flatMap((rule) => rule.lets),
  ].map((definition) => definition.name);
  const compile = (source: string): Expr => {
    let expr = compiled.get(source);
    if (expr === undefined) {
      expr = compileXPath(source, table.namespaces, variables);
      compiled.set(source, expr);
    }
    return expr;
  };
  const globals = scope(table.globals, tree.document, undefined, compile);
  const visited = [tree.document, ...walk(tree.root)];
  const asserts: OioublFailure[] = [];
  const errors: { code: string; id: string; message: string }[] = [];
  let checks = 0;
  for (const [index, pattern] of table.patterns.entries()) {
    const owner = new Map<UblNode, (typeof pattern)[number]>();
    for (const rule of pattern) {
      const select = rule.context.startsWith('/') ? rule.context : `//(${rule.context})`;
      const matched = evaluateXPath(compile(select), { item: tree.document, variable: globals });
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
      const context = { item: node, variable: scope(rule.lets, node, globals, compile) };
      for (const pooled of rule.checks) {
        const check = tables.checks[pooled];
        if (check === undefined) {
          // Named by its place, never by its context, which is OIOUBL text (#92).
          const place = `${type} rule ${String(index + 1)}.${String(pattern.indexOf(rule) + 1)}`;
          throw new Error(`${place} refers to check ${String(pooled)}, which the table lacks.`);
        }
        checks += 1;
        const fired = fires(check, context, compile);
        if (!fired.ok) {
          errors.push({ code: fired.error.code, id: check.id, message: fired.error.message });
          continue;
        }
        for (const at of fired.value) {
          const message = messageText(check.message, { ...context, item: at }, compile);
          if (!message.ok) {
            errors.push({ code: message.error.code, id: check.id, message: message.error.message });
          }
          asserts.push({
            flag: check.severity,
            id: check.id,
            location: location(at),
            message: message.ok ? message.value : '',
          });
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
 * @param compile - Compiles an expression.
 * @returns The nodes it reports on (none when it holds), or the dynamic error it raised.
 */
function fires(
  check: TableCheck,
  context: Context & { readonly item: UblNode },
  compile: (source: string) => Expr,
): XPathResult<readonly UblNode[]> {
  if (check.kind === 'group') {
    const items = evaluateXPath(compile(check.select), context);
    if (!items.ok) {
      return items;
    }
    const groups = new Map<string, UblNode[]>();
    for (const item of items.value.filter(isNode)) {
      const keys = evaluateXPath(compile(check.groupBy), { ...context, item });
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
  const result = evaluateBoolean(compile(check.test), context);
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
  variables: readonly TableVariable[],
  item: UblNode,
  outer: undefined | Variables,
  compile: (source: string) => Expr,
): Variables {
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
          : temporaryTree(definition.choose, { item, variable: lookup }, compile);
      values.set(name, value);
    }
    return value;
  };
  return lookup;
}

/**
 * The value of an `xsl:choose` variable: a temporary document holding the text of the first
 * branch whose test holds, as XSLT builds it.
 *
 * @param branches - The branches.
 * @param context - Where it is evaluated.
 * @param compile - Compiles an expression.
 * @returns The document node, or the dynamic error a branch raised.
 */
function temporaryTree(
  branches: Extract<TableVariable, { choose: unknown }>['choose'],
  context: Context,
  compile: (source: string) => Expr,
): XPathResult<Sequence> {
  let content: XPathResult<string> = { ok: true, value: '' };
  for (const branch of branches) {
    const taken =
      branch.test === undefined
        ? { ok: true as const, value: true }
        : evaluateBoolean(compile(branch.test), context);
    if (!taken.ok) {
      return taken;
    }
    if (taken.value) {
      content = text(branch.value, context, compile);
      break;
    }
  }
  if (!content.ok) {
    return content;
  }
  const document: { children: UblNode[]; kind: 'document'; order: number; parent: undefined } = {
    children: [],
    kind: 'document',
    order: 0,
    parent: undefined,
  };
  if (content.value !== '') {
    document.children.push({
      end: 0,
      kind: 'text',
      order: 1,
      parent: document as UblDocument,
      start: 0,
      value: content.value,
    });
  }
  return { ok: true, value: [document as UblDocument] };
}

/**
 * The text of a check's message, as the module summary says: its literal parts, whose whitespace
 * the table holds collapsed, and each value as `xsl:value-of` writes it, with a space that only
 * the stylesheet wrote dropped where it would follow another such space or start or end the
 * message, which happens around an empty value.
 *
 * @param parts - The message parts.
 * @param context - Where the values are evaluated.
 * @param compile - Compiles an expression.
 * @returns The message, or the dynamic error a value raised.
 */
function messageText(
  parts: readonly MessagePart[],
  context: Context,
  compile: (source: string) => Expr,
): XPathResult<string> {
  let result = '';
  // Whether the message so far ends with a space a literal part wrote, or is empty.
  let open = true;
  for (const part of parts) {
    let piece: string;
    if (typeof part === 'string') {
      piece = open && part.startsWith(' ') ? part.slice(1) : part;
    } else {
      const value = text([part], context, compile);
      if (!value.ok) {
        return value;
      }
      piece = value.value;
    }
    result += piece;
    if (piece !== '') {
      open = typeof part === 'string' && piece.endsWith(' ');
    }
  }
  return { ok: true, value: open && result.endsWith(' ') ? result.slice(0, -1) : result };
}

/**
 * The text of message parts: the literal parts, and each value as `xsl:value-of` writes it.
 *
 * @param parts - The parts.
 * @param context - Where the values are evaluated.
 * @param compile - Compiles an expression.
 * @returns The text, or the dynamic error a value raised.
 */
function text(
  parts: readonly MessagePart[],
  context: Context,
  compile: (source: string) => Expr,
): XPathResult<string> {
  let result = '';
  for (const part of parts) {
    if (typeof part === 'string') {
      result += part;
    } else {
      const value = evaluateXPath(compile(part.select), context);
      if (!value.ok) {
        return value;
      }
      result += atomize(value.value).map(stringOf).join(' ');
    }
  }
  return { ok: true, value: result };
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

/* v8 ignore start -- @preserve: the command-line entry point. */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const [type, table] of Object.entries(OIOUBL_RULES.documents)) {
    const rules = table.patterns.flat();
    console.log(
      `${type}: ${String(table.patterns.length)} patterns, ${String(rules.length)} rules, ${String(rules.reduce((total, rule) => total + rule.checks.length, 0))} checks, ${String(table.unapplied.length)} rules in a pattern the stylesheet never applies`,
    );
  }
  const files = process.argv.slice(2);
  const documents =
    files.length === 0
      ? oioublExamples()
      : files.map((file) => ({ name: file, xml: readFileSync(file, 'utf8') }));
  for (const document of documents) {
    const started = performance.now();
    const run = runOioublRules(oioublDocumentType(document.xml), document.xml);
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
