/**
 * `PEPPOL-EN16931-R008`: the document must not contain empty elements
 * (`//*[not(*) and not(normalize-space())]`).
 *
 * Two sources see empty elements. The model walk finds the empty leaves and aggregates the
 * model holds. The parser reports every empty element it meets as `EINV-XML-EMPTY`, including
 * the ones the model cannot hold - unknown or forbidden elements, and occurrences over a
 * cardinality cap - and a caller that validates a parsed document passes those diagnostics in
 * through `validate(document, { diagnostics })`. The rule reconciles the two:
 *
 * - a model element is not empty when the parser reported a child element under it (an element
 *   the model dropped, which leaves the aggregate looking empty in the model) or text of its own
 *   (`EINV-XML-MIXED-CONTENT`);
 * - an empty model element cancels at most one `EINV-XML-EMPTY` at the same XPath, the first one
 *   not cancelled yet, so that an element both sources see is reported once;
 * - every other `EINV-XML-EMPTY` is reported on its own, at the element's own XPath (also in
 *   `data.xpath`), so two of them at one model path stay distinct. Its path stays the model path
 *   the parser gave it (the parent's, for an element the model does not hold).
 *
 * The diagnostics are indexed once per validation, by XPath and by the XPaths of the elements they
 * sit under, so the reconciliation is linear in the model's empty elements and the diagnostics
 * (times the depth of their XPaths) rather than their product.
 *
 * The parser also walks the unknown, forbidden and over-cap elements it drops, so an empty leaf
 * inside one of them (`<cac:Signature><cbc:ID/></cac:Signature>`) is an `EINV-XML-EMPTY` at its
 * own XPath and an `R008` issue here, as in the Schematron. A document built in JavaScript has no
 * diagnostics, and the model walk alone decides.
 *
 * Inside a dropped element every step of an XPath carries its true position: the empty `cbc:Name`
 * of a second `cac:Item` is at `.../cac:Item[2]/cbc:Name`, while the first item keeps the model's
 * `.../cac:Item`. Its model path stays the one the model would have given it, so two of these can
 * share a path but never an XPath, and the content of the second item never makes the first one
 * look as if it had content.
 */
import type { Issue } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';

/** The parser's diagnostic for an element with neither child elements nor text. */
const PARSER_EMPTY_ID = 'EINV-XML-EMPTY';

/** The parser's diagnostic for an aggregate that carries text of its own. */
const PARSER_MIXED_CONTENT_ID = 'EINV-XML-MIXED-CONTENT';

/** An empty element, whichever source found it. */
interface EmptyElementHit {
  /** Qualified element name, e.g. `cbc:UUID`. */
  readonly element: string;
  /** XPath of the element. */
  readonly xpath: string;
}

/**
 * The qualified name an XPath ends with, e.g. `cbc:UUID` for `/ubl:Invoice/cbc:UUID`,
 * `cac:InvoiceLine` for `/ubl:Invoice/cac:InvoiceLine[2]` and `Q{http://example.test/a}Foo` for
 * an element of another namespace, whose URI may hold a `/`.
 *
 * @param xpath - The XPath.
 * @returns The qualified name of its last step.
 */
function qualifiedName(xpath: string): string {
  const slash = xpath.lastIndexOf('/');
  const brace = xpath.lastIndexOf('}');
  const start = brace > slash ? xpath.lastIndexOf('Q{', brace) : slash + 1;
  return xpath.slice(start).replace(/\[\d+\]$/, '');
}

/**
 * The XPaths of the elements the parser saw content in: a child element it did not map (any
 * diagnostic under the element's XPath, attributes aside) or text of its own.
 *
 * A diagnostic at `a/b/@c` puts `a` in the set (it sits under `a/`) but not `a/b`, whose step
 * below is an attribute: the set holds every prefix of a diagnostic's XPath that a `/` not
 * followed by `@` ends, which is exactly the XPaths `x` the diagnostic starts with `x/` but not
 * `x/@` for. At the first step that names a namespace (`Q{uri}c`, `@Q{uri}c`) the XPath is cut:
 * the set is only asked for the XPaths of model elements, which have no such step, and a `/` in
 * the URI separates nothing.
 *
 * Every XPath in the set has its own such prefixes in the set too, so the prefixes of a diagnostic
 * are added from the longest and the first one already there ends the walk: siblings under one
 * parent add the parent's ancestors once.
 *
 * @param diagnostics - The parser diagnostics.
 * @returns The XPaths of the elements that are not empty in the XML.
 */
