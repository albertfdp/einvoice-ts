import type { ReactNode } from 'react';

import type { PdfcnTheme } from '@/types/pdf-themes';

/** CSS-like style object compatible with both Takumi and Forme */
export type Style = Record<string, unknown>;

/**
 * Base props shared by all pdfcn PDF components.
 */
export interface PDFComponentProps {
  style?: Style;
  children: ReactNode;
}

/**
 * The theme a component styles itself with. It is a prop, not React context: Forme's serializer
 * calls components as plain functions outside React's render, so context and hooks never run.
 */
export interface ThemedProps {
  theme: PdfcnTheme;
}
