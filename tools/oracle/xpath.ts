import { parseXml, XmlElement } from '@rgrove/parse-xml';
/**
 * XPath expressions through Saxon, for the evaluator's conformance table
 * (`packages/validator/test/xpath/conformance.ts`).
 *
 * Every case becomes a small XSLT 3.0 stylesheet of its own: it selects the context node, evaluates
 * the expression there (so `current()` is the context node), and writes each item of the result
 * the way the table does, or, for a test case, its effective boolean value as an `xsl:when` takes
 * it, or the code of the error it raised. A driver stylesheet runs all of them
 * in one JVM through `fn:transform()`, catching the static error a case's stylesheet may not
 * compile with (Saxon reports a type error such as `'a' + 1` at compile time) as well as the
 * dynamic error it raises.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { RunProcess, SaxonRuntime } from './saxon.ts';

import { runProcess, saxon } from './saxon.ts';

/** A case: an expression, its context node and its document. */
export interface XPathCase {
  /** An expression selecting the context node from the document node. */
  readonly context: string;
  /** The name of the case's document. */
  readonly document: string;
  /**
   * Whether the expression is evaluated as a test (an `xsl:when`, as the compiled Schematron
   * evaluates an assert), giving its effective boolean value, rather than for its items.
   */
  readonly test?: boolean;
  /** The expression. */
  readonly xpath: string;
}

/** The namespace of the case stylesheets' helper functions. */
const HELPERS = 'urn:einvoice-ts:xpath-conformance';

/** The namespace of XML Schema, which the helper functions use as `xs`. */
const XS_NAMESPACE = 'http://www.w3.org/2001/XMLSchema';

/** The helper functions of a case stylesheet: an item written the way the table writes it. */
const DESCRIBE = `
  <xsl:function name="t:describe" as="xs:string">
    <xsl:param name="item" as="item()"/>
    <xsl:sequence select="if ($item instance of node()) then t:kind($item) || ' ' || t:location($item) else t:type($item) || ' ' || string($item)"/>
  </xsl:function>
  <xsl:function name="t:type" as="xs:string">
    <xsl:param name="value" as="xs:anyAtomicType"/>
    <xsl:sequence select="if ($value instance of xs:untypedAtomic) then 'xs:untypedAtomic' else if ($value instance of xs:string) then 'xs:string' else if ($value instance of xs:anyURI) then 'xs:anyURI' else if ($value instance of xs:boolean) then 'xs:boolean' else if ($value instance of xs:int) then 'xs:int' else if ($value instance of xs:integer) then 'xs:integer' else if ($value instance of xs:decimal) then 'xs:decimal' else if ($value instance of xs:double) then 'xs:double' else if ($value instance of xs:date) then 'xs:date' else 'other'"/>
  </xsl:function>
  <xsl:function name="t:kind" as="xs:string">
    <xsl:param name="node" as="node()"/>
    <xsl:sequence select="if ($node instance of document-node()) then 'document' else if ($node instance of element()) then 'element' else if ($node instance of attribute()) then 'attribute' else if ($node instance of text()) then 'text' else if ($node instance of comment()) then 'comment' else 'processing-instruction'"/>
  </xsl:function>
  <xsl:function name="t:location" as="xs:string">
    <xsl:param name="node" as="node()"/>
    <xsl:sequence select="if ($node instance of document-node()) then '/' else string-join($node/ancestor-or-self::node()[not(self::document-node())] ! t:step(.), '')"/>
  </xsl:function>
  <xsl:function name="t:step" as="xs:string">
    <xsl:param name="n" as="node()"/>
    <xsl:sequence select="if ($n instance of attribute()) then '/@' || name($n) else if ($n instance of element()) then '/' || name($n) || '[' || (count($n/preceding-sibling::*[name() = name($n)]) + 1) || ']' else if ($n instance of text()) then '/text()[' || (count($n/preceding-sibling::text()) + 1) || ']' else if ($n instance of comment()) then '/comment()[' || (count($n/preceding-sibling::comment()) + 1) || ']' else '/processing-instruction(' || name($n) || ')[' || (count($n/preceding-sibling::processing-instruction()[name() = name($n)]) + 1) || ']'"/>
  </xsl:function>`;

/** The driver: runs every case stylesheet the manifest lists over its document. */
const DRIVER = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="3.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:err="http://www.w3.org/2005/xqt-errors" exclude-result-prefixes="#all">
  <xsl:output method="xml" indent="no"/>
  <xsl:template name="xsl:initial-template">
    <results>
      <xsl:for-each select="doc(resolve-uri('manifest.xml', static-base-uri()))/cases/case">
        <case>
          <xsl:try>
            <xsl:sequence select="transform(map { 'stylesheet-location': resolve-uri(@xsl, static-base-uri()), 'source-node': doc(resolve-uri(@doc, static-base-uri())) })?output/r/i"/>
            <xsl:catch><i><xsl:value-of select="'error ' || local-name-from-QName($err:code)"/></i></xsl:catch>
          </xsl:try>
        </case>
      </xsl:for-each>
    </results>
  </xsl:template>
