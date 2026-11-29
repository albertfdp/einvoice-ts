/**
 * Generates `packages/validator/src/generated/codelists.generated.ts`: every code list the two
 * pinned Schematron files spell out *inside* a test or a `<let>` variable, as a `Set` keyed by the
 * rule id or variable name it belongs to.
 *
 * These are deliberately separate from the code lists of `@einvoice-ts/core`, which come from the
 * VEFA code-list XML files. The two disagree, and the Schematron is what the conformance oracle
 * runs: `PEPPOL-EN16931-P0100` accepts 26 invoice type codes where UNTDID 1001 (`BR-CL-01`) has
 * 52, the Peppol `$ISO4217` variable and `BR-CL-03` differ by a handful of currencies, and
 * `BR-CL-25` lists more electronic address schemes than `$eaid`. Hand-typing either list would be
 * a slow-motion bug, so both are generated and neither is edited.
 *
 * Four idioms carry a list in the pinned files, and all four are read here:
 *
 * | Idiom                                      | Example                                    |
 * | ------------------------------------------ | ------------------------------------------ |
 * | space-delimited membership string          | `contains(' 380 381 ', concat(' ', ., ' '))` |
 * | tokenized string                           | `tokenize('3 35 432', '\s')`               |
 * | sequence literal                           | `('S', 'Z', 'E', 'AE', 'K', 'G', 'L', 'M')` |
 * | repeated equality on one left-hand side    | `@mimeCode = 'image/png' or @mimeCode = ...` |
 */
import type { Generator } from '../lib/codegen.ts';
import type { SchDocument, SchSource } from './lib/sch.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import { VALIDATOR_GENERATED_DIR } from './generate-rule-index.ts';
import { SCHEMATRON_NOTICE } from './lib/notices.ts';
import { compareRuleIds, readSchematron, SCH_SOURCES, schSources } from './lib/sch.ts';

/** The generated module of code-list sets. */
export const CODE_LIST_SETS_PATH = `${VALIDATOR_GENERATED_DIR}/codelists.generated.ts`;

const GENERATOR = 'scripts/codegen/generate-codelist-sets.ts';

/** `contains(' A B C ', ...)`: the literal is delimited by the separator on both sides. */
const MEMBERSHIP = /contains\(\s*'(\s[^']*\s)'/g;

/** `tokenize('A B C', '\s')`: a whitespace-separated list. */
const TOKENIZED = /tokenize\(\s*'([^']*)'\s*,\s*'\\s'\s*\)/g;

/** `('A', 'B', 'C')`: an XPath sequence of string literals, not a function's argument list. */
const SEQUENCE = /(?<![\w.:-])\(\s*'[^']*'(?:\s*,\s*'[^']*')+\s*\)/g;

/** `= 'a'`: one equality (never `!=`, `<=` or `>=`); its left-hand side is read back from the `=`. */
const EQUALITY = /(?<![!<>])=\s*'([^']*)'/g;

/** Characters a path or variable left-hand side is made of. */
const OPERAND = /[\w$:@./-]/;

/** Characters an XPath function name is made of. */
const FUNCTION_NAME = /[\w:.-]/;

/** A string literal inside a sequence. */
const QUOTED = /'([^']*)'/g;

/**
 * How many members an idiom needs before it counts as a code list.
 *
 * Two are enough for the idioms that can only be a list (`IS-R-001` allows exactly `380` and
 * `381`); a bare sequence or a chain of equalities needs three, because a pair like
 * `$profile = ('01','02')` is a comparison, not a list.
 */
const MINIMUM = { equality: 3, membership: 2, sequence: 3, tokenized: 2 } as const;

/** One code list, with the rule id or variable name it is keyed by. */
export interface CodeListLiteral {
  /** The codes, in the order the specification writes them. */
  readonly codes: readonly string[];
  /** Rule id or `<let>` name, suffixed with `-1`, `-2`, ... when one of them holds several lists. */
  readonly key: string;
}

