/**
 * Reads a Schematron (`.sch`) file into the data the code generators work from: every `<assert>`
 * with the `<rule context>` it lives in, every `<let>` variable and the names of the embedded
 * `xsl:function`s.
 *
 * The file is parsed with a real XML parser rather than with regular expressions, for reasons that
 * both bite on the pinned files:
 *
 * - `@test` attributes contain unescaped `>` (`(. > 0) and (. &lt;= 9)`), so `<assert[^>]*>` ends
 *   the element in the wrong place;
 * - attribute order differs between the two files (`id flag test` in the CEN one, `id test flag`
 *   in the Peppol one);
 * - rules are *commented out* rather than deleted when they are withdrawn (`PEPPOL-COMMON-R048` in
 *   Peppol 3.0.21). They are recorded as `disabled` - they still have official test files, and
 *   silently dropping them would hide a rule that comes back in the next release.
 */
import { parseXml, XmlComment, XmlElement, XmlNode } from '@rgrove/parse-xml';

import { readSpecFile } from '../../lib/spec-files.ts';

/** The two Schematron files Peppol BIS Billing 3.0 ships. */
export type SchSource = 'cen' | 'peppol';

/** Where each Schematron file lives inside the pinned `peppol-bis` artefacts. */
export const SCH_FILES: Readonly<Record<SchSource, string>> = {
  cen: 'rules/sch/CEN-EN16931-UBL.sch',
  peppol: 'rules/sch/PEPPOL-EN16931-UBL.sch',
};

/** The Schematron files, in the order the generated tables list them. */
export const SCH_SOURCES: readonly SchSource[] = ['cen', 'peppol'];

/** Whether an assert is live in the pinned file or commented out. */
export type SchStatus = 'active' | 'disabled';

/** Where a `<let>` variable was declared, which is also how far it is visible. */
export type SchLetScope = 'pattern' | 'rule' | 'schema';

/** A `<let>` variable: an XPath expression bound to a name. */
export interface SchLet {
  /** Variable name, without the `$`. */
  readonly name: string;
  /** The element the variable was declared on. */
  readonly scope: SchLetScope;
  /** The XPath expression, with line breaks collapsed. */
  readonly value: string;
}

/** An `<assert>` together with the `<rule>` and `<pattern>` it belongs to. */
export interface SchAssert {
  /** `@context` of the enclosing `<rule>`, with line breaks collapsed. */
  readonly context: string;
  /** `@flag`, i.e. the severity the specification gives the rule. */
  readonly flag: string;
  /** `@id`, the rule identifier (`BR-CO-10`, `PEPPOL-COMMON-R056-1`, ...). */
  readonly id: string;
  /** The message shown to a user, whitespace-normalized, including its `[id]` prefix. */
  readonly message: string;
  /** `@id` of the enclosing `<pattern>`, when it has one. */
  readonly pattern: string | undefined;
  /** Whether the assert is live or commented out in the pinned file. */
  readonly status: SchStatus;
  /** `@test`, the XPath expression that must hold, with line breaks collapsed. */
  readonly test: string;
}

/** One parsed Schematron document. */
export interface SchDocument {
  /** Every assert, in document order, commented-out ones included. */
  readonly asserts: readonly SchAssert[];
  /**
   * The version the file states about itself, in the `Schematron version 1.3.15` comment above
   * its root element. The Peppol file does not carry one.
   */
  readonly declaredVersion: string | undefined;
  /** Names of the embedded XSLT functions (`u:gln`, `u:mod11`, ...), in document order. */
  readonly functions: readonly string[];
  /** Every `<let>` variable, in document order. */
  readonly lets: readonly SchLet[];
  /** `<title>` of the schema, empty when it has none. */
  readonly title: string;
}

/** Whitespace runs that contain a line break - the XML indentation of a wrapped expression. */
const WRAPPED = /[^\S\r\n]*[\r\n]+\s*/g;

/**
 * Collapses the line breaks an XML author used to wrap a long expression, and nothing else.
 *
 * Spaces *inside* the expression are load-bearing - `contains(' 380 381 ', ...)` is the Schematron
 * idiom for "one of these codes" - so only runs containing a line break are collapsed.
 *
 * @param text - Raw attribute value.
 * @returns The value on one line.
 * @example
 * ```ts
 * collapseLineBreaks("contains(' 1 2 ',\n   concat(.))"); // "contains(' 1 2 ', concat(.))"
 * ```
 */
