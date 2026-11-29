/**
 * Peppol rules on the parties: the accounting customer (`cac:AccountingCustomerParty/cac:Party`:
 * `PEPPOL-EN16931-R010`) and the accounting supplier (`cac:AccountingSupplierParty/cac:Party`:
 * `PEPPOL-EN16931-R020`).
 */
import type { Rule } from '../../engine/rule';

import { rule } from '../../engine/rule';

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // cbc:EndpointID
  rule('PEPPOL-EN16931-R010', {
    at: 'accountingCustomerParty.party',
    test: (party, ctx) => party.endpointId !== undefined || ctx.fail({ at: ['endpointId'] }),
  }),
  // cbc:EndpointID
  rule('PEPPOL-EN16931-R020', {
    at: 'accountingSupplierParty.party',
    test: (party, ctx) => party.endpointId !== undefined || ctx.fail({ at: ['endpointId'] }),
  }),
];
