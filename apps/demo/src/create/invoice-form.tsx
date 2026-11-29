import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { VAT_CATEGORY_LABELS, withLabel } from '@/lib/labels';

import type { InvoiceFormValues } from './form-schema';

import { SelectField, TextField } from './form-fields';
import { emptyLine } from './form-schema';
import {
  countryOptions,
  currencyOptions,
  easOptions,
  invoiceTypeOptions,
  paymentMeansOptions,
  unitOptions,
  vatCategoryOptions,
} from './options';
import { EXEMPT_CATEGORIES } from './to-invoice-input';

interface InvoiceFormProps {
  /** Computed net amount of each line, from the built invoice. */
  readonly lineNets: readonly string[];
  readonly onReset: () => void;
}

/** The curated Peppol BIS 3 invoice form; BT/BG numbers refer to EN 16931 business terms. */
export function InvoiceForm({ lineNets, onReset }: InvoiceFormProps) {
  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <DocumentCard onReset={onReset} />
      <PartyCard description="BG-4 · the party issuing the invoice" party="seller" title="Seller" />
      <PartyCard description="BG-7 · the party receiving the invoice" party="buyer" title="Buyer" />
      <LinesCard lineNets={lineNets} />
      <ExemptionsCard />
      <PaymentCard />
    </form>
  );
}

function DocumentCard({ onReset }: { readonly onReset: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Document</CardTitle>
        <CardDescription>
          Starts as a valid sample: change anything and watch the validator respond.
        </CardDescription>
        <CardAction>
          <Button onClick={onReset} size="sm" type="button" variant="outline">
            <RotateCcw /> Reset to sample
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <TextField description="BT-1" label="Invoice number" name="id" />
        <SelectField
          description="BT-3"
          label="Invoice type"
          name="invoiceTypeCode"
          options={invoiceTypeOptions}
        />
        <TextField description="BT-2" label="Issue date" name="issueDate" type="date" />
        <TextField description="BT-9" label="Due date" name="dueDate" type="date" />
        <SelectField
          description="BT-5"
          label="Currency"
          name="currency"
          options={currencyOptions}
        />
        <TextField
          description="BT-10 · this or an order reference is required"
          label="Buyer reference"
          name="buyerReference"
        />
        <TextField description="BT-13" label="Order reference" name="orderReference" />
        <TextField
          className="sm:col-span-2"
          description="BT-22"
          label="Note"
          multiline
          name="note"
        />
      </CardContent>
    </Card>
  );
}

function PartyCard({
  description,
  party,
  title,
}: {
  readonly description: string;
  readonly party: 'buyer' | 'seller';
  readonly title: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Legal name" name={`${party}.name`} />
        <TextField
          label="VAT identifier"
          name={`${party}.vatId`}
          placeholder="e.g. NL123456789B01"
        />
        <TextField label="Legal registration ID" name={`${party}.companyId`} />
        <SelectField
          label="Electronic address scheme"
          name={`${party}.endpointScheme`}
          options={easOptions}
        />
        <TextField
          description="Peppol participant identifier"
          label="Electronic address"
          name={`${party}.endpointId`}
        />
        <TextField className="sm:col-span-2" label="Street" name={`${party}.street`} />
        <TextField label="Postal code" name={`${party}.postalCode`} />
        <TextField label="City" name={`${party}.city`} />
        <SelectField label="Country" name={`${party}.country`} options={countryOptions} />
        <TextField label="Email" name={`${party}.email`} type="email" />
      </CardContent>
    </Card>
  );
}

function LinesCard({ lineNets }: { readonly lineNets: readonly string[] }) {
  const { control } = useFormContext<InvoiceFormValues>();
  const { append, fields, remove } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lines</CardTitle>
        <CardDescription>
          BG-25 · line nets, the VAT breakdown and every total are computed by createInvoice()
        </CardDescription>
        <CardAction>
          <Button
            onClick={() => {
              append(emptyLine);
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus /> Add line
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {fields.map((item, index) => (
          <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-6" key={item.id}>
            <TextField
              className="sm:col-span-4"
              label={`Line ${String(index + 1)}`}
              name={`lines.${index}.name`}
            />
            <div className="flex items-end justify-end gap-2 sm:col-span-2">
              <span className="pb-2 text-sm text-muted-foreground tabular-nums">
                {lineNets[index] ?? ''}
              </span>
              <Button
                aria-label={`Remove line ${String(index + 1)}`}
                disabled={fields.length === 1}
                onClick={() => {
                  remove(index);
                }}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </div>
            <TextField inputMode="decimal" label="Quantity" name={`lines.${index}.quantity`} />
            <SelectField label="Unit" name={`lines.${index}.unitCode`} options={unitOptions} />
            <TextField inputMode="decimal" label="Net price" name={`lines.${index}.price`} />
            <SelectField
              className="sm:col-span-2"
              label="VAT category"
              name={`lines.${index}.vatCategory`}
              options={vatCategoryOptions}
            />
            <TextField
              disabled={lines[index]?.vatCategory === 'O'}
              inputMode="decimal"
              label="VAT %"
              name={`lines.${index}.vatRate`}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ExemptionsCard() {
  const lines = useWatch<InvoiceFormValues, 'lines'>({ name: 'lines' });
  const categories = EXEMPT_CATEGORIES.filter((category) =>
    lines.some((line) => line.vatCategory === category),
  );
  if (categories.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>VAT exemption reasons</CardTitle>
        <CardDescription>BT-120 · required for each exempt VAT category in use</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {categories.map((category) => (
          <TextField
            key={category}
            label={withLabel(VAT_CATEGORY_LABELS, category)}
            name={`exemptionReasons.${category}`}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function PaymentCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment</CardTitle>
        <CardDescription>BG-16 payment instructions and BT-20 payment terms</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <SelectField
          description="BT-81"
          label="Payment means"
          name="payment.meansCode"
          options={paymentMeansOptions}
        />
        <TextField description="BT-83" label="Payment reference" name="payment.reference" />
        <TextField description="BT-84" label="IBAN" name="payment.iban" />
        <TextField
          description="BT-85 · only sent together with an IBAN"
          label="Account name"
          name="payment.accountName"
        />
        <TextField
          className="sm:col-span-2"
          description="BT-20"
          label="Payment terms"
          multiline
          name="payment.terms"
        />
      </CardContent>
    </Card>
  );
}