function elementsWithContent(diagnostics: readonly Issue[]): Set<string> {
  const xpaths = new Set<string>();
  for (const { id, xpath } of diagnostics) {
    const uri = xpath.indexOf('Q{');
    for (
      let slash = xpath.lastIndexOf('/', uri === -1 ? Infinity : uri);
      slash !== -1;
      slash = slash === 0 ? -1 : xpath.lastIndexOf('/', slash - 1)
    ) {
      if (xpath[slash + 1] === '@') {
        continue;
      }
      const parent = xpath.slice(0, slash);
      if (xpaths.has(parent)) {
        break;
      }
      xpaths.add(parent);
    }
    if (id === PARSER_MIXED_CONTENT_ID) {
      xpaths.add(xpath);
    }
  }
  return xpaths;
}

/**
 * The positions of the parser's diagnostics about the model's empty elements, grouped by XPath.
 * Each group runs from the last position to the first, so that `pop()` hands out the earliest one
 * not taken yet.
 *
 * The other diagnostics are never looked up, and their XPaths can be of any length, so they are
 * left out.
 *
 * @param diagnostics - The `EINV-XML-EMPTY` diagnostics, in report order.
 * @param held - The XPaths of the model's empty elements.
 * @returns The positions by XPath.
 */
function positionsByXpath(
  diagnostics: readonly Issue[],
  held: ReadonlySet<string>,
): Map<string, number[]> {
  const positions = new Map<string, number[]>();
  for (const [position, { xpath }] of diagnostics.entries()) {
    if (!held.has(xpath)) {
      continue;
    }
    const group = positions.get(xpath);
    if (group === undefined) {
      positions.set(xpath, [position]);
    } else {
      group.push(position);
    }
  }
  for (const group of positions.values()) {
    group.reverse();
  }
  return positions;
}

/**
 * The empty elements of a document: the model walk's, reconciled with the parser's.
 *
 * @param view - The document view.
 * @param ctx - The rule context, which carries the parser diagnostics.
 * @returns The empty elements: the model's first, then the parser's that the model did not see.
 */
function emptyElements(view: DocumentView, ctx: RuleContext): Hit<EmptyElementHit>[] {
  const hits: Hit<EmptyElementHit>[] = [];
  const parserEmpty = ctx.diagnostics.filter((diagnostic) => diagnostic.id === PARSER_EMPTY_ID);
  const withContent = elementsWithContent(ctx.diagnostics);
  const elements = view.emptyElements().map(({ path }) => ({ path, xpath: ctx.xpath(path) }));
  const twins = positionsByXpath(parserEmpty, new Set(elements.map(({ xpath }) => xpath)));
  const cancelled = new Set<number>();

  for (const { path, xpath } of elements) {
    if (withContent.has(xpath)) {
      continue;
    }
    const twin = twins.get(xpath)?.pop();
    if (twin !== undefined) {
      cancelled.add(twin);
    }
    hits.push({ node: { element: qualifiedName(xpath), xpath }, path });
  }

  for (const [position, diagnostic] of parserEmpty.entries()) {
    if (!cancelled.has(position)) {
      hits.push({
        node: {
          element: diagnostic.data?.['element'] ?? qualifiedName(diagnostic.xpath),
          xpath: diagnostic.xpath,
        },
        path: diagnostic.path,
        xpath: diagnostic.xpath,
      });
    }
  }
  return hits;
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // //*[not(*) and not(normalize-space())]: false()
  rule('PEPPOL-EN16931-R008', {
    context: emptyElements,
    test: (element, ctx) => ctx.fail({ data: { element: element.element, xpath: element.xpath } }),
  }),
];
