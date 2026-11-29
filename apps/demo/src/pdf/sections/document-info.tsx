import { metaRows, referenceRows } from '@/pdf/theme/select';

import { RowsBlock, type SectionRenderer } from './shared';

export const Meta: SectionRenderer = ({ theme, view }) => (
  <RowsBlock labelFlex={1.2} rows={metaRows(theme, view)} section="meta" theme={theme} />
);

export const References: SectionRenderer = ({ theme, view }) => (
  <RowsBlock labelFlex={1.2} rows={referenceRows(theme, view)} section="references" theme={theme} />
);
