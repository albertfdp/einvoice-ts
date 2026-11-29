import { describe, expect, it } from 'vitest';

import { formatFile } from './format.ts';
import { REPO_ROOT } from './spec-lock.ts';

describe('formatFile', () => {
  it("formats with the repository's oxfmt configuration, picked by file extension", async () => {
    expect(await formatFile(`${REPO_ROOT}x.ts`, 'export const a = "x"')).toBe(
      "export const a = 'x';\n",
    );
    expect(await formatFile(`${REPO_ROOT}x.json`, '{"b":1,"a":2}')).toBe('{ "b": 1, "a": 2 }\n');
  });

  it('applies the given options over the configuration', async () => {
    const source = JSON.stringify({ key: 'a value long enough to pass forty columns' });

    expect(await formatFile(`${REPO_ROOT}x.json`, source, { printWidth: 40 })).toBe(
      '{\n  "key": "a value long enough to pass forty columns"\n}\n',
    );
  });

  it('fails on source it cannot parse, naming the file', async () => {
    await expect(formatFile(`${REPO_ROOT}x.ts`, 'export const = ;')).rejects.toThrow(
      `oxfmt cannot format ${REPO_ROOT}x.ts: Unexpected token`,
    );
  });
});