export function collapseLineBreaks(text: string): string {
  return text.replace(WRAPPED, ' ').trim();
}

/**
 * Collapses every run of whitespace, the way a Schematron message is displayed.
 *
 * @param text - Raw element text.
 * @returns The text on one line.
 * @example
 * ```ts
 * normalizeSpace('  a\n\t b  c '); // 'a b c'
 * ```
 */
export function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Orders rule ids the way a reader expects: `BR-02` before `BR-10`, `BR-10` before `BR-CL-01`.
 *
 * @param a - First id.
 * @param b - Second id.
 * @returns A comparator result.
 * @example
 * ```ts
 * ['BR-10', 'BR-02'].sort(compareRuleIds); // ['BR-02', 'BR-10']
 * ```
 */
export function compareRuleIds(a: string, b: string): number {
  const left = a.match(/\d+|\D+/g) ?? [];
  const right = b.match(/\d+|\D+/g) ?? [];

  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const one = String(left[index]);
    const other = String(right[index]);
    if (one === other) {
      continue;
    }

    const numeric = /^\d/.test(one) && /^\d/.test(other);
    if (numeric) {
      return Number(one) - Number(other);
    }
    return one < other ? -1 : 1;
  }

  return left.length - right.length;
}

/** What the walker knows about where it is in the document. */
interface Scope {
  /** The innermost element that can hold a `<let>`. */
  readonly container: SchLetScope;
  /** `@id` of the enclosing `<pattern>`. */
  readonly pattern: string | undefined;
  /** `@context` of the enclosing `<rule>`. */
  readonly rule: string | undefined;
  /** Whether this subtree came out of a comment. */
  readonly status: SchStatus;
}

/** The document being built, before it is frozen into a {@link SchDocument}. */
interface Accumulator {
  /** Asserts collected so far. */
  readonly asserts: SchAssert[];
  /** XSLT function names collected so far. */
  readonly functions: string[];
  /** Variables collected so far. */
  readonly lets: SchLet[];
  /** The schema title, once seen. */
  title: string;
}

/**
 * The element children of an element, in document order.
 *
 * @param element - Parent element.
 * @returns The child elements.
 */
function childElements(element: XmlElement): XmlElement[] {
  return element.children.filter((child): child is XmlElement => child instanceof XmlElement);
}

/**
 * The comment children of an element, in document order.
 *
 * @param element - Parent element.
 * @returns The child comments.
 */
function childComments(element: XmlElement): XmlComment[] {
  return element.children.filter((child): child is XmlComment => child instanceof XmlComment);
}

/**
 * The `@context` of a `<rule>`.
 *
 * @param element - The `<rule>` element.
 * @param sourcePath - Path of the file, used in error messages.
 * @returns The context expression, with line breaks collapsed.
 * @throws {Error} When the rule has no `@context`.
 */
function ruleContext(element: XmlElement, sourcePath: string): string {
  const context = element.attributes['context'];
  if (context === undefined) {
    throw new Error(`${sourcePath}: a <rule> has no @context.`);
  }
  return collapseLineBreaks(context);
}

/**
 * Reads an `<assert>` into the accumulator.
 *
 * @param element - The `<assert>` element.
 * @param scope - Where the walker is.
 * @param accumulator - Collected document.
 * @param sourcePath - Path of the file, used in error messages.
 * @throws {Error} When the assert is outside a rule or misses `@id`, `@flag` or `@test`.
 */
function readAssert(
  element: XmlElement,
  scope: Scope,
  accumulator: Accumulator,
  sourcePath: string,
): void {
  const id = element.attributes['id'];
  if (id === undefined) {
    throw new Error(`${sourcePath}: an <assert> has no @id.`);
  }
  if (scope.rule === undefined) {
    throw new Error(`${sourcePath}: <assert> \`${id}\` is not inside a <rule>.`);
  }

  const flag = element.attributes['flag'];
  const test = element.attributes['test'];
  if (flag === undefined || test === undefined) {
    throw new Error(`${sourcePath}: <assert> \`${id}\` has no @flag or no @test.`);
  }

  accumulator.asserts.push({
    context: scope.rule,
    flag,
    id,
    message: normalizeSpace(element.text),
    pattern: scope.pattern,
    status: scope.status,
    test: collapseLineBreaks(test),
  });
}