/** How a list was written in the Schematron. */
type Idiom = keyof typeof MINIMUM;

/** A list found in an expression, before the minimum-length filter. */
interface FoundList {
  /** The codes, in document order. */
  codes: string[];
  /** Which idiom it was written with. */
  readonly idiom: Idiom;
  /** Where it starts in the expression, so the lists keep their order. */
  readonly index: number;
}

/**
 * The code lists a single XPath expression spells out.
 *
 * @param expression - A `@test` or a `<let>` value.
 * @returns The lists, de-duplicated, in the order they appear.
 * @example
 * ```ts
 * extractCodeLists("contains(' 380 381 ', concat(' ', ., ' '))"); // [['380', '381']]
 * ```
 */
export function extractCodeLists(expression: string): string[][] {
  const found: FoundList[] = [
    ...whitespaceSeparated(expression, MEMBERSHIP, 'membership'),
    ...whitespaceSeparated(expression, TOKENIZED, 'tokenized'),
    ...sequences(expression),
    ...equalityLists(expression),
  ];

  const seen = new Set<string>();
  return found
    .filter((list) => list.codes.length >= MINIMUM[list.idiom])
    .sort((a, b) => a.index - b.index)
    .map((list) => list.codes)
    .filter((codes) => {
      const signature = codes.join(' ');
      if (seen.has(signature)) {
        return false;
      }
      seen.add(signature);
      return true;
    });
}

/**
 * The lists written as one string of whitespace-separated codes.
 *
 * @param expression - A `@test` or a `<let>` value.
 * @param pattern - The idiom's pattern, capturing the string.
 * @param idiom - Which idiom the pattern reads.
 * @returns The lists found.
 */
function whitespaceSeparated(expression: string, pattern: RegExp, idiom: Idiom): FoundList[] {
  return [...expression.matchAll(pattern)].map((match) => ({
    codes: String(match[1]).split(/\s+/).filter(Boolean),
    idiom,
    index: match.index,
  }));
}

/**
 * The lists written as an XPath sequence of string literals.
 *
 * A member with whitespace in it is a sentence or a separator, not a code, which is what keeps the
 * argument list of `tokenize('AD AE AF', '\s')` from being read as a sequence of two.
 *
 * @param expression - A `@test` or a `<let>` value.
 * @returns The lists found.
 */
function sequences(expression: string): FoundList[] {
  return [...expression.matchAll(SEQUENCE)]
    .map((match) => ({
      codes: [...match[0].matchAll(QUOTED)].map((quoted) => String(quoted[1])),
      idiom: 'sequence' as const,
      index: match.index,
    }))
    .filter(({ codes }) => codes.every((code) => code !== '' && !/\s/.test(code)));
}

/**
 * The lists written as a chain of equalities against the same left-hand side.
 *
 * The left-hand side is read backwards from the `=` rather than matched with a pattern, because
 * the pinned files compare a *function call* as often as a path: `NL-R-008` tests
 * `normalize-space(cbc:PaymentMeansCode)` six times, `DK-R-008` and `DK-R-010` test
 * `substring(cbc:PaymentID, 1, 3)` three times each.
 *
 * @param expression - A `@test` or a `<let>` value.
 * @returns One entry per left-hand side, with its distinct values.
 */
function equalityLists(expression: string): FoundList[] {
  const groups = new Map<string, FoundList>();

  for (const match of expression.matchAll(EQUALITY)) {
    const left = leftOperand(expression, match.index);
    if (left === undefined) {
      continue;
    }

    const group = groups.get(left) ?? { codes: [], idiom: 'equality' as const, index: match.index };
    if (!group.codes.includes(String(match[1]))) {
      group.codes.push(String(match[1]));
    }
    groups.set(left, group);
  }

  return [...groups.values()];
}

