/**
 * Edits of the official OIOUBL 2.1 examples, each breaking rules the official Schematron checks:
 * the evidence that the XPath evaluator fails the rules Saxon fails, not only that both accept the
 * examples (`oioubl-evaluator.test.ts`, and `oioubl-evaluator-parity.test.ts` through Saxon).
 */
import type { OracleDocument } from './run.ts';

import { oioublExamples } from './oioubl.ts';

/** An edit of an example. */
export interface OioublEdit {
  /** The example's path in the release. */
  readonly example: string;
  /** The text to replace; it must occur exactly once, or at least `occurrence` times. */
  readonly from: string;
  /** What the edit is. */
  readonly name: string;
  /** Which occurrence of `from` to replace, from 1, when it occurs more than once. */
  readonly occurrence?: number;
  /** Whether Saxon stops at a dynamic error on the edited document, writing no report. */
  readonly stops?: true;
  /** Its replacement. */
  readonly to: string;
}

const INVOICE = 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml';
const CREDIT_NOTE = 'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml';

/** The edits. */
export const OIOUBL_EDITS: readonly OioublEdit[] = [
  {
    example: INVOICE,
    from: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
    name: 'invoice with an unknown currency',
    to: '<cbc:DocumentCurrencyCode>XXX</cbc:DocumentCurrencyCode>',
  },
  {
    example: CREDIT_NOTE,
    from: '<cbc:EndpointID schemeID="DK:CVR">DK16356706</cbc:EndpointID>',
    name: 'credit note with a malformed supplier CVR number',
    to: '<cbc:EndpointID schemeID="DK:CVR">QQ16356706</cbc:EndpointID>',
  },
  {
    example: INVOICE,
    from: '<cbc:ID>A00095678</cbc:ID>',
    name: 'blank invoice number',
    to: '<cbc:ID> </cbc:ID>',
  },
  {
    example: INVOICE,
    from: '<cbc:LineExtensionAmount currencyID="DKK">5000.00</cbc:LineExtensionAmount>',
    name: 'line amount in another currency',
    to: '<cbc:LineExtensionAmount currencyID="EUR">5000.00</cbc:LineExtensionAmount>',
  },
  {
    example: INVOICE,
    from: '<cbc:TaxableAmount currencyID="DKK">5050.00</cbc:TaxableAmount>',
    name: 'unknown currency on the document taxable amount',
    to: '<cbc:TaxableAmount currencyID="XXQ">5050.00</cbc:TaxableAmount>',
  },
  {
    example: INVOICE,
    from: '<cbc:UBLVersionID>2.1</cbc:UBLVersionID>',
    name: 'UBL version 2.2',
    to: '<cbc:UBLVersionID>2.2</cbc:UBLVersionID>',
  },
  {
    example: INVOICE,
    from: '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
    name: 'payable amount off by one',
    to: '<cbc:PayableAmount currencyID="DKK">6313.50</cbc:PayableAmount>',
  },
  {
    example: INVOICE,
    from: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
    name: 'two invoice periods',
    to: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode><cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod><cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>',
  },
  {
    example: INVOICE,
    from: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
    name: 'tax currency SEK without an exchange rate',
    to: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode><cbc:TaxCurrencyCode>SEK</cbc:TaxCurrencyCode>',
  },
  {
    example: INVOICE,
    from: '<cbc:TaxAmount currencyID="DKK">1262.50</cbc:TaxAmount>',
    name: 'tax total off by a cent',
    occurrence: 1,
    to: '<cbc:TaxAmount currencyID="DKK">1262.51</cbc:TaxAmount>',
  },
  {
    example: INVOICE,
    from: '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
    name: 'non-numeric payable amount',
    stops: true,
    to: '<cbc:PayableAmount currencyID="DKK">abc</cbc:PayableAmount>',
  },
  {
    example: INVOICE,
    from: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
    name: 'invoice period with two Danish descriptions',
    to: '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode><cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate><cbc:Description languageID="da">a</cbc:Description><cbc:Description languageID="da">b</cbc:Description></cac:InvoicePeriod>',
  },
];

/**
 * The edited documents.
 *
 * @returns One document per edit, named after it, marked when Saxon stops on it.
 * @throws {Error} When an edit's text does not occur in its example as the edit says.
 */
export function oioublEditedDocuments(): (OracleDocument & Pick<OioublEdit, 'stops'>)[] {
  const examples = new Map(oioublExamples().map((example) => [example.name, example.xml]));
  return OIOUBL_EDITS.map((edit) => {
    const parts = (examples.get(edit.example) ?? '').split(edit.from);
    const at = edit.occurrence ?? 1;
    if (edit.occurrence === undefined ? parts.length !== 2 : parts.length <= at) {
      throw new Error(`The edit "${edit.name}" does not apply to ${edit.example}.`);
    }
    return {
      name: edit.name,
      ...(edit.stops === undefined ? {} : { stops: edit.stops }),
      xml: `${parts.slice(0, at).join(edit.from)}${edit.to}${parts.slice(at).join(edit.from)}`,
    };
  });
}