/**
 * Reads a `<let>` into the accumulator.
 *
 * @param element - The `<let>` element.
 * @param scope - Where the walker is.
 * @param accumulator - Collected document.
 * @param sourcePath - Path of the file, used in error messages.
 * @throws {Error} When the variable has no `@name` or no `@value`.
 */
function readLet(
  element: XmlElement,
  scope: Scope,
  accumulator: Accumulator,
  sourcePath: string,
): void {
  const name = element.attributes['name'];
  const value = element.attributes['value'];
  if (name === undefined || value === undefined) {
    throw new Error(`${sourcePath}: a <let> has no @name or no @value.`);
  }

  accumulator.lets.push({ name, scope: scope.container, value: collapseLineBreaks(value) });
}

/**
 * Walks a live element, collecting what the generators need from it and from its children.
 *
 * @param element - The element to walk.
 * @param scope - Where the walker is.
 * @param accumulator - Collected document.
 * @param sourcePath - Path of the file, used in error messages.
 * @throws {Error} When the markup is not the Schematron this repository expects.
 */
function walk(
  element: XmlElement,
  scope: Scope,
  accumulator: Accumulator,
  sourcePath: string,
): void {
  switch (element.name) {
    case 'assert': {
      readAssert(element, scope, accumulator, sourcePath);
      return;
    }

    case 'function': {
      // `xsl:function`, declared with the XSLT namespace as its default namespace.
      const name = element.attributes['name'];
      if (name === undefined) {
        throw new Error(`${sourcePath}: an <xsl:function> has no @name.`);
      }
      accumulator.functions.push(name);
      return;
    }

    case 'let': {
      readLet(element, scope, accumulator, sourcePath);
      return;
    }

    case 'title': {
      accumulator.title = normalizeSpace(element.text);
      return;
    }

    default: {
      break;
    }
  }

  const inner = descend(element, scope, sourcePath);
  for (const child of childElements(element)) {
    walk(child, inner, accumulator, sourcePath);
  }
  for (const comment of childComments(element)) {
    walkComment(comment, inner, accumulator, sourcePath);
  }
}

/**
 * The scope the children of an element are walked in.
 *
 * @param element - The element being entered.
 * @param scope - Where the walker is.
 * @param sourcePath - Path of the file, used in error messages.
 * @returns The scope for the element's children.
 * @throws {Error} When a `<rule>` has no `@context`.
 */
function descend(element: XmlElement, scope: Scope, sourcePath: string): Scope {
  if (element.name === 'pattern') {
    return { ...scope, container: 'pattern', pattern: element.attributes['id'] };
  }
  if (element.name === 'rule') {
    return { ...scope, container: 'rule', rule: ruleContext(element, sourcePath) };
  }
  return scope;
}

/**
 * Walks the markup inside a comment, recording the asserts it contains as `disabled`.
 *
 * Only rules and asserts are read back: a commented-out block is dead markup, so its variables and
 * functions must not join the live ones. Comments that are prose, or fragments that do not parse
 * on their own, are ignored - the pinned files contain both.
 *
 * @param comment - The comment node.
 * @param scope - Where the walker is.
 * @param accumulator - Collected document.
 * @param sourcePath - Path of the file, used in error messages.
 */
function walkComment(
  comment: XmlComment,
  scope: Scope,
  accumulator: Accumulator,
  sourcePath: string,
): void {
  if (!comment.content.includes('<assert')) {
    return;
  }

  const root = parseFragment(comment.content);
  if (root === null) {
    return;
  }

  for (const child of childElements(root)) {
    walkDisabled(child, { ...scope, status: 'disabled' }, accumulator, sourcePath);
  }
}

/**
 * Parses a markup fragment, wrapped in an element of its own so that several top-level nodes are
 * allowed.
 *
 * @param fragment - The markup, e.g. the content of a comment.
 * @returns The wrapper element, or `null` when the fragment is not well-formed markup.
 */
function parseFragment(fragment: string): null | XmlElement {
  try {
    return parseXml(`<sch-comment>${fragment}</sch-comment>`).root;
  } catch {
    return null;
  }
}

