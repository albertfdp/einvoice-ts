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

/**
 * The OIOUBL 2.1 rule table, written by `generate-oioubl-rules.ts` and read by the oracle's dev
 * runner. It reproduces the OIOUBL Schematron's tests and messages, whose licence is open (#92),
 * so it stays out of git: gitignored, and rejected by the pre-commit guard.
 */
export const OIOUBL_RULES_PATH = 'packages/validator/src/generated/oioubl.rules.generated.ts';

/**
 * The generated files that are never committed: `pnpm codegen` writes them, `.gitignore` lists
 * them, `pnpm codegen:check` fails when one is tracked, and the pre-commit guard rejects them.
 */
export const UNCOMMITTED_GENERATED_FILES: readonly string[] = [OIOUBL_RULES_PATH];
