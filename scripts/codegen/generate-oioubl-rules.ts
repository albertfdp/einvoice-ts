/**
 * Generates the OIOUBL 2.1 rule table, `packages/validator/src/generated/oioubl.rules.generated.ts`,
 * from the compiled Schematron stylesheets of the pinned release
 * (`Stylesheets/OIOUBL_{Invoice,CreditNote}_Schematron.xsl` of the `oioubl` spec source), in the
 * shape of `packages/validator/src/rule-table.ts`.
 *
 * The compiled stylesheets are the parity target, not the `.sch` sources: the sources carry
 * defects the official compiler tolerates (an `sch:extends` of an undefined abstract rule, a
 * commented-out phase entry, a rule outside any pattern), and the stylesheets are what the
 * official pipeline runs. They are read, never run. Every construct of the skeleton's output is
 * recognised, or the generator fails naming it and its rule. A self-check then fails the run
 * unless there is one check per `<Error>` site of each stylesheet and every XPath compiles with
 * the validator's evaluator.
 *
 * The table is never committed. The OIOUBL Schematron's licence is open (#92) and this repository
 * is public, so the file is gitignored like `spec/vendor`: `pnpm codegen` writes it, and CI's setup
 * runs `pnpm codegen --uncommitted` after fetching the spec.
 */
import { parseXml, XmlElement, XmlText } from '@rgrove/parse-xml';
import { brotliCompressSync, constants } from 'node:zlib';

import type {
  MessagePart,
  RuleTable,
  RuleTables,
  TableBranch,
  TableCheck,
  TableRule,
  TableVariable,
} from '../../packages/validator/src/rule-table.ts';
import type { Generator } from '../lib/codegen.ts';

import { XPathStaticError } from '../../packages/validator/src/xpath/errors.ts';
import { compileXPath } from '../../packages/validator/src/xpath/syntax.ts';
import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { NEVER_COMMIT_MARK, OIOUBL_RULES_PATH } from '../lib/generated-paths.ts';
import { readSpecFile, SPEC_VERSIONS, specProvenance } from '../lib/spec-files.ts';
import { OIOUBL_NOTICE } from './lib/notices.ts';
import { compareRuleIds } from './lib/sch.ts';

const GENERATOR = 'scripts/codegen/generate-oioubl-rules.ts';

/** The compiled stylesheet of each document type, as a path of the `oioubl` spec source. */
export const OIOUBL_STYLESHEETS = {
  CreditNote: 'Stylesheets/OIOUBL_CreditNote_Schematron.xsl',
  Invoice: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
} as const;

/** A document type of the OIOUBL table. */
export type OioublDocumentType = keyof typeof OIOUBL_STYLESHEETS;

/** A rule as a stylesheet holds it, its checks inline. */
export interface StylesheetRule {
  /** The checks, in stylesheet order. */
  readonly checks: readonly TableCheck[];
  /** The XSLT match pattern. */
  readonly context: string;
  /** The variables, in order. */
  readonly lets: readonly TableVariable[];
}

/** What a compiled stylesheet holds, before the checks of the stylesheets are pooled. */
export interface StylesheetRules {
  /** The `<Error>` elements anywhere in the stylesheet: one per check site. */
  readonly errorSites: number;
  /** The top-level variables, in stylesheet order. */
  readonly globals: readonly TableVariable[];
  /** The prefixes the stylesheet element declares. */
  readonly namespaces: Readonly<Record<string, string>>;
  /** The patterns, in the order the root template applies them, each its rules by priority. */
  readonly patterns: readonly (readonly StylesheetRule[])[];
  /** The rules of the modes the root template never applies. */
  readonly unapplied: readonly StylesheetRule[];
}

/** The mode of a pattern's templates. */
const RULE_MODE = /^M\d+$/u;

/** The skeleton's default templates of a pattern's mode: text suppression and traversal. */
const DEFAULT_TEMPLATES: ReadonlySet<string> = new Set(['@*|node()', 'text()']);

