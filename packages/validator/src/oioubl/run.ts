/**
 * Running a rule table over a document's tree with the semantics of the compiled stylesheet it
 * was read from (`rule-table.ts`): the patterns in stylesheet order; in each, every element and
 * attribute in document order, after the document node, checked by the first rule (highest
 * priority) whose context matches it; an assert fails when its test is false, a report when it is
 * true, and a group check once per group of more than one node.
 *
 * A message is the text Saxon writes for it with the stylesheet's own whitespace collapsed: each
 * run of whitespace the stylesheet writes is one space, none at either end of the message, and a
 * value is written as it is. Saxon writes a value between the line break and indentation of the
 * text around it, so an empty value leaves one run of the stylesheet's whitespace there, one
 * space, and a message ending with an empty value ends with no space.
 *
 * A dynamic error (`FORG0001` for a cast that fails, ...) stops Saxon's run of the stylesheet, so
 * the official verdict rejects the document. The run here goes on, and returns each error as a
 * finding of the check that raised it, so that the caller reports it and the other checks too.
 */
import type { UblDocumentNode, UblElement, UblNode, UblTree } from '../../../core/src/tree';
import type { MessagePart, RuleTables, TableCheck, TableRule, TableVariable } from '../rule-table';
import type { XPathDynamicError } from '../xpath/errors';
import type { XPathResult } from '../xpath/evaluate';
import type { Expr } from '../xpath/syntax';
import type { Item, Sequence } from '../xpath/values';

import { evaluateBoolean, evaluateXPath } from '../xpath/evaluate';
import { compileXPath } from '../xpath/syntax';
import { atomize, isNode, stringOf } from '../xpath/values';

/** The variables in scope, by name. */
type Variables = (name: string) => undefined | XPathResult<Sequence>;

/** Where an expression is evaluated. */
interface Context {
  /** The context item. */
  readonly item: Item;
  /** The variables in scope. */
  readonly variable: Variables;
}

/**
 * A check that failed on a node, or raised a dynamic error there.
 *
 * @example
 * ```ts
 * const finding: TableFinding = { check, message: 'Invalid currency', node, rule };
 * ```
 */
export interface TableFinding {
  /** The check. For a rule context that raised an error, the rule's first check. */
  readonly check: TableCheck;
  /** The dynamic error it raised, when it raised one. */
  readonly error?: XPathDynamicError;
  /**
   * The message with its values filled in; for an error, the message without the values. A value
   * that raises an error is left empty, and the error is a finding of its own.
   */
  readonly message: string;
  /**
   * Where it reports: the rule's context node, or a group's first node; the document node for a
   * rule context that raised an error.
   */
  readonly node: UblNode;
  /** The rule the check belongs to. */
  readonly rule: TableRule;
}

/**
 * What a run found.
 *
 * @example
 * ```ts
 * const run: TableRun = runRuleTable(OIOUBL_RULES, 'Invoice', tree);
 * run.findings.length; // 0 for a valid document
 * ```
 */
export interface TableRun {
  /** How many checks were evaluated. */
  readonly checks: number;
  /** The failed checks and the dynamic errors, in the order the stylesheet meets them. */
  readonly findings: readonly TableFinding[];
}

/**
 * Runs the rule table of a document type over a document's tree.
 *
 * @param tables - The rule tables of a release.
 * @param type - The document type, whose table runs.
 * @param tree - The document.
 * @returns The failed checks and dynamic errors, and how many checks ran.
 * @throws {Error} When a rule refers to a check the tables lack, which a generated table never
 *   does.
 * @example
 * ```ts
 * runRuleTable(OIOUBL_RULES, 'Invoice', parse(xml).tree).findings.map((finding) => finding.check.id);
 * ```
 */
