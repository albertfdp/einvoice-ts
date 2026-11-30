/**
 * Pre-commit guard (wired in lefthook.yml): rejects commits that stage generated files
 * (`*.generated.*`) without the generator (`scripts/codegen/`) or spec lock (`spec/spec.lock.json`)
 * change that produced them. Generated files are never edited by hand: change the generator and
 * run `pnpm codegen`. Set `ALLOW_GENERATED=1` to override deliberately. A generated file that is
 * never committed (the OIOUBL rule table, #92) is rejected whatever else is staged, without an
 * override, and so is any staged file whose content holds its mark, whatever it is called (a
 * backup or a copy of the table), or holds its text without the mark (a copy with the mark lines
 * removed, a part of the table, a JSON dump, a vitest snapshot of its checks). The text is looked
 * for whenever the table is on disk, which is whenever such a copy can be made; the strings this
 * repository already ships as EN 16931 content (`SHARED_TABLE_STRINGS`) are allowed. A copy is
 * named with how many of the table's strings it holds, never shown. An encoded copy (gzip, base64)
 * holds none of them as text, so this guard cannot find it and does not try.
 *
 * Usage: `tsx scripts/check-generated-untouched.ts <staged files...>`
 */
import {
  findUncommittedGeneratedFiles,
  findUnjustifiedGeneratedFiles,
  indexFilesWithMark,
  indexFilesWithTableText,
} from './lib/generated-guard.ts';
import { loadTableStrings } from './lib/table-text.ts';

const staged = process.argv.slice(2);
const uncommitted = [
  ...new Set([...findUncommittedGeneratedFiles(staged), ...indexFilesWithMark(staged)]),
].sort();
const strings = await loadTableStrings();
const copies =
  strings === undefined
    ? []
    : indexFilesWithTableText(
        staged.filter((file) => !uncommitted.includes(file)),
        strings,
      );

// No override: these files reproduce a source whose licence does not allow committing it (#92).
if (uncommitted.length > 0 || copies.length > 0) {
  console.error(
    [
      ...(uncommitted.length === 0
        ? []
        : [
            'Generated files that are never committed, or copies of them, are staged:',
            ...uncommitted.map((file) => `  - ${file}`),
            '',
          ]),
      ...(copies.length === 0
        ? []
        : [
            'Staged files hold text of the OIOUBL rule table, without its never-commit mark:',
            ...copies.map(({ count, file }) => `  - ${file}: ${String(count)} of its strings`),
            '',
            'Assert counts, ids and shapes of the table instead of copying it (no snapshot, fixture',
            'or dump of its checks), or read it from disk at test time.',
            '',
          ]),
      'They reproduce a source this public repository may not redistribute yet (#92). Unstage',
      'them with `git rm --cached <file>` and delete any copy; `pnpm codegen` writes the',
      'generated file where it is needed.',
    ].join('\n'),
  );
  process.exit(1);
}

const offenders = findUnjustifiedGeneratedFiles(staged);

if (offenders.length > 0 && process.env['ALLOW_GENERATED'] !== '1') {
  console.error(
    [
      'Generated files are staged without a generator or spec-lock change:',
      ...offenders.map((file) => `  - ${file}`),
      '',
      'Never edit *.generated.* by hand: change scripts/codegen/* (or spec/spec.lock.json), run',
      '`pnpm codegen` and commit both together. To override deliberately:',
      '  ALLOW_GENERATED=1 git commit ...',
    ].join('\n'),
  );
  process.exit(1);
}
