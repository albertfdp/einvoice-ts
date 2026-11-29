import { createInvoice, type Invoice } from '@einvoice-ts/core';
import { serialize } from '@einvoice-ts/serializer';
import { type RulesetComposition, validate, type ValidationResult } from '@einvoice-ts/validator';

import type { InvoiceFormValues } from './form-schema';

import { toInvoiceInput } from './to-invoice-input';

/** What the Create page shows for one set of form values. */
export type PipelineResult =
  | {
      readonly invoice: Invoice;
      readonly status: 'ok';
      readonly validation: ValidationResult<Invoice>;
      readonly xml: string;
    }
  | { readonly message: string; readonly status: 'error' };

/**
 * The library end to end: `createInvoice` fills defaults and computes every total, `validate` runs
 * the chosen rulesets (by default EN 16931 + Peppol BIS 3, picked from the customization id), and
 * `serialize` writes the UBL XML.
 *
 * @param values
 * @param ruleset - The rulesets to validate against; omit for the customization id's default.
 */
export function runPipeline(
  values: InvoiceFormValues,
  ruleset?: RulesetComposition,
): PipelineResult {
  try {
    const invoice = createInvoice(toInvoiceInput(values));
    return {
      invoice,
      status: 'ok',
      validation: validate(invoice, { ruleset }),
      xml: serialize(invoice),
    };
  } catch (error) {
    // The builder throws for input it cannot normalize (e.g. a zero base quantity).
    return { message: error instanceof Error ? error.message : String(error), status: 'error' };
  }
}
