// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-rule-index.ts — do not edit.
// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.16), rules/sch/PEPPOL-EN16931-UBL.sch.
// Licence: rule text from CEN-EN16931-UBL.sch (CEN/TC 434, EUPL-1.2) and PEPPOL-EN16931-UBL.sch (OpenPeppol AISBL); see NOTICE.

import type { Severity } from '@einvoice-ts/core';

/**
 * The families the rule identifiers of Peppol BIS Billing 3.0 fall into: EN 16931 business
 * rules, the UBL syntax rules, the Peppol rules and the national rules of the country packs.
 */
export type SpecRuleFamily =
  | 'BR'
  | 'BR-AE'
  | 'BR-AF'
  | 'BR-AG'
  | 'BR-B'
  | 'BR-CL'
  | 'BR-CO'
  | 'BR-DEC'
  | 'BR-E'
  | 'BR-G'
  | 'BR-IC'
  | 'BR-O'
  | 'BR-S'
  | 'BR-Z'
  | 'PEPPOL-COMMON'
  | 'PEPPOL-EN16931-CL'
  | 'PEPPOL-EN16931-F'
  | 'PEPPOL-EN16931-P'
  | 'PEPPOL-EN16931-R'
  | 'UBL-CR'
  | 'UBL-DT'
  | 'UBL-SR'
  | 'national:DE'
  | 'national:DK'
  | 'national:GR'
  | 'national:IS'
  | 'national:IT'
  | 'national:NL'
  | 'national:NO'
  | 'national:SE'
  | 'national:SK';

/**
 * Every rule id of the pinned Schematron files that is in force and that the validator
 * implements. The `UBL-CR`/`UBL-SR`/`UBL-DT` ids the parser reports from its structural tables
 * are `StructuralRuleId` in `structural-messages.generated.ts`; the ids that are commented out
 * upstream are in `SPEC_DISABLED_RULE_IDS`.
 */
export type SpecRuleId =
  | 'BR-01'
  | 'BR-02'
  | 'BR-03'
  | 'BR-04'
  | 'BR-05'
  | 'BR-06'
  | 'BR-07'
  | 'BR-08'
  | 'BR-09'
  | 'BR-10'
  | 'BR-11'
  | 'BR-12'
  | 'BR-13'
  | 'BR-14'
  | 'BR-15'
  | 'BR-16'
  | 'BR-17'
  | 'BR-18'
  | 'BR-19'
  | 'BR-20'
  | 'BR-21'
  | 'BR-22'
  | 'BR-23'
  | 'BR-24'
  | 'BR-25'
  | 'BR-26'
  | 'BR-27'
  | 'BR-28'
  | 'BR-29'
  | 'BR-30'
  | 'BR-31'
  | 'BR-32'
  | 'BR-33'
  | 'BR-36'
  | 'BR-37'
  | 'BR-38'
  | 'BR-41'
  | 'BR-42'
  | 'BR-43'
  | 'BR-44'
  | 'BR-45'
  | 'BR-46'
  | 'BR-47'
  | 'BR-48'
  | 'BR-49'
  | 'BR-50'
  | 'BR-51'
  | 'BR-52'
  | 'BR-53'
  | 'BR-54'
  | 'BR-55'
  | 'BR-56'
  | 'BR-57'
  | 'BR-61'
  | 'BR-62'
  | 'BR-63'
  | 'BR-64'
  | 'BR-65'
  | 'BR-AE-01'
  | 'BR-AE-02'
  | 'BR-AE-03'
  | 'BR-AE-04'
  | 'BR-AE-05'
  | 'BR-AE-06'
  | 'BR-AE-07'
  | 'BR-AE-08'
  | 'BR-AE-09'
  | 'BR-AE-10'
  | 'BR-AF-01'
  | 'BR-AF-02'
  | 'BR-AF-03'
  | 'BR-AF-04'
  | 'BR-AF-05'
  | 'BR-AF-06'
  | 'BR-AF-07'
  | 'BR-AF-08'
  | 'BR-AF-09'
  | 'BR-AF-10'
  | 'BR-AG-01'
  | 'BR-AG-02'
  | 'BR-AG-03'
  | 'BR-AG-04'
  | 'BR-AG-05'
  | 'BR-AG-06'
  | 'BR-AG-07'
  | 'BR-AG-08'
  | 'BR-AG-09'
  | 'BR-AG-10'
  | 'BR-B-01'
  | 'BR-B-02'
  | 'BR-CL-01'
  | 'BR-CL-03'
  | 'BR-CL-04'
  | 'BR-CL-05'
  | 'BR-CL-06'
  | 'BR-CL-07'
  | 'BR-CL-08'
  | 'BR-CL-10'
  | 'BR-CL-11'
  | 'BR-CL-13'
  | 'BR-CL-14'
  | 'BR-CL-15'
  | 'BR-CL-16'
  | 'BR-CL-17'
  | 'BR-CL-18'
  | 'BR-CL-19'
  | 'BR-CL-20'
  | 'BR-CL-21'
  | 'BR-CL-22'
  | 'BR-CL-23'
  | 'BR-CL-24'
  | 'BR-CL-25'
  | 'BR-CL-26'
  | 'BR-CO-03'
  | 'BR-CO-04'
  | 'BR-CO-05'
  | 'BR-CO-06'
  | 'BR-CO-07'
  | 'BR-CO-08'
  | 'BR-CO-09'
  | 'BR-CO-10'
  | 'BR-CO-11'
  | 'BR-CO-12'
  | 'BR-CO-13'
  | 'BR-CO-14'
  | 'BR-CO-15'
  | 'BR-CO-16'
  | 'BR-CO-17'
  | 'BR-CO-18'
  | 'BR-CO-19'
  | 'BR-CO-20'
  | 'BR-CO-21'
  | 'BR-CO-22'
  | 'BR-CO-23'
  | 'BR-CO-24'
  | 'BR-CO-26'
  | 'BR-DEC-01'
  | 'BR-DEC-02'
  | 'BR-DEC-05'
  | 'BR-DEC-06'
  | 'BR-DEC-09'
  | 'BR-DEC-10'
  | 'BR-DEC-11'
  | 'BR-DEC-12'
  | 'BR-DEC-13'
  | 'BR-DEC-14'
  | 'BR-DEC-15'
  | 'BR-DEC-16'
  | 'BR-DEC-17'
  | 'BR-DEC-18'
  | 'BR-DEC-19'
  | 'BR-DEC-20'
  | 'BR-DEC-23'
  | 'BR-DEC-24'
  | 'BR-DEC-25'
  | 'BR-DEC-27'
  | 'BR-DEC-28'
  | 'BR-E-01'
  | 'BR-E-02'
  | 'BR-E-03'
  | 'BR-E-04'
  | 'BR-E-05'
  | 'BR-E-06'
  | 'BR-E-07'
  | 'BR-E-08'
  | 'BR-E-09'
  | 'BR-E-10'
  | 'BR-G-01'
  | 'BR-G-02'
  | 'BR-G-03'
  | 'BR-G-04'
  | 'BR-G-05'
  | 'BR-G-06'
  | 'BR-G-07'
  | 'BR-G-08'
  | 'BR-G-09'
  | 'BR-G-10'
  | 'BR-IC-01'
  | 'BR-IC-02'
  | 'BR-IC-03'
  | 'BR-IC-04'
  | 'BR-IC-05'
  | 'BR-IC-06'
  | 'BR-IC-07'
  | 'BR-IC-08'
  | 'BR-IC-09'
  | 'BR-IC-10'
  | 'BR-IC-11'
  | 'BR-IC-12'
  | 'BR-O-01'
  | 'BR-O-02'
  | 'BR-O-03'
  | 'BR-O-04'
  | 'BR-O-05'
  | 'BR-O-06'
  | 'BR-O-07'
  | 'BR-O-08'
  | 'BR-O-09'
  | 'BR-O-10'
  | 'BR-O-11'
  | 'BR-O-12'
  | 'BR-O-13'
  | 'BR-O-14'
  | 'BR-S-01'
  | 'BR-S-02'
  | 'BR-S-03'
  | 'BR-S-04'
  | 'BR-S-05'
  | 'BR-S-06'
  | 'BR-S-07'
  | 'BR-S-08'
  | 'BR-S-09'
  | 'BR-S-10'
  | 'BR-Z-01'
  | 'BR-Z-02'
  | 'BR-Z-03'
  | 'BR-Z-04'
  | 'BR-Z-05'
  | 'BR-Z-06'
  | 'BR-Z-07'
  | 'BR-Z-08'
  | 'BR-Z-09'
  | 'BR-Z-10'
  | 'DE-R-001'
  | 'DE-R-002'
  | 'DE-R-003'
  | 'DE-R-004'
  | 'DE-R-005'
  | 'DE-R-006'
  | 'DE-R-007'
  | 'DE-R-008'
  | 'DE-R-009'
  | 'DE-R-010'
  | 'DE-R-011'
  | 'DE-R-014'
  | 'DE-R-015'
  | 'DE-R-016'
  | 'DE-R-017'
  | 'DE-R-018'
  | 'DE-R-019'
  | 'DE-R-020'
  | 'DE-R-022'
  | 'DE-R-023-1'
  | 'DE-R-023-2'
  | 'DE-R-024-1'
  | 'DE-R-024-2'
  | 'DE-R-025-1'
  | 'DE-R-025-2'
  | 'DE-R-026'
  | 'DE-R-027'
  | 'DE-R-028'
  | 'DE-R-030'
  | 'DE-R-031'
  | 'DE-R-T02'
  | 'DK-R-002'
  | 'DK-R-003'
  | 'DK-R-004'
  | 'DK-R-005'
  | 'DK-R-006'
  | 'DK-R-007'
  | 'DK-R-008'
  | 'DK-R-009'
  | 'DK-R-010'
  | 'DK-R-011'
  | 'DK-R-013'
  | 'DK-R-014'
  | 'DK-R-016'
  | 'DK-R-017'
  | 'GR-R-001-1'
  | 'GR-R-001-2'
  | 'GR-R-001-3'
  | 'GR-R-001-4'
  | 'GR-R-001-6'
  | 'GR-R-001-7'
  | 'GR-R-002'
  | 'GR-R-003'
  | 'GR-R-004-1'
  | 'GR-R-004-2'
  | 'GR-R-005'
  | 'GR-R-006'
  | 'GR-R-008-2'
  | 'GR-R-008-3'
  | 'GR-R-009'
  | 'GR-R-010'
  | 'GR-S-008-1'
  | 'GR-S-011'
  | 'IS-R-001'
  | 'IS-R-002'
  | 'IS-R-003'
  | 'IS-R-004'
  | 'IS-R-005'
  | 'IS-R-006'
  | 'IS-R-007'
  | 'IS-R-008'
  | 'IS-R-009'
  | 'IS-R-010'
  | 'IT-R-001'
  | 'IT-R-002'
  | 'IT-R-003'
  | 'IT-R-004'
  | 'NL-R-001'
  | 'NL-R-002'
  | 'NL-R-003'
  | 'NL-R-004'
  | 'NL-R-005'
  | 'NL-R-006'
  | 'NL-R-007'
  | 'NL-R-008'
  | 'NL-R-009'
  | 'NO-R-001'
  | 'NO-R-002'
  | 'PEPPOL-COMMON-R040'
  | 'PEPPOL-COMMON-R041'
  | 'PEPPOL-COMMON-R042'
  | 'PEPPOL-COMMON-R043'
  | 'PEPPOL-COMMON-R044'
  | 'PEPPOL-COMMON-R045'
  | 'PEPPOL-COMMON-R046'
  | 'PEPPOL-COMMON-R047'
  | 'PEPPOL-COMMON-R049'
  | 'PEPPOL-COMMON-R050'
  | 'PEPPOL-COMMON-R052'
  | 'PEPPOL-COMMON-R053'
  | 'PEPPOL-COMMON-R054'
  | 'PEPPOL-COMMON-R055'
  | 'PEPPOL-COMMON-R056-1'
  | 'PEPPOL-COMMON-R056-2'
  | 'PEPPOL-COMMON-R057'
  | 'PEPPOL-COMMON-R058'
  | 'PEPPOL-COMMON-R059'
  | 'PEPPOL-COMMON-R062'
  | 'PEPPOL-EN16931-CL001'
  | 'PEPPOL-EN16931-CL002'
  | 'PEPPOL-EN16931-CL003'
  | 'PEPPOL-EN16931-CL006'
  | 'PEPPOL-EN16931-CL007'
  | 'PEPPOL-EN16931-CL008'
  | 'PEPPOL-EN16931-F001'
  | 'PEPPOL-EN16931-P0100'
  | 'PEPPOL-EN16931-P0101'
  | 'PEPPOL-EN16931-P0104'
  | 'PEPPOL-EN16931-P0105'
  | 'PEPPOL-EN16931-P0106'
  | 'PEPPOL-EN16931-P0107'
  | 'PEPPOL-EN16931-P0108'
  | 'PEPPOL-EN16931-P0109'
  | 'PEPPOL-EN16931-P0110'
  | 'PEPPOL-EN16931-P0111'
  | 'PEPPOL-EN16931-P0112'
  | 'PEPPOL-EN16931-R001'
  | 'PEPPOL-EN16931-R002'
  | 'PEPPOL-EN16931-R003'
  | 'PEPPOL-EN16931-R004'
  | 'PEPPOL-EN16931-R005'
  | 'PEPPOL-EN16931-R007'
  | 'PEPPOL-EN16931-R008'
  | 'PEPPOL-EN16931-R010'
  | 'PEPPOL-EN16931-R020'
  | 'PEPPOL-EN16931-R040'
  | 'PEPPOL-EN16931-R041'
  | 'PEPPOL-EN16931-R042'
  | 'PEPPOL-EN16931-R043'
  | 'PEPPOL-EN16931-R044'
  | 'PEPPOL-EN16931-R046'
  | 'PEPPOL-EN16931-R051'
  | 'PEPPOL-EN16931-R053'
  | 'PEPPOL-EN16931-R054'
  | 'PEPPOL-EN16931-R055'
  | 'PEPPOL-EN16931-R061'
  | 'PEPPOL-EN16931-R080'
  | 'PEPPOL-EN16931-R100'
  | 'PEPPOL-EN16931-R101'
  | 'PEPPOL-EN16931-R110'
  | 'PEPPOL-EN16931-R111'
  | 'PEPPOL-EN16931-R120'
  | 'PEPPOL-EN16931-R121'
  | 'PEPPOL-EN16931-R130'
  | 'PEPPOL-EN16931-R140'
  | 'PEPPOL-EN16931-R141'
  | 'PEPPOL-EN16931-R142'
  | 'PEPPOL-EN16931-R143'
  | 'PEPPOL-EN16931-R144'
  | 'PEPPOL-EN16931-R145'
  | 'PEPPOL-EN16931-R146'
  | 'PEPPOL-EN16931-R147'
  | 'PEPPOL-EN16931-R148'
  | 'PEPPOL-EN16931-R149'
  | 'PEPPOL-EN16931-R150'
  | 'PEPPOL-EN16931-R151'
  | 'PEPPOL-EN16931-R152'
  | 'PEPPOL-EN16931-R153'
  | 'PEPPOL-EN16931-R154'
  | 'PEPPOL-EN16931-R155'
  | 'PEPPOL-EN16931-R156'
  | 'PEPPOL-EN16931-R157'
  | 'PEPPOL-EN16931-R158'
  | 'PEPPOL-EN16931-R159'
  | 'PEPPOL-EN16931-R160'
  | 'PEPPOL-EN16931-R161'
  | 'PEPPOL-EN16931-R162'
  | 'PEPPOL-EN16931-R163'
  | 'PEPPOL-EN16931-R164'
  | 'PEPPOL-EN16931-R165'
  | 'PEPPOL-EN16931-R166'
  | 'PEPPOL-EN16931-R167'
  | 'PEPPOL-EN16931-R168'
  | 'PEPPOL-EN16931-R169'
  | 'PEPPOL-EN16931-R170'
  | 'PEPPOL-EN16931-R171'
  | 'PEPPOL-EN16931-R172'
  | 'PEPPOL-EN16931-R173'
  | 'PEPPOL-EN16931-R174'
  | 'PEPPOL-EN16931-R175'
  | 'PEPPOL-EN16931-R176'
  | 'PEPPOL-EN16931-R177'
  | 'PEPPOL-EN16931-R178'
  | 'PEPPOL-EN16931-R179'
  | 'PEPPOL-EN16931-R180'
  | 'PEPPOL-EN16931-R181'
  | 'PEPPOL-EN16931-R182'
  | 'PEPPOL-EN16931-R183'
  | 'PEPPOL-EN16931-R184'
  | 'PEPPOL-EN16931-R185'
  | 'PEPPOL-EN16931-R186'
  | 'PEPPOL-EN16931-R187'
  | 'PEPPOL-EN16931-R188'
  | 'PEPPOL-EN16931-R189'
  | 'PEPPOL-EN16931-R190'
  | 'PEPPOL-EN16931-R191'
  | 'PEPPOL-EN16931-R192'
  | 'PEPPOL-EN16931-R193'
  | 'PEPPOL-EN16931-R194'
  | 'PEPPOL-EN16931-R195'
  | 'PEPPOL-EN16931-R196'
  | 'PEPPOL-EN16931-R197'
  | 'PEPPOL-EN16931-R198'
  | 'PEPPOL-EN16931-R199'
  | 'PEPPOL-EN16931-R200'
  | 'PEPPOL-EN16931-R201'
  | 'PEPPOL-EN16931-R202'
  | 'PEPPOL-EN16931-R203'
  | 'PEPPOL-EN16931-R204'
  | 'PEPPOL-EN16931-R205'
  | 'PEPPOL-EN16931-R206'
  | 'PEPPOL-EN16931-R207'
  | 'PEPPOL-EN16931-R208'
  | 'PEPPOL-EN16931-R209'
  | 'PEPPOL-EN16931-R210'
  | 'PEPPOL-EN16931-R211'
  | 'PEPPOL-EN16931-R212'
  | 'PEPPOL-EN16931-R213'
  | 'PEPPOL-EN16931-R214'
  | 'PEPPOL-EN16931-R215'
  | 'PEPPOL-EN16931-R216'
  | 'PEPPOL-EN16931-R217'
  | 'PEPPOL-EN16931-R218'
  | 'PEPPOL-EN16931-R219'
  | 'PEPPOL-EN16931-R220'
  | 'PEPPOL-EN16931-R221'
  | 'PEPPOL-EN16931-R222'
  | 'PEPPOL-EN16931-R223'
  | 'PEPPOL-EN16931-R224'
  | 'PEPPOL-EN16931-R225'
  | 'PEPPOL-EN16931-R226'
  | 'PEPPOL-EN16931-R227'
  | 'PEPPOL-EN16931-R228'
  | 'PEPPOL-EN16931-R229'
  | 'PEPPOL-EN16931-R230'
  | 'PEPPOL-EN16931-R231'
  | 'PEPPOL-EN16931-R232'
  | 'PEPPOL-EN16931-R233'
  | 'PEPPOL-EN16931-R234'
  | 'PEPPOL-EN16931-R235'
  | 'PEPPOL-EN16931-R236'
  | 'PEPPOL-EN16931-R237'
  | 'PEPPOL-EN16931-R238'
  | 'PEPPOL-EN16931-R239'
  | 'PEPPOL-EN16931-R240'
  | 'PEPPOL-EN16931-R241'
  | 'PEPPOL-EN16931-R242'
  | 'PEPPOL-EN16931-R243'
  | 'PEPPOL-EN16931-R244'
  | 'PEPPOL-EN16931-R245'
  | 'PEPPOL-EN16931-R246'
  | 'PEPPOL-EN16931-R247'
  | 'PEPPOL-EN16931-R248'
  | 'PEPPOL-EN16931-R249'
  | 'PEPPOL-EN16931-R250'
  | 'PEPPOL-EN16931-R251'
  | 'PEPPOL-EN16931-R252'
  | 'PEPPOL-EN16931-R253'
  | 'PEPPOL-EN16931-R254'
  | 'PEPPOL-EN16931-R255'
  | 'PEPPOL-EN16931-R256'
  | 'PEPPOL-EN16931-R257'
  | 'PEPPOL-EN16931-R258'
  | 'PEPPOL-EN16931-R259'
  | 'PEPPOL-EN16931-R260'
  | 'PEPPOL-EN16931-R261'
  | 'PEPPOL-EN16931-R262'
  | 'PEPPOL-EN16931-R263'
  | 'PEPPOL-EN16931-R264'
  | 'PEPPOL-EN16931-R265'
  | 'PEPPOL-EN16931-R266'
  | 'PEPPOL-EN16931-R267'
  | 'PEPPOL-EN16931-R268'
  | 'PEPPOL-EN16931-R269'
  | 'PEPPOL-EN16931-R270'
  | 'PEPPOL-EN16931-R271'
  | 'PEPPOL-EN16931-R272'
  | 'PEPPOL-EN16931-R273'
  | 'PEPPOL-EN16931-R274'
  | 'PEPPOL-EN16931-R275'
  | 'PEPPOL-EN16931-R276'
  | 'SE-R-001'
  | 'SE-R-002'
  | 'SE-R-003'
  | 'SE-R-004'
  | 'SE-R-005'
  | 'SE-R-006'
  | 'SE-R-007'
  | 'SE-R-008'
  | 'SE-R-009'
  | 'SE-R-010'
  | 'SE-R-011'
  | 'SE-R-012'
  | 'SE-R-013'
  | 'SK-R-001'
  | 'SK-R-002'
  | 'SK-R-003'
  | 'SK-R-004'
  | 'SK-R-005'
  | 'SK-R-006'
  | 'SK-R-007'
  | 'UBL-DT-01'
  | 'UBL-DT-06'
  | 'UBL-DT-07'
  | 'UBL-SR-04'
  | 'UBL-SR-07'
  | 'UBL-SR-12'
  | 'UBL-SR-13'
  | 'UBL-SR-19'
  | 'UBL-SR-20'
  | 'UBL-SR-21'
  | 'UBL-SR-29'
  | 'UBL-SR-43'
  | 'UBL-SR-44'
  | 'UBL-SR-47'
  | 'UBL-SR-53';

