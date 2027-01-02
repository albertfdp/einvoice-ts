import { NS, XmlSyntaxError } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import type { UblChildNode, UblElement, UblNode } from '../../core/src/tree.ts';

import { readSpecFile } from '../../../scripts/lib/spec-files.ts';
import { XML_NAMESPACE } from '../src/namespaces.ts';
import { parseTree } from '../src/tree.ts';

/**
 * The element children of a node.
 *
 * @param node - An element or the document node.
 * @param node.children - Its child nodes.
 * @returns Its child elements.
 */
const elements = (node: { readonly children: readonly UblChildNode[] }): UblElement[] =>
  node.children.filter((child): child is UblElement => child.kind === 'element');

/**
 * Every node of a tree in the order a pre-order walk meets it: a node, then its attributes, then
 * its children.
 *
 * @param node - Where to start.
 * @returns The nodes.
 */
function walk(node: UblNode): UblNode[] {
  if (node.kind === 'document') {
    return [node, ...node.children.flatMap(walk)];
  }
  if (node.kind === 'element') {
    return [node, ...node.attributes, ...node.children.flatMap(walk)];
  }
  return [node];
}

describe('parseTree', () => {
  it('resolves element and attribute names, keeping them as written', () => {
    const { document, root } = parseTree(
      `<Invoice xmlns="${NS.invoice}" xmlns:n1="${NS.cbc}" xml:lang="da"><n1:ID n1:schemeID="x" schemeAgencyID="9">A</n1:ID></Invoice>`,
    );
    expect(document.children).toEqual([root]);
    expect(root).toMatchObject({
      local: 'Invoice',
      name: 'Invoice',
      namespace: NS.invoice,
      parent: document,
      prefix: '',
    });
    expect(root.attributes).toEqual([
      expect.objectContaining({
        local: 'lang',
        name: 'xml:lang',
        namespace: 'http://www.w3.org/XML/1998/namespace',
        prefix: 'xml',
        value: 'da',
      }),
    ]);
    const [id] = elements(root);
    expect(id).toMatchObject({ local: 'ID', name: 'n1:ID', namespace: NS.cbc, prefix: 'n1' });
    expect(
      id?.attributes.map(({ local, name, namespace, prefix }) => ({
        local,
        name,
        namespace,
        prefix,
      })),
    ).toEqual([
      { local: 'schemeID', name: 'n1:schemeID', namespace: NS.cbc, prefix: 'n1' },
      { local: 'schemeAgencyID', name: 'schemeAgencyID', namespace: '', prefix: '' },
    ]);
    expect(id?.attributes[0]?.parent).toBe(id);
  });

  it('scopes namespace declarations to the element that makes them', () => {
    const { root } = parseTree(
      '<a xmlns="urn:a"><b xmlns="urn:b"><c/></b><d/><p:e xmlns:p="urn:p"/></a>',
    );
    const [b, d, e] = elements(root);
    expect([b?.namespace, b && elements(b)[0]?.namespace, d?.namespace, e?.namespace]).toEqual([
      'urn:b',
      'urn:b',
      'urn:a',
      'urn:p',
    ]);
  });

  it('puts an element without a default namespace in no namespace, and refuses an unbound prefix', () => {
    const { root } = parseTree('<a><b xmlns=""/></a>');
    expect([root.namespace, elements(root)[0]?.namespace, elements(root)[0]?.local]).toEqual([
      '',
      '',
      'b',
    ]);
    expect(() => parseTree('<a><x:b/></a>')).toThrow(XmlSyntaxError);
  });

  it(
    'reads 20,000 elements that each declare a prefix, under 20,000 declarations, in linear time',
    { timeout: 60_000 },
    () => {
      const declarations = Array.from(
        { length: 20_000 },
        (_value, i) => `xmlns:p${String(i)}="urn:p${String(i)}"`,
      );
      const notes = Array.from(
        { length: 20_000 },
        (_value, i) => `<q${String(i)}:n xmlns:q${String(i)}="urn:q"/>`,
      );
      const xml = `<a ${declarations.join(' ')}>${notes.join('')}<p19999:b/></a>`;
      const start = performance.now();
      const tree = parseTree(xml);

      // Copying the outer declarations into each scope took 20 s here, and ran out of memory.
      expect(performance.now() - start).toBeLessThan(10_000);
      expect(elements(tree.root).at(-1)?.namespace).toBe('urn:p19999');
      expect(tree.scopes.get(tree.root)?.get('p7')).toBe('urn:p7');
      expect(tree.scopes.get(elements(tree.root)[3]!)?.get('q3')).toBe('urn:q');
      expect(tree.scopes.get(elements(tree.root)[3]!)?.get('q4')).toBeUndefined();
    },
  );

  it('keeps the declarations in scope on each element after the walk, as they were there', () => {
    const tree = parseTree(
      '<a xmlns="urn:a" xmlns:p="urn:1"><b xmlns:p="urn:2"><c xmlns=""/></b><d/><e xmlns:q="urn:q"/><f/></a>',
    );
    const [b, d, e, f] = elements(tree.root);
    const c = b && elements(b)[0];
    const scope = (element: UblElement | undefined) =>
      element && ['', 'p', 'q', 'xml'].map((prefix) => tree.scopes.get(element)?.get(prefix));

    expect([tree.root, b, c, d, e, f].map(scope)).toEqual([
      ['urn:a', 'urn:1', undefined, XML_NAMESPACE],
      ['urn:a', 'urn:2', undefined, XML_NAMESPACE],
      ['', 'urn:2', undefined, XML_NAMESPACE],
      ['urn:a', 'urn:1', undefined, XML_NAMESPACE],
      ['urn:a', 'urn:1', 'urn:q', XML_NAMESPACE],
      ['urn:a', 'urn:1', undefined, XML_NAMESPACE],
    ]);
  });

  it(
    'resolves a prefix declared above 985 declaring elements in time that does not grow with them',
    { timeout: 60_000 },
    () => {
      /**
       * Elements that use a prefix declared on the document element, under nested elements that
       * each declare another prefix.
       *
       * @param depth - How many declaring elements are nested.
       * @returns The time `parseTree()` takes, and the tree.
       */
      const timed = (depth: number) => {
        const leaves = '<x:b x:c0="1" x:c1="1" x:c2="1" x:c3="1" x:c4="1"/>'.repeat(20_000);
        const xml = `<x:r xmlns:x="urn:x">${'<x:a xmlns:p="urn:p">'.repeat(depth)}${leaves}${'</x:a>'.repeat(depth)}</x:r>`;
        const start = performance.now();
        const tree = parseTree(xml);
        return { ms: performance.now() - start, tree };
      };
      timed(985);
      const shallow = timed(1);
      const deep = timed(985);
      let inner = deep.tree.root;
      while (elements(inner)[0]?.local === 'a') {
        inner = elements(inner)[0]!;
      }
      const leaf = elements(inner)[0]!;

      // Walking every declaring ancestor for each name took 24 times as long as at depth 1.
      expect(deep.ms).toBeLessThan(3 * shallow.ms + 1000);
      expect([leaf.namespace, leaf.attributes[4]?.namespace]).toEqual(['urn:x', 'urn:x']);
      expect(deep.tree.scopes.get(leaf)?.get('x')).toBe('urn:x');
      expect(deep.tree.scopes.get(leaf)?.get('p')).toBe('urn:p');
    },
  );

  it.each([
    ['in the prolog', '<?a:b c?><a/>'],
    ['in an element', '<a><?a:b c?></a>'],
  ])('refuses a processing instruction whose target holds a colon %s', (_where, xml) => {
    expect(() => parseTree(xml)).toThrow(XmlSyntaxError);
    expect(() => parseTree(xml)).toThrow('The processing instruction target a:b holds a colon');
  });

  it('takes a local name that starts as a name starts, and refuses one that starts with a combining mark', () => {
    expect(parseTree('<a:Ωb xmlns:a="urn:a"/>').root.local).toBe('Ωb');
    expect(() => parseTree('<a:\u0301b xmlns:a="urn:a"/>')).toThrow(
      'a:\u0301b is not a qualified name.',
    );
  });

  it('merges text and CDATA sections into one text node, drops an empty one, and keeps which elements hold CDATA', () => {
    const tree = parseTree('<a><b>x<![CDATA[y]]>z</b><c><![CDATA[]]></c><d>t</d></a>');
    const [b, c, d] = elements(tree.root);

    expect(
      b?.children.map((child) => [child.kind, child.kind === 'text' ? child.value : '']),
    ).toEqual([['text', 'xyz']]);
    expect(b?.children[0]).toMatchObject({ end: '<a><b>x<![CDATA[y]]>z'.length, start: 6 });
    expect(c?.children).toEqual([]);
    expect([b, c, d].map((element) => element !== undefined && tree.cdata.has(element))).toEqual([
      true,
      true,
      false,
    ]);
    expect(walk(tree.document).map((node) => node.order)).toEqual(
      walk(tree.document).map((_node, index) => index),
    );
  });

  it('never takes an attribute with an unbound prefix for the unprefixed one', () => {
    const { root } = parseTree('<a currencyID="EUR" zz:currencyID="USD"/>');
    expect(root.attributes.map(({ local, name, namespace }) => [name, namespace, local])).toEqual([
      ['currencyID', '', 'currencyID'],
      ['zz:currencyID', '', 'zz:currencyID'],
    ]);
  });

  it('keeps text, whitespace, CDATA, comments and processing instructions', () => {
    const { document, root } = parseTree(
      '<?pi before?><!--c0--><a>\n  x &amp; <![CDATA[<y>]]><!--c1--><?t data?><b/>\n</a>',
    );
    expect(document.children.map((child) => child.kind)).toEqual([
      'processing-instruction',
      'comment',
      'element',
    ]);
    expect(
      root.children.map((child) => (child.kind === 'element' ? child.name : child.value)),
    ).toEqual(['\n  x & <y>', 'c1', 'data', 'b', '\n']);
    expect(root.children[2]).toMatchObject({ kind: 'processing-instruction', name: 't' });
  });

  it('numbers every node in document order: element, attributes, children', () => {
    const tree = parseTree('<a x="1" y="2"><b z="3">t</b><!--c--><d/></a>');
    const nodes = walk(tree.document);
    expect(nodes.map((node) => node.order)).toEqual(nodes.map((_node, index) => index));
    expect(nodes.map((node) => node.kind)).toEqual([
      'document',
      'element',
      'attribute',
      'attribute',
      'element',
      'attribute',
      'text',
      'comment',
      'element',
    ]);
  });

  it('links every node to its parent', () => {
    const tree = parseTree('<a x="1"><b>t<!--c--><?p?></b></a>');
    const [document, ...nodes] = walk(tree.document);
    expect(document).toMatchObject({ kind: 'document', parent: undefined });
    const linked = nodes.map((node) => {
      const siblings: readonly UblNode[] =
        node.kind === 'attribute'
          ? node.parent.attributes
          : node.kind === 'document'
            ? []
            : node.parent.children;
      return siblings.includes(node);
    });
    expect(linked).toEqual([true, true, true, true, true, true]);
  });

  it('records the source offsets of elements, text, comments and instructions', () => {
    const xml = '<a>\n <b c="1">text</b><!--x--><?p q?><e/></a>';
    const { root } = parseTree(xml);
    const slices = root.children.map((child) => xml.slice(child.start, child.end));
    expect(slices).toEqual(['\n ', '<b c="1">text</b>', '<!--x-->', '<?p q?>', '<e/>']);
    expect(xml.slice(root.start, root.end)).toBe(xml);
  });

  it('counts offsets after a byte order mark, as the parser does', () => {
    const { root } = parseTree('\uFEFF<a/>');
    expect(root.start).toBe(0);
  });

  it('builds a tree of an official example', () => {
    const xml = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml');
    const { root } = parseTree(xml);
    expect(root).toMatchObject({ local: 'Invoice', namespace: NS.invoice });
    expect(elements(root).filter((child) => child.local === 'InvoiceLine').length).toBeGreaterThan(
      0,
    );
  });

  it('rejects text that is not well-formed XML', () => {
    expect(() => parseTree('<a><b></a>')).toThrow(XmlSyntaxError);
  });

  it('rejects a document without a document element', () => {
    expect(() => parseTree('<!-- nothing -->')).toThrow(XmlSyntaxError);
  });

  it('stops at the nesting limit instead of overflowing the stack', () => {
    expect(() => parseTree(`${'<a>'.repeat(1001)}${'</a>'.repeat(1001)}`)).toThrow(XmlSyntaxError);
    expect(parseTree(`${'<a>'.repeat(1000)}${'</a>'.repeat(1000)}`).root.local).toBe('a');
  });
});
