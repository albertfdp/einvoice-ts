import { Upload } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { createSource, type InspectSource } from './inspect-xml';
import { brokenSampleXml, faceSampleXml, validSampleXml } from './samples';

interface XmlInputProps {
  readonly onLoad: (source: InspectSource) => void;
}

/** Where the XML comes from: a dropped or chosen file, pasted text or one of the samples. */
export function XmlInput({ onLoad }: XmlInputProps) {
  const [pasted, setPasted] = useState('');
  const [dragging, setDragging] = useState(false);

  function load(file: File | undefined) {
    if (!file) return;
    void file.arrayBuffer().then((buffer) => {
      onLoad(createSource(file.name, new Uint8Array(buffer)));
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Load a UBL invoice or credit note</CardTitle>
        <CardDescription>
          Parsed and validated in your browser; nothing is uploaded.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted/50',
            dragging && 'border-primary bg-primary/5',
          )}
          onDragLeave={() => {
            setDragging(false);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            load(event.dataTransfer.files[0]);
          }}
        >
          <Upload className="size-5" />
          Drop an .xml file here, or click to choose one
          <input
            accept=".xml,application/xml,text/xml"
            className="sr-only"
            onChange={(event) => {
              load(event.target.files?.[0]);
              event.target.value = '';
            }}
            type="file"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              onLoad(createSource('valid-sample.xml', validSampleXml()));
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            Valid sample
          </Button>
          <Button
            onClick={() => {
              onLoad(createSource('broken-sample.xml', brokenSampleXml()));
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            Broken sample
          </Button>
          <Button
            onClick={() => {
              onLoad(createSource('face-sample.xml', faceSampleXml()));
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            FACe sample (Spain)
          </Button>
        </div>

        <Field>
          <FieldLabel htmlFor="pasted-xml">Or paste XML</FieldLabel>
          <Textarea
            className="font-mono text-xs"
            id="pasted-xml"
            onChange={(event) => {
              setPasted(event.target.value);
            }}
            placeholder="<Invoice xmlns=…"
            rows={4}
            value={pasted}
          />
          <div>
            <Button
              disabled={pasted.trim() === ''}
              onClick={() => {
                // A copied snippet often starts with a newline, which would put the XML
                // declaration on line 2, where XML does not allow it.
                onLoad(createSource('pasted XML', pasted.trimStart()));
              }}
              size="sm"
              type="button"
            >
              Inspect pasted XML
            </Button>
          </div>
        </Field>
      </CardContent>
    </Card>
  );
}
