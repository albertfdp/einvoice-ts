import { SPEC_VERSIONS } from '@einvoice-ts/core';
import { useMemo, useState } from 'react';

import type { SharedRules } from '@/components/rules-picker';
import type { InspectSource } from '@/inspect/inspect-xml';

import { ErrorBoundary } from '@/components/error-boundary';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreatePage } from '@/create/create-page';
import { InspectPage } from '@/inspect/inspect-page';
import { docsHref } from '@/lib/docs-link';
import { AUTO_RULES, compositionFor } from '@/lib/rules-choice';
import { DEFAULT_INVOICE_THEME } from '@/pdf/themes';

type Page = 'create' | 'inspect';

export function App() {
  const [page, setPage] = useState<Page>('create');
  const [source, setSource] = useState<InspectSource>();
  // One rules choice for both tabs, so switching tabs keeps it.
  const [choice, setChoice] = useState(AUTO_RULES);
  const rules = useMemo<SharedRules>(
    () => ({ choice, onChange: setChoice, ruleset: compositionFor(choice) }),
    [choice],
  );
  // One PDF theme for both tabs, kept here so it survives the Inspect view remounting per file.
  const [pdfTheme, setPdfTheme] = useState(DEFAULT_INVOICE_THEME);

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-2 px-6 py-3">
          <div>
            <h1 className="font-heading text-lg font-semibold">einvoice-ts demo</h1>
            <p className="text-sm text-muted-foreground">
              Peppol BIS Billing 3.0 ({SPEC_VERSIONS.peppol}) · EN 16931 ({SPEC_VERSIONS.cen}) ·
              build, validate, parse, serialize and render in the browser
            </p>
          </div>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            <a
              className="underline-offset-4 hover:underline"
              href={docsHref(import.meta.env.BASE_URL, import.meta.env.DEV)}
            >
              Docs
            </a>
            <a
              className="underline-offset-4 hover:underline"
              href="https://github.com/albertfdp/einvoice-ts"
              rel="noreferrer"
              target="_blank"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-screen-2xl px-6 py-6">
        <Tabs
          onValueChange={(value) => {
            setPage(value === 'inspect' ? 'inspect' : 'create');
          }}
          value={page}
        >
          <TabsList className="mb-4">
            <TabsTrigger value="create">Create an invoice</TabsTrigger>
            <TabsTrigger value="inspect">Inspect a UBL file</TabsTrigger>
          </TabsList>
          {/* Both pages stay mounted so switching tabs keeps the form and the loaded file. */}
          <TabsContent className="data-[state=inactive]:hidden" forceMount value="create">
            <ErrorBoundary title="The Create page stopped working">
              <CreatePage
                onInspect={(inspected) => {
                  setSource(inspected);
                  setPage('inspect');
                }}
                onPdfThemeChange={setPdfTheme}
                pdfTheme={pdfTheme}
                rules={rules}
              />
            </ErrorBoundary>
          </TabsContent>
          <TabsContent className="data-[state=inactive]:hidden" forceMount value="inspect">
            <InspectPage
              onPdfThemeChange={setPdfTheme}
              onSourceChange={setSource}
              pdfTheme={pdfTheme}
              rules={rules}
              source={source}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
