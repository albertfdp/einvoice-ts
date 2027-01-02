/**
 * The key `parse()` keeps what it read a document from under, for `validateParsed()` of
 * `@einvoice-ts/validator/oioubl`: a symbol registered by its description, which the validator
 * derives the same way, so that no package exports it. Internal: nothing here is exported from the
 * package's entry points.
 */

/**
 * The key of the tree and the places a `UblParseResult` carries, on a property that is not
 * enumerable.
 *
 * @example
 * ```ts
 * Reflect.get(parse(xml), READING); // { place, tree }
 * ```
 */
export const READING: symbol = Symbol.for('einvoice-ts.oioubl.reading');
