// #region compose
import {
  createInvoice,
  dkRuleset,
  en16931Ruleset,
  peppolRuleset,
  validate,
} from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

const danishInvoice = createInvoice({
  ...baseInvoice,
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0184', value: '12345674' },
      postalAddress: { cityName: 'København', country: { identificationCode: 'DK' } },
      partyTaxScheme: [{ companyId: 'DK12345674' }],
      partyLegalEntity: {
        registrationName: 'Leverandør ApS',
        companyId: { schemeId: '0184', value: '12345674' },
      },
    },
  },
});

// Each constant must come after the one it requires: dk after peppol, peppol after en16931.
export const ruleset = [en16931Ruleset, peppolRuleset, dkRuleset];

const result = validate(danishInvoice, { ruleset });
const ran = result.ruleset.ids; // ['en16931', 'peppol', 'dk']
// #endregion compose

export { danishInvoice, ran, result };
