/**
 * The shape of a rule table: the rules of an official Schematron as data, which one XPath
 * evaluator runs with the skeleton's semantics. `scripts/codegen/generate-oioubl-rules.ts` writes
 * the OIOUBL 2.1 table from the compiled stylesheets (`generated/oioubl.rules.generated.ts`).
 *
 * Internal and types only. Nothing here is exported from the package index. Every XPath stays as
 * the stylesheet writes it, and a check that several rules share is held once, in
 * {@link RuleTables.checks}, and referenced by index.
 */

import type { Severity } from '@einvoice-ts/core';

/**
 * A part of a message or of a variable's content: literal text, or an XPath whose value is
 * inserted as `xsl:value-of` writes it (its atomized items, joined by single spaces).
 *
 * @example
 * ```ts
 * const parts: MessagePart[] = ['Amount ', { select: '@currencyID' }, ' is not allowed'];
 * ```
 */
export type MessagePart = string | { readonly select: string };

/**
 * A branch of a variable's `xsl:choose`: the first branch whose test holds, or the one without a
 * test (`xsl:otherwise`), gives the variable its text.
 *
 * @example
 * ```ts
 * const branch: TableBranch = { test: 'cbc:BaseQuantity', value: [{ select: 'cbc:BaseQuantity' }] };
 * ```
 */
export interface TableBranch {
  /** The `xsl:when` test; absent for `xsl:otherwise`. */
  readonly test?: string;
  /** The text the branch produces. */
  readonly value: readonly MessagePart[];
}

/**
 * A variable (`xsl:variable`): an XPath, or an `xsl:choose` whose value is a temporary document
 * holding the text of the branch taken, as XSLT builds it.
 *
 * @example
 * ```ts
 * const codes: TableVariable = { name: 'Codes', select: "',A,B,'" };
 * ```
 */
export type TableVariable =
  | { readonly choose: readonly TableBranch[]; readonly name: string }
  | { readonly name: string; readonly select: string };

/**
 * A check of a rule, with the id, severity and message of its report.
 *
 * - `assert` fails when its test is false, `report` when it is true; either reports the rule's
 *   context node.
 * - `group` is the stylesheet's `xsl:for-each-group`: the nodes `select` gives, grouped by the
 *   string values of `groupBy` (evaluated on each node), fail once per group of more than one,
 *   reporting the group's first node, which is also the message's context.
 *
 * @example
 * ```ts
 * const check: TableCheck = {
 *   id: 'F-X001',
 *   kind: 'assert',
 *   message: ['An identifier is required'],
 *   severity: 'fatal',
 *   test: 'cbc:ID',
 * };
 * ```
 */
export type TableCheck =
  | {
      /** The grouping key, evaluated on each selected node. */
      readonly groupBy: string;
      /** The rule id, from the message's bracketed prefix. */
      readonly id: string;
      /** Fails once per group of more than one node. */
      readonly kind: 'group';
      /** The message, without its `[id]` prefix, whitespace collapsed. */
      readonly message: readonly MessagePart[];
      /** The nodes to group, evaluated on the rule's context node. */
      readonly select: string;
      /** `warning` for a `W-` id, otherwise `fatal`. */
      readonly severity: Severity;
    }
  | {
      /** The rule id, from the message's bracketed prefix. */
      readonly id: string;
      /** Fails on a false test (`assert`) or on a true one (`report`). */
      readonly kind: 'assert' | 'report';
      /** The message, without its `[id]` prefix, whitespace collapsed. */
      readonly message: readonly MessagePart[];
      /** `warning` for a `W-` id, otherwise `fatal`. */
      readonly severity: Severity;
      /** The test, evaluated on the rule's context node. */
      readonly test: string;
    };

/**
 * A rule: the nodes it checks, its variables, and its checks.
 *
 * @example
 * ```ts
 * const rule: TableRule = { checks: [0, 1], context: 'cac:Party', lets: [] };
 * ```
 */
export interface TableRule {
  /** Indexes into {@link RuleTables.checks}, in the order the stylesheet runs them. */
  readonly checks: readonly number[];
  /** The XSLT match pattern, as written. */
  readonly context: string;
  /**
   * The rule's variables, in order. None shadows a global or another, so every check of the rule
   * sees all of them.
   */
  readonly lets: readonly TableVariable[];
}

/**
 * The rules of one compiled stylesheet.
 *
 * Its patterns run in order. In each, every element and attribute is visited in document order,
 * after the document node, and checked by the first rule whose context matches it.
 *
 * @example
 * ```ts
 * const table: RuleTable = { globals: [], namespaces: {}, patterns: [], unapplied: [] };
 * ```
 */
export interface RuleTable {
  /** The top-level variables, in stylesheet order; each may refer to any other. */
  readonly globals: readonly TableVariable[];
  /** The prefixes the stylesheet declares, which every XPath of the table may use. */
  readonly namespaces: Readonly<Record<string, string>>;
  /** The patterns, in the order the stylesheet applies them, each its rules by priority. */
  readonly patterns: readonly (readonly TableRule[])[];
  /**
   * Rules of a mode the stylesheet never applies, so its run never reaches them. They are kept so
   * that every check site of the stylesheet is in the table.
   */
  readonly unapplied: readonly TableRule[];
}

/**
 * The rule tables of one release, one per document type, sharing one pool of checks.
 *
 * @example
 * ```ts
 * const tables: RuleTables<'Invoice'> = {
 *   checks: [],
 *   documents: { Invoice: { globals: [], namespaces: {}, patterns: [], unapplied: [] } },
 *   ruleset: 'oioubl@1.17.2',
 * };
 * ```
 */
export interface RuleTables<Document extends string> {
  /** Every distinct check, referenced by index from the rules. */
  readonly checks: readonly TableCheck[];
  /** The table of each document type. */
  readonly documents: Readonly<Record<Document, RuleTable>>;
  /** The ruleset and release, e.g. `oioubl@1.17.2`. */
  readonly ruleset: string;
}
