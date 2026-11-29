import { describe, expect, it } from 'vitest';

import type { XmlElement } from '../src/writer.ts';

import { writeDocument } from '../src/writer.ts';

const element = (name: string, parts: Partial<XmlElement> = {}): XmlElement => ({
  attributes: [],
  children: [],
  name,
  ...parts,
});

const leaf = (name: string, text: string): XmlElement => element(name, { text });

describe('writeDocument', () => {
  it('writes the XML declaration on its own line by default', () => {
    expect(writeDocument(leaf('a', 'x'), { declaration: true, indent: '  ' })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<a>x</a>',
    );
  });

  it('omits the declaration when asked to', () => {
    expect(writeDocument(leaf('a', 'x'), { declaration: false, indent: '  ' })).toBe('<a>x</a>');
  });

  it('puts the declaration and the root on one line when indentation is off', () => {
    expect(writeDocument(leaf('a', 'x'), { declaration: true, indent: false })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?><a>x</a>',
    );
  });

  it('indents one level per depth', () => {
    const tree = element('root', {
      children: [element('mid', { children: [leaf('deep', 'x')] })],
    });
    expect(writeDocument(tree, { declaration: false, indent: '  ' })).toBe(
      ['<root>', '  <mid>', '    <deep>x</deep>', '  </mid>', '</root>'].join('\n'),
    );
  });

  it('uses the given indent string, tabs included', () => {
    const tree = element('root', { children: [leaf('child', 'x')] });
    expect(writeDocument(tree, { declaration: false, indent: '\t' })).toBe(
      '<root>\n\t<child>x</child>\n</root>',
    );
  });

  it('breaks lines without indenting when the indent string is empty', () => {
    const tree = element('root', { children: [leaf('child', 'x')] });
    expect(writeDocument(tree, { declaration: false, indent: '' })).toBe(
      '<root>\n<child>x</child>\n</root>',
    );
  });

  it('writes everything on a single line when indentation is off', () => {
    const tree = element('root', {
      children: [element('mid', { children: [leaf('deep', 'x')] })],
    });
    expect(writeDocument(tree, { declaration: false, indent: false })).toBe(
      '<root><mid><deep>x</deep></mid></root>',
    );
  });

  it('writes an element without children or text as an empty element', () => {
    expect(writeDocument(element('a'), { declaration: false, indent: '  ' })).toBe('<a/>');
  });

  it('writes an element whose text is empty as an empty element', () => {
    expect(writeDocument(leaf('a', ''), { declaration: false, indent: '  ' })).toBe('<a/>');
  });

  it('writes attributes in the order they are given', () => {
    const tree = element('a', {
      attributes: [
        { name: 'z', value: '1' },
        { name: 'a', value: '2' },
      ],
      text: 'x',
    });
    expect(writeDocument(tree, { declaration: false, indent: '  ' })).toBe('<a z="1" a="2">x</a>');
  });

  it('writes attributes on an empty element', () => {
    const tree = element('a', { attributes: [{ name: 'z', value: '1' }] });
    expect(writeDocument(tree, { declaration: false, indent: '  ' })).toBe('<a z="1"/>');
  });

  it('writes attributes on an element with children', () => {
    const tree = element('a', {
      attributes: [{ name: 'z', value: '1' }],
      children: [leaf('b', 'x')],
    });
    expect(writeDocument(tree, { declaration: false, indent: false })).toBe(
      '<a z="1"><b>x</b></a>',
    );
  });

  it('escapes text content and attribute values', () => {
    const tree = element('a', {
      attributes: [{ name: 'z', value: '"&"' }],
      text: '<&>',
    });
    expect(writeDocument(tree, { declaration: false, indent: false })).toBe(
      '<a z="&quot;&amp;&quot;">&lt;&amp;&gt;</a>',
    );
  });

  it('ignores the text of an element that also has children', () => {
    const tree = element('a', { children: [leaf('b', 'x')], text: 'ignored' });
    expect(writeDocument(tree, { declaration: false, indent: false })).toBe('<a><b>x</b></a>');
  });
});
