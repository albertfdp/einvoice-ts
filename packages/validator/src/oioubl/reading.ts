/**
 * The key `parse()` of `@einvoice-ts/parser/oioubl` keeps what it read a document from under: the
 * symbol registered by the same description the parser registers it by, so that no package exports
 * it. Internal: nothing here is exported from the package's entry points.
 */

/**
 * The key of the tree and the places a `UblParseResult` carries.
 *
 * @example
 * ```ts
 * Reflect.get(parse(xml), READING); // { place, tree }
 * ```
 */
export const READING: symbol = Symbol.for('einvoice-ts.oioubl.reading');
