/**
 * Formats what the scripts write (generated code, the spec lock, the oracle's parity summary) the
 * way `oxfmt --check` expects it, so that written and hand-written files are indistinguishable to
 * `pnpm lint`.
 */
import { readFileSync } from 'node:fs';
import { format, type FormatConfig } from 'oxfmt';

// oxfmt's `format()` does not discover configuration files, so it gets the root `.oxfmtrc.json`
// as its options. It ignores the keys only the CLI reads (`$schema`, `ignorePatterns`).
const CONFIG = JSON.parse(
  readFileSync(new URL('../../.oxfmtrc.json', import.meta.url), 'utf8'),
) as FormatConfig;

/**
 * Formats a file's contents with oxfmt and the repository's `.oxfmtrc.json`.
 *
 * @param path - Absolute path the contents belong to (selects the language).
 * @param source - The contents to format.
 * @param options - Options that replace the configuration's.
 * @returns The formatted contents.
 * @throws {Error} When oxfmt cannot parse the contents or does not support the file type.
 * @example
 * ```ts
 * await formatFile(`${REPO_ROOT}packages/core/src/codelists/eas.ts`, source);
 * ```
 */
export async function formatFile(
  path: string,
  source: string,
  options: FormatConfig = {},
): Promise<string> {
  const { code, errors } = await format(path, source, { ...CONFIG, ...options });
  if (errors.length > 0) {
    throw new Error(
      `oxfmt cannot format ${path}: ${errors.map((error) => error.message).join('; ')}`,
    );
  }
  return code;
}
