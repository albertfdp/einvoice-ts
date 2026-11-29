import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type { InvoiceTheme } from './theme/types';

import { getInvoiceTheme, invoiceThemes } from './themes';

/** Picks one of the built-in PDF themes. */
export function ThemeSelect({
  onChange,
  theme,
}: {
  readonly onChange: (theme: InvoiceTheme) => void;
  readonly theme: InvoiceTheme;
}) {
  return (
    <Select
      onValueChange={(id) => {
        onChange(getInvoiceTheme(id));
      }}
      value={theme.id}
    >
      <SelectTrigger aria-label="PDF theme" className="h-8 w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {invoiceThemes.map((option) => (
          <SelectItem key={option.id} title={option.description} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
