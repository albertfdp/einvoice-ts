import { Copy, Download, SearchCode } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/browser';

interface XmlViewProps {
  readonly filename: string;
  /** Shows an action that opens this XML in the Inspect tab. */
  readonly onInspect?: () => void;
  readonly xml: string;
}

/** UBL XML source with copy and download actions. */
export function XmlView({ filename, onInspect, xml }: XmlViewProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {onInspect && (
          <Button onClick={onInspect} size="sm" type="button" variant="outline">
            <SearchCode /> Inspect this XML
          </Button>
        )}
        <Button
          onClick={() => void navigator.clipboard.writeText(xml)}
          size="sm"
          type="button"
          variant="outline"
        >
          <Copy /> Copy
        </Button>
        <Button
          onClick={() => {
            downloadBlob(new Blob([xml], { type: 'application/xml' }), filename);
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          <Download /> Download {filename}
        </Button>
      </div>
      <pre className="max-h-[70vh] overflow-auto rounded-lg border bg-background p-4 font-mono text-xs leading-relaxed">
        <code>{xml}</code>
      </pre>
    </div>
  );
}
