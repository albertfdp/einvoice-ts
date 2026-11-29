/**
 * Repository paths that more than one generator (or a generator and a tool) names: plain string
 * constants with no imports, so any module can import them without creating a module cycle.
 */

/** Directory holding the generated documentation pages and data. */
export const DOCS_GENERATED_DIR = 'docs/reference/generated';

/** The rule coverage data, written by `generate-rule-coverage.ts` and read by the docs generator. */
export const RULE_COVERAGE_PATH = `${DOCS_GENERATED_DIR}/rule-coverage.generated.json`;

/** The Schematron oracle's per-rule summary, which the parity test keeps current. */
export const PARITY_SUMMARY_PATH = 'tools/oracle/parity-summary.json';
