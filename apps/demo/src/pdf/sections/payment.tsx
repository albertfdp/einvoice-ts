import { deliveryRows, paymentRows } from '@/pdf/theme/select';

import { RowsBlock, type SectionRenderer } from './shared';

export const Payment: SectionRenderer = ({ theme, view }) => (
  <RowsBlock labelFlex={0.8} rows={paymentRows(theme, view)} section="payment" theme={theme} />
);

export const Delivery: SectionRenderer = ({ theme, view }) => (
  <RowsBlock labelFlex={0.8} rows={deliveryRows(theme, view)} section="delivery" theme={theme} />
);