/** What a rule template applies last, to visit the rest of the document in its mode. */
const TRAVERSAL = '@*|*|comment()|processing-instruction()';

/** The test of the `xsl:if` inside a group check, whitespace removed. */
const DUPLICATE_GROUP = 'count(current-group())>1';

/** The skeleton's `<Xpath>`, as {@link signature} writes it: `/name[position]` per ancestor. */
const LOCATION =
  'xsl:for-each(ancestor-or-self::*){/xsl:value-of(name()){}[xsl:value-of(count(preceding-sibling::*[name(.)=name(current())])+1){}]}';

/** A rule id, the bracketed prefix of a message. */
const RULE_ID = /^\[([^\]\s]+)\]\s*/u;

/** Reports a problem where it was found. */
type Fail = (problem: string) => never;

/**
 * Reads the rules of a compiled OIOUBL stylesheet: the skeleton's output, recognised construct by
 * construct.
 *
 * @param xsl - The stylesheet.
 * @param file - Its name, for errors.
 * @returns What it holds.
 * @throws {Error} When the stylesheet has a construct the reader does not know, naming it and its
 *   rule.
 * @example
 * ```ts
 * readCompiledSchematron(readSpecFile('oioubl', OIOUBL_STYLESHEETS.Invoice), 'Invoice');
 * ```
 */
export function readCompiledSchematron(xsl: string, file: string): StylesheetRules {
  const { root } = parseXml(xsl);
  if (root?.name !== 'xsl:stylesheet') {
    throw new Error(`${file}: not an XSLT stylesheet: <${String(root?.name)}>.`);
  }
  const top = elements(root);
  const unknown = top.find(
    (child) => !['xsl:output', 'xsl:template', 'xsl:variable'].includes(child.name),
  );
  if (unknown !== undefined) {
    throw new Error(`${file}: unsupported top-level <${unknown.name}>.`);
  }
  const globals: TableVariable[] = [];
  for (const child of top.filter((entry) => entry.name === 'xsl:variable')) {
    const global = readVariable(child, (problem) => {
      throw new Error(`${file}: ${problem} in the globals.`);
    });
    if (globals.some((entry) => entry.name === global.name)) {
      throw new Error(`${file}: the global $${global.name} is declared twice.`);
    }
    globals.push(global);
  }
  const names = new Set(globals.map((entry) => entry.name));
  const order: string[] = [];
  const modes = new Map<string, { priority: number; rule: StylesheetRule }[]>();
  for (const template of top.filter((entry) => entry.name === 'xsl:template')) {
    const { match, mode } = template.attributes;
    if (mode === undefined) {
      if (match === '/') {
        order.push(...rootOrder(template, file));
      }
    } else if (RULE_MODE.test(mode)) {
      if (match === undefined) {
        throw new Error(`${file}: a template of mode ${mode} without a match pattern.`);
      }
      const priority = Number(template.attributes['priority']);
      if (priority > 0) {
        const rules = modes.get(mode) ?? [];
        const other = rules.find((entry) => entry.priority === priority);
        if (other !== undefined) {
          throw new Error(
            `${file}: the rules for ${other.rule.context} and ${match} of mode ${mode} share priority ${String(priority)}.`,
          );
        }
        const rule = readRule(template, { context: match, mode }, file, names);
        modes.set(mode, [...rules, { priority, rule }]);
      } else if (!DEFAULT_TEMPLATES.has(match)) {
        throw new Error(`${file}: unsupported default template ${match} in mode ${mode}.`);
      }
    }
  }
  if (order.length === 0) {
    throw new Error(`${file}: no root template (match="/" without a mode) applying a pattern.`);
  }
  const duplicate = order.find((mode, index) => order.indexOf(mode) !== index);
  if (duplicate !== undefined) {
    throw new Error(`${file}: the root template applies mode ${duplicate} twice.`);
  }
  const rulesOf = (mode: string): StylesheetRule[] =>
    (modes.get(mode) ?? []).toSorted((a, b) => b.priority - a.priority).map(({ rule }) => rule);
  return {
    errorSites: descendants(root).filter((element) => element.name === 'Error').length,
    globals,
    namespaces: Object.fromEntries(
      Object.entries(root.attributes)
        .filter(([name]) => name.startsWith('xmlns:'))
        .map(([name, uri]): [string, string] => [name.slice('xmlns:'.length), uri])
        .toSorted(([a], [b]) => (a < b ? -1 : 1)),
    ),
    patterns: order.map(rulesOf),
    unapplied: [...modes.keys()].filter((mode) => !order.includes(mode)).flatMap(rulesOf),
  };
}

