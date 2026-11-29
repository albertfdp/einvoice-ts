import type { ReactNode } from 'react';

import type { InvoiceTheme, LineColumn } from '@/pdf/theme/types';
import type { PdfLine } from '@/pdf/to-pdf-view';

import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/pdf/table/table';
import { Text } from '@/components/pdf/text/text';
import { View } from '@/lib/pdf-primitives';
import { lineCell, lineColumns, lineDetails } from '@/pdf/theme/select';

import { SectionHeading, type SectionRenderer } from './shared';

// Table clones its TableRow children and TableRow its TableCell children to pass the variant down,
// so rows and cells are emitted directly here rather than through wrapper components.
export const Lines: SectionRenderer = ({ theme, view }) => {
  const { tokens } = theme;
  const columns = lineColumns(theme, view);
  return (
    <View>
      <SectionHeading section="lines" theme={theme} />
      <Table theme={tokens} variant={theme.layout.lines.variant}>
        <TableHeader>
          <TableRow header theme={tokens}>
            {columns.map((column) => (
              <TableCell align={column.align} key={column.id} theme={tokens} width={column.width}>
                {theme.labels.columns[column.id]}
              </TableCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {view.lines.map((line, index) => (
            <TableRow key={`${line.id ?? ''}-${String(index)}`} theme={tokens}>
              {columns.map((column) => (
                <TableCell align={column.align} key={column.id} theme={tokens} width={column.width}>
                  {column.id === 'item'
                    ? itemCell(theme, column, line, columns)
                    : lineCell(theme, column, line)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </View>
  );
};

/** The item name, with the details the theme shows printed under it. */
function itemCell(
  theme: InvoiceTheme,
  column: LineColumn,
  line: PdfLine,
  columns: readonly LineColumn[],
): ReactNode {
  const name = lineCell(theme, column, line);
  const details = lineDetails(theme, line, columns);
  // A plain string keeps the table's own cell text style.
  if (details.length === 0) return name;
  return (
    <View>
      <Text noMargin theme={theme.tokens} variant="xs" weight="medium">
        {name}
      </Text>
      {details.map((detail, index) => (
        <Text
          color={theme.tokens.colors.mutedForeground}
          key={`${detail}-${String(index)}`}
          noMargin
          theme={theme.tokens}
          variant="xs"
        >
          {detail}
        </Text>
      ))}
    </View>
  );
}
