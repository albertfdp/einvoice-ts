import { CIUS_ES_FACE_CUSTOMIZATION_ID } from '@albertfdp/einvoice';

import { sampleValues } from '@/create/form-schema';
import { runPipeline } from '@/create/pipeline';

/** The Create tab's sample invoice as UBL XML: valid against EN 16931 and Peppol BIS 3. */
export function validSampleXml(): string {
  const result = runPipeline(sampleValues);
  /* v8 ignore next -- the sample is built from constants; pipeline.test.ts proves it succeeds */
  if (result.status === 'error') throw new Error(result.message);
  return result.xml;
}

/**
 * The valid sample sent to a Spanish public administration through FACe: the CIUS-ES-FACE
 * customization id, so Auto validates it with EN 16931 and CIUS-ES-FACE, and the DIR3 units of
 * the accounting (01), managing (02) and executing (03) offices as its buyer reference.
 */
export function faceSampleXml(): string {
  return validSampleXml()
    .replace(
      /<cbc:CustomizationID>[^<]*<\/cbc:CustomizationID>/,
      `<cbc:CustomizationID>${CIUS_ES_FACE_CUSTOMIZATION_ID}</cbc:CustomizationID>`,
    )
    .replace(
      /<cbc:BuyerReference>[^<]*<\/cbc:BuyerReference>/,
      '<cbc:BuyerReference>01|EA4503152|02|EA3000128|03|E14921301|</cbc:BuyerReference>',
    );
}

/**
 * The valid sample with one mistake of each kind. Derived from the valid sample (not stored),
 * so it follows the builder and serializer:
 *
 * - no buyer reference or order reference (PEPPOL-EN16931-R003)
 * - an amount due that does not add up (BR-CO-16)
 * - an issue date that is not a real date (lexical)
 * - an element UBL does not define (structure)
 */
export function brokenSampleXml(): string {
  return validSampleXml()
    .replace(/\s*<cbc:BuyerReference>[^<]*<\/cbc:BuyerReference>/, '')
    .replace(/\s*<cac:OrderReference>[\s\S]*?<\/cac:OrderReference>/, '')
    .replace(/<cbc:IssueDate>[^<]*<\/cbc:IssueDate>/, '<cbc:IssueDate>2026-02-30</cbc:IssueDate>')
    .replace(/(<cbc:PayableAmount currencyID="EUR">)[^<]*(<\/cbc:PayableAmount>)/, '$14200.00$2')
    .replace(/(\s*)<cbc:Note>/, '$1<cbc:Colour>Blue</cbc:Colour>$1<cbc:Note>');
}