/**
 * The modes the root template applies, in order.
 *
 * @param template - The root template.
 * @param file - The stylesheet's name, for errors.
 * @returns The modes.
 * @throws {Error} When the root template applies a mode to something other than the document.
 */
function rootOrder(template: XmlElement, file: string): string[] {
  return descendants(template)
    .filter((element) => element.name === 'xsl:apply-templates')
    .map((element) => {
      const { mode, select } = element.attributes;
      if (select !== '/' || mode === undefined) {
        throw new Error(
          `${file}: unsupported <xsl:apply-templates select="${String(select)}" mode="${String(mode)}"> in the root template.`,
        );
      }
      return mode;
    });
}

/**
 * Reads a rule template.
 *
 * @param template - The `xsl:template`.
 * @param of - Its pattern and mode.
 * @param of.context - Its match pattern.
 * @param of.mode - Its mode.
 * @param file - The stylesheet's name, for errors.
 * @param globals - The names of the globals, which no variable of the rule may shadow.
 * @returns The rule.
 * @throws {Error} When the template holds an instruction the reader does not know.
 */
function readRule(
  template: XmlElement,
  { context, mode }: { context: string; mode: string },
  file: string,
  globals: ReadonlySet<string>,
): StylesheetRule {
  const fail: Fail = (problem) => {
    throw new Error(`${file}: ${problem} in the rule for ${context}.`);
  };
  const children = elements(template);
  const last = children.at(-1);
  if (
    last?.name !== 'xsl:apply-templates' ||
    last.attributes['select'] !== TRAVERSAL ||
    last.attributes['mode'] !== mode
  ) {
    throw new Error(
      `${file}: the rule for ${context} does not end with the traversal of mode ${mode}.`,
    );
  }
  const names = new Set(globals);
  const lets: TableVariable[] = [];
  const checks: TableCheck[] = [];
  for (const child of children.slice(0, -1)) {
    if (child.name === 'xsl:variable') {
      const variable = readVariable(child, fail);
      if (names.has(variable.name)) {
        fail(`$${variable.name} shadows another variable`);
      }
      names.add(variable.name);
      lets.push(variable);
    } else {
      checks.push(readCheck(child, fail));
    }
  }
  return { checks, context, lets };
}

/**
 * Reads an assert, a report or a group check.
 *
 * @param element - The `xsl:choose`, `xsl:if` or `xsl:for-each-group`.
 * @param fail - Reports a problem.
 * @returns The check.
 */
