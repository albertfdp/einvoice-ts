import { describe, expect, it } from 'vitest';

import { parseSvrl } from './svrl.ts';

const INVOICE = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';

describe('parseSvrl', () => {
  it('reads every failed assert, in report order, and ignores fired rules and active patterns', () => {
    const report = `<?xml version="1.0" encoding="UTF-8"?>
      <svrl:schematron-output xmlns:svrl="http://purl.oclc.org/dsdl/svrl" phase="#ALL">
        <svrl:active-pattern id="UBL-model"/>
        <svrl:fired-rule context="/ubl:Invoice | /cn:CreditNote"/>
        <svrl:failed-assert flag="fatal" id="BR-CO-15" test="…" location="/Q{${INVOICE}}Invoice[1]">
          <svrl:text>[BR-CO-15]-Invoice total amount with VAT …</svrl:text>
        </svrl:failed-assert>
        <svrl:failed-assert flag="warning" id="UBL-CR-005" location="/Q{${INVOICE}}Invoice[1]"/>
      </svrl:schematron-output>`;

    expect(parseSvrl(report)).toEqual([
      { flag: 'fatal', id: 'BR-CO-15', location: `/Q{${INVOICE}}Invoice[1]` },
      { flag: 'warning', id: 'UBL-CR-005', location: `/Q{${INVOICE}}Invoice[1]` },
    ]);
  });

  it('accepts SVRL under any prefix, or as the default namespace', () => {
    const assert = 'flag="fatal" id="BR-01" location="/x[1]"';

    expect(
      parseSvrl(
        `<r:schematron-output xmlns:r="http://purl.oclc.org/dsdl/svrl"><r:failed-assert ${assert}/></r:schematron-output>`,
      ),
    ).toHaveLength(1);
    expect(
      parseSvrl(
        `<schematron-output xmlns="http://purl.oclc.org/dsdl/svrl"><failed-assert ${assert}/></schematron-output>`,
      ),
    ).toHaveLength(1);
  });

  it('returns nothing for a report without failures', () => {
    expect(
      parseSvrl('<svrl:schematron-output xmlns:svrl="http://purl.oclc.org/dsdl/svrl"/>'),
    ).toEqual([]);
  });

  it('rejects what is not an SVRL report, and asserts without an id, flag or location', () => {
    expect(() => parseSvrl('<Invoice/>')).toThrow('Not an SVRL report');
    expect(() =>
      parseSvrl('<schematron-output xmlns="urn:not-svrl"><failed-assert/></schematron-output>'),
    ).toThrow('Not an SVRL report');
    expect(() =>
      parseSvrl(
        '<svrl:schematron-output xmlns:svrl="http://purl.oclc.org/dsdl/svrl"><svrl:failed-assert id="BR-01"/></svrl:schematron-output>',
      ),
    ).toThrow('without id, flag or location');
  });
});
