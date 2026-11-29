import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import type { InvoiceTheme } from './theme/types';
import type { InvoicePdfView } from './to-pdf-view';

import { renderInvoicePdf } from './render-pdf';
import { ThemeSelect } from './theme-select';

interface Rendered {
  readonly error?: string;
  readonly url?: string;
}

interface PdfPreviewProps {
  readonly filename: string;
  readonly onThemeChange: (theme: InvoiceTheme) => void;
  readonly theme: InvoiceTheme;
  readonly view: InvoicePdfView;
}

/**
 * Renders `view` under `theme` to a PDF (again whenever either changes) and shows it in the
 * browser's PDF viewer, with a theme selector and a download link above it.
 */
export function PdfPreview({ filename, onThemeChange, theme, view }: PdfPreviewProps) {
  const rendered = usePdfUrl(view, theme);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <ThemeSelect onChange={onThemeChange} theme={theme} />
        {rendered.url !== undefined && (
          <Button asChild size="sm" variant="outline">
            <a download={filename} href={rendered.url}>
              <Download /> Download {filename}
            </a>
          </Button>
        )}
      </div>
      <PreviewBody filename={filename} rendered={rendered} />
    </div>
  );
}

function PreviewBody({
  filename,
  rendered,
}: {
  readonly filename: string;
  readonly rendered: Rendered;
}) {
  if (rendered.error !== undefined) {
    return (
      <Alert variant="destructive">
        <AlertTitle>The PDF could not be rendered</AlertTitle>
        <AlertDescription>{rendered.error}</AlertDescription>
      </Alert>
    );
  }
  if (rendered.url === undefined) {
    return (
      <div className="flex h-[70vh] items-center justify-center rounded-lg border bg-background text-sm text-muted-foreground">
        Loading the Forme PDF engine…
      </div>
    );
  }
  return (
    <iframe
      className="h-[70vh] w-full rounded-lg border bg-white"
      src={rendered.url}
      title={`PDF preview of ${filename}`}
    />
  );
}

function usePdfUrl(view: InvoicePdfView, theme: InvoiceTheme): Rendered {
  const [rendered, setRendered] = useState<Rendered>({});

  useEffect(() => {
    let cancelled = false;
    renderInvoicePdf(view, theme).then(
      (blob) => {
        if (!cancelled) setRendered({ url: URL.createObjectURL(blob) });
      },
      (error: unknown) => {
        if (!cancelled)
          setRendered({ error: error instanceof Error ? error.message : String(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [view, theme]);

  // Revoke a URL only once it is off screen: after the next URL has been committed, or on unmount.
  // Revoking when a new render starts would break the download link that is still showing.
  const { url } = rendered;
  useEffect(() => {
    if (url === undefined) return;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [url]);

  return rendered;
}