function readCheck(element: XmlElement, fail: Fail): TableCheck {
  const content = elements(element);
  switch (element.name) {
    case 'xsl:choose': {
      const [when, otherwise, ...rest] = content;
      if (
        when?.name !== 'xsl:when' ||
        when.children.length > 0 ||
        otherwise?.name !== 'xsl:otherwise' ||
        rest.length > 0
      ) {
        return fail('unsupported <xsl:choose>');
      }
      const error = onlyError(elements(otherwise)) ?? fail('unsupported <xsl:choose>');
      const test = attribute(when, 'test', fail);
      const { id, message, severity } = readError(error, fail);
      return { id, kind: 'assert', message, severity, test };
    }
    case 'xsl:for-each-group': {
      const [inner, ...rest] = content;
      if (
        inner?.name !== 'xsl:if' ||
        rest.length > 0 ||
        compact(attribute(inner, 'test', fail)) !== DUPLICATE_GROUP
      ) {
        return fail('unsupported <xsl:for-each-group>');
      }
      const error = onlyError(elements(inner)) ?? fail('unsupported <xsl:for-each-group>');
      const groupBy = attribute(element, 'group-by', fail);
      const select = attribute(element, 'select', fail);
      const { id, message, severity } = readError(error, fail);
      return { groupBy, id, kind: 'group', message, select, severity };
    }
    case 'xsl:if': {
      // One report also writes its message as a stray `<Description>` before its `<Error>`.
      const error =
        onlyError(content.filter((child) => child.name !== 'Description')) ??
        fail('unsupported <xsl:if>');
      const test = attribute(element, 'test', fail);
      const { id, message, severity } = readError(error, fail);
      return { id, kind: 'report', message, severity, test };
    }
    default: {
      return fail(`unsupported <${element.name}>`);
    }
  }
}

/**
 * An attribute the reader needs.
 *
 * @param element - The element.
 * @param name - The attribute's name.
 * @param fail - Reports a problem.
 * @returns Its value.
 */
function attribute(element: XmlElement, name: string, fail: Fail): string {
  return element.attributes[name] ?? fail(`<${element.name}> without @${name}`);
}

/**
 * The `<Error>` a check writes, when it is the only element there.
 *
 * @param content - The elements.
 * @returns The `<Error>`, or nothing.
 */
function onlyError(content: readonly XmlElement[]): undefined | XmlElement {
  const [error, ...rest] = content;
  return error?.name === 'Error' && rest.length === 0 ? error : undefined;
}

/**
 * Reads what a check reports: its id, severity and message, checking that it locates its node as
 * the skeleton does.
 *
 * @param error - The `<Error>`.
 * @param fail - Reports a problem.
 * @returns The id, the message parts and the severity.
 */
function readError(
  error: XmlElement,
  fail: Fail,
): { id: string; message: MessagePart[]; severity: TableCheck['severity'] } {
  const description = elements(error).find((child) => child.name === 'Description');
  const first = description?.children[0];
  const lead = first instanceof XmlText ? first.text : '';
  const id = RULE_ID.exec(lead.trim())?.[1];
  if (description === undefined || id === undefined) {
    // The message is OIOUBL text, so the error names the rule and never quotes it.
    return fail('a message without a bracketed rule id');
  }
  if (!/^(?:F-|W-|OIOUBL-Common-GP)/u.test(id)) {
    return fail(`rule id ${id} is neither F-, W- nor OIOUBL-Common-GP`);
  }
  const location = elements(error).find((child) => child.name === 'Xpath');
  if (location === undefined || signature(location) !== LOCATION) {
    return fail(`${id} does not locate its node as the skeleton does`);
  }
  const parts = readParts(description, `the message of ${id}`, fail);
  return {
    id,
    message: collapseMessage(parts),
    // An id without the F- or W- letter (OIOUBL-Common-GP*) counts as fatal: the stylesheet
    // writes every failed check as an `<Error>`, and only the letter marks a warning.
    severity: id.startsWith('W-') ? 'warning' : 'fatal',
  };
}

/**
 * The parts of a sequence constructor of text, `xsl:text` and `xsl:value-of`, as XSLT reads it:
 * whitespace-only text between instructions is dropped, the rest is kept as written, and
 * adjacent text is merged.
 *
 * @param element - The element holding the constructor.
 * @param what - What it is, for errors.
 * @param fail - Reports a problem.
 * @returns The parts.
 */
function readParts(element: XmlElement, what: string, fail: Fail): MessagePart[] {
  const parts: MessagePart[] = [];
  for (const child of element.children) {
    let part: MessagePart | undefined;
    if (child instanceof XmlText) {
      part = child.text.trim() === '' ? undefined : child.text;
    } else if (child instanceof XmlElement) {
      if (child.name === 'xsl:text') {
        part = child.text;
      } else if (child.name === 'xsl:value-of') {
        part = { select: attribute(child, 'select', fail) };
      } else {
        fail(`unsupported <${child.name}> in ${what}`);
      }
    }
    const previous = parts.at(-1);
    if (typeof part === 'string' && typeof previous === 'string') {
      parts[parts.length - 1] = previous + part;
    } else if (part !== undefined) {
      parts.push(part);
    }
  }
  return parts;
}

