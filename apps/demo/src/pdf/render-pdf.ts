import { createElement } from 'react';

import type { InvoiceTheme } from './theme/types';
import type { InvoicePdfView } from './to-pdf-view';

/**
 * Renders the invoice PDF in the browser with Forme's WASM engine.
 *
 * @param view
 * @param theme
 */
export async function renderInvoicePdf(view: InvoicePdfView, theme: InvoiceTheme): Promise<Blob> {
  // Loaded on first use: the engine is several MB of WASM the rest of the app does not need.
  const [{ renderDocument }, { InvoicePdf }] = await Promise.all([
    import('@formepdf/core/browser'),
    import('./invoice-pdf'),
  ]);
  const bytes = await renderDocument(createElement(InvoicePdf, { theme, view }));
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}
