import type { ReactNode } from 'react';

import { Document, Page } from '@formepdf/react';

import { PageFooter } from '@/components/pdf/page-footer/page-footer';
import { PageHeader } from '@/components/pdf/page-header/page-header';
import { View } from '@/lib/pdf-primitives';

import type { SectionProps } from './sections/shared';
import type { ResolvedNode } from './theme/select';
import type { InvoiceTheme } from './theme/types';
import type { InvoicePdfView } from './to-pdf-view';

import { SECTIONS } from './sections';
import { partyLines, resolveBody } from './theme/select';

/**
 * The invoice PDF for `view` under `theme`. Page, header and footer follow `theme.layout`; the body
 * is `resolveBody`'s section tree, each section drawn by its `SECTIONS` renderer. The theme is
 * passed down as props: Forme's serializer calls components as plain functions, without React
 * context.
 */
export function InvoicePdf({
  theme,
  view,
}: {
  readonly theme: InvoiceTheme;
  readonly view: InvoicePdfView;
}): ReactNode {
  const { layout } = theme;
  return (
    <Document
      creator="einvoice-ts demo"
      lang="en"
      title={[theme.labels.title[view.kind], view.number].filter(Boolean).join(' ')}
    >
      <Page margin={layout.page.margin} size={layout.page.size}>
        <Header theme={theme} view={view} />
        {resolveBody(theme, view).map((node, index) =>
          renderNode(node, { theme, view }, String(index), {
            marginTop: index === 0 ? 0 : layout.sectionGap,
          }),
        )}
        <Footer theme={theme} view={view} />
      </Page>
    </Document>
  );
}

function renderNode(
  node: ResolvedNode,
  props: SectionProps,
  key: string,
  style: Record<string, number | string>,
): ReactNode {
  const size = node.width === undefined ? {} : { width: node.width };
  if (node.kind === 'section') {
    return (
      <View key={key} style={{ ...style, ...size }}>
        {SECTIONS[node.section](props)}
      </View>
    );
  }
  const isRow = node.kind === 'row';
  return (
    <View
      key={key}
      style={{
        ...style,
        ...size,
        flexDirection: isRow ? 'row' : 'column',
        gap: node.gap ?? props.theme.layout.sectionGap,
        // Fixed-width nodes keep to the trailing edge once their flexible neighbours are dropped.
        justifyContent: isRow ? 'flex-end' : 'flex-start',
      }}
    >
      {node.children.map((child, index) =>
        // Inside a row, children without a width share the remaining space.
        renderNode(
          child,
          props,
          String(index),
          isRow && child.width === undefined ? { flex: 1 } : {},
        ),
      )}
    </View>
  );
}

function Header({ theme, view }: SectionProps): ReactNode {
  const { header } = theme.layout;
  const { seller } = view;
  const title = theme.labels.title[view.kind];
  const common = { subtitle: view.number, theme: theme.tokens, title };
  switch (header.seller) {
    case 'left':
      // A letterhead: the seller's name takes the title's place and the document title moves right.
      if (seller.name === undefined) return <PageHeader {...common} variant={header.variant} />;
      return (
        <PageHeader
          rightSubText={view.number}
          rightText={title}
          subtitle={partyLines(theme, seller)[0]}
          theme={theme.tokens}
          title={seller.name}
          variant={header.variant}
        />
      );
    case 'none':
      return <PageHeader {...common} variant={header.variant} />;
    case 'right':
      return (
        <PageHeader
          {...common}
          rightSubText={partyLines(theme, seller)[0]}
          rightText={seller.name}
          variant={header.variant}
        />
      );
  }
}

function Footer({ theme, view }: SectionProps): ReactNode {
  const leftText = theme.content.footerText ? view.footer : undefined;
  const rightText = theme.layout.footer.pageNumbers ? theme.labels.pageNumber : undefined;
  if (leftText === undefined && rightText === undefined) return null;
  return (
    <PageFooter
      fixed
      leftText={leftText}
      rightText={rightText}
      theme={theme.tokens}
      variant={theme.layout.footer.variant}
    />
  );
}
