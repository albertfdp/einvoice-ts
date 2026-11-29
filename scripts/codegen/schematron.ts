/**
 * The generators derived from the two pinned Schematron files, in the order they run.
 *
 * They share one parse of the same two files (`lib/sch.ts`) and split its result three ways: what
 * every rule *is* (the index, messages and documentation page), what the code-list rules check
 * against, and what the parser can decide while it walks the document.
 */
import type { Generator } from '../lib/codegen.ts';

import { generateCodeListSets } from './generate-codelist-sets.ts';
import { generateRuleIndex } from './generate-rule-index.ts';
import { generateStructural } from './generate-structural.ts';

/** The Schematron-derived generators, as `scripts/codegen.ts` runs them. */
export const schematronGenerators: readonly Generator[] = [
  generateRuleIndex,
  generateCodeListSets,
  generateStructural,
];
