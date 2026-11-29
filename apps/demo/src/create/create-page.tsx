import type { Invoice } from '@einvoice-ts/core';
import type { ValidationResult } from '@einvoice-ts/validator';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import type { InvoiceTheme } from '@/pdf/theme/types';

import { IssuesTable } from '@/components/issues-table';
import { RulesPicker, type SharedRules } from '@/components/rules-picker';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { XmlView } from '@/components/xml-view';
import { createSource, type InspectSource } from '@/inspect/inspect-xml';
import { useDebouncedValue, useLatestDefined } from '@/lib/browser';
import { rulesetNames } from '@/lib/rules-choice';
import { PdfPreview } from '@/pdf/pdf-preview';
import { toPdfView } from '@/pdf/to-pdf-view';

import { RuleIssuesContext } from './form-fields';
import { invoiceFormSchema, type InvoiceFormValues, sampleValues } from './form-schema';
import { InvoiceForm } from './invoice-form';
import { issueField, issuesByField } from './issue-fields';
import { runPipeline } from './pipeline';

/** Fill in an invoice, see it validated, serialized to UBL and rendered as a PDF. */
export function CreatePage({
  onInspect,
  onPdfThemeChange,
  pdfTheme,
  rules,
}: {
  readonly onInspect: (source: InspectSource) => void;
  readonly onPdfThemeChange: (theme: InvoiceTheme) => void;
  readonly pdfTheme: InvoiceTheme;
  readonly rules: SharedRules;
}) {
  const form = useForm<InvoiceFormValues>({
    defaultValues: sampleValues,
    mode: 'onChange',
    resolver: zodResolver(invoiceFormSchema),
  });
  const values = useDebouncedValue(useWatch({ control: form.control }), 300);
  const parsed = useMemo(() => invoiceFormSchema.safeParse(values), [values]);
  const { ruleset } = rules;
  const result = useMemo(
    () => (parsed.success ? runPipeline(parsed.data, ruleset) : undefined),
    [parsed, ruleset],
  );

  // While the form has errors the pipeline does not run; keep showing the last good result.
  const current = result?.status === 'ok' ? result : undefined;
  const shown = useLatestDefined(current);
  const stale = shown !== undefined && shown !== current;

  const fieldIssues = useMemo(
    () => (current ? issuesByField(current.validation.issues, current.invoice) : new Map()),
    [current],
  );
  const view = useMemo(
    () => shown && toPdfView(shown.invoice, { footer: footer(shown.validation) }),
    [shown],
  );

  return (
    <FormProvider {...form}>
      <RuleIssuesContext value={fieldIssues}>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* The rules picker heads the form column, so it does not push the PDF preview down. */}
          <div className="flex flex-col gap-6">
            <RulesPicker
              choice={rules.choice}
              onChange={rules.onChange}
              // Not the paused preview's: it may have run with a choice made since.
              resolved={current?.validation.ruleset}
            />
            <InvoiceForm
              lineNets={view?.lines.map((line) => line.net ?? '—') ?? []}
              onReset={() => {
                form.reset(sampleValues);
              }}
            />
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
            <StatusCard
              formErrors={parsed.success ? 0 : parsed.error.issues.length}
              message={result?.status === 'error' ? result.message : undefined}
              shown={shown}
              stale={stale}
            />
            {shown && view && (
              <Tabs defaultValue="pdf">
                <TabsList>
                  <TabsTrigger value="pdf">PDF</TabsTrigger>
                  <TabsTrigger value="xml">UBL XML</TabsTrigger>
                  <TabsTrigger value="issues">
                    Validation
                    {shown.validation.issues.length > 0 && (
                      <Badge variant="destructive">{shown.validation.issues.length}</Badge>
                    )}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="pdf">
                  <PdfPreview
                    filename={`${shown.invoice.id}.pdf`}
                    onThemeChange={onPdfThemeChange}
                    theme={pdfTheme}
                    view={view}
                  />
                </TabsContent>
                <TabsContent value="xml">
                  <XmlView
                    filename={`${shown.invoice.id}.xml`}
                    onInspect={() => {
                      onInspect(createSource(`${shown.invoice.id}.xml`, shown.xml));
                    }}
                    xml={shown.xml}
                  />
                </TabsContent>
                <TabsContent value="issues">
                  <IssuesTable
                    issues={shown.validation.issues}
                    onSelect={(issue) => {
                      const field = issueField(issue, shown.invoice);
                      if (field) form.setFocus(field);
                    }}
                  />
                </TabsContent>
              </Tabs>
            )}
          </aside>
        </div>
      </RuleIssuesContext>
    </FormProvider>
  );
}

function footer(validation: ValidationResult<Invoice>): string {
  return validation.ok
    ? `${rulesetNames(validation.ruleset.ids)} · built and validated with einvoice-ts`
    : `Draft · ${String(validation.fatal.length)} fatal validation issue(s)`;
}

interface StatusCardProps {
  readonly formErrors: number;
  readonly message: string | undefined;
  readonly shown: ReturnType<
    typeof useLatestDefined<Extract<ReturnType<typeof runPipeline>, { status: 'ok' }>>
  >;
  readonly stale: boolean;
}

function StatusCard({ formErrors, message, shown, stale }: StatusCardProps) {
  if (message !== undefined) {
    return (
      <Alert variant="destructive">
        <AlertTitle>createInvoice() rejected the input</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    );
  }
  const validation = shown?.validation;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-2">
        {stale && (
          <Badge variant="outline">
            Preview paused: {formErrors} form field{formErrors === 1 ? '' : 's'} to fix
          </Badge>
        )}
        {validation?.ok && (
          <Badge className="bg-emerald-600 text-white">
            Valid {rulesetNames(validation.ruleset.ids)}
          </Badge>
        )}
        {validation && !validation.ok && (
          <Badge variant="destructive">{validation.fatal.length} fatal</Badge>
        )}
        {validation && validation.warnings.length > 0 && (
          <Badge variant="secondary">{validation.warnings.length} warnings</Badge>
        )}
        <div className="ml-auto text-right">
          <div className="text-xs text-muted-foreground">Amount due</div>
          <div className="text-lg font-semibold tabular-nums">
            {shown
              ? `${shown.invoice.legalMonetaryTotal.payableAmount.value} ${shown.invoice.documentCurrencyCode}`
              : '—'}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
