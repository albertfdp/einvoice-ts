import type { Style } from '@formepdf/react';
import type { DependencyList } from 'react';

// pdfcn's provider kept the active theme in a module-level variable, because Forme's serializer
// calls components as plain functions where React context does not exist. That allowed only one
// theme per render, so the components now take the theme as an explicit `theme` prop
// (`ThemedProps` in `@/types/pdf-components`) and only the pure helpers remain here.

type PdfStyleInput = Style | PdfStyleInput[] | false | null | undefined;

const mergeStyleInput = (target: Style, input: PdfStyleInput): void => {
  if (Array.isArray(input)) {
    for (const item of input) {
      mergeStyleInput(target, item);
    }
  } else if (input) {
    Object.assign(target, input);
  }
};

export const mergePdfStyles = (...inputs: PdfStyleInput[]): Style => {
  const merged: Style = {};
  for (const input of inputs) {
    mergeStyleInput(merged, input);
  }
  return merged;
};

export const useSafeMemo = <T,>(factory: () => T, _deps: DependencyList): T => factory();
