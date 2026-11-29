import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  createInvoice,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  peppolRuleset,
  registerRuleset,
  rule,
  validate,
} from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region cen
const cenInvoice = createInvoice({
  ...baseInvoice,
  customizationId: 'urn:cen.eu:en16931:2017',
});

const cenRules = validate(cenInvoice).ruleset.ids; // ['en16931']: no Peppol rules
// #endregion cen

// #region face
const faceInvoice = createInvoice({
  ...baseInvoice,
  customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID,
  // The DIR3 codes of the accounting (01), managing (02) and executing (03) offices
  buyerReference: '01|EA4503152|02|EA3000128|03|E14921301|',
});

const faceRules = validate(faceInvoice).ruleset.ids; // ['en16931', 'es-face']
// #endregion face

// #region face-lenient
// FACe's own sample invoices leave out the closing `|` of the last unit
const sample = createInvoice({
  ...faceInvoice,
  buyerReference: '03|E14921301|02|EA3000128|01|EA4503152',
});

const strictIssues = validate(sample).issues.map((issue) => issue.id); // ['ES-FACE-R007']
const lenientOk = validate(sample, {
  ruleset: [en16931Ruleset, esFaceRuleset, esFaceLenientRuleset],
}).ok; // true
// #endregion face-lenient

// #region register
const EXAMPLE_CIUS = 'urn:cen.eu:en16931:2017#compliant#urn:example.org:cius:1.0';

const exampleCius = defineRuleset({
  id: 'example-cius',
  version: '1.0.0',
  requires: [en16931Ruleset],
  rules: [
    rule.custom('EX-R-001', {
      severity: 'fatal',
      message: 'The buyer reference (BT-10) is mandatory in this CIUS.',
      bt: ['BT-10'],
      at: 'document',
      test: (document, ctx) => ctx.normSpace(document.buyerReference) !== '',
    }),
  ],
});

registerRuleset({ customizationId: EXAMPLE_CIUS, ruleset: [en16931Ruleset, exampleCius] });

const ciusInvoice = createInvoice({ ...baseInvoice, customizationId: EXAMPLE_CIUS });
const ciusRules = validate(ciusInvoice).ruleset.ids; // ['en16931', 'example-cius']
// #endregion register

// #region danish
const danishRules = validate(createInvoice(baseInvoice), {
  ruleset: [en16931Ruleset, peppolRuleset, dkRuleset],
}).ruleset.ids; // ['en16931', 'peppol', 'dk']: the DK rules apply to Danish suppliers only
// #endregion danish

export {
  cenInvoice,
  cenRules,
  ciusInvoice,
  ciusRules,
  danishRules,
  faceInvoice,
  faceRules,
  lenientOk,
  strictIssues,
};
