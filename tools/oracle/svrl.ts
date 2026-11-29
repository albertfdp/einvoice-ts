/**
 * Reads the SVRL report the compiled Schematron writes for one document: every
 * `svrl:failed-assert` with its rule id, flag and location. The pinned Schematron files have no
 * `sch:report`, so a failed assert is the only way a rule fails.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

/** SVRL's namespace. */
const SVRL_NS = 'http://purl.oclc.org/dsdl/svrl';

/** One failed assert. */
export interface FailedAssert {
  /** `fatal` or `warning`, the assert's `flag`. */
  readonly flag: string;
  /** The rule id. */
  readonly id: string;
  /**
   * XPath of the context node, as SchXslt2 writes it: EQName steps with positions,
   * `/Q{urn:…:Invoice-2}Invoice[1]/Q{urn:…:CommonAggregateComponents-2}InvoiceLine[2]`.
   */
  readonly location: string;
}

/**
 * The failed asserts of an SVRL report, in report order.
 *
 * @param xml - The report.
 * @returns The failed asserts.
 * @throws {Error} When the document is not an SVRL `schematron-output`, or an assert lacks its
 *   `id`, `flag` or `location`.
 */
export function parseSvrl(xml: string): FailedAssert[] {
  const { root } = parseXml(xml);
  const prefix = prefixOf(root);
  if (root === null || prefix === undefined || localName(root.name) !== 'schematron-output') {
    throw new Error(`Not an SVRL report: <${root?.name ?? ''}>.`);
  }
  const failedAssert = prefix === '' ? 'failed-assert' : `${prefix}:failed-assert`;
  return root.children
    .filter((child): child is XmlElement => child instanceof XmlElement)
    .filter((child) => child.name === failedAssert)
    .map((element) => {
      const { flag, id, location } = element.attributes;
      if (id === undefined || flag === undefined || location === undefined) {
        throw new Error(
          `SVRL failed-assert without id, flag or location: ${JSON.stringify(element.attributes)}.`,
        );
      }
      return { flag, id, location };
    });
}

/**
 * The prefix the report binds the SVRL namespace to on its root (`''` for the default namespace).
 *
 * @param root - The root element.
 * @returns The prefix, or `undefined` when the root does not declare SVRL.
 */
function prefixOf(root: null | XmlElement): string | undefined {
  if (root === null) {
    return undefined;
  }
  const declaration = Object.entries(root.attributes).find(([, value]) => value === SVRL_NS)?.[0];
  if (declaration === 'xmlns') {
    return '';
  }
  return declaration?.startsWith('xmlns:') === true
    ? declaration.slice('xmlns:'.length)
    : undefined;
}

/**
 * The local part of a qualified name.
 *
 * @param name - The name.
 * @returns The local name.
 */
function localName(name: string): string {
  return name.slice(name.indexOf(':') + 1);
}