/**
 * A message's parts with their whitespace collapsed, the message trimmed and its `[id]` prefix
 * dropped.
 *
 * @param parts - The parts, the first being the text that starts with the id.
 * @returns The message.
 */
function collapseMessage(parts: readonly MessagePart[]): MessagePart[] {
  const collapsed = parts.map((part, index) => {
    if (typeof part !== 'string') {
      return part;
    }
    let text = part.replaceAll(/\s+/gu, ' ');
    if (index === 0) {
      text = text.trimStart().replace(RULE_ID, '');
    }
    return index === parts.length - 1 ? text.trimEnd() : text;
  });
  return collapsed.filter((part) => part !== '');
}

/**
 * Reads an `xsl:variable`: an XPath, or an `xsl:choose` of text and values.
 *
 * @param element - The element.
 * @param fail - Reports a problem.
 * @returns The variable.
 */
function readVariable(element: XmlElement, fail: Fail): TableVariable {
  const name = attribute(element, 'name', fail);
  const select = element.attributes['select'];
  const content = elements(element);
  if (select !== undefined && element.children.length === 0) {
    return { name, select };
  }
  const [choose, ...rest] = content;
  if (select !== undefined || choose?.name !== 'xsl:choose' || rest.length > 0) {
    return fail(`unsupported content of $${name}`);
  }
  const choices: TableBranch[] = elements(choose).map((branch) => {
    const value = readParts(branch, `$${name}`, fail);
    const test = branch.attributes['test'];
    if (branch.name === 'xsl:when' && test !== undefined) {
      return { test, value };
    }
    return branch.name === 'xsl:otherwise'
      ? { value }
      : fail(`unsupported <${branch.name}> in $${name}`);
  });
  return { choose: choices, name };
}

/**
 * Checks what a stylesheet was read as: one check per `<Error>` site, and every XPath (contexts,
 * variables, tests, group selections and keys, message values) compiling with the validator's
 * evaluator.
 *
 * @param rules - What the stylesheet holds.
 * @param file - Its name, for errors.
 * @throws {Error} When the counts differ, or an XPath does not compile, naming the construct the
 *   evaluator lacks and the rule it is in.
 * @example
 * ```ts
 * selfCheck(readCompiledSchematron(xsl, 'Invoice'), 'Invoice');
 * ```
 */
export function selfCheck(rules: StylesheetRules, file: string): void {
  const all = [...rules.patterns.flat(), ...rules.unapplied];
  const sites = all.reduce((total, rule) => total + rule.checks.length, 0);
  if (sites !== rules.errorSites) {
    throw new Error(
      `${file}: ${String(sites)} checks read, but the stylesheet has ${String(rules.errorSites)} <Error> sites.`,
    );
  }
  const compile = (where: string, sources: readonly string[]): void => {
    for (const source of sources) {
      try {
        compileXPath(source, rules.namespaces);
      } catch (error) {
        /* v8 ignore next 3 -- @preserve: compileXPath throws only XPathStaticError. */
        if (!(error instanceof XPathStaticError)) {
          throw error;
        }
        // A syntax error quotes the whole expression, which is OIOUBL text: the run's output goes
        // to public CI logs, so the error says where and why, never what.
        const reason = error.message.replaceAll(JSON.stringify(source), 'the expression');
        throw new Error(`${file}: ${where} does not compile: ${reason} (${error.code})`, {
          cause: error,
        });
      }
    }
  };
  for (const global of rules.globals) {
    compile(`the global $${global.name}`, expressions(global));
  }
  for (const rule of all) {
    const where = `of the rule for ${rule.context}`;
    compile(`the context ${where}`, [rule.context]);
    for (const variable of rule.lets) {
      compile(`$${variable.name} ${where}`, expressions(variable));
    }
    for (const check of rule.checks) {
      compile(`${check.id} ${where}`, expressions(check));
    }
  }
}

