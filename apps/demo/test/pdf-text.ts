import type { FormeNode } from '@formepdf/react';
import type { ReactElement } from 'react';

import { serialize } from '@formepdf/react';

/** Every text a PDF element prints, in document order, read from Forme's tree without rendering. */
export function pdfText(element: ReactElement): string[] {
  const texts: string[] = [];
  const visit = (node: FormeNode): void => {
    const { kind } = node;
    if (kind.type === 'Text' || kind.type === 'Heading') {
      texts.push(kind.runs?.length ? kind.runs.map((run) => run.content).join('') : kind.content);
    }
    for (const child of node.children) visit(child);
  };
  for (const node of serialize(element).children) visit(node);
  return texts;
}
