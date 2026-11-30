/**
 * The property name of a UBL local name: lower camel case, with a run of capitals read as one
 * word. The generated model, the generated UBL types and `readUbl()` name properties with it, so
 * an element has the same property in the model and in the UBL view.
 *
 * @param local - UBL local name of an element or attribute, e.g. `CustomizationID`.
 * @returns The property name, e.g. `customizationId`.
 * @example
 * ```ts
 * propertyName('EndpointID'); // 'endpointId'
 * propertyName('currencyID'); // 'currencyId'
 * propertyName('URI'); // 'uri'
 * ```
 */
export function propertyName(local: string): string {
  return [...local.matchAll(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g)]
    .map(([word], index) =>
      index === 0
        ? word.toLowerCase()
        : `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`,
    )
    .join('');
}
