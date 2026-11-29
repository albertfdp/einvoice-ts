export * from './constants';
export * from './create';
export * from './decimal';
export type * from './dropped';
export * from './errors';
export * from './issue';
export type * from './model';
export * from './xml-char';

/**
 * The npm name of this package.
 *
 * @example
 * ```ts
 * import { PACKAGE_NAME } from '@einvoice-ts/core';
 *
 * console.log(PACKAGE_NAME); // '@einvoice-ts/core'
 * ```
 */
export const PACKAGE_NAME = '@einvoice-ts/core' as const;
