/**
 * `@albertfdp/serializer`: model in, deterministic UBL 2.1 XML out.
 *
 * @module
 */

export type { SerializeOptions } from './serialize';
export { serialize } from './serialize';

/**
 * The npm name of this package.
 *
 * @example
 * ```ts
 * import { PACKAGE_NAME } from '@albertfdp/serializer';
 *
 * console.log(PACKAGE_NAME); // '@albertfdp/serializer'
 * ```
 */
export const PACKAGE_NAME = '@albertfdp/serializer' as const;
