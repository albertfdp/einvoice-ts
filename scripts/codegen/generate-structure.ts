/**
 * The generators derived from the Peppol BIS structure files (`structure/syntax/*.xml`), in the
 * order they run: the model types, the runtime schema and the `DocumentPaths` map. Registered in
 * `scripts/codegen.ts` as one entry.
 */
import type { Generator } from '../lib/codegen.ts';

import { generateModel } from './generate-model.ts';
import { generatePaths } from './generate-paths.ts';
import { generateSchema } from './generate-schema.ts';

/** Model, schema and paths generators. */
export const structureGenerators: readonly Generator[] = [
  generateModel,
  generateSchema,
  generatePaths,
];