/**
 * The XPaths of a variable or a check.
 *
 * @param entry - The variable or check.
 * @returns Its expressions.
 */
function expressions(entry: TableCheck | TableVariable): string[] {
  const values = (parts: readonly MessagePart[]): string[] =>
    parts.flatMap((part) => (typeof part === 'string' ? [] : [part.select]));
  if ('choose' in entry) {
    return entry.choose.flatMap((branch) => [
      ...(branch.test === undefined ? [] : [branch.test]),
      ...values(branch.value),
    ]);
  }
  if ('name' in entry) {
    return [entry.select];
  }
  return [
    ...(entry.kind === 'group' ? [entry.select, entry.groupBy] : [entry.test]),
    ...values(entry.message),
  ];
}

/**
 * Pools the checks of several stylesheets: each distinct check is held once, in id order, and the
 * rules refer to it by index.
 *
 * @param documents - What each document type's stylesheet holds.
 * @param ruleset - The ruleset and release, e.g. `oioubl@1.17.2`.
 * @returns The tables.
 * @example
 * ```ts
 * poolChecks({ CreditNote: creditNote, Invoice: invoice }, 'oioubl@1.17.2');
 * ```
 */
export function poolChecks<Document extends string>(
  documents: Readonly<Record<Document, StylesheetRules>>,
  ruleset: string,
): RuleTables<Document> {
  const types = (Object.keys(documents) as Document[]).toSorted();
  const keyed = new Map<string, TableCheck>();
  for (const type of types) {
    const { patterns, unapplied } = documents[type];
    for (const check of [...patterns.flat(), ...unapplied].flatMap((rule) => rule.checks)) {
      keyed.set(JSON.stringify(check), check);
    }
  }
  const pool = [...keyed].toSorted(
    ([a, one], [b, other]) => compareRuleIds(one.id, other.id) || (a < b ? -1 : 1),
  );
  const order = pool.map(([key]) => key);
  const tableRule = (rule: StylesheetRule): TableRule => ({
    checks: rule.checks.map((check) => order.indexOf(JSON.stringify(check))),
    context: rule.context,
    lets: rule.lets,
  });
  const table = (rules: StylesheetRules): RuleTable => ({
    globals: rules.globals,
    namespaces: rules.namespaces,
    patterns: rules.patterns.map((pattern) => pattern.map(tableRule)),
    unapplied: rules.unapplied.map(tableRule),
  });
  return {
    checks: pool.map(([, check]) => check),
    documents: Object.fromEntries(types.map((type) => [type, table(documents[type])])) as Record<
      Document,
      RuleTable
    >,
    ruleset,
  };
}

/**
 * The rule tables of the pinned OIOUBL release, read from both stylesheets and self-checked.
 *
 * @returns The tables.
 * @throws {Error} When the `oioubl` source has not been fetched, or a stylesheet fails its
 *   self-check.
 * @example
 * ```ts
 * oioublRuleTables().documents.Invoice.patterns.length;
 * ```
 */
export function oioublRuleTables(): RuleTables<OioublDocumentType> {
  const read = (type: OioublDocumentType): StylesheetRules => {
    const path = OIOUBL_STYLESHEETS[type];
    const rules = readCompiledSchematron(readSpecFile('oioubl', path), path);
    selfCheck(rules, path);
    return rules;
  };
  return poolChecks(
    { CreditNote: read('CreditNote'), Invoice: read('Invoice') },
    `oioubl@${SPEC_VERSIONS.oioubl.version}`,
  );
}