/**
 * Walks a commented-out element, collecting its asserts only.
 *
 * @param element - The element to walk.
 * @param scope - Where the walker is.
 * @param accumulator - Collected document.
 * @param sourcePath - Path of the file, used in error messages.
 * @throws {Error} When a commented-out rule or assert misses an attribute.
 */
function walkDisabled(
  element: XmlElement,
  scope: Scope,
  accumulator: Accumulator,
  sourcePath: string,
): void {
  if (element.name === 'assert') {
    readAssert(element, scope, accumulator, sourcePath);
    return;
  }

  const inner = descend(element, scope, sourcePath);
  for (const child of childElements(element)) {
    walkDisabled(child, inner, accumulator, sourcePath);
  }
}

/**
 * Parses a Schematron document.
 *
 * @param xml - Source text of the `.sch` file, with or without a byte order mark.
 * @param sourcePath - Path of the file, used in error messages.
 * @returns Every assert, `<let>` and XSLT function name of the document.
 * @throws {Error} When the document is not a `<schema>`, or when a rule or assert misses an
 *   attribute the generators need.
 * @example
 * ```ts
 * const sch = parseSchematron(readSpecFile('peppol-bis', SCH_FILES.cen), SCH_FILES.cen);
 * sch.asserts.filter((assert) => assert.status === 'active').length; // 979
 * ```
 */
export function parseSchematron(xml: string, sourcePath: string): SchDocument {
  const document = parseXml(xml.replace(/^\uFEFF/, ''), { preserveComments: true });
  const root = document.root;
  if (root?.name !== 'schema') {
    /* v8 ignore next -- @preserve parse-xml rejects a document without a root element first. */
    const found = root?.name ?? 'nothing';
    throw new Error(`${sourcePath}: expected a <schema> root element, found <${found}>.`);
  }

  const accumulator: Accumulator = { asserts: [], functions: [], lets: [], title: '' };
  walk(
    root,
    { container: 'schema', pattern: undefined, rule: undefined, status: 'active' },
    accumulator,
    sourcePath,
  );

  return {
    asserts: accumulator.asserts,
    declaredVersion: declaredVersion(document.children),
    functions: accumulator.functions,
    lets: accumulator.lets,
    title: accumulator.title,
  };
}

/**
 * The version a Schematron file states about itself.
 *
 * The CEN file carries `<!--Schematron version 1.3.15 - Last update: ...-->` above its root
 * element, which is the only place either file names a version of its own rules.
 *
 * @param nodes - The document's top-level nodes.
 * @returns The version, or `undefined` when the file does not state one.
 */
function declaredVersion(nodes: readonly XmlNode[]): string | undefined {
  for (const node of nodes) {
    if (node instanceof XmlComment) {
      const stated = /Schematron version\s+([\w.]+)/.exec(node.content);
      if (stated !== null) {
        return String(stated[1]);
      }
    }
  }
  return undefined;
}

/**
 * Reads and parses one of the two pinned Schematron files.
 *
 * @param source - Which file: the CEN (EN 16931) rules or the Peppol ones.
 * @returns The parsed document.
 * @throws {Error} When the artefact has not been fetched, or is not the expected Schematron.
 * @example
 * ```ts
 * readSchematron('cen').asserts.length; // 979
 * ```
 */
export function readSchematron(source: SchSource): SchDocument {
  const path = SCH_FILES[source];
  return parseSchematron(readSpecFile('peppol-bis', path), path);
}

/**
 * Names the files a generator read, with the version each one states about itself, for the
 * `Source:` line under a generated file's `AUTO-GENERATED` header.
 *
 * Both files are read from the Peppol BIS release, which is what the conformance oracle runs; the
 * CEN one carries a rule-set version of its own, so it is named here rather than left to be
 * guessed from the release.
 *
 * @param sources - The files the generator read, in the order it read them.
 * @param documents - The parsed files, in the same order.
 * @returns The file names, comma-separated.
 * @example
 * ```ts
 * schSources(['cen'], [readSchematron('cen')]);
 * // 'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)'
 * ```
 */
export function schSources(
  sources: readonly SchSource[],
  documents: readonly SchDocument[],
): string {
  return sources
    .map((source, index) => {
      const version = documents[index]?.declaredVersion;
      return `${SCH_FILES[source]}${version === undefined ? '' : ` (Schematron version ${version})`}`;
    })
    .join(', ');
}
