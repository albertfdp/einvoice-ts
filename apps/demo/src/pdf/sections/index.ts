import type { SectionId } from '@/pdf/theme/types';

import type { SectionRenderer } from './shared';

import { AllowancesCharges, Totals, VatBreakdown } from './amounts';
import { Attachments, Notes } from './attachments';
import { Meta, References } from './document-info';
import { Lines } from './lines';
import { Buyer, Payee, Seller, TaxRepresentative } from './parties';
import { Delivery, Payment } from './payment';

/** The renderer for every section id a layout can place. */
export const SECTIONS: Readonly<Record<SectionId, SectionRenderer>> = {
  allowancesCharges: AllowancesCharges,
  attachments: Attachments,
  buyer: Buyer,
  delivery: Delivery,
  lines: Lines,
  meta: Meta,
  notes: Notes,
  payee: Payee,
  payment: Payment,
  references: References,
  seller: Seller,
  taxRepresentative: TaxRepresentative,
  totals: Totals,
  vatBreakdown: VatBreakdown,
};
