import type { ReactNode } from 'react';

import type { InvoiceTheme, SectionId } from '@/pdf/theme/types';
import type { PdfParty } from '@/pdf/to-pdf-view';

import { Text } from '@/components/pdf/text/text';
import { View } from '@/lib/pdf-primitives';
import { partyLines } from '@/pdf/theme/select';

import { SectionHeading, type SectionRenderer } from './shared';

function PartyBlock({
  party,
  section,
  theme,
}: {
  readonly party: PdfParty | undefined;
  readonly section: SectionId;
  readonly theme: InvoiceTheme;
}): ReactNode {
  if (!party) return null;
  return (
    <View>
      <SectionHeading section={section} theme={theme} />
      {party.name !== undefined && (
        <Text noMargin theme={theme.tokens} variant="sm" weight="bold">
          {party.name}
        </Text>
      )}
      {partyLines(theme, party).map((line, index) => (
        <Text key={`${line}-${String(index)}`} noMargin theme={theme.tokens} variant="xs">
          {line}
        </Text>
      ))}
    </View>
  );
}

export const Seller: SectionRenderer = ({ theme, view }) => (
  <PartyBlock party={view.seller} section="seller" theme={theme} />
);

export const Buyer: SectionRenderer = ({ theme, view }) => (
  <PartyBlock party={view.buyer} section="buyer" theme={theme} />
);

export const Payee: SectionRenderer = ({ theme, view }) => (
  <PartyBlock party={view.payee} section="payee" theme={theme} />
);

export const TaxRepresentative: SectionRenderer = ({ theme, view }) => (
  <PartyBlock party={view.taxRepresentative} section="taxRepresentative" theme={theme} />
);
