/**
 * Minimal glob matching for `/`-separated repository paths, used by the spec fetcher (matching the
 * path globs of `spec/spec.lock.json` against a GitHub tree listing) and by
 * {@link ./spec-files.ts | `listSpecFiles`}.
 *
 * Only the three constructs the spec globs need are supported, so no dependency is required:
 *
 * | Pattern | Meaning                                                      |
 * | ------- | ------------------------------------------------------------ |
 * | `*`     | any run of characters inside one path segment (never `/`)     |
 * | `**\/`  | zero or more whole path segments                              |
 * | `**`    | (at the end) everything below the prefix, `/` included        |
 *
 * Every other character is literal, regular-expression metacharacters included, so `?`, `+` and
 * `.` only ever match themselves.
 */

const REGEXP_METACHARACTER = /[$()*+.?[\\\]^{|}]/g;

/**
 * Escapes the regular-expression metacharacters of a literal glob fragment.
 *
 * @param text - Literal fragment taken verbatim from the pattern.
 * @returns The fragment, safe to embed in a regular expression source.
 */
function escapeLiteral(text: string): string {
  return text.replace(REGEXP_METACHARACTER, '\\$&');
}

/**
 * Compiles a glob pattern into an anchored regular expression.
 *
 * @param pattern - Glob pattern, `/`-separated (see the module summary for the syntax).
 * @returns A regular expression that matches a whole path against `pattern`.
 * @example
 * ```ts
 * globToRegExp('structure/codelist/*.xml'); // /^structure\/codelist\/[^/]*\.xml$/
 * ```
 */
export function globToRegExp(pattern: string): RegExp {
  let source = '';
  let index = 0;

  while (index < pattern.length) {
    if (pattern.startsWith('**/', index)) {
      source += '(?:[^/]+/)*';
      index += 3;
    } else if (pattern.startsWith('**', index)) {
      source += '.*';
      index += 2;
    } else if (pattern.startsWith('*', index)) {
      source += '[^/]*';
      index += 1;
    } else {
      source += escapeLiteral(pattern.charAt(index));
      index += 1;
    }
  }

  return new RegExp(`^${source}$`);
}

/**
 * Whether a path matches a glob pattern.
 *
 * @param path - `/`-separated path, relative to the source root.
 * @param pattern - Glob pattern (see the module summary for the syntax).
 * @returns `true` when the whole path matches.
 * @example
 * ```ts
 * matchesGlob('structure/codelist/eas.xml', 'structure/codelist/*.xml'); // true
 * matchesGlob('rules/unit-CII-NO/x.xml', 'rules/unit-UBL-*\/*.xml'); // false
 * ```
 */
export function matchesGlob(path: string, pattern: string): boolean {
  return globToRegExp(pattern).test(path);
}

/**
 * Whether a path matches at least one of the glob patterns.
 *
 * @param path - `/`-separated path, relative to the source root.
 * @param patterns - Glob patterns; an empty list matches nothing.
 * @returns `true` when any pattern matches the whole path.
 * @example
 * ```ts
 * matchesAnyGlob('rules/sch/CEN-EN16931-UBL.sch', ['structure/codelist/*.xml', 'rules/sch/*.sch']);
 * // true
 * ```
 */
export function matchesAnyGlob(path: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => matchesGlob(path, pattern));
}
