// @ts-check

/**
 * Conventional commits with a closed list of scopes. Scope is optional; when present it must be
 * one of the package names or one of the cross-cutting areas below.
 *
 * @type {import('@commitlint/types').UserConfig}
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'body-max-line-length': [0],
    'scope-enum': [
      2,
      'always',
      [
        'core',
        'parser',
        'serializer',
        'validator',
        'einvoice',
        'demo',
        'spec',
        'codegen',
        'docs',
        'ci',
        'deps',
        'release',
      ],
    ],
  },
};