/** What the specification says about one rule. */
export interface SpecRule {
  /** Business terms the message names, e.g. `["BT-106", "BT-131"]`. */
  readonly bt: readonly string[];
  /** The rule's page on `docs.peppol.eu`. */
  readonly docsUrl: string;
  /** Family the id belongs to. */
  readonly family: SpecRuleFamily;
  /** The message, verbatim from the Schematron, without its `[id]` prefix. */
  readonly message: string;
  /** Severity, from the Schematron `flag` attribute. */
  readonly severity: Severity;
}

/**
 * The 549 rules of EN 16931 and Peppol BIS Billing 3.0 the validator implements,
 * keyed by id (741 more are structural rules the parser reports; see
 * `STRUCTURAL_RULES`).
 *
 * A rule implementation carries logic only: its severity and wording are read from here, so a
 * message can never disagree with the Schematron the conformance oracle runs.
 *
 * @example
 * ```ts
 * SPEC_RULES['BR-CO-10'].severity; // 'fatal'
 * ```
 */
export const SPEC_RULES: Readonly<Record<SpecRuleId, SpecRule>> = {
  'BR-01': {
    bt: ['BT-24'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/',
    family: 'BR',
    message: 'An Invoice shall have a Specification identifier (BT-24).',
    severity: 'fatal',
  },
  'BR-02': {
    bt: ['BT-1'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-02/',
    family: 'BR',
    message: 'An Invoice shall have an Invoice number (BT-1).',
    severity: 'fatal',
  },
  'BR-03': {
    bt: ['BT-2'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-03/',
    family: 'BR',
    message: 'An Invoice shall have an Invoice issue date (BT-2).',
    severity: 'fatal',
  },
  'BR-04': {
    bt: ['BT-3'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-04/',
    family: 'BR',
    message: 'An Invoice shall have an Invoice type code (BT-3).',
    severity: 'fatal',
  },
  'BR-05': {
    bt: ['BT-5'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-05/',
    family: 'BR',
    message: 'An Invoice shall have an Invoice currency code (BT-5).',
    severity: 'fatal',
  },
  'BR-06': {
    bt: ['BT-27'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-06/',
    family: 'BR',
    message: 'An Invoice shall contain the Seller name (BT-27).',
    severity: 'fatal',
  },
  'BR-07': {
    bt: ['BT-44'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-07/',
    family: 'BR',
    message: 'An Invoice shall contain the Buyer name (BT-44).',
    severity: 'fatal',
  },
  'BR-08': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-08/',
    family: 'BR',
    message: 'An Invoice shall contain the Seller postal address.',
    severity: 'fatal',
  },
  'BR-09': {
    bt: ['BT-40'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-09/',
    family: 'BR',
    message: 'The Seller postal address (BG-5) shall contain a Seller country code (BT-40).',
    severity: 'fatal',
  },
  'BR-10': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-10/',
    family: 'BR',
    message: 'An Invoice shall contain the Buyer postal address (BG-8).',
    severity: 'fatal',
  },
  'BR-11': {
    bt: ['BT-55'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-11/',
    family: 'BR',
    message: 'The Buyer postal address shall contain a Buyer country code (BT-55).',
    severity: 'fatal',
  },
  'BR-12': {
    bt: ['BT-106'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-12/',
    family: 'BR',
    message: 'An Invoice shall have the Sum of Invoice line net amount (BT-106).',
    severity: 'fatal',
  },
  'BR-13': {
    bt: ['BT-109'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-13/',
    family: 'BR',
    message: 'An Invoice shall have the Invoice total amount without VAT (BT-109).',
    severity: 'fatal',
  },
  'BR-14': {
    bt: ['BT-112'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-14/',
    family: 'BR',
    message: 'An Invoice shall have the Invoice total amount with VAT (BT-112).',
    severity: 'fatal',
  },
  'BR-15': {
    bt: ['BT-115'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-15/',
    family: 'BR',
    message: 'An Invoice shall have the Amount due for payment (BT-115).',
    severity: 'fatal',
  },
  'BR-16': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-16/',
    family: 'BR',
    message: 'An Invoice shall have at least one Invoice line (BG-25)',
    severity: 'fatal',
  },
  'BR-17': {
    bt: ['BT-59'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-17/',
    family: 'BR',
    message:
      'The Payee name (BT-59) shall be provided in the Invoice, if the Payee (BG-10) is different from the Seller (BG-4)',
    severity: 'fatal',
  },
  'BR-18': {
    bt: ['BT-62'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-18/',
    family: 'BR',
    message:
      'The Seller tax representative name (BT-62) shall be provided in the Invoice, if the Seller (BG-4) has a Seller tax representative party (BG-11)',
    severity: 'fatal',
  },
  'BR-19': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-19/',
    family: 'BR',
    message:
      'The Seller tax representative postal address (BG-12) shall be provided in the Invoice, if the Seller (BG-4) has a Seller tax representative party (BG-11).',
    severity: 'fatal',
  },
  'BR-20': {
    bt: ['BT-69'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-20/',
    family: 'BR',
    message:
      'The Seller tax representative postal address (BG-12) shall contain a Tax representative country code (BT-69), if the Seller (BG-4) has a Seller tax representative party (BG-11).',
    severity: 'fatal',
  },
  'BR-21': {
    bt: ['BT-126'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-21/',
    family: 'BR',
    message: 'Each Invoice line (BG-25) shall have an Invoice line identifier (BT-126).',
    severity: 'fatal',
  },
  'BR-22': {
    bt: ['BT-129'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-22/',
    family: 'BR',
    message: 'Each Invoice line (BG-25) shall have an Invoiced quantity (BT-129).',
    severity: 'fatal',
  },
  'BR-23': {
    bt: ['BT-130'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-23/',
    family: 'BR',
    message:
      'An Invoice line (BG-25) shall have an Invoiced quantity unit of measure code (BT-130).',
    severity: 'fatal',
  },
  'BR-24': {
    bt: ['BT-131'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-24/',
    family: 'BR',
    message: 'Each Invoice line (BG-25) shall have an Invoice line net amount (BT-131).',
    severity: 'fatal',
  },
  'BR-25': {
    bt: ['BT-153'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-25/',
    family: 'BR',
    message: 'Each Invoice line (BG-25) shall contain the Item name (BT-153).',
    severity: 'fatal',
  },
  'BR-26': {
    bt: ['BT-146'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-26/',
    family: 'BR',
    message: 'Each Invoice line (BG-25) shall contain the Item net price (BT-146).',
    severity: 'fatal',
  },
  'BR-27': {
    bt: ['BT-146'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-27/',
    family: 'BR',
    message: 'The Item net price (BT-146) shall NOT be negative.',
    severity: 'fatal',
  },
  'BR-28': {
    bt: ['BT-148'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-28/',
    family: 'BR',
    message: 'The Item gross price (BT-148) shall NOT be negative.',
    severity: 'fatal',
  },
  'BR-29': {
    bt: ['BT-73', 'BT-74'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-29/',
    family: 'BR',
    message:
      'If both Invoicing period start date (BT-73) and Invoicing period end date (BT-74) are given then the Invoicing period end date (BT-74) shall be later or equal to the Invoicing period start date (BT-73).',
    severity: 'fatal',
  },
  'BR-30': {
    bt: ['BT-134', 'BT-135'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-30/',
    family: 'BR',
    message:
      'If both Invoice line period start date (BT-134) and Invoice line period end date (BT-135) are given then the Invoice line period end date (BT-135) shall be later or equal to the Invoice line period start date (BT-134).',
    severity: 'fatal',
  },
  'BR-31': {
    bt: ['BT-92'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-31/',
    family: 'BR',
    message:
      'Each Document level allowance (BG-20) shall have a Document level allowance amount (BT-92).',
    severity: 'fatal',
  },
  'BR-32': {
    bt: ['BT-95'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-32/',
    family: 'BR',
    message:
      'Each Document level allowance (BG-20) shall have a Document level allowance VAT category code (BT-95).',
    severity: 'fatal',
  },
  'BR-33': {
    bt: ['BT-97', 'BT-98'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-33/',
    family: 'BR',
    message:
      'Each Document level allowance (BG-20) shall have a Document level allowance reason (BT-97) or a Document level allowance reason code (BT-98).',
    severity: 'fatal',
  },
  'BR-36': {
    bt: ['BT-99'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-36/',
    family: 'BR',
    message:
      'Each Document level charge (BG-21) shall have a Document level charge amount (BT-99).',
    severity: 'fatal',
  },
  'BR-37': {
    bt: ['BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-37/',
    family: 'BR',
    message:
      'Each Document level charge (BG-21) shall have a Document level charge VAT category code (BT-102).',
    severity: 'fatal',
  },
  'BR-38': {
    bt: ['BT-104', 'BT-105'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-38/',
    family: 'BR',
    message:
      'Each Document level charge (BG-21) shall have a Document level charge reason (BT-104) or a Document level charge reason code (BT-105).',
    severity: 'fatal',
  },
  'BR-41': {
    bt: ['BT-136'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-41/',
    family: 'BR',
    message:
      'Each Invoice line allowance (BG-27) shall have an Invoice line allowance amount (BT-136).',
    severity: 'fatal',
  },
  'BR-42': {
    bt: ['BT-139', 'BT-140'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-42/',
    family: 'BR',
    message:
      'Each Invoice line allowance (BG-27) shall have an Invoice line allowance reason (BT-139) or an Invoice line allowance reason code (BT-140).',
    severity: 'fatal',
  },
  'BR-43': {
    bt: ['BT-141'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-43/',
    family: 'BR',
    message: 'Each Invoice line charge (BG-28) shall have an Invoice line charge amount (BT-141).',
    severity: 'fatal',
  },
  'BR-44': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-44/',
    family: 'BR',
    message:
      'Each Invoice line charge shall have an Invoice line charge reason or an invoice line allowance reason code.',
    severity: 'fatal',
  },
  'BR-45': {
    bt: ['BT-116'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-45/',
    family: 'BR',
    message: 'Each VAT breakdown (BG-23) shall have a VAT category taxable amount (BT-116).',
    severity: 'fatal',
  },
  'BR-46': {
    bt: ['BT-117'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-46/',
    family: 'BR',
    message: 'Each VAT breakdown (BG-23) shall have a VAT category tax amount (BT-117).',
    severity: 'fatal',
  },
  'BR-47': {
    bt: ['BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-47/',
    family: 'BR',
    message: 'Each VAT breakdown (BG-23) shall be defined through a VAT category code (BT-118).',
    severity: 'fatal',
  },
  'BR-48': {
    bt: ['BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-48/',
    family: 'BR',
    message:
      'Each VAT breakdown (BG-23) shall have a VAT category rate (BT-119), except if the Invoice is not subject to VAT.',
    severity: 'fatal',
  },
  'BR-49': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-49/',
    family: 'BR',
    message: 'A Payment instruction (BG-16) shall specify the Payment means type code (BT-81).',
    severity: 'fatal',
  },
  'BR-50': {
    bt: ['BT-84'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-50/',
    family: 'BR',
    message:
      'A Payment account identifier (BT-84) shall be present if Credit transfer (BG-17) information is provided in the Invoice.',
    severity: 'fatal',
  },
  'BR-51': {
    bt: ['BT-87'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-51/',
    family: 'BR',
    message:
      'In accordance with card payments security standards an invoice should never include a full card primary account number (BT-87). At the moment PCI Security Standards Council has defined that the first 6 digits and last 4 digits are the maximum number of digits to be shown.',
    severity: 'warning',
  },
  'BR-52': {
    bt: ['BT-122'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-52/',
    family: 'BR',
    message:
      'Each Additional supporting document (BG-24) shall contain a Supporting document reference (BT-122).',
    severity: 'fatal',
  },
  'BR-53': {
    bt: ['BT-6', 'BT-111'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-53/',
    family: 'BR',
    message:
      'If the VAT accounting currency code (BT-6) is present, then the Invoice total VAT amount in accounting currency (BT-111) shall be provided.',
    severity: 'fatal',
  },
  'BR-54': {
    bt: ['BT-160', 'BT-161'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-54/',
    family: 'BR',
    message:
      'Each Item attribute (BG-32) shall contain an Item attribute name (BT-160) and an Item attribute value (BT-161).',
    severity: 'fatal',
  },
  'BR-55': {
    bt: ['BT-25'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-55/',
    family: 'BR',
    message:
      'Each Preceding Invoice reference (BG-3) shall contain a Preceding Invoice reference (BT-25).',
    severity: 'fatal',
  },
  'BR-56': {
    bt: ['BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-56/',
    family: 'BR',
    message:
      'Each Seller tax representative party (BG-11) shall have a Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-57': {
    bt: ['BT-80'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-57/',
    family: 'BR',
    message: 'Each Deliver to address (BG-15) shall contain a Deliver to country code (BT-80).',
    severity: 'fatal',
  },
  'BR-61': {
    bt: ['BT-81', 'BT-84'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-61/',
    family: 'BR',
    message:
      'If the Payment means type code (BT-81) means SEPA credit transfer, Local credit transfer or Non-SEPA international credit transfer, the Payment account identifier (BT-84) shall be present.',
    severity: 'fatal',
  },
  'BR-62': {
    bt: ['BT-34'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-62/',
    family: 'BR',
    message: 'The Seller electronic address (BT-34) shall have a Scheme identifier.',
    severity: 'fatal',
  },
  'BR-63': {
    bt: ['BT-49'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-63/',
    family: 'BR',
    message: 'The Buyer electronic address (BT-49) shall have a Scheme identifier.',
    severity: 'fatal',
  },
  'BR-64': {
    bt: ['BT-157'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-64/',
    family: 'BR',
    message: 'The Item standard identifier (BT-157) shall have a Scheme identifier.',
    severity: 'fatal',
  },
  'BR-65': {
    bt: ['BT-158'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-65/',
    family: 'BR',
    message: 'The Item classification identifier (BT-158) shall have a Scheme identifier.',
    severity: 'fatal',
  },
  'BR-AE-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-01/',
    family: 'BR-AE',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Reverse charge" shall contain in the VAT Breakdown (BG-23) exactly one VAT category code (BT-118) equal with "VAT reverse charge".',
    severity: 'fatal',
  },
  'BR-AE-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63', 'BT-48', 'BT-47'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-02/',
    family: 'BR-AE',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Reverse charge" shall contain the Seller VAT Identifier (BT-31), the Seller Tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) and/or the Buyer legal registration identifier (BT-47).',
    severity: 'fatal',
  },
  'BR-AE-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63', 'BT-48', 'BT-47'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-03/',
    family: 'BR-AE',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Reverse charge" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) and/or the Buyer legal registration identifier (BT-47).',
    severity: 'fatal',
  },
  'BR-AE-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63', 'BT-48', 'BT-47'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-04/',
    family: 'BR-AE',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Reverse charge" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) and/or the Buyer legal registration identifier (BT-47).',
    severity: 'fatal',
  },
  'BR-AE-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-05/',
    family: 'BR-AE',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Reverse charge" the Invoiced item VAT rate (BT-152) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-AE-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-06/',
    family: 'BR-AE',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Reverse charge" the Document level allowance VAT rate (BT-96) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-AE-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-07/',
    family: 'BR-AE',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Reverse charge" the Document level charge VAT rate (BT-103) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-AE-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-08/',
    family: 'BR-AE',
    message:
      'In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Reverse charge" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Reverse charge".',
    severity: 'fatal',
  },
  'BR-AE-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-09/',
    family: 'BR-AE',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Reverse charge" shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-AE-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AE-10/',
    family: 'BR-AE',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "Reverse charge" shall have a VAT exemption reason code (BT-121), meaning "Reverse charge" or the VAT exemption reason text (BT-120) "Reverse charge" (or the equivalent standard text in another language).',
    severity: 'fatal',
  },
  'BR-AF-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-01/',
    family: 'BR-AF',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "IGIC" shall contain in the VAT breakdown (BG-23) at least one VAT category code (BT-118) equal with "IGIC".',
    severity: 'fatal',
  },
  'BR-AF-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-02/',
    family: 'BR-AF',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "IGIC" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AF-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-03/',
    family: 'BR-AF',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "IGIC" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AF-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-04/',
    family: 'BR-AF',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "IGIC" shall contain the Seller VAT Identifier (BT-31), the Seller Tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AF-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-05/',
    family: 'BR-AF',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "IGIC" the invoiced item VAT rate (BT-152) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AF-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-06/',
    family: 'BR-AF',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "IGIC" the Document level allowance VAT rate (BT-96) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AF-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-07/',
    family: 'BR-AF',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "IGIC" the Document level charge VAT rate (BT-103) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AF-08': {
    bt: [
      'BT-119',
      'BT-118',
      'BT-116',
      'BT-131',
      'BT-99',
      'BT-92',
      'BT-151',
      'BT-102',
      'BT-95',
      'BT-152',
      'BT-103',
      'BT-96',
    ],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-08/',
    family: 'BR-AF',
    message:
      'For each different value of VAT category rate (BT-119) where the VAT category code (BT-118) is "IGIC", the VAT category taxable amount (BT-116) in a VAT breakdown (BG-23) shall equal the sum of Invoice line net amounts (BT-131) plus the sum of document level charge amounts (BT-99) minus the sum of document level allowance amounts (BT-92) where the VAT category code (BT-151, BT-102, BT-95) is "IGIC" and the VAT rate (BT-152, BT-103, BT-96) equals the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-AF-09': {
    bt: ['BT-117', 'BT-118', 'BT-116', 'BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-09/',
    family: 'BR-AF',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where VAT category code (BT-118) is "IGIC" shall equal the VAT category taxable amount (BT-116) multiplied by the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-AF-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AF-10/',
    family: 'BR-AF',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "IGIC" shall not have a VAT exemption reason code (BT-121) or VAT exemption reason text (BT-120).',
    severity: 'fatal',
  },
  'BR-AG-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-01/',
    family: 'BR-AG',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "IPSI" shall contain in the VAT breakdown (BG-23) at least one VAT category code (BT-118) equal with "IPSI".',
    severity: 'fatal',
  },
  'BR-AG-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-02/',
    family: 'BR-AG',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "IPSI" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AG-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-03/',
    family: 'BR-AG',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "IPSI" shall contain the Seller VAT Identifier (BT-31), the Seller Tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AG-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-04/',
    family: 'BR-AG',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "IPSI" shall contain the Seller VAT Identifier (BT-31), the Seller Tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-AG-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-05/',
    family: 'BR-AG',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "IPSI" the Invoiced item VAT rate (BT-152) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AG-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-06/',
    family: 'BR-AG',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "IPSI" the Document level allowance VAT rate (BT-96) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AG-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-07/',
    family: 'BR-AG',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "IPSI" the Document level charge VAT rate (BT-103) shall be 0 (zero) or greater than zero.',
    severity: 'fatal',
  },
  'BR-AG-08': {
    bt: [
      'BT-119',
      'BT-118',
      'BT-116',
      'BT-131',
      'BT-99',
      'BT-92',
      'BT-151',
      'BT-102',
      'BT-95',
      'BT-152',
      'BT-103',
      'BT-96',
    ],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-08/',
    family: 'BR-AG',
    message:
      'For each different value of VAT category rate (BT-119) where the VAT category code (BT-118) is "IPSI", the VAT category taxable amount (BT-116) in a VAT breakdown (BG-23) shall equal the sum of Invoice line net amounts (BT-131) plus the sum of document level charge amounts (BT-99) minus the sum of document level allowance amounts (BT-92) where the VAT category code (BT-151, BT-102, BT-95) is "IPSI" and the VAT rate (BT-152, BT-103, BT-96) equals the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-AG-09': {
    bt: ['BT-117', 'BT-118', 'BT-116', 'BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-09/',
    family: 'BR-AG',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where VAT category code (BT-118) is "IPSI" shall equal the VAT category taxable amount (BT-116) multiplied by the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-AG-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-AG-10/',
    family: 'BR-AG',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "IPSI" shall not have a VAT exemption reason code (BT-121) or VAT exemption reason text (BT-120).',
    severity: 'fatal',
  },
  'BR-B-01': {
    bt: ['BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-B-01/',
    family: 'BR-B',
    message:
      'An Invoice where the VAT category code (BT-151, BT-95 or BT-102) is “Split payment” shall be a domestic Italian invoice.',
    severity: 'fatal',
  },
  'BR-B-02': {
    bt: ['BT-151', 'BT-95', 'BT-118', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-B-02/',
    family: 'BR-B',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95, BT-118 or BT-102) is “Split payment" shall not contain an invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95, BT-118 or BT-102) is “Standard rated”.',
    severity: 'fatal',
  },
  'BR-CL-01': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-01/',
    family: 'BR-CL',
    message:
      'The document type code MUST be coded by the invoice and credit note related code lists of UNTDID 1001.',
    severity: 'fatal',
  },
  'BR-CL-03': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-03/',
    family: 'BR-CL',
    message: 'currencyID MUST be coded using ISO code list 4217 alpha-3',
    severity: 'fatal',
  },
  'BR-CL-04': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-04/',
    family: 'BR-CL',
    message: 'Invoice currency code MUST be coded using ISO code list 4217 alpha-3',
    severity: 'fatal',
  },
  'BR-CL-05': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-05/',
    family: 'BR-CL',
    message: 'Tax currency code MUST be coded using ISO code list 4217 alpha-3',
    severity: 'fatal',
  },
  'BR-CL-06': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-06/',
    family: 'BR-CL',
    message: 'Value added tax point date code MUST be coded using a restriction of UNTDID 2005.',
    severity: 'fatal',
  },
  'BR-CL-07': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-07/',
    family: 'BR-CL',
    message:
      'Object identifier identification scheme identifier MUST be coded using a restriction of UNTDID 1153.',
    severity: 'fatal',
  },
  'BR-CL-08': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-08/',
    family: 'BR-CL',
    message: 'Invoiced note subject code shall be coded using UNCL4451',
    severity: 'fatal',
  },
  'BR-CL-10': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-10/',
    family: 'BR-CL',
    message:
      'Any identifier identification scheme identifier MUST be coded using one of the ISO 6523 ICD list.',
    severity: 'fatal',
  },
  'BR-CL-11': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-11/',
    family: 'BR-CL',
    message:
      'Any registration identifier identification scheme identifier MUST be coded using one of the ISO 6523 ICD list.',
    severity: 'fatal',
  },
  'BR-CL-13': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-13/',
    family: 'BR-CL',
    message:
      'Item classification identifier identification scheme identifier MUST be coded using one of the UNTDID 7143 list.',
    severity: 'fatal',
  },
  'BR-CL-14': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-14/',
    family: 'BR-CL',
    message: 'Country codes in an invoice MUST be coded using ISO code list 3166-1',
    severity: 'fatal',
  },
  'BR-CL-15': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-15/',
    family: 'BR-CL',
    message: 'Country codes in an invoice MUST be coded using ISO code list 3166-1',
    severity: 'fatal',
  },
  'BR-CL-16': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-16/',
    family: 'BR-CL',
    message: 'Payment means in an invoice MUST be coded using UNCL4461 code list',
    severity: 'fatal',
  },
  'BR-CL-17': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-17/',
    family: 'BR-CL',
    message: 'Invoice tax categories MUST be coded using UNCL5305 code list',
    severity: 'fatal',
  },
  'BR-CL-18': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-18/',
    family: 'BR-CL',
    message: 'Invoice tax categories MUST be coded using UNCL5305 code list',
    severity: 'fatal',
  },
  'BR-CL-19': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-19/',
    family: 'BR-CL',
    message: 'Coded allowance reasons MUST belong to the UNCL 5189 code list',
    severity: 'fatal',
  },
  'BR-CL-20': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-20/',
    family: 'BR-CL',
    message: 'Coded charge reasons MUST belong to the UNCL 7161 code list',
    severity: 'fatal',
  },
  'BR-CL-21': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-21/',
    family: 'BR-CL',
    message: 'Item standard identifier scheme identifier MUST belong to the ISO 6523 ICD code list',
    severity: 'fatal',
  },
  'BR-CL-22': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-22/',
    family: 'BR-CL',
    message:
      'Tax exemption reason code identifier scheme identifier MUST belong to the CEF VATEX code list',
    severity: 'fatal',
  },
  'BR-CL-23': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-23/',
    family: 'BR-CL',
    message:
      'Unit code MUST be coded according to the UN/ECE Recommendation 20 with Rec 21 extension',
    severity: 'fatal',
  },
  'BR-CL-24': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-24/',
    family: 'BR-CL',
    message: 'For Mime code in attribute use MIMEMediaType.',
    severity: 'fatal',
  },
  'BR-CL-25': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-25/',
    family: 'BR-CL',
    message: 'Endpoint identifier scheme identifier MUST belong to the CEF EAS code list',
    severity: 'fatal',
  },
  'BR-CL-26': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CL-26/',
    family: 'BR-CL',
    message:
      'Delivery location identifier scheme identifier MUST belong to the ISO 6523 ICD code list',
    severity: 'fatal',
  },
  'BR-CO-03': {
    bt: ['BT-7', 'BT-8'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-03/',
    family: 'BR-CO',
    message:
      'Value added tax point date (BT-7) and Value added tax point date code (BT-8) are mutually exclusive.',
    severity: 'fatal',
  },
  'BR-CO-04': {
    bt: ['BT-151'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-04/',
    family: 'BR-CO',
    message:
      'Each Invoice line (BG-25) shall be categorized with an Invoiced item VAT category code (BT-151).',
    severity: 'fatal',
  },
  'BR-CO-05': {
    bt: ['BT-98', 'BT-97'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-05/',
    family: 'BR-CO',
    message:
      'Document level allowance reason code (BT-98) and Document level allowance reason (BT-97) shall indicate the same type of allowance.',
    severity: 'fatal',
  },
  'BR-CO-06': {
    bt: ['BT-105', 'BT-104'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-06/',
    family: 'BR-CO',
    message:
      'Document level charge reason code (BT-105) and Document level charge reason (BT-104) shall indicate the same type of charge.',
    severity: 'fatal',
  },
  'BR-CO-07': {
    bt: ['BT-140', 'BT-139'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-07/',
    family: 'BR-CO',
    message:
      'Invoice line allowance reason code (BT-140) and Invoice line allowance reason (BT-139) shall indicate the same type of allowance reason.',
    severity: 'fatal',
  },
  'BR-CO-08': {
    bt: ['BT-145', 'BT-144'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-08/',
    family: 'BR-CO',
    message:
      'Invoice line charge reason code (BT-145) and Invoice line charge reason (BT-144) shall indicate the same type of charge reason.',
    severity: 'fatal',
  },
  'BR-CO-09': {
    bt: ['BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-09/',
    family: 'BR-CO',
    message:
      'The Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) shall have a prefix in accordance with ISO code ISO 3166-1 alpha-2 by which the country of issue may be identified. Nevertheless, Greece may use the prefix ‘EL’.',
    severity: 'fatal',
  },
  'BR-CO-10': {
    bt: ['BT-106', 'BT-131'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/',
    family: 'BR-CO',
    message: 'Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131).',
    severity: 'fatal',
  },
  'BR-CO-11': {
    bt: ['BT-107', 'BT-92'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-11/',
    family: 'BR-CO',
    message:
      'Sum of allowances on document level (BT-107) = Σ Document level allowance amount (BT-92).',
    severity: 'fatal',
  },
  'BR-CO-12': {
    bt: ['BT-108', 'BT-99'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-12/',
    family: 'BR-CO',
    message: 'Sum of charges on document level (BT-108) = Σ Document level charge amount (BT-99).',
    severity: 'fatal',
  },
  'BR-CO-13': {
    bt: ['BT-109', 'BT-131', 'BT-107', 'BT-108'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-13/',
    family: 'BR-CO',
    message:
      'Invoice total amount without VAT (BT-109) = Σ Invoice line net amount (BT-131) - Sum of allowances on document level (BT-107) + Sum of charges on document level (BT-108).',
    severity: 'fatal',
  },
  'BR-CO-14': {
    bt: ['BT-110', 'BT-117'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-14/',
    family: 'BR-CO',
    message: 'Invoice total VAT amount (BT-110) = Σ VAT category tax amount (BT-117).',
    severity: 'fatal',
  },
  'BR-CO-15': {
    bt: ['BT-112', 'BT-109', 'BT-110'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-15/',
    family: 'BR-CO',
    message:
      'Invoice total amount with VAT (BT-112) = Invoice total amount without VAT (BT-109) + Invoice total VAT amount (BT-110).',
    severity: 'fatal',
  },
  'BR-CO-16': {
    bt: ['BT-115', 'BT-112', 'BT-113', 'BT-114'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-16/',
    family: 'BR-CO',
    message:
      'Amount due for payment (BT-115) = Invoice total amount with VAT (BT-112) -Paid amount (BT-113) +Rounding amount (BT-114).',
    severity: 'fatal',
  },
  'BR-CO-17': {
    bt: ['BT-117', 'BT-116', 'BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-17/',
    family: 'BR-CO',
    message:
      'VAT category tax amount (BT-117) = VAT category taxable amount (BT-116) x (VAT category rate (BT-119) / 100), rounded to two decimals.',
    severity: 'fatal',
  },
  'BR-CO-18': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-18/',
    family: 'BR-CO',
    message: 'An Invoice shall at least have one VAT breakdown group (BG-23).',
    severity: 'fatal',
  },
  'BR-CO-19': {
    bt: ['BT-73', 'BT-74'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-19/',
    family: 'BR-CO',
    message:
      'If Invoicing period (BG-14) is used, the Invoicing period start date (BT-73) or the Invoicing period end date (BT-74) shall be filled, or both.',
    severity: 'fatal',
  },
  'BR-CO-20': {
    bt: ['BT-134', 'BT-135'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-20/',
    family: 'BR-CO',
    message:
      'If Invoice line period (BG-26) is used, the Invoice line period start date (BT-134) or the Invoice line period end date (BT-135) shall be filled, or both.',
    severity: 'fatal',
  },
  'BR-CO-21': {
    bt: ['BT-97', 'BT-98'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-21/',
    family: 'BR-CO',
    message:
      'Each Document level allowance (BG-20) shall contain a Document level allowance reason (BT-97) or a Document level allowance reason code (BT-98), or both.',
    severity: 'fatal',
  },
  'BR-CO-22': {
    bt: ['BT-104', 'BT-105'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-22/',
    family: 'BR-CO',
    message:
      'Each Document level charge (BG-21) shall contain a Document level charge reason (BT-104) or a Document level charge reason code (BT-105), or both.',
    severity: 'fatal',
  },
  'BR-CO-23': {
    bt: ['BT-139', 'BT-140'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-23/',
    family: 'BR-CO',
    message:
      'Each Invoice line allowance (BG-27) shall contain an Invoice line allowance reason (BT-139) or an Invoice line allowance reason code (BT-140), or both.',
    severity: 'fatal',
  },
  'BR-CO-24': {
    bt: ['BT-144', 'BT-145'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-24/',
    family: 'BR-CO',
    message:
      'Each Invoice line charge (BG-28) shall contain an Invoice line charge reason (BT-144) or an Invoice line charge reason code (BT-145), or both.',
    severity: 'fatal',
  },
  'BR-CO-26': {
    bt: ['BT-29', 'BT-30', 'BT-31'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-26/',
    family: 'BR-CO',
    message:
      'In order for the buyer to automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present.',
    severity: 'fatal',
  },
  'BR-DEC-01': {
    bt: ['BT-92'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-01/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Document level allowance amount (BT-92) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-02': {
    bt: ['BT-93'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-02/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Document level allowance base amount (BT-93) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-05': {
    bt: ['BT-99'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-05/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Document level charge amount (BT-99) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-06': {
    bt: ['BT-100'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-06/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Document level charge base amount (BT-100) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-09': {
    bt: ['BT-106'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-09/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Sum of Invoice line net amount (BT-106) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-10': {
    bt: ['BT-107'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-10/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Sum of allowanced on document level (BT-107) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-11': {
    bt: ['BT-108'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-11/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Sum of charges on document level (BT-108) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-12': {
    bt: ['BT-109'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-12/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice total amount without VAT (BT-109) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-13': {
    bt: ['BT-110'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-13/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice total VAT amount (BT-110) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-14': {
    bt: ['BT-112'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-14/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice total amount with VAT (BT-112) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-15': {
    bt: ['BT-111'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-15/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice total VAT amount in accounting currency (BT-111) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-16': {
    bt: ['BT-113'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-16/',
    family: 'BR-DEC',
    message: 'The allowed maximum number of decimals for the Paid amount (BT-113) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-17': {
    bt: ['BT-114'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-17/',
    family: 'BR-DEC',
    message: 'The allowed maximum number of decimals for the Rounding amount (BT-114) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-18': {
    bt: ['BT-115'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-18/',
    family: 'BR-DEC',
    message: 'The allowed maximum number of decimals for the Amount due for payment (BT-115) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-19': {
    bt: ['BT-116'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-19/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the VAT category taxable amount (BT-116) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-20': {
    bt: ['BT-117'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-20/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the VAT category tax amount (BT-117) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-23': {
    bt: ['BT-131'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-23/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice line net amount (BT-131) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-24': {
    bt: ['BT-136'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-24/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice line allowance amount (BT-136) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-25': {
    bt: ['BT-137'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-25/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice line allowance base amount (BT-137) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-27': {
    bt: ['BT-141'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-27/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice line charge amount (BT-141) is 2.',
    severity: 'fatal',
  },
  'BR-DEC-28': {
    bt: ['BT-142'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-DEC-28/',
    family: 'BR-DEC',
    message:
      'The allowed maximum number of decimals for the Invoice line charge base amount (BT-142) is 2.',
    severity: 'fatal',
  },
  'BR-E-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-01/',
    family: 'BR-E',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Exempt from VAT" shall contain exactly one VAT breakdown (BG-23) with the VAT category code (BT-118) equal to "Exempt from VAT".',
    severity: 'fatal',
  },
  'BR-E-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-02/',
    family: 'BR-E',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Exempt from VAT" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-E-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-03/',
    family: 'BR-E',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Exempt from VAT" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-E-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-04/',
    family: 'BR-E',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Exempt from VAT" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-E-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-05/',
    family: 'BR-E',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Exempt from VAT", the Invoiced item VAT rate (BT-152) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-E-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-06/',
    family: 'BR-E',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Exempt from VAT", the Document level allowance VAT rate (BT-96) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-E-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-07/',
    family: 'BR-E',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Exempt from VAT", the Document level charge VAT rate (BT-103) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-E-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-08/',
    family: 'BR-E',
    message:
      'In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Exempt from VAT" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Exempt from VAT".',
    severity: 'fatal',
  },
  'BR-E-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-09/',
    family: 'BR-E',
    message:
      'The VAT category tax amount (BT-117) In a VAT breakdown (BG-23) where the VAT category code (BT-118) equals "Exempt from VAT" shall equal 0 (zero).',
    severity: 'fatal',
  },
  'BR-E-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-E-10/',
    family: 'BR-E',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "Exempt from VAT" shall have a VAT exemption reason code (BT-121) or a VAT exemption reason text (BT-120).',
    severity: 'fatal',
  },
  'BR-G-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-01/',
    family: 'BR-G',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Export outside the EU" shall contain in the VAT breakdown (BG-23) exactly one VAT category code (BT-118) equal with "Export outside the EU".',
    severity: 'fatal',
  },
  'BR-G-02': {
    bt: ['BT-151', 'BT-31', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-02/',
    family: 'BR-G',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Export outside the EU" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-G-03': {
    bt: ['BT-95', 'BT-31', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-03/',
    family: 'BR-G',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Export outside the EU" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-G-04': {
    bt: ['BT-102', 'BT-31', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-04/',
    family: 'BR-G',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Export outside the EU" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-G-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-05/',
    family: 'BR-G',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Export outside the EU" the Invoiced item VAT rate (BT-152) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-G-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-06/',
    family: 'BR-G',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Export outside the EU" the Document level allowance VAT rate (BT-96) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-G-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-07/',
    family: 'BR-G',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Export outside the EU" the Document level charge VAT rate (BT-103) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-G-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-08/',
    family: 'BR-G',
    message:
      'In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Export outside the EU" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Export outside the EU".',
    severity: 'fatal',
  },
  'BR-G-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-09/',
    family: 'BR-G',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Export outside the EU" shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-G-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-G-10/',
    family: 'BR-G',
    message:
      'A VAT breakdown (BG-23) with the VAT Category code (BT-118) "Export outside the EU" shall have a VAT exemption reason code (BT-121), meaning "Export outside the EU" or the VAT exemption reason text (BT-120) "Export outside the EU" (or the equivalent standard text in another language).',
    severity: 'fatal',
  },
  'BR-IC-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-01/',
    family: 'BR-IC',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Intra-community supply" shall contain in the VAT breakdown (BG-23) exactly one VAT category code (BT-118) equal with "Intra-community supply".',
    severity: 'fatal',
  },
  'BR-IC-02': {
    bt: ['BT-151', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-02/',
    family: 'BR-IC',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Intra-community supply" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-IC-03': {
    bt: ['BT-95', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-03/',
    family: 'BR-IC',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Intra-community supply" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-IC-04': {
    bt: ['BT-102', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-04/',
    family: 'BR-IC',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Intra-community supply" shall contain the Seller VAT Identifier (BT-31) or the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-IC-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-05/',
    family: 'BR-IC',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Intracommunity supply" the Invoiced item VAT rate (BT-152) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-IC-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-06/',
    family: 'BR-IC',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Intra-community supply" the Document level allowance VAT rate (BT-96) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-IC-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-07/',
    family: 'BR-IC',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Intra-community supply" the Document level charge VAT rate (BT-103) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-IC-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-08/',
    family: 'BR-IC',
    message:
      'In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Intra-community supply" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Intra-community supply".',
    severity: 'fatal',
  },
  'BR-IC-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-09/',
    family: 'BR-IC',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Intra-community supply" shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-IC-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-10/',
    family: 'BR-IC',
    message:
      'A VAT breakdown (BG-23) with the VAT Category code (BT-118) "Intra-community supply" shall have a VAT exemption reason code (BT-121), meaning "Intra-community supply" or the VAT exemption reason text (BT-120) "Intra-community supply" (or the equivalent standard text in another language).',
    severity: 'fatal',
  },
  'BR-IC-11': {
    bt: ['BT-118', 'BT-72'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-11/',
    family: 'BR-IC',
    message:
      'In an Invoice with a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Intra-community supply" the Actual delivery date (BT-72) or the Invoicing period (BG-14) shall not be blank.',
    severity: 'fatal',
  },
  'BR-IC-12': {
    bt: ['BT-118', 'BT-80'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-IC-12/',
    family: 'BR-IC',
    message:
      'In an Invoice with a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Intra-community supply" the Deliver to country code (BT-80) shall not be blank.',
    severity: 'fatal',
  },
  'BR-O-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-01/',
    family: 'BR-O',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Not subject to VAT" shall contain exactly one VAT breakdown group (BG-23) with the VAT category code (BT-118) equal to "Not subject to VAT".',
    severity: 'fatal',
  },
  'BR-O-02': {
    bt: ['BT-151', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-02/',
    family: 'BR-O',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Not subject to VAT" shall not contain the Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) or the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-O-03': {
    bt: ['BT-95', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-03/',
    family: 'BR-O',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Not subject to VAT" shall not contain the Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) or the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-O-04': {
    bt: ['BT-102', 'BT-31', 'BT-63', 'BT-48'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-04/',
    family: 'BR-O',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Not subject to VAT" shall not contain the Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) or the Buyer VAT identifier (BT-48).',
    severity: 'fatal',
  },
  'BR-O-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-05/',
    family: 'BR-O',
    message:
      'An Invoice line (BG-25) where the VAT category code (BT-151) is "Not subject to VAT" shall not contain an Invoiced item VAT rate (BT-152).',
    severity: 'fatal',
  },
  'BR-O-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-06/',
    family: 'BR-O',
    message:
      'A Document level allowance (BG-20) where VAT category code (BT-95) is "Not subject to VAT" shall not contain a Document level allowance VAT rate (BT-96).',
    severity: 'fatal',
  },
  'BR-O-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-07/',
    family: 'BR-O',
    message:
      'A Document level charge (BG-21) where the VAT category code (BT-102) is "Not subject to VAT" shall not contain a Document level charge VAT rate (BT-103).',
    severity: 'fatal',
  },
  'BR-O-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-08/',
    family: 'BR-O',
    message:
      'In a VAT breakdown (BG-23) where the VAT category code (BT-118) is " Not subject to VAT" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Not subject to VAT".',
    severity: 'fatal',
  },
  'BR-O-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-09/',
    family: 'BR-O',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Not subject to VAT" shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-O-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-10/',
    family: 'BR-O',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) " Not subject to VAT" shall have a VAT exemption reason code (BT-121), meaning " Not subject to VAT" or a VAT exemption reason text (BT-120) " Not subject to VAT" (or the equivalent standard text in another language).',
    severity: 'fatal',
  },
  'BR-O-11': {
    bt: ['BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-11/',
    family: 'BR-O',
    message:
      'An Invoice that contains a VAT breakdown group (BG-23) with a VAT category code (BT-118) "Not subject to VAT" shall not contain other VAT breakdown groups (BG-23).',
    severity: 'fatal',
  },
  'BR-O-12': {
    bt: ['BT-118', 'BT-151'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-12/',
    family: 'BR-O',
    message:
      'An Invoice that contains a VAT breakdown group (BG-23) with a VAT category code (BT-118) "Not subject to VAT" shall not contain an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is not "Not subject to VAT".',
    severity: 'fatal',
  },
  'BR-O-13': {
    bt: ['BT-118', 'BT-95'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-13/',
    family: 'BR-O',
    message:
      'An Invoice that contains a VAT breakdown group (BG-23) with a VAT category code (BT-118) "Not subject to VAT" shall not contain Document level allowances (BG-20) where Document level allowance VAT category code (BT-95) is not "Not subject to VAT".',
    severity: 'fatal',
  },
  'BR-O-14': {
    bt: ['BT-118', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-O-14/',
    family: 'BR-O',
    message:
      'An Invoice that contains a VAT breakdown group (BG-23) with a VAT category code (BT-118) "Not subject to VAT" shall not contain Document level charges (BG-21) where Document level charge VAT category code (BT-102) is not "Not subject to VAT".',
    severity: 'fatal',
  },
  'BR-S-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-01/',
    family: 'BR-S',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Standard rated" shall contain in the VAT breakdown (BG-23) at least one VAT category code (BT-118) equal with "Standard rated".',
    severity: 'fatal',
  },
  'BR-S-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-02/',
    family: 'BR-S',
    message:
      'An Invoice that contains an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Standard rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-S-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-03/',
    family: 'BR-S',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Standard rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-S-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-04/',
    family: 'BR-S',
    message:
      'An Invoice that contains a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Standard rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-S-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-05/',
    family: 'BR-S',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Standard rated" the Invoiced item VAT rate (BT-152) shall be greater than zero.',
    severity: 'fatal',
  },
  'BR-S-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-06/',
    family: 'BR-S',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Standard rated" the Document level allowance VAT rate (BT-96) shall be greater than zero.',
    severity: 'fatal',
  },
  'BR-S-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-07/',
    family: 'BR-S',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Standard rated" the Document level charge VAT rate (BT-103) shall be greater than zero.',
    severity: 'fatal',
  },
  'BR-S-08': {
    bt: [
      'BT-119',
      'BT-118',
      'BT-116',
      'BT-131',
      'BT-99',
      'BT-92',
      'BT-151',
      'BT-102',
      'BT-95',
      'BT-152',
      'BT-103',
      'BT-96',
    ],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-08/',
    family: 'BR-S',
    message:
      'For each different value of VAT category rate (BT-119) where the VAT category code (BT-118) is "Standard rated", the VAT category taxable amount (BT-116) in a VAT breakdown (BG-23) shall equal the sum of Invoice line net amounts (BT-131) plus the sum of document level charge amounts (BT-99) minus the sum of document level allowance amounts (BT-92) where the VAT category code (BT-151, BT-102, BT-95) is "Standard rated" and the VAT rate (BT-152, BT-103, BT-96) equals the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-S-09': {
    bt: ['BT-117', 'BT-118', 'BT-116', 'BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-09/',
    family: 'BR-S',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where VAT category code (BT-118) is "Standard rated" shall equal the VAT category taxable amount (BT-116) multiplied by the VAT category rate (BT-119).',
    severity: 'fatal',
  },
  'BR-S-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-S-10/',
    family: 'BR-S',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "Standard rate" shall not have a VAT exemption reason code (BT-121) or VAT exemption reason text (BT-120).',
    severity: 'fatal',
  },
  'BR-Z-01': {
    bt: ['BT-151', 'BT-95', 'BT-102', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-01/',
    family: 'BR-Z',
    message:
      'An Invoice that contains an Invoice line (BG-25), a Document level allowance (BG-20) or a Document level charge (BG-21) where the VAT category code (BT-151, BT-95 or BT-102) is "Zero rated" shall contain in the VAT breakdown (BG-23) exactly one VAT category code (BT-118) equal with "Zero rated".',
    severity: 'fatal',
  },
  'BR-Z-02': {
    bt: ['BT-151', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-02/',
    family: 'BR-Z',
    message:
      'An Invoice that contains an Invoice line where the Invoiced item VAT category code (BT-151) is "Zero rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-Z-03': {
    bt: ['BT-95', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-03/',
    family: 'BR-Z',
    message:
      'An Invoice that contains a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Zero rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-Z-04': {
    bt: ['BT-102', 'BT-31', 'BT-32', 'BT-63'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-04/',
    family: 'BR-Z',
    message:
      'An Invoice that contains a Document level charge where the Document level charge VAT category code (BT-102) is "Zero rated" shall contain the Seller VAT Identifier (BT-31), the Seller tax registration identifier (BT-32) and/or the Seller tax representative VAT identifier (BT-63).',
    severity: 'fatal',
  },
  'BR-Z-05': {
    bt: ['BT-151', 'BT-152'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-05/',
    family: 'BR-Z',
    message:
      'In an Invoice line (BG-25) where the Invoiced item VAT category code (BT-151) is "Zero rated" the Invoiced item VAT rate (BT-152) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-Z-06': {
    bt: ['BT-95', 'BT-96'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-06/',
    family: 'BR-Z',
    message:
      'In a Document level allowance (BG-20) where the Document level allowance VAT category code (BT-95) is "Zero rated" the Document level allowance VAT rate (BT-96) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-Z-07': {
    bt: ['BT-102', 'BT-103'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-07/',
    family: 'BR-Z',
    message:
      'In a Document level charge (BG-21) where the Document level charge VAT category code (BT-102) is "Zero rated" the Document level charge VAT rate (BT-103) shall be 0 (zero).',
    severity: 'fatal',
  },
  'BR-Z-08': {
    bt: ['BT-118', 'BT-116', 'BT-131', 'BT-92', 'BT-99', 'BT-151', 'BT-95', 'BT-102'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-08/',
    family: 'BR-Z',
    message:
      'In a VAT breakdown (BG-23) where VAT category code (BT-118) is "Zero rated" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amount (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Zero rated".',
    severity: 'fatal',
  },
  'BR-Z-09': {
    bt: ['BT-117', 'BT-118'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-09/',
    family: 'BR-Z',
    message:
      'The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where VAT category code (BT-118) is "Zero rated" shall equal 0 (zero).',
    severity: 'fatal',
  },
  'BR-Z-10': {
    bt: ['BT-118', 'BT-121', 'BT-120'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-Z-10/',
    family: 'BR-Z',
    message:
      'A VAT breakdown (BG-23) with VAT Category code (BT-118) "Zero rated" shall not have a VAT exemption reason code (BT-121) or VAT exemption reason text (BT-120).',
    severity: 'fatal',
  },
  'DE-R-001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-001/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, an invoice shall contain information on "PAYMENT INSTRUCTIONS" (BG-16).',
    severity: 'fatal',
  },
  'DE-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-002/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the group "SELLER CONTACT" (BG-6) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-003': {
    bt: ['BT-37'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-003/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Seller city" (BT-37) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-004': {
    bt: ['BT-38'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-004/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Seller post code" (BT-38) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-005': {
    bt: ['BT-41'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-005/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Seller contact point" (BT-41) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-006': {
    bt: ['BT-42'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-006/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Seller contact telephone number" (BT-42) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-007': {
    bt: ['BT-43'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-007/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Seller contact email address" (BT-43) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-008': {
    bt: ['BT-52'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-008/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Buyer city" (BT-52) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-009': {
    bt: ['BT-53'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-009/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Buyer post code" (BT-53) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-010': {
    bt: ['BT-77'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-010/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Deliver to city" (BT-77) shall be provided if the group "DELIVER TO ADDRESS" (BG-15) is delivered.',
    severity: 'fatal',
  },
  'DE-R-011': {
    bt: ['BT-78'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-011/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Deliver to post code" (BT-78) shall be provided if the group "DELIVER TO ADDRESS" (BG-15) is delivered.',
    severity: 'fatal',
  },
  'DE-R-014': {
    bt: ['BT-119'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-014/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "VAT category rate" (BT-119) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-015': {
    bt: ['BT-10'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-015/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Buyer reference" (BT-10) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-016': {
    bt: ['BT-31', 'BT-32'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-016/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if one of the VAT codes S, Z, E, AE, K, G, L, or M is used, an invoice shall contain at least one of the following elements: "Seller VAT identifier" (BT-31) or "Seller tax registration identifier" (BT-32) or "SELLER TAX REPRESENTATIVE PARTY" (BG-11).',
    severity: 'fatal',
  },
  'DE-R-017': {
    bt: ['BT-3'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-017/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Invoice type code" (BT-3) SHOULD only contain the following values from code list UNTDID 1001: 326 (Partial invoice), 380 (Commercial invoice), 384 (Corrected invoice), 389 (Self-billed invoice), 381 (Credit note), 875 (Partial construction invoice), 876 (Partial final construction invoice), 877 (Final construction invoice).',
    severity: 'warning',
  },
  'DE-R-018': {
    bt: ['BT-20', 'BT-115'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-018/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, information on cash discounts for prompt payment (Skonto) shall be provided within the element "Payment terms" BT-20 in the following way: First segment "SKONTO", second segment amount of days ("TAGE=N"), third segment percentage ("PROZENT=N"). Percentage must be separated by dot with two decimal places. In case the base value of the invoiced amount is not provided in BT-115 but as a partial amount, the base value shall be provided as fourth segment "BASISBETRAG=N" as semantic data type amount. Each entry shall start with a #, the segments must be separated by # and a row shall end with a #. A complete statement on cash discount for prompt payment shall end with a XML-conformant line break. All statements on cash discount for prompt payment shall be given in capital letters. Additional whitespaces (blanks, tabulators or line breaks) are not allowed. Other characters or texts than defined above are not allowed.',
    severity: 'fatal',
  },
  'DE-R-019': {
    bt: ['BT-84', 'BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-019/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Payment account identifier" (BT-84) SHOULD contain a valid IBAN if code 58 SEPA is provided in "Payment means type code" (BT-81).',
    severity: 'warning',
  },
  'DE-R-020': {
    bt: ['BT-91', 'BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-020/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, the element "Debited account identifier" (BT-91) SHOULD contain a valid IBAN if code 59 SEPA is provided in "Payment means type code" (BT-81).',
    severity: 'warning',
  },
  'DE-R-022': {
    bt: ['BT-125'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-022/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, attached documents provided with an invoice in "ADDITIONAL SUPPORTING DOCUMENTS" (BG-24) shall have a unique filename (non case-sensitive) within the element ″Attached document″ (BT-125).',
    severity: 'fatal',
  },
  'DE-R-023-1': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-023-1/',
    family: 'national:DE',
    message:
      'If both supplier and customer are German, if "Payment means type code" (BT-81) contains a code for credit transfer (30, 58), "CREDIT TRANSFER" (BG-17) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-023-2': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-023-2/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Payment means type code" (BT-81) contains a code for credit transfer (30, 58), BG-18 and BG-19 shall not be provided.',
    severity: 'fatal',
  },
  'DE-R-024-1': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-024-1/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Payment means type code" (BT-81) contains a code for payment card (48, 54, 55), "PAYMENT CARD INFORMATION" (BG-18) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-024-2': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-024-2/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Payment means type code" (BT-81) contains a code for payment card (48, 54, 55), BG-17 and BG-19 shall not be provided.',
    severity: 'fatal',
  },
  'DE-R-025-1': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-025-1/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Payment means type code" (BT-81) contains a code for direct debit (59), "DIRECT DEBIT" (BG-19) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-025-2': {
    bt: ['BT-81'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-025-2/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Payment means type code" (BT-81) contains a code for direct debit (59), BG-17 and BG-18 shall not be provided.',
    severity: 'fatal',
  },
  'DE-R-026': {
    bt: ['BT-3'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-026/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if "Invoice type code" (BT-3) contains the code 384 (Corrected invoice), "PRECEDING INVOICE REFERENCE" (BG-3) SHOULD be provided at least once.',
    severity: 'warning',
  },
  'DE-R-027': {
    bt: ['BT-42'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-027/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, "Seller contact telephone number" (BT-42) SHOULD contain a valid telephone number. A valid telephone SHOULD consist of 3 digits minimum.',
    severity: 'warning',
  },
  'DE-R-028': {
    bt: ['BT-43'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-028/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, "Seller contact email address" (BT-43) SHOULD contain exactly one @-sign, which SHOULD not be framed by a whitespace or a dot but by at least two characters on each side. A dot SHOULD not be the first or last character.',
    severity: 'warning',
  },
  'DE-R-030': {
    bt: ['BT-90'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-030/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if the group "DIRECT DEBIT" (BG-19) is delivered, the element "Bank assigned creditor identifier" (BT-90) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-031': {
    bt: ['BT-91'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-031/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, and if the group "DIRECT DEBIT" (BG-19) is delivered, the element "Debited account identifier" (BT-91) shall be provided.',
    severity: 'fatal',
  },
  'DE-R-T02': {
    bt: ['BT-124'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DE-R-T02/',
    family: 'national:DE',
    message:
      'If both supplier and customer are located in Germany, BT-124 "External document location" must contain an absolute URL with valid scheme.',
    severity: 'warning',
  },
  'DK-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-002/',
    family: 'national:DK',
    message: 'Danish suppliers MUST provide legal entity (CVR-number)',
    severity: 'fatal',
  },
  'DK-R-003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-003/',
    family: 'national:DK',
    message:
      'If ItemClassification is provided from Danish suppliers, UNSPSC version 19.05.01 or 26.08.01 SHOULD be used.',
    severity: 'fatal',
  },
  'DK-R-004': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-004/',
    family: 'national:DK',
    message:
      'When specifying non-VAT Taxes for Danish customers, Danish suppliers MUST use the AllowanceChargeReasonCode="ZZZ" and MUST be specified in AllowanceChargeReason; Either as the 4-digit Tax category or must include a #, but the # is not allowed as first and last character',
    severity: 'fatal',
  },
  'DK-R-005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-005/',
    family: 'national:DK',
    message:
      'For Danish suppliers the following Payment means codes are allowed: 1, 10, 31, 42, 48, 49, 50, 58, 59, 93 and 97',
    severity: 'fatal',
  },
  'DK-R-006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-006/',
    family: 'national:DK',
    message:
      'For Danish suppliers bank account and registration account is mandatory if payment means is 31 or 42',
    severity: 'fatal',
  },
  'DK-R-007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-007/',
    family: 'national:DK',
    message:
      'For Danish suppliers PaymentMandate/ID and PayerFinancialAccount/ID are mandatory when payment means is 49',
    severity: 'fatal',
  },
  'DK-R-008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-008/',
    family: 'national:DK',
    message:
      'For Danish Suppliers PaymentID is mandatory and MUST start with 01#, 04# or 15# (kortartkode), and PayeeFinancialAccount/ID (Giro kontonummer) is mandatory and must be 7 or 8 numerical characters long, when payment means equals 50 (Giro)',
    severity: 'fatal',
  },
  'DK-R-009': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-009/',
    family: 'national:DK',
    message:
      'For Danish Suppliers if the PaymentID is prefixed with 04# or 15# the 16 digits instruction Id must be added to the PaymentID eg. "04#1234567890123456" when Payment means equals 50 (Giro)',
    severity: 'fatal',
  },
  'DK-R-010': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-010/',
    family: 'national:DK',
    message:
      'For Danish Suppliers using PaymentMeansCode 93, PaymentID is mandatory. The first three characters of the PaymentID MUST be 71#, 73# or 75# (kortartskode), and PayeeFinancialAccount/ID MUST be exactly 8 characters long.',
    severity: 'fatal',
  },
  'DK-R-011': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-011/',
    family: 'national:DK',
    message:
      'For Danish Suppliers if the PaymentID is prefixed with 71# or 75# the 15-16 digits instruction Id must be added to the PaymentID eg. "71#1234567890123456" when payment Method equals 93 (FIK)',
    severity: 'fatal',
  },
  'DK-R-013': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-013/',
    family: 'national:DK',
    message:
      'For Danish Suppliers it is mandatory to use schemeID when PartyIdentification/ID is used for AccountingCustomerParty or AccountingSupplierParty',
    severity: 'fatal',
  },
  'DK-R-014': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-014/',
    family: 'national:DK',
    message:
      'For Danish Suppliers it is mandatory to specify schemeID as "0184" (DK CVR-number) when PartyLegalEntity/CompanyID is used for AccountingSupplierParty',
    severity: 'fatal',
  },
  'DK-R-016': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-016/',
    family: 'national:DK',
    message: 'For Danish Suppliers, a Credit note cannot have a negative total (PayableAmount)',
    severity: 'fatal',
  },
  'DK-R-017': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/DK-R-017/',
    family: 'national:DK',
    message:
      'For Danish Customers it is mandatory to specify schemeID as "0184" (DK CVR-number) when PartyLegalEntity/CompanyID is used for AccountingCustomerParty',
    severity: 'fatal',
  },
  'GR-R-001-1': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-1/',
    family: 'national:GR',
    message: 'When the Supplier is Greek, the Invoice Id SHOULD consist of 6 segments',
    severity: 'fatal',
  },
  'GR-R-001-2': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-2/',
    family: 'national:GR',
    message:
      "When the Supplier is Greek, the Invoice Id first segment must be a valid TIN Number and match either the Supplier's or the Tax Representative's Tin Number",
    severity: 'fatal',
  },
  'GR-R-001-3': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-3/',
    family: 'national:GR',
    message:
      'When the Supplier is Greek, the Invoice Id second segment must be a valid Date that matches the invoice Issue Date',
    severity: 'fatal',
  },
  'GR-R-001-4': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-4/',
    family: 'national:GR',
    message: 'When Supplier is Greek, the Invoice Id third segment must be a positive integer',
    severity: 'fatal',
  },
  'GR-R-001-6': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-6/',
    family: 'national:GR',
    message: 'When Supplier is Greek, the Invoice Id fifth segment must not be empty',
    severity: 'fatal',
  },
  'GR-R-001-7': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-001-7/',
    family: 'national:GR',
    message: 'When Supplier is Greek, the Invoice Id sixth segment must not be empty',
    severity: 'fatal',
  },
  'GR-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-002/',
    family: 'national:GR',
    message:
      'Greek Suppliers must provide their full name as they are registered in the Greek Business Registry (G.E.MH.) as a legal entity or in the Tax Registry as a natural person',
    severity: 'fatal',
  },
  'GR-R-003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-003/',
    family: 'national:GR',
    message: "For the Greek Suppliers, the VAT must start with 'EL' and must be a valid TIN number",
    severity: 'fatal',
  },
  'GR-R-004-1': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-004-1/',
    family: 'national:GR',
    message: 'When Supplier is Greek, there must be one MARK Number',
    severity: 'fatal',
  },
  'GR-R-004-2': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-004-2/',
    family: 'national:GR',
    message: 'When Supplier is Greek, the MARK Number must be a positive integer',
    severity: 'fatal',
  },
  'GR-R-005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-005/',
    family: 'national:GR',
    message: 'Greek Suppliers must provide the full name of the buyer',
    severity: 'fatal',
  },
  'GR-R-006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-006/',
    family: 'national:GR',
    message: 'Greek Suppliers must provide the VAT number of the buyer, if the buyer is Greek',
    severity: 'fatal',
  },
  'GR-R-008-2': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-008-2/',
    family: 'national:GR',
    message: 'When Supplier is Greek, there SHOULD be no more than one invoice url',
    severity: 'fatal',
  },
  'GR-R-008-3': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-008-3/',
    family: 'national:GR',
    message:
      'When Supplier is Greek and the INVOICE URL Document reference exists, the External Reference URI SHOULD be present',
    severity: 'fatal',
  },
  'GR-R-009': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-009/',
    family: 'national:GR',
    message:
      'Greek suppliers that send an invoice through the PEPPOL network must use a correct TIN number as an electronic address according to PEPPOL Electronic Address Identifier scheme (schemeID 9933).',
    severity: 'fatal',
  },
  'GR-R-010': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-R-010/',
    family: 'national:GR',
    message:
      'Greek Suppliers that send an invoice through the PEPPOL network to a greek buyer must use a correct TIN number as an electronic address according to PEPPOL Electronic Address Identifier scheme (SchemeID 9933)',
    severity: 'fatal',
  },
  'GR-S-008-1': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-S-008-1/',
    family: 'national:GR',
    message: 'When Supplier is Greek, there SHOULD be one invoice url',
    severity: 'warning',
  },
  'GR-S-011': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-S-011/',
    family: 'national:GR',
    message:
      'Greek suppliers must provide their Seller Tax Registration Number, prefixed by the country code',
    severity: 'warning',
  },
  'IS-R-001': {
    bt: ['BT-3'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-001/',
    family: 'national:IS',
    message:
      'If seller is icelandic then invoice type SHOULD be 380 or 381 — Ef seljandi er íslenskur þá ætti gerð reiknings (BT-3) að vera sölureikningur (380) eða kreditreikningur (381).',
    severity: 'warning',
  },
  'IS-R-002': {
    bt: ['BT-30'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-002/',
    family: 'national:IS',
    message:
      'If seller is icelandic then it shall contain sellers legal id — Ef seljandi er íslenskur þá skal reikningur innihalda íslenska kennitölu seljanda (BT-30).',
    severity: 'fatal',
  },
  'IS-R-003': {
    bt: ['BT-35', 'BT-38'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-003/',
    family: 'national:IS',
    message:
      'If seller is icelandic then it shall contain his address with street name and zip code — Ef seljandi er íslenskur þá skal heimilisfang seljanda innihalda götuheiti og póstnúmer (BT-35 og BT-38).',
    severity: 'fatal',
  },
  'IS-R-004': {
    bt: ['BT-47'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-004/',
    family: 'national:IS',
    message:
      'If seller and buyer are icelandic then the invoice shall contain the buyers icelandic legal identifier — Ef seljandi og kaupandi eru íslenskir þá skal reikningurinn innihalda íslenska kennitölu kaupanda (BT-47).',
    severity: 'fatal',
  },
  'IS-R-005': {
    bt: ['BT-50', 'BT-53'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-005/',
    family: 'national:IS',
    message:
      'If seller and buyer are icelandic then the invoice shall contain the buyers address with street name and zip code — Ef seljandi og kaupandi eru íslenskir þá skal heimilisfang kaupanda innihalda götuheiti og póstnúmer (BT-50 og BT-53)',
    severity: 'fatal',
  },
  'IS-R-006': {
    bt: ['BT-81', 'BT-84'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-006/',
    family: 'national:IS',
    message:
      'If seller is icelandic and payment means code is 9 then a 12 digit account id must exist — Ef seljandi er íslenskur og greiðslumáti (BT-81) er krafa (kóti 9) þá skal koma fram 12 stafa númer (bankanúmer, höfuðbók 66 og reikningsnúmer) (BT-84)',
    severity: 'fatal',
  },
  'IS-R-007': {
    bt: ['BT-81', 'BT-84'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-007/',
    family: 'national:IS',
    message:
      'If seller is icelandic and payment means code is 42 then a 12 digit account id must exist — Ef seljandi er íslenskur og greiðslumáti (BT-81) er millifærsla (kóti 42) þá skal koma fram 12 stafa reikningnúmer (BT-84)',
    severity: 'fatal',
  },
  'IS-R-008': {
    bt: ['BT-122'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-008/',
    family: 'national:IS',
    message:
      'If seller is icelandic and invoice contains supporting description EINDAGI then the id form must be YYYY-MM-DD — Ef seljandi er íslenskur þá skal eindagi (BT-122, DocumentDescription = EINDAGI) vera á forminu YYYY-MM-DD.',
    severity: 'fatal',
  },
  'IS-R-009': {
    bt: ['BT-122', 'BT-9'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-009/',
    family: 'national:IS',
    message:
      'If seller is icelandic and invoice contains supporting description EINDAGI invoice must have due date — Ef seljandi er íslenskur þá skal reikningur sem inniheldur eindaga (BT-122, DocumentDescription = EINDAGI) einnig hafa gjalddaga (BT-9).',
    severity: 'fatal',
  },
  'IS-R-010': {
    bt: ['BT-122', 'BT-9'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IS-R-010/',
    family: 'national:IS',
    message:
      'If seller is icelandic and invoice contains supporting description EINDAGI the id date must be same or later than due date — Ef seljandi er íslenskur þá skal eindagi (BT-122, DocumentDescription = EINDAGI) skal vera sami eða síðar en gjalddagi (BT-9) ef eindagi er til staðar.',
    severity: 'fatal',
  },
  'IT-R-001': {
    bt: ['BT-32'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IT-R-001/',
    family: 'national:IT',
    message:
      'BT-32 (Seller tax registration identifier) - For Italian suppliers BT-32 minimum length 11 and maximum length shall be 16. Per i fornitori italiani il BT-32 deve avere una lunghezza tra 11 e 16 caratteri',
    severity: 'fatal',
  },
  'IT-R-002': {
    bt: ['BT-35'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IT-R-002/',
    family: 'national:IT',
    message:
      "BT-35 (Seller address line 1) - Italian suppliers MUST provide the postal address line 1 - I fornitori italiani devono indicare l'indirizzo postale.",
    severity: 'fatal',
  },
  'IT-R-003': {
    bt: ['BT-37'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IT-R-003/',
    family: 'national:IT',
    message:
      'BT-37 (Seller city) - Italian suppliers MUST provide the postal address city - I fornitori italiani devono indicare la città di residenza.',
    severity: 'fatal',
  },
  'IT-R-004': {
    bt: ['BT-38'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/IT-R-004/',
    family: 'national:IT',
    message:
      'BT-38 (Seller post code) - Italian suppliers MUST provide the postal address post code - I fornitori italiani devono indicare il CAP di residenza.',
    severity: 'fatal',
  },
  'NL-R-001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-001/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, if the document is a creditnote, the document MUST contain an invoice reference (cac:BillingReference/cac:InvoiceDocumentReference/cbc:ID)',
    severity: 'fatal',
  },
  'NL-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-002/',
    family: 'national:NL',
    message:
      "For suppliers in the Netherlands the supplier's address (cac:AccountingSupplierParty/cac:Party/cac:PostalAddress) MUST contain street name (cbc:StreetName), city (cbc:CityName) and post code (cbc:PostalZone)",
    severity: 'fatal',
  },
  'NL-R-003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-003/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, the legal entity identifier MUST be either a KVK or OIN number (schemeID 0106 or 0190)',
    severity: 'fatal',
  },
  'NL-R-004': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-004/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, if the customer is in the Netherlands, the customer address (cac:AccountingCustomerParty/cac:Party/cac:PostalAddress) MUST contain the street name (cbc:StreetName), the city (cbc:CityName) and post code (cbc:PostalZone)',
    severity: 'fatal',
  },
  'NL-R-005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-005/',
    family: 'national:NL',
    message:
      "For suppliers in the Netherlands, if the customer is in the Netherlands, the customer's legal entity identifier MUST be either a KVK or OIN number (schemeID 0106 or 0190)",
    severity: 'fatal',
  },
  'NL-R-006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-006/',
    family: 'national:NL',
    message:
      "For suppliers in the Netherlands, if the fiscal representative is in the Netherlands, the representative's address (cac:TaxRepresentativeParty/cac:PostalAddress) MUST contain street name (cbc:StreetName), city (cbc:CityName) and post code (cbc:PostalZone)",
    severity: 'fatal',
  },
  'NL-R-007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-007/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, the supplier MUST provide a means of payment (cac:PaymentMeans) if the payment is from customer to supplier',
    severity: 'fatal',
  },
  'NL-R-008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-008/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, if the customer is in the Netherlands, the payment means code (cac:PaymentMeans/cbc:PaymentMeansCode) MUST be one of 30, 48, 49, 57, 58 or 59',
    severity: 'fatal',
  },
  'NL-R-009': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NL-R-009/',
    family: 'national:NL',
    message:
      'For suppliers in the Netherlands, if an order line reference (cac:OrderLineReference/cbc:LineID) is used, there must be an order reference on the document level (cac:OrderReference/cbc:ID)',
    severity: 'fatal',
  },
  'NO-R-001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NO-R-001/',
    family: 'national:NO',
    message:
      'For Norwegian suppliers, a VAT number MUST be the country code prefix NO followed by a valid Norwegian organization number (nine numbers) followed by the letters MVA.',
    severity: 'fatal',
  },
  'NO-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/NO-R-002/',
    family: 'national:NO',
    message:
      'For Norwegian suppliers, most invoice issuers are required to append "Foretaksregisteret" to their invoice. "Dersom selger er aksjeselskap, allmennaksjeselskap eller filial av utenlandsk selskap skal også ordet «Foretaksregisteret» fremgå av salgsdokumentet, jf. foretaksregisterloven § 10-2."',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R040': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R040/',
    family: 'PEPPOL-COMMON',
    message: 'GLN13 must have a valid format according to GS1 rules.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R041': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R041/',
    family: 'PEPPOL-COMMON',
    message: 'Norwegian organization number MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R042': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R042/',
    family: 'PEPPOL-COMMON',
    message: 'Danish organization number (CVR) MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R043': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R043/',
    family: 'PEPPOL-COMMON',
    message: 'Belgian enterprise number MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R044': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R044/',
    family: 'PEPPOL-COMMON',
    message: 'IPA Code (Codice Univoco Unità Organizzativa) SHOULD be stated in the correct format',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R045': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R045/',
    family: 'PEPPOL-COMMON',
    message: 'Tax Code (Codice Fiscale) SHOULD be stated in the correct format',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R046': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R046/',
    family: 'PEPPOL-COMMON',
    message: 'Tax Code (Codice Fiscale) SHOULD be stated in the correct format',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R047': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R047/',
    family: 'PEPPOL-COMMON',
    message: 'Italian VAT Code (Partita Iva) SHOULD be stated in the correct format',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R049': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R049/',
    family: 'PEPPOL-COMMON',
    message: 'Swedish organization number MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R050': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R050/',
    family: 'PEPPOL-COMMON',
    message: 'Australian Business Number (ABN) MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R052': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R052/',
    family: 'PEPPOL-COMMON',
    message: 'Danish chamber of commerce number (P) MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R053': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R053/',
    family: 'PEPPOL-COMMON',
    message: 'Danish ERSTORG number (SE) MUST be stated in the correct format.',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R054': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R054/',
    family: 'PEPPOL-COMMON',
    message:
      'Dutch Chamber of Commerce (KVK) numbers (0106) MUST be stated in the correct format (12345678).',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R055': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R055/',
    family: 'PEPPOL-COMMON',
    message:
      'Dutch organization identification numbers (0190) MUST be stated in the correct format (12345678901234567890).',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R056-1': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R056-1/',
    family: 'PEPPOL-COMMON',
    message: 'Dutch VAT numbers (9944) MUST be stated in the correct format (NL123456789B12).',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R056-2': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R056-2/',
    family: 'PEPPOL-COMMON',
    message: 'Dutch VAT numbers MUST have the format (NL123456789B12).',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R057': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R057/',
    family: 'PEPPOL-COMMON',
    message:
      'Dutch Chamber of Commerce Establishment numbers (0217) MUST be stated in the correct format (123456789012).',
    severity: 'fatal',
  },
  'PEPPOL-COMMON-R058': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R058/',
    family: 'PEPPOL-COMMON',
    message: 'Luxembourg VAT number MUST be stated in the correct format.',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R059': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R059/',
    family: 'PEPPOL-COMMON',
    message:
      'Luxembourg Register of Legal Persons number (Matricule) MUST be stated in the correct format.',
    severity: 'warning',
  },
  'PEPPOL-COMMON-R062': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-COMMON-R062/',
    family: 'PEPPOL-COMMON',
    message: 'Belgian VAT number MUST be stated in the correct format.',
    severity: 'warning',
  },
  'PEPPOL-EN16931-CL001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL001/',
    family: 'PEPPOL-EN16931-CL',
    message: 'Mime code must be according to subset of IANA code list.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-CL002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL002/',
    family: 'PEPPOL-EN16931-CL',
    message: 'Reason code MUST be according to subset of UNCL 5189 D.16B.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-CL003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL003/',
    family: 'PEPPOL-EN16931-CL',
    message: 'Reason code MUST be according to UNCL 7161 D.16B.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-CL006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL006/',
    family: 'PEPPOL-EN16931-CL',
    message: 'Invoice period description code must be according to UNCL 2005 D.16B.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-CL007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL007/',
    family: 'PEPPOL-EN16931-CL',
    message: 'Currency code must be according to ISO 4217:2005',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-CL008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-CL008/',
    family: 'PEPPOL-EN16931-CL',
    message:
      'Electronic address identifier scheme must be from the codelist "Electronic Address Identifier Scheme"',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-F001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-F001/',
    family: 'PEPPOL-EN16931-F',
    message: 'A date MUST be formatted YYYY-MM-DD.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0100': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0100/',
    family: 'PEPPOL-EN16931-P',
    message: 'Invoice type code MUST be set according to the profile.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0101': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0101/',
    family: 'PEPPOL-EN16931-P',
    message: 'Credit note type code MUST be set according to the profile.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0104': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0104/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category G MUST be used when exemption reason code is VATEX-EU-G',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0105': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0105/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category O MUST be used when exemption reason code is VATEX-EU-O',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0106': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0106/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category K MUST be used when exemption reason code is VATEX-EU-IC',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0107': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0107/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category AE MUST be used when exemption reason code is VATEX-EU-AE',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0108': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0108/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category E MUST be used when exemption reason code is VATEX-EU-D',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0109': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0109/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category E MUST be used when exemption reason code is VATEX-EU-F',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0110': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0110/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category E MUST be used when exemption reason code is VATEX-EU-I',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0111': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0111/',
    family: 'PEPPOL-EN16931-P',
    message: 'Tax Category E MUST be used when exemption reason code is VATEX-EU-J',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-P0112': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-P0112/',
    family: 'PEPPOL-EN16931-P',
    message:
      'Invoice type codes 326 and 389 are only allowed when both buyer and seller are German organizations. Invoice type code 384 is only allowed when both buyer and seller are German organizations or both are Slovak organizations.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R001/',
    family: 'PEPPOL-EN16931-R',
    message: 'Business process MUST be provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R002/',
    family: 'PEPPOL-EN16931-R',
    message:
      'No more than one note is allowed on document level, unless both the buyer and seller are German organizations.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R003/',
    family: 'PEPPOL-EN16931-R',
    message: 'A buyer reference or purchase order reference MUST be provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R004': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R004/',
    family: 'PEPPOL-EN16931-R',
    message:
      "Specification identifier MUST begin with the value 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0' and follow the format rules for the identifier.",
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R005/',
    family: 'PEPPOL-EN16931-R',
    message:
      'VAT accounting currency code MUST be different from invoice currency code when provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R007/',
    family: 'PEPPOL-EN16931-R',
    message: 'Business process MUST have an approved identifier.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R008/',
    family: 'PEPPOL-EN16931-R',
    message: 'Document MUST not contain empty elements.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R010': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R010/',
    family: 'PEPPOL-EN16931-R',
    message: 'Buyer electronic address MUST be provided',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R020': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R020/',
    family: 'PEPPOL-EN16931-R',
    message: 'Seller electronic address MUST be provided',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R040': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R040/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Allowance/charge amount must equal base amount * percentage/100 if base amount and percentage exists',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R041': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R041/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Allowance/charge base amount MUST be provided when allowance/charge percentage is provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R042': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R042/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Allowance/charge percentage MUST be provided when allowance/charge base amount is provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R043': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R043/',
    family: 'PEPPOL-EN16931-R',
    message: "Allowance/charge ChargeIndicator value MUST equal 'true' or 'false'",
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R044': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R044/',
    family: 'PEPPOL-EN16931-R',
    message: "Charge on price level is NOT allowed. Only value 'false' allowed.",
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R046': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R046/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Item net price MUST equal (Gross price - Allowance amount) when gross price is provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R051': {
    bt: ['BT-5', 'BT-111'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R051/',
    family: 'PEPPOL-EN16931-R',
    message:
      'All currencyID attributes must have the same value as the invoice currency code (BT-5), except for the invoice total VAT amount in accounting currency (BT-111).',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R053': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R053/',
    family: 'PEPPOL-EN16931-R',
    message: 'Only one tax total with tax subtotals MUST be provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R054': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R054/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Only one tax total without tax subtotals MUST be provided when tax currency code is provided.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R055': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R055/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Invoice total VAT amount and Invoice total VAT amount in accounting currency MUST have the same operational sign',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R061': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R061/',
    family: 'PEPPOL-EN16931-R',
    message: 'Mandate reference MUST be provided for direct debit.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R080': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R080/',
    family: 'PEPPOL-EN16931-R',
    message: 'Only one project reference is allowed on document level',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R100': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R100/',
    family: 'PEPPOL-EN16931-R',
    message: 'Only one invoiced object is allowed pr line',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R101': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R101/',
    family: 'PEPPOL-EN16931-R',
    message: 'Element Document reference can only be used for Invoice line object',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R110': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R110/',
    family: 'PEPPOL-EN16931-R',
    message: 'Start date of line period MUST be within invoice period.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R111': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R111/',
    family: 'PEPPOL-EN16931-R',
    message: 'End date of line period MUST be within invoice period.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R120': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R120/',
    family: 'PEPPOL-EN16931-R',
    message:
      'Invoice line net amount MUST equal (Invoiced quantity * (Item net price/item price base quantity) + Sum of invoice line charge amount - sum of invoice line allowance amount',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R121': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R121/',
    family: 'PEPPOL-EN16931-R',
    message: 'Base quantity MUST be a positive number above zero.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R130': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R130/',
    family: 'PEPPOL-EN16931-R',
    message: 'Unit code of price base quantity MUST be same as invoiced quantity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R140': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R140/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote MUST contain exactly one cac:AccountingCustomerParty.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R141': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R141/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty MUST contain exactly one cac:Party.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R142': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R142/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cac:PartyLegalEntity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R143': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R143/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PartyLegalEntity MUST contain exactly one cbc:RegistrationName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R144': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R144/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R145': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R145/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R146': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R146/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R147': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R147/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R148': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R148/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R149': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R149/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R150': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R150/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cbc:EndpointID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R151': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R151/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty MUST contain exactly one cac:Party.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R152': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R152/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cac:PartyLegalEntity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R153': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R153/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity MUST contain exactly one cbc:RegistrationName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R154': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R154/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R155': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R155/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R156': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R156/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R157': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R157/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R158': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R158/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R159': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R159/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R160': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R160/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cbc:EndpointID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R161': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R161/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AdditionalDocumentReference/cac:Attachment/cac:ExternalReference MUST contain exactly one cbc:URI.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R162': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R162/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AllowanceCharge MUST contain exactly one cac:TaxCategory.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R163': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R163/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AllowanceCharge/cac:TaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R164': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R164/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AllowanceCharge/cac:TaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R165': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R165/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:AllowanceCharge/cac:TaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R166': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R166/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:BillingReference MUST contain exactly one cac:InvoiceDocumentReference.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R167': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R167/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:DocumentReference MUST contain exactly one cbc:DocumentTypeCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R168': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R168/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote/cac:CreditNoteLine MUST contain exactly one cac:Item.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R169': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R169/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:AdditionalItemProperty MUST contain exactly one cbc:Value.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R170': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R170/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item MUST contain exactly one cac:ClassifiedTaxCategory.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R171': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R171/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:ClassifiedTaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R172': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R172/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:ClassifiedTaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R173': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R173/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:ClassifiedTaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R174': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R174/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:CommodityClassification MUST contain exactly one cbc:ItemClassificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R175': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R175/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item/cac:OriginCountry MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R176': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R176/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine/cac:Item MUST contain exactly one cbc:Name.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R177': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R177/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote/cac:CreditNoteLine MUST contain exactly one cac:Price.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R178': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R178/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine MUST contain exactly one cbc:CreditedQuantity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R179': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R179/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:CreditNoteLine MUST contain exactly one cbc:LineExtensionAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R180': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R180/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:Delivery/cac:DeliveryLocation/cac:Address/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R181': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R181/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:Delivery/cac:DeliveryLocation/cac:Address MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R182': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R182/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:Delivery/cac:DeliveryLocation/cac:Address/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R183': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R183/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:Delivery/cac:DeliveryParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R184': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R184/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:LegalMonetaryTotal MUST contain exactly one cbc:LineExtensionAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R185': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R185/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:LegalMonetaryTotal MUST contain exactly one cbc:TaxExclusiveAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R186': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R186/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:LegalMonetaryTotal MUST contain exactly one cbc:TaxInclusiveAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R187': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R187/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:PayeeParty/cac:PartyLegalEntity MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R188': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R188/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote/cac:PayeeParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R189': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R189/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:PaymentMeans/cac:PayeeFinancialAccount/cac:FinancialInstitutionBranch MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R190': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R190/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:PaymentMeans/cac:PayeeFinancialAccount MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R191': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R191/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:PaymentMeans/cac:PaymentMandate/cac:PayerFinancialAccount MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R192': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R192/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote/cac:PaymentTerms MUST contain exactly one cbc:Note.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R193': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R193/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R194': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R194/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty MUST contain exactly one cac:PartyTaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R195': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R195/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R196': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R196/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R197': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R197/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R198': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R198/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R199': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R199/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R200': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R200/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxRepresentativeParty/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R201': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R201/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R202': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R202/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R203': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R203/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R204': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R204/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-creditnote:CreditNote/cac:TaxTotal/cac:TaxSubtotal MUST contain exactly one cbc:TaxableAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R205': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R205/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote MUST contain exactly one cbc:CreditNoteTypeCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R206': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R206/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote MUST contain exactly one cbc:CustomizationID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R207': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R207/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote MUST contain exactly one cbc:DocumentCurrencyCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R208': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R208/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-creditnote:CreditNote MUST contain exactly one cbc:ProfileID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R209': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R209/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice MUST contain exactly one cac:AccountingCustomerParty.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R210': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R210/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:AccountingCustomerParty MUST contain exactly one cac:Party.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R211': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R211/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cac:PartyLegalEntity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R212': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R212/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PartyLegalEntity MUST contain exactly one cbc:RegistrationName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R213': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R213/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R214': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R214/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R215': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R215/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R216': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R216/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R217': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R217/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R218': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R218/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R219': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R219/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party MUST contain exactly one cbc:EndpointID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R220': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R220/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:AccountingSupplierParty MUST contain exactly one cac:Party.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R221': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R221/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cac:PartyLegalEntity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R222': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R222/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity MUST contain exactly one cbc:RegistrationName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R223': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R223/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R224': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R224/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R225': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R225/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R226': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R226/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R227': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R227/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R228': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R228/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R229': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R229/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party MUST contain exactly one cbc:EndpointID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R230': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R230/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AdditionalDocumentReference/cac:Attachment/cac:ExternalReference MUST contain exactly one cbc:URI.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R231': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R231/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:AllowanceCharge MUST contain exactly one cac:TaxCategory.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R232': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R232/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AllowanceCharge/cac:TaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R233': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R233/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AllowanceCharge/cac:TaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R234': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R234/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:AllowanceCharge/cac:TaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R235': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R235/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:BillingReference MUST contain exactly one cac:InvoiceDocumentReference.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R236': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R236/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:Delivery/cac:DeliveryLocation/cac:Address/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R237': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R237/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:Delivery/cac:DeliveryLocation/cac:Address MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R238': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R238/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:Delivery/cac:DeliveryLocation/cac:Address/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R239': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R239/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:Delivery/cac:DeliveryParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R240': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R240/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:DocumentReference MUST contain exactly one cbc:DocumentTypeCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R241': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R241/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:AdditionalItemProperty MUST contain exactly one cbc:Value.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R242': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R242/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item MUST contain exactly one cac:ClassifiedTaxCategory.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R243': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R243/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R244': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R244/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R245': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R245/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R246': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R246/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:CommodityClassification MUST contain exactly one cbc:ItemClassificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R247': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R247/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item/cac:OriginCountry MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R248': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R248/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:InvoiceLine/cac:Item MUST contain exactly one cbc:Name.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R249': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R249/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:InvoiceLine MUST contain exactly one cac:Price.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R250': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R250/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:InvoiceLine MUST contain exactly one cbc:InvoicedQuantity.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R251': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R251/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:InvoiceLine MUST contain exactly one cbc:LineExtensionAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R252': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R252/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:LegalMonetaryTotal MUST contain exactly one cbc:LineExtensionAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R253': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R253/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:LegalMonetaryTotal MUST contain exactly one cbc:TaxExclusiveAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R254': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R254/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:LegalMonetaryTotal MUST contain exactly one cbc:TaxInclusiveAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R255': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R255/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:PayeeParty/cac:PartyLegalEntity MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R256': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R256/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:PayeeParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R257': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R257/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:PaymentMeans/cac:PayeeFinancialAccount/cac:FinancialInstitutionBranch MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R258': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R258/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:PaymentMeans/cac:PayeeFinancialAccount MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R259': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R259/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:PaymentMeans/cac:PaymentMandate/cac:PayerFinancialAccount MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R260': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R260/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice/cac:PaymentTerms MUST contain exactly one cbc:Note.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R261': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R261/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty MUST contain exactly one cac:PartyName.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R262': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R262/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty MUST contain exactly one cac:PartyTaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R263': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R263/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty/cac:PartyTaxScheme/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R264': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R264/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty/cac:PartyTaxScheme MUST contain exactly one cbc:CompanyID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R265': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R265/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty MUST contain exactly one cac:PostalAddress.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R266': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R266/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty/cac:PostalAddress/cac:AddressLine MUST contain exactly one cbc:Line.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R267': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R267/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty/cac:PostalAddress MUST contain exactly one cac:Country.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R268': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R268/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxRepresentativeParty/cac:PostalAddress/cac:Country MUST contain exactly one cbc:IdentificationCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R269': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R269/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory MUST contain exactly one cac:TaxScheme.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R270': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R270/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cac:TaxScheme MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R271': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R271/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory MUST contain exactly one cbc:ID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R272': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R272/',
    family: 'PEPPOL-EN16931-R',
    message:
      'ubl-invoice:Invoice/cac:TaxTotal/cac:TaxSubtotal MUST contain exactly one cbc:TaxableAmount.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R273': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R273/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice MUST contain exactly one cbc:CustomizationID.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R274': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R274/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice MUST contain exactly one cbc:DocumentCurrencyCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R275': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R275/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice MUST contain exactly one cbc:InvoiceTypeCode.',
    severity: 'fatal',
  },
  'PEPPOL-EN16931-R276': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R276/',
    family: 'PEPPOL-EN16931-R',
    message: 'ubl-invoice:Invoice MUST contain exactly one cbc:ProfileID.',
    severity: 'fatal',
  },
  'SE-R-001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-001/',
    family: 'national:SE',
    message: 'For Swedish suppliers, Swedish VAT-numbers must consist of 14 characters.',
    severity: 'fatal',
  },
  'SE-R-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-002/',
    family: 'national:SE',
    message:
      'For Swedish suppliers, the Swedish VAT-numbers must have the trailing 12 characters in numeric form',
    severity: 'fatal',
  },
  'SE-R-003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-003/',
    family: 'national:SE',
    message: 'Swedish organisation numbers SHOULD be numeric.',
    severity: 'fatal',
  },
  'SE-R-004': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-004/',
    family: 'national:SE',
    message: 'Swedish organisation numbers consist of 10 characters.',
    severity: 'fatal',
  },
  'SE-R-005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-005/',
    family: 'national:SE',
    message:
      "For Swedish suppliers, when using Seller tax registration identifier, 'Godkänd för F-skatt' must be stated",
    severity: 'fatal',
  },
  'SE-R-006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-006/',
    family: 'national:SE',
    message:
      'For Swedish suppliers invoicing Swedish buyers, only standard VAT rate of 6, 12 or 25 are used',
    severity: 'fatal',
  },
  'SE-R-007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-007/',
    family: 'national:SE',
    message: 'For Swedish suppliers using Plusgiro, the Account ID must be numeric',
    severity: 'warning',
  },
  'SE-R-008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-008/',
    family: 'national:SE',
    message: 'For Swedish suppliers using Bankgiro, the Account ID must be numeric',
    severity: 'warning',
  },
  'SE-R-009': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-009/',
    family: 'national:SE',
    message: 'For Swedish suppliers using Bankgiro, the Account ID must have 7-8 characters',
    severity: 'warning',
  },
  'SE-R-010': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-010/',
    family: 'national:SE',
    message: 'For Swedish suppliers using Plusgiro, the Account ID must have 2-8 characters',
    severity: 'warning',
  },
  'SE-R-011': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-011/',
    family: 'national:SE',
    message:
      'For Swedish suppliers using Swedish Bankgiro or Plusgiro, the proper way to indicate this is to use Code 30 for PaymentMeans and FinancialInstitutionBranch ID with code SE:BANKGIRO or SE:PLUSGIRO',
    severity: 'warning',
  },
  'SE-R-012': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-012/',
    family: 'national:SE',
    message:
      'For domestic transactions between Swedish trading partners, credit transfer SHOULD be indicated by PaymentMeansCode="30"',
    severity: 'warning',
  },
  'SE-R-013': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SE-R-013/',
    family: 'national:SE',
    message:
      'The last digit of a Swedish organization number must be valid according to the Luhn algorithm.',
    severity: 'fatal',
  },
  'SK-R-001': {
    bt: ['BT-3'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-001/',
    family: 'national:SK',
    message:
      'If both supplier and customer are located in Slovakia, and if "Invoice type code" (BT-3) contains the code 384 (Corrected invoice), "Preceding invoice reference" (BG-3) SHOULD be provided at least once.',
    severity: 'warning',
  },
  'SK-R-002': {
    bt: ['BT-35'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-002/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-35 Seller street name shall be provided.',
    severity: 'warning',
  },
  'SK-R-003': {
    bt: ['BT-37'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-003/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-37 Seller city name shall be provided.',
    severity: 'warning',
  },
  'SK-R-004': {
    bt: ['BT-38'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-004/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-38 Seller postal code shall be provided.',
    severity: 'warning',
  },
  'SK-R-005': {
    bt: ['BT-50'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-005/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-50 Buyer street name shall be provided.',
    severity: 'warning',
  },
  'SK-R-006': {
    bt: ['BT-52'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-006/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-52 Buyer city name shall be provided.',
    severity: 'warning',
  },
  'SK-R-007': {
    bt: ['BT-53'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/SK-R-007/',
    family: 'national:SK',
    message: 'For domestic Slovak transactions, BT-53 Buyer postal code shall be provided.',
    severity: 'warning',
  },
  'UBL-DT-01': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-01/',
    family: 'UBL-DT',
    message: 'Amounts shall be decimal up to two fraction digits',
    severity: 'fatal',
  },
  'UBL-DT-06': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-06/',
    family: 'UBL-DT',
    message: 'Binary object elements shall contain the mime code attribute',
    severity: 'fatal',
  },
  'UBL-DT-07': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-07/',
    family: 'UBL-DT',
    message: 'Binary object elements shall contain the file name attribute',
    severity: 'fatal',
  },
  'UBL-SR-04': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-04/',
    family: 'UBL-SR',
    message: 'Invoice object identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-07': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-07/',
    family: 'UBL-SR',
    message:
      'If there is a preceding invoice reference, the preceding invoice number shall be present',
    severity: 'fatal',
  },
  'UBL-SR-12': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-12/',
    family: 'UBL-SR',
    message: 'Seller VAT identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-13': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-13/',
    family: 'UBL-SR',
    message: 'Seller tax registration shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-19': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-19/',
    family: 'UBL-SR',
    message: 'Payee name shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-20': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-20/',
    family: 'UBL-SR',
    message: 'Payee identifier shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-21': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-21/',
    family: 'UBL-SR',
    message:
      'Payee legal registration identifier shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-29': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-29/',
    family: 'UBL-SR',
    message: 'Bank creditor reference shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-43': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-43/',
    family: 'UBL-SR',
    message:
      'Scheme identifier shall only be used for invoiced object (document type code with value 130 or 50)',
    severity: 'fatal',
  },
  'UBL-SR-44': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-44/',
    family: 'UBL-SR',
    message:
      'An Invoice may only have one unique PaymentID, but the PaymentID may be used for multiple PaymentMeans',
    severity: 'fatal',
  },
  'UBL-SR-47': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-47/',
    family: 'UBL-SR',
    message: 'When there are more than one payment means code, they shall be equal',
    severity: 'fatal',
  },
  'UBL-SR-53': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-53/',
    family: 'UBL-SR',
    message:
      'CompanyID (VAT Identifier) must be stated when providing the PartyTaxScheme/TaxScheme/ID.',
    severity: 'fatal',
  },
};

/**
 * Rules that are commented out in the pinned Schematron and therefore never evaluated.
 *
 * They keep their official test files upstream, so they are recorded rather than dropped: a
 * release that brings one back turns into a visible diff here.
 *
 * @example
 * ```ts
 * SPEC_DISABLED_RULE_IDS; // ["PEPPOL-COMMON-R048"]
 * ```
 */
export const SPEC_DISABLED_RULE_IDS: readonly string[] = ['PEPPOL-COMMON-R048'];