/**
 * The expression an `=` compares, read backwards from the operator.
 *
 * A path (`cbc:PaymentMeansCode`, `@mimeCode`, `$profile`) is the run of path characters before
 * the operator; a function call (`substring(cbc:PaymentID, 1, 3)`) is found by matching its
 * parentheses backwards and then taking the function name in front of them. The text is returned
 * verbatim, so two comparisons only group together when they are spelled identically.
 *
 * @param expression - The whole expression.
 * @param equals - Index of the `=` inside it.
 * @returns The left-hand side, or `undefined` when there is none.
 * @example
 * ```ts
 * leftOperand("normalize-space(cbc:ID) = '30'", 24); // 'normalize-space(cbc:ID)'
 * ```
 */
export function leftOperand(expression: string, equals: number): string | undefined {
  let end = equals;
  while (end > 0 && /\s/.test(String(expression[end - 1]))) {
    end -= 1;
  }

  let start = end;
  if (expression[start - 1] === ')') {
    let depth = 0;
    while (start > 0) {
      const character = expression[start - 1];
      depth += character === ')' ? 1 : 0;
      depth -= character === '(' ? 1 : 0;
      start -= 1;
      if (depth === 0) {
        break;
      }
    }
    while (start > 0 && FUNCTION_NAME.test(String(expression[start - 1]))) {
      start -= 1;
    }
  } else {
    while (start > 0 && OPERAND.test(String(expression[start - 1]))) {
      start -= 1;
    }
  }

  const operand = expression.slice(start, end);
  return operand === '' ? undefined : operand;
}

/**
 * Collects every code list of the parsed Schematron files, keyed by rule id or variable name.
 *
 * Commented-out asserts are skipped: a disabled rule's list is not a list this library checks
 * anything against.
 *
 * @param documents - The parsed files.
 * @returns The lists, ordered by key.
 * @throws {Error} When two different lists claim the same key.
 * @example
 * ```ts
 * collectCodeLists([readSchematron('cen')]).find((list) => list.key === 'BR-CL-24');
 * ```
 */
export function collectCodeLists(documents: readonly SchDocument[]): CodeListLiteral[] {
  const byKey = new Map<string, string[]>();

  const add = (key: string, lists: readonly string[][]): void => {
    for (const [index, codes] of lists.entries()) {
      const suffixed = lists.length === 1 ? key : `${key}-${String(index + 1)}`;
      const existing = byKey.get(suffixed);
      if (existing !== undefined && existing.join(' ') !== codes.join(' ')) {
        throw new Error(
          `Two different code lists are keyed \`${suffixed}\` in the pinned Schematron files. Disambiguate them in ${GENERATOR}.`,
        );
      }
      byKey.set(suffixed, codes);
    }
  };

  for (const document of documents) {
    for (const variable of document.lets) {
      add(variable.name, extractCodeLists(variable.value));
    }
    for (const assert of document.asserts) {
      if (assert.status === 'active') {
        add(assert.id, extractCodeLists(assert.test));
      }
    }
  }

  return [...byKey]
    .sort(([a], [b]) => compareRuleIds(a, b))
    .map(([key, codes]) => ({ codes, key }));
}

/**
 * Maps each rule to the code-list variables its test reads, e.g. `PEPPOL-EN16931-CL001` to
 * `MIMECODE`.
 *
 * @param documents - The parsed files.
 * @param keys - The keys the generated module defines.
 * @returns Rule id to variable names, ordered by rule id.
 * @example
 * ```ts
 * codeListRules([readSchematron('peppol')], new Set(['MIMECODE']));
 * // { 'PEPPOL-EN16931-CL001': ['MIMECODE'] }
 * ```
 */
export function codeListRules(
  documents: readonly SchDocument[],
  keys: ReadonlySet<string>,
): Record<string, string[]> {
  const rules: [string, string[]][] = [];

  for (const document of documents) {
    for (const assert of document.asserts) {
      if (assert.status !== 'active') {
        continue;
      }
      const referenced = [
        ...new Set([...assert.test.matchAll(/\$(\w+)/g)].map((match) => String(match[1]))),
      ].filter((name) => keys.has(name));
      if (referenced.length > 0) {
        rules.push([assert.id, referenced.sort()]);
      }
    }
  }

  return Object.fromEntries(rules.sort(([a], [b]) => compareRuleIds(a, b)));
}

