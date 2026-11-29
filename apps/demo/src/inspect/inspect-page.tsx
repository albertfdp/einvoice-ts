import { useMemo, useState } from 'react';

import type { InvoiceTheme } from '@/pdf/theme/types';

import { ErrorBoundary } from '@/components/error-boundary';
import { IssuesTable } from '@/components/issues-table';
import { RulesPicker, type SharedRules } from '@/components/rules-picker';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PdfPreview } from '@/pdf/pdf-preview';
import { defaultLabels } from '@/pdf/theme/labels';
import { toPdfView } from '@/pdf/to-pdf-view';

import { type InspectParsed, type InspectSource, inspectXml } from './inspect-xml';
import { issuesByLine } from './issue-index';
import { ModelTree } from './model-tree';
import { layerStatuses } from './summary';
import { XmlInput } from './xml-input';
import { XmlSource } from './xml-source';

interface InspectPageProps {
  readonly onPdfThemeChange: (theme: InvoiceTheme) => void;
  readonly onSourceChange: (source: InspectSource) => void;
  readonly pdfTheme: InvoiceTheme;
  readonly rules: SharedRules;
  readonly source: InspectSource | undefined;
}

/** Load a UBL invoice or credit note and see what the parser and validator make of it. */
export function InspectPage({
  onPdfThemeChange,
  onSourceChange,
  pdfTheme,
  rules,
  source,
}: InspectPageProps) {
  const { ruleset } = rules;
  // inspectXml never throws; the boundaries below catch anything the views themselves throw.
  const result = useMemo(() => source && inspectXml(source.xml, { ruleset }), [source, ruleset]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div className="flex flex-col gap-4">
        <XmlInput onLoad={onSourceChange} />
        <RulesPicker
          choice={rules.choice}
          onChange={rules.onChange}
          resolved={result?.status === 'parsed' ? result.validation.ruleset : undefined}
        />
        {source && result?.status === 'parsed' && (
          <ErrorBoundary resetKey={result} title="The summary could not be shown">
            <SummaryCard name={source.name} result={result} />
          </ErrorBoundary>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {!source && (
          <p className="rounded-lg border border-dashed bg-background p-10 text-center text-sm text-muted-foreground">
            Load a file or one of the samples to see its issues, the parsed model and the PDF.
          </p>
        )}
        {result?.status === 'rejected' && (
          <Alert variant="destructive">
            <AlertTitle>{result.title}</AlertTitle>
            <AlertDescription>
              <pre className="mt-2 font-mono text-xs whitespace-pre-wrap">{result.message}</pre>
            </AlertDescription>
          </Alert>
        )}
        {source && result?.status === 'parsed' && (
          <ErrorBoundary resetKey={result} title="This document could not be shown">
            <ParsedView
              key={source.id}
              onPdfThemeChange={onPdfThemeChange}
              pdfTheme={pdfTheme}
              result={result}
              xml={source.xml}
            />
          </ErrorBoundary>
        )}
      </div>
    </div>
  );
}

function footer(result: InspectParsed): string {
  const fatal = result.issues.filter((issue) => issue.severity === 'fatal').length;
  return fatal === 0
    ? 'Parsed and validated with einvoice-ts'
    : `Parsed with einvoice-ts · ${String(fatal)} fatal issue(s)`;
}

function SummaryCard({ name, result }: { readonly name: string; readonly result: InspectParsed }) {
  const view = useMemo(() => toPdfView(result.document), [result]);
  const layers = layerStatuses(result.issues, result.validation.ruleset.ids);
  const amountDue = view.totals.payable ?? '—';

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {defaultLabels.title[view.kind]} {view.number}
        </CardTitle>
        <CardDescription>
          {name} · {view.seller.name ?? '—'} → {view.buyer.name ?? '—'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2">
          {layers.map((layer) => (
            <li
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
              key={layer.id}
            >
              <span>{layer.label}</span>
              <LayerBadge fatal={layer.fatal} warnings={layer.warnings} />
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Amount due</dt>
          <dd className="text-right font-medium tabular-nums">{amountDue}</dd>
          <dt className="text-muted-foreground">Rules evaluated</dt>
          <dd className="text-right tabular-nums">{result.validation.counts.evaluated}</dd>
          <dt className="text-muted-foreground">Rulesets</dt>
          <dd className="text-right font-mono text-xs">
            {result.validation.ruleset.id} ({result.validation.ruleset.version})
          </dd>
          <dt className="text-muted-foreground">Customization</dt>
          <dd className="text-right font-mono text-xs break-all">
            {result.validation.ruleset.customizationId ?? '—'}
          </dd>
        </dl>
      </CardContent>
    </Card>
  );
}

function LayerBadge({ fatal, warnings }: { readonly fatal: number; readonly warnings: number }) {
  if (fatal > 0) return <Badge variant="destructive">{fatal} fatal</Badge>;
  if (warnings > 0) return <Badge variant="secondary">{warnings} warnings</Badge>;
  return <Badge className="bg-emerald-600 text-white">passes</Badge>;
}

interface ParsedViewProps {
  readonly onPdfThemeChange: (theme: InvoiceTheme) => void;
  readonly pdfTheme: InvoiceTheme;
  readonly result: InspectParsed;
  readonly xml: string;
}

function ParsedView({ onPdfThemeChange, pdfTheme, result, xml }: ParsedViewProps) {
  const [tab, setTab] = useState(result.issues.length > 0 ? 'issues' : 'pdf');
  const [focusLine, setFocusLine] = useState<number>();
  const view = useMemo(() => toPdfView(result.document, { footer: footer(result) }), [result]);
  const byLine = useMemo(() => issuesByLine(result.issues), [result.issues]);
  const hasFatal = result.issues.some((issue) => issue.severity === 'fatal');

  return (
    <Tabs onValueChange={setTab} value={tab}>
      <TabsList>
        <TabsTrigger value="issues">
          Issues
          {result.issues.length > 0 && (
            <Badge variant={hasFatal ? 'destructive' : 'secondary'}>{result.issues.length}</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="pdf">Rendered PDF</TabsTrigger>
        <TabsTrigger value="model">Parsed model</TabsTrigger>
        <TabsTrigger value="xml">XML source</TabsTrigger>
      </TabsList>
      <TabsContent value="issues">
        <IssuesTable
          emptyMessage="No issues: the document is well-formed UBL and passes every rule that ran."
          issues={result.issues}
          onSelect={(issue) => {
            // Structural diagnostics carry a source position; rule issues point into the model.
            if (issue.location) {
              setFocusLine(issue.location.line);
              setTab('xml');
            } else {
              setTab('model');
            }
          }}
        />
      </TabsContent>
      <TabsContent value="pdf">
        <PdfPreview
          filename={`${result.document.id ?? 'document'}.pdf`}
          onThemeChange={onPdfThemeChange}
          theme={pdfTheme}
          view={view}
        />
      </TabsContent>
      <TabsContent value="model">
        <ModelTree document={result.document} issues={result.issues} />
      </TabsContent>
      <TabsContent value="xml">
        <XmlSource focusLine={focusLine} issuesByLine={byLine} xml={xml} />
      </TabsContent>
    </Tabs>
  );
}
