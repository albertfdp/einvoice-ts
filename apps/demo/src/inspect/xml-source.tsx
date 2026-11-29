import type { Issue } from '@einvoice-ts/core';

import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { splitLines, truncate } from './text';

/** Rows rendered before "Show all"; a real-sized invoice has far fewer lines. */
const LINE_LIMIT = 2_000;
/** Characters shown per line; minified XML or an embedded attachment can be one enormous line. */
const LINE_CHARS = 1_000;

/** The XML with line numbers; lines with a located issue are tinted, `focusLine` is scrolled to. */
export function XmlSource({
  focusLine,
  issuesByLine,
  xml,
}: {
  readonly focusLine: number | undefined;
  readonly issuesByLine: ReadonlyMap<number, readonly Issue[]>;
  readonly xml: string;
}) {
  const lines = useMemo(() => splitLines(xml), [xml]);
  const [limit, setLimit] = useState(LINE_LIMIT);
  // Always render far enough to show the line an issue points at.
  const shown = Math.min(lines.length, Math.max(limit, focusLine ?? 0));

  useEffect(() => {
    if (focusLine === undefined) return;
    document.getElementById(`xml-line-${String(focusLine)}`)?.scrollIntoView({ block: 'center' });
  }, [focusLine]);

  return (
    <div className="flex flex-col gap-2">
      <div className="max-h-[70vh] overflow-auto rounded-lg border bg-background font-mono text-xs leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.slice(0, shown).map((line, index) => {
              const number = index + 1;
              const issues = issuesByLine.get(number);
              return (
                <tr
                  className={cn(
                    issues && 'bg-destructive/10',
                    number === focusLine && 'outline-2 -outline-offset-2 outline-destructive',
                  )}
                  id={`xml-line-${String(number)}`}
                  key={number}
                  title={issues?.map((issue) => `${issue.id}: ${issue.message}`).join('\n')}
                >
                  <td className="w-12 border-r px-2 text-right text-muted-foreground select-none">
                    {number}
                  </td>
                  <td className="px-3 whitespace-pre">{truncate(line, LINE_CHARS)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {shown < lines.length && (
        <div>
          <Button
            onClick={() => {
              setLimit(lines.length);
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            Show all {lines.length.toLocaleString('en')} lines
          </Button>
        </div>
      )}
    </div>
  );
}
