import type { Issue } from '@einvoice-ts/core';
import type { ComponentProps, ReactNode } from 'react';
import type { FieldPathByValue } from 'react-hook-form';

import { createContext, use } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import type { InvoiceFormValues } from './form-schema';
import type { FormField } from './issue-fields';
import type { Option } from './options';

/** Validator issues grouped by the form field they belong to (see `issuesByField`). */
export const RuleIssuesContext = createContext<ReadonlyMap<FormField, readonly Issue[]>>(new Map());

type TextFieldName = FieldPathByValue<InvoiceFormValues, string | undefined>;

interface BaseFieldProps {
  readonly className?: string;
  readonly description?: ReactNode;
  readonly label: string;
  readonly name: TextFieldName;
}

type TextFieldProps = BaseFieldProps &
  Pick<ComponentProps<'input'>, 'disabled' | 'inputMode' | 'placeholder' | 'type'> & {
    readonly multiline?: boolean;
  };

/** A text input (or textarea) bound to the form, with zod errors and validator issues below it. */
export function TextField({
  className,
  description,
  label,
  multiline = false,
  name,
  ...inputProps
}: TextFieldProps) {
  const { control } = useFormContext<InvoiceFormValues>();
  const ruleIssues = use(RuleIssuesContext).get(name) ?? [];

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const invalid = fieldState.invalid || ruleIssues.some(isFatal);
        const common = { ...field, 'aria-invalid': invalid, id: name, value: field.value ?? '' };
        return (
          <Field className={className} data-invalid={invalid}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            {multiline ? (
              <Textarea {...common} placeholder={inputProps.placeholder} rows={2} />
            ) : (
              <Input {...common} {...inputProps} />
            )}
            {description && <FieldDescription>{description}</FieldDescription>}
            <FieldError errors={[fieldState.error]} />
            <RuleIssueList issues={ruleIssues} />
          </Field>
        );
      }}
    />
  );
}

/** A select bound to the form; a current value missing from `options` is still shown. */
export function SelectField({
  className,
  description,
  label,
  name,
  options,
}: BaseFieldProps & { readonly options: readonly Option[] }) {
  const { control } = useFormContext<InvoiceFormValues>();
  const ruleIssues = use(RuleIssuesContext).get(name) ?? [];

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const invalid = fieldState.invalid || ruleIssues.some(isFatal);
        const value = field.value ?? '';
        const shown =
          value === '' || options.some((option) => option.value === value)
            ? options
            : [{ label: value, value }, ...options];
        return (
          <Field className={className} data-invalid={invalid}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            <Select name={field.name} onValueChange={field.onChange} value={value}>
              <SelectTrigger
                aria-invalid={invalid}
                className="w-full"
                id={name}
                onBlur={field.onBlur}
                ref={field.ref}
              >
                <SelectValue placeholder="Select…" />
              </SelectTrigger>
              <SelectContent>
                {shown.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {description && <FieldDescription>{description}</FieldDescription>}
            <FieldError errors={[fieldState.error]} />
            <RuleIssueList issues={ruleIssues} />
          </Field>
        );
      }}
    />
  );
}

function isFatal(issue: Issue): boolean {
  return issue.severity === 'fatal';
}

function RuleIssueList({ issues }: { readonly issues: readonly Issue[] }) {
  if (issues.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {issues.map((issue, index) => (
        <li
          className={isFatal(issue) ? 'text-destructive' : 'text-amber-600'}
          key={`${issue.id}-${String(index)}`}
        >
          <span className="font-mono">{issue.id}</span> {issue.message}
        </li>
      ))}
    </ul>
  );
}