/**
 * Quotes a string as a TypeScript literal; prettier normalizes the quotes afterwards.
 *
 * @param value - The string.
 * @returns A double-quoted literal.
 */
function literal(value: string): string {
  return JSON.stringify(value);
}

/**
 * Renders `codelists.generated.ts`.
 *
 * @param lists - The collected code lists.
 * @param rules - Rule ids mapped to the variables they read.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param sources - The Schematron files the lists were read from.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderCodeListSets(lists, rules, specProvenance('peppol-bis'), schSources(SCH_SOURCES, docs));
 * ```
 */
export function renderCodeListSets(
  lists: readonly CodeListLiteral[],
  rules: Readonly<Record<string, readonly string[]>>,
  provenance: string,
  sources: string,
): string {
  const total = lists.reduce((count, list) => count + list.codes.length, 0);

  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${sources}.`,
    `// ${SCHEMATRON_NOTICE}`,
    '',
    '/**',
    ' * A code list written out inside the Schematron, named after the rule or `<let>` variable that',
    ' * holds it. A rule that spells out more than one list is suffixed `-1`, `-2`, ... in the order',
    ' * the lists appear in its test.',
    ' */',
    'export type SpecCodeListId =',
    ...lists.map((list) => `  | ${literal(list.key)}`),
    ';',
    '',
    '/**',
    ` * The ${String(lists.length)} code lists (${String(total)} codes) the pinned Schematron files check`,
    ' * against, exactly as they are written there.',
    ' *',
    ' * They are not the same lists as `@einvoice-ts/core/codelists`, which come from the published',
    ' * code-list files: where the two disagree, a document is judged by these.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * SPEC_CODE_LISTS['BR-CL-24'].has('image/png'); // true",
    ' * ```',
    ' */',
    'export const SPEC_CODE_LISTS: Readonly<Record<SpecCodeListId, ReadonlySet<string>>> = {',
    ...lists.map(
      (list) => `  ${literal(list.key)}: new Set([${list.codes.map(literal).join(', ')}]),`,
    ),
    '};',
    '',
    '/**',
    ' * The rules that check against a shared `<let>` list, mapped to the lists they read.',
    ' *',
    ' * `PEPPOL-EN16931-CL001` says `some $code in $MIMECODE satisfies @mimeCode = $code`, so its',
    ' * list lives under the variable name rather than under the rule id.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * SPEC_CODE_LIST_RULES['PEPPOL-EN16931-CL001']; // ['MIMECODE']",
    ' * ```',
    ' */',
    'export const SPEC_CODE_LIST_RULES: Readonly<Record<string, readonly SpecCodeListId[]>> = {',
    ...Object.entries(rules).map(
      ([id, referenced]) => `  ${literal(id)}: [${referenced.map(literal).join(', ')}],`,
    ),
    '};',
    '',
  ].join('\n');
}

/**
 * The code-list-sets generator, as `scripts/codegen.ts` runs it.
 */
export const generateCodeListSets: Generator = {
  name: 'codelist-sets',
  outputs: [VALIDATOR_GENERATED_DIR],

  /** @inheritDoc */
  async run() {
    const documents = SCH_SOURCES.map((source: SchSource) => readSchematron(source));
    const lists = collectCodeLists(documents);
    const rules = codeListRules(documents, new Set(lists.map((list) => list.key)));

    const source = renderCodeListSets(
      lists,
      rules,
      specProvenance('peppol-bis'),
      schSources(SCH_SOURCES, documents),
    );
    await writeGenerated(CODE_LIST_SETS_PATH, await formatGenerated(CODE_LIST_SETS_PATH, source));
    return [CODE_LIST_SETS_PATH];
  },
};