/**
 * Renders `oioubl.rules.generated.ts`, marked with `NEVER_COMMIT_MARK` in its header and on its
 * last line, so a copy is recognised by its content whatever its name.
 *
 * @param tables - The tables.
 * @param header - Where they come from.
 * @param header.provenance - `<origin>@<revision> (<version>)` of the source.
 * @param header.sources - The stylesheets they were read from.
 * @returns The module source, before oxfmt.
 * @example
 * ```ts
 * renderOioublRules(oioublRuleTables(), { provenance: specProvenance('oioubl'), sources });
 * ```
 */
export function renderOioublRules(
  tables: RuleTables<OioublDocumentType>,
  header: { provenance: string; sources: string },
): string {
  return [
    `// AUTO-GENERATED from ${header.provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${header.sources}.`,
    `// ${OIOUBL_NOTICE}`,
    `// ${NEVER_COMMIT_MARK}: the pre-commit guard rejects any file holding this mark.`,
    '',
    "import type { RuleTables } from '../rule-table';",
    '',
    '/**',
    ' * The OIOUBL 2.1 rules of the pinned release, read from its compiled Schematron stylesheets:',
    ' * one table per document type, over one pool of checks. Never committed or published.',
    ' *',
    ' * @example',
    ' * ```ts',
    ' * OIOUBL_RULES.documents.Invoice.patterns; // the patterns, in the order the stylesheet runs them',
    ' * ```',
    ' */',
    `export const OIOUBL_RULES: RuleTables<'CreditNote' | 'Invoice'> = ${JSON.stringify(tables)};`,
    '',
    `// ${NEVER_COMMIT_MARK}`,
    '',
  ].join('\n');
}

/**
 * The size of a module, raw and compressed with brotli at its highest quality.
 *
 * @param source - The module.
 * @returns The sizes in bytes.
 * @example
 * ```ts
 * tableSize(source); // { brotli: 30123, raw: 412345 }
 * ```
 */
export function tableSize(source: string): { brotli: number; raw: number } {
  return {
    brotli: brotliCompressSync(source, {
      params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
    }).length,
    raw: Buffer.byteLength(source),
  };
}

/**
 * The structure of an element as a string, whitespace removed: its text, and each child element
 * as `name(select){content}`.
 *
 * @param element - The element.
 * @returns The signature.
 */
function signature(element: XmlElement): string {
  return compact(
    element.children
      .map((child) =>
        child instanceof XmlElement
          ? `${child.name}(${child.attributes['select'] ?? ''}){${signature(child)}}`
          : child instanceof XmlText
            ? child.text
            : '',
      )
      .join(''),
  );
}

/**
 * A string without its whitespace.
 *
 * @param text - The string.
 * @returns It, whitespace removed.
 */
function compact(text: string): string {
  return text.replaceAll(/\s+/gu, '');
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
 * The size of a byte count in kB, as `size-limit` prints it.
 *
 * @param bytes - The count.
 * @returns It in kB, two decimals.
 */
function kB(bytes: number): string {
  return (bytes / 1000).toFixed(2);
}

/**
 * The OIOUBL rule-table generator, as `scripts/codegen.ts` runs it. Its output stays out of git.
 */
export const generateOioublRules: Generator = {
  name: 'oioubl-rules',
  outputs: [OIOUBL_RULES_PATH],
  uncommitted: true,

  /** @inheritDoc */
  async run() {
    const tables = oioublRuleTables();
    const source = await formatGenerated(
      OIOUBL_RULES_PATH,
      renderOioublRules(tables, {
        provenance: specProvenance('oioubl'),
        sources: Object.values(OIOUBL_STYLESHEETS).join(', '),
      }),
    );
    await writeGenerated(OIOUBL_RULES_PATH, source);
    const module = tableSize(source);
    const data = tableSize(JSON.stringify(tables));
    console.log(
      `${OIOUBL_RULES_PATH}: ${String(tables.checks.length)} distinct checks; module ${kB(module.raw)} kB, ${kB(module.brotli)} kB brotli; data as compact JSON ${kB(data.raw)} kB, ${kB(data.brotli)} kB brotli`,
    );
    return [OIOUBL_RULES_PATH];
  },
};
