import { XmlError } from '@rgrove/parse-xml';
import { describe, expect, it } from 'vitest';

import { checkDepth, MAX_DEPTH } from '../src/depth.ts';

/**
 * Elements nested `depth` levels deep, with `inner` inside the innermost one.
 *
 * @param depth - How many elements to nest.
 * @param inner - The content of the innermost element.
 * @returns The XML.
 */
const nested = (depth: number, inner = ''): string =>
  `${'<a>'.repeat(depth)}${inner}${'</a>'.repeat(depth)}`;

/**
 * The error a call threw, if it threw one.
 *
 * @param run - The call.
 * @returns The error, or `undefined` when the call returned.
 */
const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
};

describe('checkDepth', () => {
  it('allows a thousand levels', () => {
    expect(MAX_DEPTH).toBe(1000);
  });

  it('accepts elements nested exactly as deep as the limit', () => {
    expect(() => {
      checkDepth(nested(MAX_DEPTH));
    }).not.toThrow();
  });

  it('rejects the start tag that goes one level past the limit, with its position', () => {
    const xml = `<?xml version="1.0"?>\n${nested(MAX_DEPTH + 1)}`;
    const error = thrown(() => {
      checkDepth(xml);
    });

    expect(error).toBeInstanceOf(XmlError);
    expect(error).toMatchObject({
      column: 1 + 3 * MAX_DEPTH,
      line: 2,
      pos: xml.indexOf('\n') + 1 + 3 * MAX_DEPTH,
    });
    expect((error as XmlError).message).toMatch(
      /^Elements are nested deeper than the maximum depth of 1000 \(line 2, column 3001\)/,
    );
  });

  it('counts open elements, not every element', () => {
    const siblings = `<a>${'<b>x</b><c/>'.repeat(2 * MAX_DEPTH)}</a>`;

    expect(() => {
      checkDepth(siblings);
    }).not.toThrow();
    expect(() => {
      checkDepth(nested(MAX_DEPTH - 1, '<b/>'));
    }).not.toThrow();
    expect(() => {
      checkDepth(nested(MAX_DEPTH, '<b/>'));
    }).toThrow(XmlError);
    expect(() => {
      checkDepth(nested(MAX_DEPTH, '<b x="1" />'));
    }).toThrow(XmlError);
  });

  it('ignores markup in comments, CDATA sections, processing instructions and attribute values', () => {
    const tags = '<a>'.repeat(MAX_DEPTH);
    const hidden = [
      `<!-- ${tags} -->`,
      `<![CDATA[${tags}]]>`,
      `<?pi ${tags}?>`,
      `<b x="> />&gt;" y='"/>'></b>`,
    ].join('');

    expect(() => {
      checkDepth(nested(MAX_DEPTH - 1, hidden));
    }).not.toThrow();
    // An attribute value that ends in `/` does not make its start tag empty.
    expect(() => {
      checkDepth(nested(MAX_DEPTH, '<b x="/"></b>'));
    }).toThrow(XmlError);
  });

  it('skips a document type declaration and its internal subset', () => {
    const tags = '<a>'.repeat(MAX_DEPTH);
    const doctypes = [
      '<!DOCTYPE a>',
      `<!DOCTYPE a SYSTEM "${tags}>">`,
      `<!DOCTYPE a PUBLIC "-//x" '${tags}[]>'>`,
      `<!DOCTYPE a [<!ENTITY e "${tags}"><!-- [ > -->] >`,
    ];

    for (const doctype of doctypes) {
      expect(() => {
        checkDepth(`${doctype}${nested(MAX_DEPTH)}`);
      }).not.toThrow();
      expect(() => {
        checkDepth(`${doctype}${nested(MAX_DEPTH + 1)}`);
      }).toThrow(XmlError);
    }
  });

  it('stops at markup the XML parser rejects, since it never reads past it', () => {
    const deep = nested(MAX_DEPTH + 1);
    const unclosed = [
      '<!-- unclosed',
      '<![CDATA[ unclosed',
      '<?pi unclosed',
      '<!DOCTYPE a "unclosed',
      '<!DOCTYPE a [ unclosed',
      '<!ELEMENT a ANY>',
      '<a x="unclosed',
    ];

    for (const prefix of unclosed) {
      expect(() => {
        checkDepth(`${prefix}${deep}`);
      }).not.toThrow();
    }
    for (const truncated of ['<!DOCTYPE a', '<a', '</a']) {
      expect(() => {
        checkDepth(`${nested(MAX_DEPTH)}${truncated}`);
      }).not.toThrow();
    }
  });

  it('rejects 20,000 nested elements without growing the call stack', () => {
    expect(() => {
      checkDepth(nested(20_000));
    }).toThrow(XmlError);
  });
});