export function runRuleTable<Document extends string>(
  tables: RuleTables<Document>,
  type: Document,
  tree: UblTree,
): TableRun {
  const table = tables.documents[type];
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
  const checkOf = (rule: TableRule, at: number, pooled: number): TableCheck => {
    const check = tables.checks[pooled];
    if (check === undefined) {
      const place = `${type} rule ${String(at + 1)}.${String(rule.checks.indexOf(pooled) + 1)}`;
      throw new Error(`${place} refers to check ${String(pooled)}, which the table lacks.`);
    }
    return check;
  };
  const globals = scope(table.globals, tree.document, undefined, compile);
  const visited = walk(tree);
  const findings: TableFinding[] = [];
  let checks = 0;
  for (const pattern of table.patterns) {
    // The first rule of the pattern each node matches, by its position: a rule whose context is
    // a path of element names is matched from the node up, and any other selects its nodes.
    const owner = new Map<UblNode, number>();
    const named = new Map<string, { readonly at: number; readonly path: NamePath }[]>();
    for (const [at, rule] of pattern.entries()) {
      const path = namePath(compile(rule.context));
      if (path !== undefined) {
        named.set(path.last, [...(named.get(path.last) ?? []), { at, path: path.names }]);
        continue;
      }
      const select = rule.context.startsWith('/') ? rule.context : `//(${rule.context})`;
      const matched = evaluateXPath(compile(select), { item: tree.document, variable: globals });
      if (!matched.ok) {
        const [first = -1] = rule.checks;
        findings.push({
          check: checkOf(rule, at, first),
          error: matched.error,
          message: matched.error.message,
          node: tree.document,
          rule,
        });
        continue;
      }
      for (const node of matched.value.filter(isNode)) {
        if (!owner.has(node)) {
          owner.set(node, at);
        }
      }
    }
    for (const node of visited) {
      let at = owner.get(node) ?? pattern.length;
      const candidates = node.kind === 'element' ? named.get(node.local) : undefined;
      const match = candidates?.find(
        (candidate) => candidate.at < at && matchesPath(node, candidate.path),
      );
      at = match?.at ?? at;
      const rule = pattern[at];
      if (rule === undefined) {
        continue;
      }
      const context = { item: node, variable: scope(rule.lets, node, globals, compile) };
      for (const pooled of rule.checks) {
        const check = checkOf(rule, at, pooled);
        checks += 1;
        const fired = fires(check, context, compile);
        if (!fired.ok) {
          findings.push({ check, error: fired.error, message: fired.error.message, node, rule });
          continue;
        }
        for (const at of fired.value) {
          const message = messageText(check.message, { ...context, item: at }, compile);
          findings.push({ check, message: message.text, node: at, rule });
          if (message.error !== undefined) {
            findings.push({
              check,
              error: message.error,
              message: message.error.message,
              node: at,
              rule,
            });
          }
        }
      }
    }
  }
  return { checks, findings };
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
    return {
      ok: true,
      value: [...groups.values()].flatMap((group) => (group.length > 1 ? group.slice(0, 1) : [])),
    };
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
      parent: document as UblDocumentNode,
      start: 0,
      value: content.value,
    });
  }
  return { ok: true, value: [document as UblDocumentNode] };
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
 * @returns The message, a value that raised an error left empty, and the first such error.
 */
function messageText(
  parts: readonly MessagePart[],
  context: Context,
  compile: (source: string) => Expr,
): { error?: XPathDynamicError; text: string } {
  let result = '';
  let error: undefined | XPathDynamicError;
  // Whether the message so far ends with a space a literal part wrote, or is empty.
  let open = true;
  for (const part of parts) {
    let piece: string;
    if (typeof part === 'string') {
      piece = open && part.startsWith(' ') ? part.slice(1) : part;
    } else {
      const value = text([part], context, compile);
      error ??= value.ok ? undefined : value.error;
      piece = value.ok ? value.value : '';
    }
    result += piece;
    if (piece !== '') {
      open = typeof part === 'string' && piece.endsWith(' ');
    }
  }
  const message = open && result.endsWith(' ') ? result.slice(0, -1) : result;
  return error === undefined ? { text: message } : { error, text: message };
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
 * The nodes the skeleton visits, in document order: the document node, then every element and
 * its attributes.
 *
 * @param tree - The document.
 * @returns The nodes.
 */
function walk(tree: UblTree): UblNode[] {
  const nodes: UblNode[] = [tree.document];
  const pending: UblElement[] = [tree.root];
  for (let element = pending.pop(); element !== undefined; element = pending.pop()) {
    nodes.push(element);
    // One at a time: an argument spread of an element's attributes overflows the stack from
    // about 120,000 of them.
    for (const attribute of element.attributes) {
      nodes.push(attribute);
    }
    for (let at = element.children.length - 1; at >= 0; at -= 1) {
      const child = element.children[at];
      if (child?.kind === 'element') {
        pending.push(child);
      }
    }
  }
  return nodes;
}

/** The names of a path of element names on the child axis, the last step first. */
type NamePath = readonly { readonly local: string; readonly namespace: string }[];

/**
 * The names of a rule context that is a path of element names on the child axis
 * (`cac:InvoiceLine/cbc:ID`), which XSLT matches at an element whose own name and whose
 * ancestors' names are the path's, read from the element up.
 *
 * @param context - The compiled context.
 * @returns The local name of the last step, and the names, the last step first; `undefined` for
 *   any other context.
 */
function namePath(context: Expr): undefined | { readonly last: string; readonly names: NamePath } {
  if (context.kind !== 'path' || context.start !== 'context' || context.steps.length === 0) {
    return undefined;
  }
  const names: { local: string; namespace: string }[] = [];
  let last = '';
  for (const step of context.steps) {
    if (
      step.kind !== 'axis' ||
      step.axis !== 'child' ||
      step.predicates.length > 0 ||
      step.test.kind !== 'name' ||
      step.test.local === undefined ||
      step.test.namespace === undefined
    ) {
      return undefined;
    }
    names.unshift({ local: step.test.local, namespace: step.test.namespace });
    last = step.test.local;
  }
  return { last, names };
}

/**
 * Whether a node is matched by a path of element names.
 *
 * @param start - The node.
 * @param path - The names, the last step first.
 * @returns `true` when the node is an element, and it and its ancestors bear the path's names.
 */
function matchesPath(start: UblNode, path: NamePath): boolean {
  let node: UblNode = start;
  for (const { local, namespace } of path) {
    if (node.kind !== 'element' || node.local !== local || node.namespace !== namespace) {
      return false;
    }
    node = node.parent;
  }
  return true;
}
