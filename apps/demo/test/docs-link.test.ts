import { describe, expect, it } from 'vitest';

import { docsHref } from '@/lib/docs-link';

describe('docsHref', () => {
  it('points one level up when the demo is deployed under the documentation site', () => {
    expect(docsHref('/demo/', false)).toBe('/');
    expect(docsHref('/einvoice-ts/demo/', false)).toBe('/einvoice-ts/');
  });

  it('points at the local docs server when the demo runs in development', () => {
    expect(docsHref('/', true)).toBe('http://localhost:5174/');
  });

  it('points at the documentation on GitHub when the demo is built on its own', () => {
    expect(docsHref('/', false)).toBe('https://github.com/albertfdp/einvoice-ts/tree/main/docs');
    expect(docsHref('/demos/', false)).toBe(
      'https://github.com/albertfdp/einvoice-ts/tree/main/docs',
    );
  });
});
