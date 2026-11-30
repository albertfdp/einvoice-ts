/**
 * Pre-commit guard (wired in lefthook.yml): rejects commits that stage generated files
 * (`*.generated.*`) without the generator (`scripts/codegen/`) or spec lock (`spec/spec.lock.json`)
 * change that produced them. Generated files are never edited by hand: change the generator and
 * run `pnpm codegen`. Set `ALLOW_GENERATED=1` to override deliberately. A generated file that is
 * never committed (the OIOUBL rule table, #92) is rejected whatever else is staged, without an
 * override.
 *
 * Usage: `tsx scripts/check-generated-untouched.ts <staged files...>`
 */
import {
  findUncommittedGeneratedFiles,
  findUnjustifiedGeneratedFiles,
} from './lib/generated-guard.ts';

const uncommitted = findUncommittedGeneratedFiles(process.argv.slice(2));

// No override: these files reproduce a source whose licence does not allow committing it (#92).
if (uncommitted.length > 0) {
  console.error(
    [
      'Generated files that are never committed are staged:',
      ...uncommitted.map((file) => `  - ${file}`),
      '',
      'They reproduce a source this public repository may not redistribute yet (#92). Unstage',
      'them with `git rm --cached <file>`; `pnpm codegen` writes them where they are needed.',
    ].join('\n'),
  );
  process.exit(1);
}

const offenders = findUnjustifiedGeneratedFiles(process.argv.slice(2));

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
