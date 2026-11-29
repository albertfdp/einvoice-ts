import * as core from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

describe('@einvoice-ts/core', () => {
  it('exports its package name', () => {
    expect(core.PACKAGE_NAME).toBe('@einvoice-ts/core');
  });

  it('exports exactly the runtime primitives of the package', () => {
    expect(Object.keys(core).toSorted()).toStrictEqual([
      'CIUS_ES_FACE_CUSTOMIZATION_ID',
      'Decimal',
      'DocumentKindError',
      'EInvoiceError',
      'InvalidDecimalError',
      'NS',
      'PACKAGE_NAME',
      'PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID',
      'PEPPOL_BIS_BILLING_3_PROFILE_ID',
      'PROFILE_IDS',
      'RulesetError',
      'SPEC_VERSIONS',
      'UnsupportedDocumentError',
      'ValidationError',
      'XmlSyntaxError',
      'codelistDocsUrl',
      'createCreditNote',
      'createInvoice',
      'createIssue',
      'elementDocsUrl',
      'fractionDigits',
      'isFatal',
      'isWarning',
      'nonXmlChar',
      'pathToString',
      'ruleDocsUrl',
    ]);
  });
});