</xsl:stylesheet>
`;

/**
 * Escapes text for an XML attribute value, keeping whitespace characters as they are (a literal
 * line break in an attribute would be read back as a space).
 *
 * @param text - The text.
 * @returns The escaped text.
 */
export function attribute(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\t', '&#9;')
    .replaceAll('\n', '&#10;')
    .replaceAll('\r', '&#13;');
}

/**
 * The stylesheet of one case.
 *
 * @param entry - The case.
 * @param namespaces - The prefixes the expression may use.
 * @returns The stylesheet: its output is `<r>` with one `<i>` per item, or one `<i>error CODE</i>`.
 */
export function caseStylesheet(
  entry: XPathCase,
  namespaces: Readonly<Record<string, string>>,
): string {
  const declarations = Object.entries({ ...namespaces, xs: XS_NAMESPACE })
    .map(([prefix, uri]) => ` xmlns:${prefix}="${attribute(uri)}"`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="3.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:err="http://www.w3.org/2005/xqt-errors" xmlns:t="${HELPERS}"${declarations} exclude-result-prefixes="#all">
  <xsl:template match="/">
    <r>
      <xsl:for-each select="${attribute(entry.context)}">
        <xsl:try>
          ${
            entry.test === true
              ? `<xsl:choose><xsl:when test="${attribute(entry.xpath)}"><i>xs:boolean true</i></xsl:when><xsl:otherwise><i>xs:boolean false</i></xsl:otherwise></xsl:choose>`
              : `<xsl:for-each select="${attribute(entry.xpath)}"><i><xsl:value-of select="t:describe(.)"/></i></xsl:for-each>`
          }
          <xsl:catch><i><xsl:value-of select="'error ' || local-name-from-QName($err:code)"/></i></xsl:catch>
        </xsl:try>
      </xsl:for-each>
    </r>
  </xsl:template>${DESCRIBE}
</xsl:stylesheet>
`;
}

/**
 * The manifest the driver reads: each case's stylesheet and document, in order.
 *
 * @param cases - The cases.
 * @returns The manifest.
 */
export function manifest(cases: readonly XPathCase[]): string {
  const rows = cases.map(
    (entry, index) =>
      `<case xsl="cases/${String(index)}.xsl" doc="documents/${attribute(entry.document)}.xml"/>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<cases>${rows.join('')}</cases>\n`;
}

/**
 * Reads the driver's output: the items of every case, in order.
 *
 * @param xml - The driver's output.
 * @returns One list per case: `type value`, `kind location` or `error CODE`.
 * @throws {Error} When the output is not the driver's.
 */
export function parseResults(xml: string): string[][] {
  const root = parseXml(xml).root;
  if (root?.name !== 'results') {
    throw new Error(`Not the XPath conformance driver's output: <${root?.name ?? ''}>.`);
  }
  return children(root, 'case').map((entry) => children(entry, 'i').map((item) => item.text));
}

/**
 * Runs cases through Saxon in one JVM.
 *
 * @param cases - The cases.
 * @param documents - Every document a case names, by name.
 * @param namespaces - The prefixes the expressions may use.
 * @param runtime - Java and the classpath.
 * @param run - Runs the Java process (injected by tests).
 * @returns The result of every case, in order, as {@link parseResults} reads it.
 * @throws {Error} When a case names a document that is not given, Saxon fails, or the driver's
 *   output has another number of cases.
 */
export function runXPathCases(
  cases: readonly XPathCase[],
  documents: Readonly<Record<string, string>>,
  namespaces: Readonly<Record<string, string>>,
  runtime: SaxonRuntime,
  run: RunProcess = runProcess,
): string[][] {
  const missing = cases.find((entry) => documents[entry.document] === undefined);
  if (missing !== undefined) {
    throw new Error(`No document ${JSON.stringify(missing.document)} for ${missing.xpath}.`);
  }
  const dir = mkdtempSync(join(tmpdir(), 'einvoice-xpath-'));
  try {
    mkdirSync(join(dir, 'cases'));
    mkdirSync(join(dir, 'documents'));
    for (const [name, xml] of Object.entries(documents)) {
      writeFileSync(join(dir, 'documents', `${name}.xml`), xml);
    }
    for (const [index, entry] of cases.entries()) {
      writeFileSync(join(dir, 'cases', `${String(index)}.xsl`), caseStylesheet(entry, namespaces));
    }
    writeFileSync(join(dir, 'manifest.xml'), manifest(cases));
    writeFileSync(join(dir, 'driver.xsl'), DRIVER);
    const output = join(dir, 'results.xml');
    saxon(runtime, [`-xsl:${join(dir, 'driver.xsl')}`, '-it', `-o:${output}`], run);
    const results = parseResults(readFileSync(output, 'utf8'));
    if (results.length !== cases.length) {
      throw new Error(
        `Saxon returned ${String(results.length)} results for ${String(cases.length)} cases.`,
      );
    }
    return results;
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

/**
 * The child elements of an element with a name.
 *
 * @param element - The parent.
 * @param name - The name.
 * @returns The children, in order.
 */
function children(element: XmlElement, name: string): XmlElement[] {
  return element.children.filter(
    (child): child is XmlElement => child instanceof XmlElement && child.name === name,
  );
}
