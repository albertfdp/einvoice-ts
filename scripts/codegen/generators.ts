/**
 * Every code generator, in the order `pnpm codegen` runs them. A generator that reads another's
 * output declares it (`reads`), and the runner asserts the order (`assertGeneratorOrder`): the
 * rule coverage data reads the rule index and the structural messages, so it runs after the
 * Schematron generators, and the documentation pages, which read the coverage data, run after it.
 * The OIOUBL rule table reads only the spec, and its output stays out of git.
 */
import type { Generator } from '../lib/codegen.ts';

import { generateCodeLists } from './generate-codelists.ts';
import { generateDocs } from './generate-docs.ts';
import { generateOioublRules } from './generate-oioubl-rules.ts';
import { generateRuleCoverage } from './generate-rule-coverage.ts';
import { structureGenerators } from './generate-structure.ts';
import { generateUbl } from './generate-ubl.ts';
import { generateUnicode } from './generate-unicode.ts';
import { schematronGenerators } from './schematron.ts';

/** The generators, in run order. */
export const generators: readonly Generator[] = [
  generateCodeLists,
  ...schematronGenerators,
  generateOioublRules,
  ...structureGenerators,
  generateUnicode,
  generateUbl,
  generateRuleCoverage,
  generateDocs,
];
