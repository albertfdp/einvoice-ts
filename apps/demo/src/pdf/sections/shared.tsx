import type { ReactNode } from 'react';

import type { KeyValueRow } from '@/pdf/theme/select';
import type { InvoiceTheme, SectionId } from '@/pdf/theme/types';
import type { InvoicePdfView } from '@/pdf/to-pdf-view';

import { KeyValue } from '@/components/pdf/key-value/key-value';
import { Text } from '@/components/pdf/text/text';
import { View } from '@/lib/pdf-primitives';

export interface SectionProps {
  readonly theme: InvoiceTheme;
  readonly view: InvoicePdfView;
}

/**
 * Renders one body section. Whether and where it appears is decided by `resolveBody`; the theme
 * arrives as a prop because Forme's serializer calls components without React context.
 */
export type SectionRenderer = (props: SectionProps) => ReactNode;

/** The heading `labels.sections` gives `section`; an empty label prints nothing. */
export function SectionHeading({
  section,
  theme,
}: {
  readonly section: SectionId;
  readonly theme: InvoiceTheme;
}): ReactNode {
  const label = theme.labels.sections[section];
  if (!label) return null;
  return (
    <Text
      noMargin
      style={{ marginBottom: 2 }}
      theme={theme.tokens}
      transform="uppercase"
      variant="xs"
      weight="bold"
    >
      {label}
    </Text>
  );
}

/** A heading over a labelled list of rows. */
export function RowsBlock({
  labelFlex,
  rows,
  section,
  theme,
}: {
  readonly labelFlex: number;
  readonly rows: KeyValueRow[];
  readonly section: SectionId;
  readonly theme: InvoiceTheme;
}): ReactNode {
  return (
    <View>
      <SectionHeading section={section} theme={theme} />
      <KeyValue items={rows} labelFlex={labelFlex} size="sm" theme={theme.tokens} />
    </View>
  );
}
