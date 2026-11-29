import { KeyValue } from '@/components/pdf/key-value/key-value';
import { Section } from '@/components/pdf/section/section';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/pdf/table/table';
import { View } from '@/lib/pdf-primitives';
import { allowanceChargeRows, totalRows, vatRows } from '@/pdf/theme/select';

import { SectionHeading, type SectionRenderer } from './shared';

export const VatBreakdown: SectionRenderer = ({ theme, view }) => {
  const { labels, tokens } = theme;
  return (
    <View>
      <SectionHeading section="vatBreakdown" theme={theme} />
      <Table theme={tokens} variant={theme.layout.tables.variant}>
        <TableHeader>
          <TableRow header theme={tokens}>
            <TableCell theme={tokens}>{labels.vatColumns.category}</TableCell>
            <TableCell align="right" theme={tokens} width={58}>
              {labels.vatColumns.rate}
            </TableCell>
            <TableCell align="right" theme={tokens} width={110}>
              {labels.vatColumns.taxable}
            </TableCell>
            <TableCell align="right" theme={tokens} width={90}>
              {labels.vatColumns.tax}
            </TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vatRows(theme, view).map((row, index) => (
            <TableRow key={`${row.category}-${String(index)}`} theme={tokens}>
              <TableCell theme={tokens}>{row.category}</TableCell>
              <TableCell align="right" theme={tokens} width={58}>
                {row.rate}
              </TableCell>
              <TableCell align="right" theme={tokens} width={110}>
                {row.taxable}
              </TableCell>
              <TableCell align="right" theme={tokens} width={90}>
                {row.tax}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </View>
  );
};

export const AllowancesCharges: SectionRenderer = ({ theme, view }) => {
  const { labels, tokens } = theme;
  return (
    <View>
      <SectionHeading section="allowancesCharges" theme={theme} />
      <Table theme={tokens} variant={theme.layout.tables.variant}>
        <TableHeader>
          <TableRow header theme={tokens}>
            <TableCell theme={tokens} width={70}>
              {labels.allowanceColumns.kind}
            </TableCell>
            <TableCell theme={tokens}>{labels.allowanceColumns.reason}</TableCell>
            <TableCell align="right" theme={tokens} width={58}>
              {labels.allowanceColumns.vat}
            </TableCell>
            <TableCell align="right" theme={tokens} width={90}>
              {labels.allowanceColumns.amount}
            </TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allowanceChargeRows(theme, view).map((row, index) => (
            <TableRow key={String(index)} theme={tokens}>
              <TableCell theme={tokens} width={70}>
                {row.kind}
              </TableCell>
              <TableCell theme={tokens}>{row.reason}</TableCell>
              <TableCell align="right" theme={tokens} width={58}>
                {row.vat}
              </TableCell>
              <TableCell align="right" theme={tokens} width={90}>
                {row.amount}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </View>
  );
};

export const Totals: SectionRenderer = ({ theme, view }) => {
  const { emphasizeAmountDue, style } = theme.layout.totals;
  const rows = totalRows(theme, view);
  // The amount due, when the document states it, is always the last row.
  const emphasized = emphasizeAmountDue && view.totals.payable !== undefined;
  const items = rows.map((row, index) =>
    emphasized && index === rows.length - 1
      ? { ...row, keyStyle: { fontWeight: 700 }, valueStyle: { fontWeight: 700 } }
      : row,
  );
  const list = (
    <KeyValue divided={style === 'divided'} items={items} size="sm" theme={theme.tokens} />
  );
  return (
    <View>
      <SectionHeading section="totals" theme={theme} />
      {style === 'boxed' ? (
        <Section padding="sm" spacing="none" theme={theme.tokens} variant="card">
          {list}
        </Section>
      ) : (
        list
      )}
    </View>
  );
};
