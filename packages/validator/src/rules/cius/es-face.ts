/**
 * The rules of CIUS-ES-FACE 1.0.0, the CIUS for EN 16931 invoices sent to Spanish public
 * administrations through FACe, wired into `esFaceRuleset`.
 *
 * The CIUS is a document, not a Schematron: there is no official artefact or test corpus to
 * port, so the `ES-FACE-R*` ids and messages are this library's. Each rule cites the part of
 * the CIUS it comes from:
 *
 * - "Codes and identifiers" and "Cardinality" (pp. 1-2): `R001`-`R003`.
 * - "Business Terms", BT-10 (pp. 2-3): `R004`-`R007`, the DIR3 units of the buyer reference.
 * - "Value domain for an element" (pp. 4-19): the lengths `R101`-`R183` and the decimals
 *   `R201`-`R209`.
 *
 * Two readings of the value-domain table are deliberate. Amounts keep EN 16931's two
 * fraction digits (`BR-DEC-*`): a CIUS may only restrict the norm, and FACe asks for two
 * decimals in its own guidance, so the table's "up to 8 decimals" is applied only where EN 16931
 * sets no limit (percentages, VAT rates, prices and the price base quantity). Post codes are
 * limited to 10 characters, not digits, since FACe's own samples carry foreign post codes such as
 * `00000 AB`. The table's errata are ignored: BT-132 is an identifier although the table says
 * "Double", BT-90 is listed twice, and BT-111's two decimals are `BR-DEC-15` already.
 */
import type { ModelPath } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule, Verdict } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';
import { normalizeSpace } from '../../engine/selectors';

/** The rule family of every CIUS-ES-FACE rule. */
const FAMILY = 'cius:ES-FACE';

/** The invoice type codes BT-3 may take: commercial invoice and corrected invoice. */
const TYPE_CODES: ReadonlySet<string> = new Set(['380', '384']);

/** The mime codes BT-125-1 may take. */
const MIME_CODES: ReadonlySet<string> = new Set(['application/pdf', 'text/html']);

/** The DIR3 roles BT-10 must carry: accounting office, managing office, executing office. */
const MANDATORY_ROLES = ['01', '02', '03'] as const;

/** A DIR3 role, `01` to `09`. */
const DIR3_ROLE = /^0[1-9]$/;

/** A DIR3 unit code. */
const DIR3_CODE = /^[0-9A-Za-z]+$/;

/** The most fraction digits the CIUS allows for the numbers EN 16931 does not limit. */
const MAX_FRACTION_DIGITS = 8;

/**
 * One unit of the buyer reference: `ID|CODE|`.
 *
 * @example
 * ```ts
 * const unit: Dir3Unit = { code: 'EA4503152', role: '01' };
 * ```
 */
export interface Dir3Unit {
  /** The DIR3 code of the unit. */
  readonly code: string;
  /** The role of the unit, `01` to `09`. */
  readonly role: string;
}

/**
 * Reads the DIR3 units of a buyer reference (BT-10): pairs of a role and a code, each followed
 * by `|`. The final `|` may be missing, which `ES-FACE-R007` reports on its own.
 *
 * @param value - The buyer reference, after `normalize-space()`.
 * @returns The units in document order, or `undefined` when the value is not a list of units
 *   with roles `01` to `09`, alphanumeric codes and no role twice.
 * @example
 * ```ts
 * parseDir3Units('01|EA4503152|02|EA3000128|03|E14921301|');
 * // [{ role: '01', code: 'EA4503152' }, { role: '02', ... }, { role: '03', ... }]
 * ```
 */
export function parseDir3Units(value: string): readonly Dir3Unit[] | undefined {
  const segments = (value.endsWith('|') ? value.slice(0, -1) : value).split('|');
  const units: Dir3Unit[] = [];
  const roles = new Set<string>();
  let role: string | undefined;
  for (const segment of segments) {
    if (role === undefined) {
      role = segment;
      continue;
    }
    if (!DIR3_ROLE.test(role) || !DIR3_CODE.test(segment) || roles.has(role)) {
      return undefined;
    }
    roles.add(role);
    units.push({ code: segment, role });
    role = undefined;
  }
  return role === undefined ? units : undefined;
}

/**
 * The buyer reference after `normalize-space()`, when it is present and not blank.
 *
 * @param document - The document.
 * @param document.buyerReference - BT-10.
 * @returns The value, or `undefined`.
 */
function buyerReference(document: { readonly buyerReference?: string }): string | undefined {
  const value = normalizeSpace(document.buyerReference);
  return value === '' ? undefined : value;
}

/**
 * Selects the aggregates at a `DocumentPaths` key, where `line[]` stands for the lines of
 * either document kind.
 *
 * @param view - The document view.
 * @param key - The key.
 * @returns The hits.
 */
function select(view: DocumentView, key: string): readonly Hit<object>[] {
  return view.select(
    key.replace(/^line\[\]/, view.kind === 'Invoice' ? 'invoiceLine[]' : 'creditNoteLine[]'),
  );
}

/** A text value found under a node, with its path relative to the node. */
interface Found {
  readonly path: ModelPath;
  readonly value: string;
}

/**
 * The text values under a node along a relative path. Arrays met on the way, or at the end, fan
 * out, as `selectPath()` does.
 *
 * @param node - The node.
 * @param path - The property names to follow.
 * @returns The values, in document order.
 */
function textsAt(node: unknown, path: readonly string[]): Found[] {
  let found: { readonly path: ModelPath; readonly value: unknown }[] = [{ path: [], value: node }];
  for (const prop of [...path, undefined]) {
    found = found.flatMap((entry) => {
      const fanned = Array.isArray(entry.value)
        ? entry.value.map((value: unknown, index) => ({ path: [...entry.path, index], value }))
        : [entry];
      return prop === undefined
        ? fanned
        : fanned.flatMap((item) =>
            typeof item.value === 'object' && item.value !== null
              ? [
                  {
                    path: [...item.path, prop],
                    value: (item.value as Record<string, unknown>)[prop],
                  },
                ]
              : [],
          );
    });
  }
  return found.flatMap((entry) =>
    typeof entry.value === 'string' ? [{ path: entry.path, value: entry.value }] : [],
  );
}

/**
 * `string-length(x)`: the number of characters (code points).
 *
 * @param value - The text.
 * @returns The length.
 */
function stringLength(value: string): number {
  return Array.from(value).length;
}

/**
 * The `normalize-space()` of a property of a node, for the row filters.
 *
 * @param node - The node.
 * @param path - The property names to follow.
 * @returns The normalized text; empty when absent.
 */
function normAt(node: unknown, path: readonly string[]): string {
  return normalizeSpace(textsAt(node, path)[0]?.value);
}

/**
 * Whether a party identification is the bank assigned creditor identifier (BT-90).
 *
 * @param identification - The party identification.
 * @returns Whether its scheme is `SEPA`.
 */
function isSepa(identification: object): boolean {
  return normAt(identification, ['id', 'schemeId']) === 'SEPA';
}

/**
 * Whether an additional document reference is the invoiced object identifier (BT-18).
 *
 * @param reference - The additional document reference.
 * @returns Whether its document type code is `130`.
 */
function isInvoicedObject(reference: object): boolean {
  return normAt(reference, ['documentTypeCode']) === '130';
}

/**
 * Whether a party tax scheme is the VAT one.
 *
 * @param scheme - The party tax scheme.
 * @returns Whether its tax scheme id is `VAT`.
 */
function isVat(scheme: object): boolean {
  return normAt(scheme, ['taxScheme', 'id']) === 'VAT';
}

/** Property paths relative to an aggregate; at least one. */
type Parts = readonly [readonly string[], ...(readonly string[])[]];

/**
 * One line of the CIUS value-domain table: the length of a business term, or of business terms
 * concatenated.
 */
interface LengthLimit {
  /** The business terms. */
  readonly bt: readonly string[];
  /** Which aggregates the limit applies to, as `DocumentPaths` keys (`line[]` for lines). */
  readonly context: readonly string[];
  /** Restricts the aggregates, e.g. to the party identifications that are not BT-90. */
  readonly filter?: (node: object) => boolean;
  /** The rule id. */
  readonly id: string;
  /** What is measured, for the message. */
  readonly label: string;
  /** The most characters. */
  readonly max: number;
  /** The fewest characters of the first part, when the CIUS sets a minimum. */
  readonly min?: number;
  /**
   * The parts, as property paths relative to the aggregate. With one part each value is
   * measured on its own, and a failure points at it; with several, the lengths of every value
   * are added up, and a failure points at the aggregate.
   */
  readonly parts: Parts;
}

const DOCUMENT = ['document'];
const SUPPLIER = 'accountingSupplierParty.party';
const CUSTOMER = 'accountingCustomerParty.party';
const ADDRESS_LINES: Parts = [['streetName'], ['additionalStreetName'], ['addressLine', 'line']];
const IDENTIFIER: Parts = [
  ['id', 'value'],
  ['id', 'schemeId'],
];
const COMPANY_ID: Parts = [
  ['companyId', 'value'],
  ['companyId', 'schemeId'],
];
const ENDPOINT: Parts = [
  ['endpointId', 'value'],
  ['endpointId', 'schemeId'],
];
const REASONS: Parts = [['allowanceChargeReason'], ['allowanceChargeReasonCode']];

/**
 * The address rows of a party: lines 1 to 3 together, city, post code and country subdivision.
 *
 * @param ids - The four rule ids.
 * @param context - The address key.
 * @param bt - The business terms: lines 1, 2 and 3, city, post code, subdivision.
 * @param who - Whose address, for the messages.
 * @returns The rows.
 */
function addressRows(
  ids: readonly [string, string, string, string],
  context: string,
  bt: readonly [string, string, string, string, string, string],
  who: string,
): LengthLimit[] {
  return [
    {
      bt: bt.slice(0, 3),
      context: [context],
      id: ids[0],
      label: `${who} address lines 1 to 3 (${bt.slice(0, 3).join(', ')}) together`,
      max: 80,
      parts: ADDRESS_LINES,
    },
    {
      bt: [bt[3]],
      context: [context],
      id: ids[1],
      label: `${who} city (${bt[3]})`,
      max: 40,
      parts: [['cityName']],
    },
    {
      bt: [bt[4]],
      context: [context],
      id: ids[2],
      label: `${who} post code (${bt[4]})`,
      max: 10,
      parts: [['postalZone']],
    },
    {
      bt: [bt[5]],
      context: [context],
      id: ids[3],
      label: `${who} country subdivision (${bt[5]})`,
      max: 20,
      parts: [['countrySubentity']],
    },
  ];
}

/**
 * The contact rows of a party: contact point, telephone and email.
 *
 * @param ids - The three rule ids.
 * @param context - The contact key.
 * @param bt - The business terms: point, telephone, email.
 * @param who - Whose contact, for the messages.
 * @returns The rows.
 */
function contactRows(
  ids: readonly [string, string, string],
  context: string,
  bt: readonly [string, string, string],
  who: string,
): LengthLimit[] {
  return [
    {
      bt: [bt[0]],
      context: [context],
      id: ids[0],
      label: `${who} contact point (${bt[0]})`,
      max: 40,
      parts: [['name']],
    },
    {
      bt: [bt[1]],
      context: [context],
      id: ids[1],
      label: `${who} contact telephone number (${bt[1]})`,
      max: 15,
      parts: [['telephone']],
    },
    {
      bt: [bt[2]],
      context: [context],
      id: ids[2],
      label: `${who} contact email address (${bt[2]})`,
      max: 60,
      parts: [['electronicMail']],
    },
  ];
}

/** The CIUS value-domain table, in its order (pp. 4-19). */
export const LENGTH_LIMITS: readonly LengthLimit[] = Object.freeze([
  // Document level
  {
    bt: ['BT-1'],
    context: DOCUMENT,
    id: 'ES-FACE-R101',
    label: 'The Invoice number (BT-1)',
    max: 20,
    parts: [['id']],
  },
  {
    bt: ['BT-7'],
    context: DOCUMENT,
    id: 'ES-FACE-R102',
    label: 'The Value added tax point date (BT-7)',
    max: 250,
    parts: [['taxPointDate']],
  },
  {
    bt: ['BT-8'],
    context: ['invoicePeriod'],
    id: 'ES-FACE-R103',
    label: 'The Value added tax point date code (BT-8)',
    max: 250,
    parts: [['descriptionCode']],
  },
  {
    bt: ['BT-11'],
    context: ['projectReference'],
    id: 'ES-FACE-R104',
    label: 'The Project reference (BT-11)',
    max: 20,
    parts: [['id']],
  },
  {
    bt: ['BT-12'],
    context: ['contractDocumentReference'],
    id: 'ES-FACE-R105',
    label: 'The Contract reference (BT-12)',
    max: 20,
    parts: [['id']],
  },
  {
    bt: ['BT-13'],
    context: ['orderReference'],
    id: 'ES-FACE-R106',
    label: 'The Purchase order reference (BT-13)',
    max: 20,
    parts: [['id']],
  },
  {
    bt: ['BT-14'],
    context: ['orderReference'],
    id: 'ES-FACE-R107',
    label: 'The Sales order reference (BT-14)',
    max: 20,
    parts: [['salesOrderId']],
  },
  {
    bt: ['BT-15'],
    context: ['receiptDocumentReference'],
    id: 'ES-FACE-R108',
    label: 'The Receiving advice reference (BT-15)',
    max: 250,
    parts: [['id']],
  },
  {
    bt: ['BT-16'],
    context: ['despatchDocumentReference'],
    id: 'ES-FACE-R109',
    label: 'The Despatch advice reference (BT-16)',
    max: 30,
    parts: [['id']],
  },
  {
    bt: ['BT-17'],
    context: ['originatorDocumentReference'],
    id: 'ES-FACE-R110',
    label: 'The Tender or lot reference (BT-17)',
    max: 250,
    parts: [['id']],
  },
  {
    bt: ['BT-18'],
    context: ['additionalDocumentReference[]'],
    filter: isInvoicedObject,
    id: 'ES-FACE-R111',
    label: 'The Invoiced object identifier (BT-18)',
    max: 250,
    parts: [['id', 'value']],
  },
  {
    bt: ['BT-18-1'],
    context: ['additionalDocumentReference[]'],
    filter: isInvoicedObject,
    id: 'ES-FACE-R112',
    label: 'The Invoiced object identifier scheme identifier (BT-18-1)',
    max: 250,
    parts: [['id', 'schemeId']],
  },
  {
    bt: ['BT-19'],
    context: DOCUMENT,
    id: 'ES-FACE-R113',
    label: 'The Buyer accounting reference (BT-19)',
    max: 60,
    parts: [['accountingCost']],
  },
  {
    bt: ['BT-20'],
    context: ['paymentTerms'],
    id: 'ES-FACE-R114',
    label: 'The Payment terms (BT-20)',
    max: 2500,
    parts: [['note']],
  },
  {
    bt: ['BT-21', 'BT-22'],
    context: DOCUMENT,
    id: 'ES-FACE-R115',
    label: 'Each Invoice note (BT-22), with its subject code (BT-21),',
    max: 2500,
    parts: [['note']],
  },
  {
    bt: ['BT-23'],
    context: DOCUMENT,
    id: 'ES-FACE-R116',
    label: 'The Business process type (BT-23)',
    max: 250,
    parts: [['profileId']],
  },
  {
    bt: ['BT-24'],
    context: DOCUMENT,
    id: 'ES-FACE-R117',
    label: 'The Specification identifier (BT-24)',
    max: 250,
    parts: [['customizationId']],
  },
  {
    bt: ['BT-25'],
    context: ['billingReference[].invoiceDocumentReference'],
    id: 'ES-FACE-R118',
    label: 'The Preceding Invoice number (BT-25)',
    max: 20,
    parts: [['id']],
  },
  // Seller
  {
    bt: ['BT-27'],
    context: [`${SUPPLIER}.partyLegalEntity`],
    id: 'ES-FACE-R119',
    label: 'The Seller name (BT-27)',
    max: 80,
    parts: [['registrationName']],
  },
  {
    bt: ['BT-28'],
    context: [`${SUPPLIER}.partyName`],
    id: 'ES-FACE-R120',
    label: 'The Seller trading name (BT-28)',
    max: 40,
    parts: [['name']],
  },
  {
    bt: ['BT-29', 'BT-29-1'],
    context: [`${SUPPLIER}.partyIdentification[]`],
    filter: (node) => !isSepa(node),
    id: 'ES-FACE-R121',
    label: 'Each Seller identifier and its scheme identifier (BT-29, BT-29-1) together',
    max: 250,
    parts: IDENTIFIER,
  },
  {
    bt: ['BT-30', 'BT-30-1'],
    context: [`${SUPPLIER}.partyLegalEntity`],
    id: 'ES-FACE-R122',
    label:
      'The Seller legal registration identifier and its scheme identifier (BT-30, BT-30-1) together',
    max: 20,
    parts: COMPANY_ID,
  },
  {
    bt: ['BT-31'],
    context: [`${SUPPLIER}.partyTaxScheme[]`],
    filter: isVat,
    id: 'ES-FACE-R123',
    label: 'The Seller VAT identifier (BT-31)',
    max: 30,
    min: 3,
    parts: [['companyId']],
  },
  {
    bt: ['BT-32'],
    context: [`${SUPPLIER}.partyTaxScheme[]`],
    filter: (node) => !isVat(node),
    id: 'ES-FACE-R124',
    label: 'The Seller tax registration identifier (BT-32)',
    max: 250,
    parts: [['companyId']],
  },
  {
    bt: ['BT-33'],
    context: [`${SUPPLIER}.partyLegalEntity`],
    id: 'ES-FACE-R125',
    label: 'The Seller additional legal information (BT-33)',
    max: 20,
    parts: [['companyLegalForm']],
  },
  {
    bt: ['BT-34', 'BT-34-1'],
    context: [SUPPLIER],
    id: 'ES-FACE-R126',
    label: 'The Seller electronic address and its scheme identifier (BT-34, BT-34-1) together',
    max: 250,
    parts: ENDPOINT,
  },
  ...addressRows(
    ['ES-FACE-R127', 'ES-FACE-R128', 'ES-FACE-R129', 'ES-FACE-R130'],
    `${SUPPLIER}.postalAddress`,
    ['BT-35', 'BT-36', 'BT-162', 'BT-37', 'BT-38', 'BT-39'],
    'The Seller',
  ),
  ...contactRows(
    ['ES-FACE-R131', 'ES-FACE-R132', 'ES-FACE-R133'],
    `${SUPPLIER}.contact`,
    ['BT-41', 'BT-42', 'BT-43'],
    'The Seller',
  ),
  // Buyer
  {
    bt: ['BT-44'],
    context: [`${CUSTOMER}.partyLegalEntity`],
    id: 'ES-FACE-R134',
    label: 'The Buyer name (BT-44)',
    max: 80,
    parts: [['registrationName']],
  },
  {
    bt: ['BT-45'],
    context: [`${CUSTOMER}.partyName`],
    id: 'ES-FACE-R135',
    label: 'The Buyer trading name (BT-45)',
    max: 40,
    parts: [['name']],
  },
  {
    bt: ['BT-46', 'BT-46-1'],
    context: [`${CUSTOMER}.partyIdentification`],
    id: 'ES-FACE-R136',
    label: 'The Buyer identifier and its scheme identifier (BT-46, BT-46-1) together',
    max: 250,
    parts: IDENTIFIER,
  },
  {
    bt: ['BT-47', 'BT-47-1'],
    context: [`${CUSTOMER}.partyLegalEntity`],
    id: 'ES-FACE-R137',
    label:
      'The Buyer legal registration identifier and its scheme identifier (BT-47, BT-47-1) together',
    max: 20,
    parts: COMPANY_ID,
  },
  {
    bt: ['BT-48'],
    context: [`${CUSTOMER}.partyTaxScheme`],
    id: 'ES-FACE-R138',
    label: 'The Buyer VAT identifier (BT-48)',
    max: 30,
    min: 3,
    parts: [['companyId']],
  },
  {
    bt: ['BT-49', 'BT-49-1'],
    context: [CUSTOMER],
    id: 'ES-FACE-R139',
    label: 'The Buyer electronic address and its scheme identifier (BT-49, BT-49-1) together',
    max: 250,
    parts: ENDPOINT,
  },
  ...addressRows(
    ['ES-FACE-R140', 'ES-FACE-R141', 'ES-FACE-R142', 'ES-FACE-R143'],
    `${CUSTOMER}.postalAddress`,
    ['BT-50', 'BT-51', 'BT-163', 'BT-52', 'BT-53', 'BT-54'],
    'The Buyer',
  ),
  ...contactRows(
    ['ES-FACE-R144', 'ES-FACE-R145', 'ES-FACE-R146'],
    `${CUSTOMER}.contact`,
    ['BT-56', 'BT-57', 'BT-58'],
    'The Buyer',
  ),
  // Payee
  {
    bt: ['BT-59'],
    context: ['payeeParty.partyName'],
    id: 'ES-FACE-R147',
    label: 'The Payee name (BT-59)',
    max: 80,
    parts: [['name']],
  },
  {
    bt: ['BT-60', 'BT-60-1'],
    context: ['payeeParty.partyIdentification'],
    filter: (node) => !isSepa(node),
    id: 'ES-FACE-R148',
    label: 'The Payee identifier and its scheme identifier (BT-60, BT-60-1) together',
    max: 30,
    min: 3,
    parts: IDENTIFIER,
  },
  {
    bt: ['BT-61', 'BT-61-1'],
    context: ['payeeParty.partyLegalEntity'],
    id: 'ES-FACE-R149',
    label:
      'The Payee legal registration identifier and its scheme identifier (BT-61, BT-61-1) together',
    max: 30,
    parts: COMPANY_ID,
  },
  // Seller tax representative
  {
    bt: ['BT-62'],
    context: ['taxRepresentativeParty.partyName'],
    id: 'ES-FACE-R150',
    label: 'The Seller tax representative name (BT-62)',
    max: 80,
    parts: [['name']],
  },
  {
    bt: ['BT-63'],
    context: ['taxRepresentativeParty.partyTaxScheme'],
    id: 'ES-FACE-R151',
    label: 'The Seller tax representative VAT identifier (BT-63)',
    max: 30,
    min: 3,
    parts: [['companyId']],
  },
  ...addressRows(
    ['ES-FACE-R152', 'ES-FACE-R153', 'ES-FACE-R154', 'ES-FACE-R155'],
    'taxRepresentativeParty.postalAddress',
    ['BT-64', 'BT-65', 'BT-164', 'BT-66', 'BT-67', 'BT-68'],
    'The Tax representative',
  ),
  // Delivery
  {
    bt: ['BT-70'],
    context: ['delivery.deliveryParty.partyName'],
    id: 'ES-FACE-R156',
    label: 'The Deliver to party name (BT-70)',
    max: 40,
    parts: [['name']],
  },
  {
    bt: ['BT-71'],
    context: ['delivery.deliveryLocation'],
    id: 'ES-FACE-R157',
    label: 'The Deliver to location identifier (BT-71)',
    max: 10,
    parts: [['id', 'value']],
  },
  {
    bt: ['BT-71-1'],
    context: ['delivery.deliveryLocation'],
    id: 'ES-FACE-R158',
    label: 'The Deliver to location identifier scheme identifier (BT-71-1)',
    max: 2500,
    parts: [['id', 'schemeId']],
  },
  ...addressRows(
    ['ES-FACE-R159', 'ES-FACE-R160', 'ES-FACE-R161', 'ES-FACE-R162'],
    'delivery.deliveryLocation.address',
    ['BT-75', 'BT-76', 'BT-165', 'BT-77', 'BT-78', 'BT-79'],
    'The Deliver to',
  ),
  // Payment instructions
  {
    bt: ['BT-82'],
    context: ['paymentMeans[].paymentMeansCode'],
    id: 'ES-FACE-R163',
    label: 'The Payment means text (BT-82)',
    max: 2500,
    parts: [['name']],
  },
  {
    bt: ['BT-83'],
    context: ['paymentMeans[]'],
    id: 'ES-FACE-R164',
    label: 'The Remittance information (BT-83)',
    max: 60,
    parts: [['paymentId']],
  },
  {
    bt: ['BT-84'],
    context: ['paymentMeans[].payeeFinancialAccount'],
    id: 'ES-FACE-R165',
    label: 'The Payment account identifier (BT-84)',
    max: 34,
    min: 5,
    parts: [['id']],
  },
  {
    bt: ['BT-85'],
    context: ['paymentMeans[].payeeFinancialAccount'],
    id: 'ES-FACE-R166',
    label: 'The Payment account name (BT-85)',
    max: 250,
    parts: [['name']],
  },
  {
    bt: ['BT-86'],
    context: ['paymentMeans[].payeeFinancialAccount.financialInstitutionBranch'],
    id: 'ES-FACE-R167',
    label: 'The Payment service provider identifier (BT-86)',
    max: 60,
    parts: [['id']],
  },
  {
    bt: ['BT-87'],
    context: ['paymentMeans[].cardAccount'],
    id: 'ES-FACE-R168',
    label: 'The Payment card primary account number (BT-87)',
    max: 250,
    parts: [['primaryAccountNumberId']],
  },
  {
    bt: ['BT-88'],
    context: ['paymentMeans[].cardAccount'],
    id: 'ES-FACE-R169',
    label: 'The Payment card holder name (BT-88)',
    max: 250,
    parts: [['holderName']],
  },
  {
    bt: ['BT-89'],
    context: ['paymentMeans[].paymentMandate'],
    id: 'ES-FACE-R170',
    label: 'The Mandate reference identifier (BT-89)',
    max: 250,
    parts: [['id']],
  },
  {
    bt: ['BT-90'],
    context: [`${SUPPLIER}.partyIdentification[]`, 'payeeParty.partyIdentification'],
    filter: isSepa,
    id: 'ES-FACE-R171',
    label: 'The Bank assigned creditor identifier (BT-90)',
    max: 60,
    parts: [['id', 'value']],
  },
  {
    bt: ['BT-91'],
    context: ['paymentMeans[].paymentMandate.payerFinancialAccount'],
    id: 'ES-FACE-R172',
    label: 'The Debited account identifier (BT-91)',
    max: 34,
    min: 5,
    parts: [['id']],
  },
  // Document level allowances and charges
  {
    bt: ['BT-95', 'BT-102'],
    context: ['allowanceCharge[].taxCategory'],
    id: 'ES-FACE-R173',
    label: 'The Document level allowance or charge VAT category code (BT-95, BT-102)',
    max: 250,
    parts: [['id']],
  },
  {
    bt: ['BT-97', 'BT-98', 'BT-104', 'BT-105'],
    context: ['allowanceCharge[]'],
    id: 'ES-FACE-R174',
    label:
      'The Document level allowance or charge reason and reason code (BT-97, BT-98, BT-104, BT-105) together',
    max: 2500,
    parts: REASONS,
  },
  // VAT breakdown
  {
    bt: ['BT-120'],
    context: ['taxTotal[].taxSubtotal[].taxCategory'],
    id: 'ES-FACE-R175',
    label: 'The VAT exemption reason text (BT-120)',
    max: 250,
    parts: [['taxExemptionReason']],
  },
  {
    bt: ['BT-121'],
    context: ['taxTotal[].taxSubtotal[].taxCategory'],
    id: 'ES-FACE-R176',
    label: 'The VAT exemption reason code (BT-121)',
    max: 250,
    parts: [['taxExemptionReasonCode']],
  },
  // Additional supporting documents
  {
    bt: ['BT-122', 'BT-123', 'BT-124'],
    context: ['additionalDocumentReference[]'],
    filter: (node) => !isInvoicedObject(node),
    id: 'ES-FACE-R177',
    label:
      'The Supporting document reference, description and External document location (BT-122, BT-123, BT-124) together',
    max: 2500,
    parts: [['id', 'value'], ['documentDescription'], ['attachment', 'externalReference', 'uri']],
  },
  {
    bt: ['BT-125-2'],
    context: ['additionalDocumentReference[].attachment.embeddedDocumentBinaryObject'],
    id: 'ES-FACE-R178',
    label: 'The Attached document Filename (BT-125-2)',
    max: 2500,
    parts: [['filename']],
  },
  // Invoice lines
  {
    bt: ['BT-133'],
    context: ['line[]'],
    id: 'ES-FACE-R179',
    label: 'The Invoice line Buyer accounting reference (BT-133)',
    max: 20,
    parts: [['accountingCost']],
  },
  {
    bt: ['BT-139', 'BT-140', 'BT-144', 'BT-145'],
    context: ['line[].allowanceCharge[]'],
    id: 'ES-FACE-R180',
    label:
      'The Invoice line allowance or charge reason and reason code (BT-139, BT-140, BT-144, BT-145) together',
    max: 2500,
    parts: REASONS,
  },
  {
    bt: ['BT-153', 'BT-154'],
    context: ['line[].item'],
    id: 'ES-FACE-R181',
    label: 'The Item name and Item description (BT-153, BT-154) together',
    max: 2500,
    parts: [['name'], ['description']],
  },
  {
    bt: ['BT-157'],
    context: ['line[].item.standardItemIdentification'],
    id: 'ES-FACE-R182',
    label: 'The Item standard identifier (BT-157)',
    max: 20,
    parts: [['id', 'value']],
  },
  {
    bt: [
      'BT-126',
      'BT-127',
      'BT-128',
      'BT-128-1',
      'BT-147',
      'BT-148',
      'BT-149',
      'BT-150',
      'BT-155',
      'BT-156',
      'BT-157-1',
      'BT-158',
      'BT-158-1',
      'BT-158-2',
      'BT-159',
      'BT-160',
      'BT-161',
    ],
    context: ['line[]'],
    id: 'ES-FACE-R183',
    label: 'The line terms of RULE I (BT-126 to BT-161) together',
    max: 2500,
    parts: [
      ['id'],
      ['note'],
      ['documentReference', 'id', 'value'],
      ['documentReference', 'id', 'schemeId'],
      ['price', 'allowanceCharge', 'amount', 'value'],
      ['price', 'allowanceCharge', 'baseAmount', 'value'],
      ['price', 'baseQuantity', 'value'],
      ['price', 'baseQuantity', 'unitCode'],
      ['item', 'sellersItemIdentification', 'id'],
      ['item', 'buyersItemIdentification', 'id'],
      ['item', 'standardItemIdentification', 'id', 'schemeId'],
      ['item', 'commodityClassification', 'itemClassificationCode', 'value'],
      ['item', 'commodityClassification', 'itemClassificationCode', 'listId'],
      ['item', 'commodityClassification', 'itemClassificationCode', 'listVersionId'],
      ['item', 'originCountry', 'identificationCode'],
      ['item', 'additionalItemProperty', 'name'],
      ['item', 'additionalItemProperty', 'value'],
    ],
  },
] satisfies LengthLimit[]);

/** A number the CIUS limits to eight fraction digits where EN 16931 sets no limit. */
interface DecimalLimit {
  /** The business terms. */
  readonly bt: readonly string[];
  /** Which aggregates, as `DocumentPaths` keys (`line[]` for lines). */
  readonly context: string;
  /** The rule id. */
  readonly id: string;
  /** What is measured, for the message. */
  readonly label: string;
  /** The number, as a property path relative to the aggregate. */
  readonly part: readonly string[];
}

/** The numbers of the value-domain table that EN 16931 leaves without a precision. */
export const DECIMAL_LIMITS: readonly DecimalLimit[] = Object.freeze([
  {
    bt: ['BT-94', 'BT-101'],
    context: 'allowanceCharge[]',
    id: 'ES-FACE-R201',
    label: 'The Document level allowance or charge percentage (BT-94, BT-101)',
    part: ['multiplierFactorNumeric'],
  },
  {
    bt: ['BT-96', 'BT-103'],
    context: 'allowanceCharge[].taxCategory',
    id: 'ES-FACE-R202',
    label: 'The Document level allowance or charge VAT rate (BT-96, BT-103)',
    part: ['percent'],
  },
  {
    bt: ['BT-119'],
    context: 'taxTotal[].taxSubtotal[].taxCategory',
    id: 'ES-FACE-R203',
    label: 'The VAT category rate (BT-119)',
    part: ['percent'],
  },
  {
    bt: ['BT-138', 'BT-143'],
    context: 'line[].allowanceCharge[]',
    id: 'ES-FACE-R204',
    label: 'The Invoice line allowance or charge percentage (BT-138, BT-143)',
    part: ['multiplierFactorNumeric'],
  },
  {
    bt: ['BT-152'],
    context: 'line[].item.classifiedTaxCategory',
    id: 'ES-FACE-R205',
    label: 'The Invoiced item VAT rate (BT-152)',
    part: ['percent'],
  },
  {
    bt: ['BT-146'],
    context: 'line[].price',
    id: 'ES-FACE-R206',
    label: 'The Item net price (BT-146)',
    part: ['priceAmount', 'value'],
  },
  {
    bt: ['BT-147'],
    context: 'line[].price.allowanceCharge',
    id: 'ES-FACE-R207',
    label: 'The Item price discount (BT-147)',
    part: ['amount', 'value'],
  },
  {
    bt: ['BT-148'],
    context: 'line[].price.allowanceCharge',
    id: 'ES-FACE-R208',
    label: 'The Item gross price (BT-148)',
    part: ['baseAmount', 'value'],
  },
  {
    bt: ['BT-149'],
    context: 'line[].price',
    id: 'ES-FACE-R209',
    label: 'The Item price base quantity (BT-149)',
    part: ['baseQuantity', 'value'],
  },
] satisfies DecimalLimit[]);

/**
 * The message of a length limit.
 *
 * @param limit - The row.
 * @returns The message.
 */
function lengthMessage(limit: LengthLimit): string {
  const bound =
    limit.min === undefined
      ? `shall not exceed ${String(limit.max)} characters`
      : `shall have between ${String(limit.min)} and ${String(limit.max)} characters`;
  return `${limit.label} ${bound}.`;
}

/**
 * Judges one aggregate against a length limit.
 *
 * @param limit - The row.
 * @param node - The aggregate.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function judgeLength(limit: LengthLimit, node: object, ctx: RuleContext): Verdict {
  const [first, ...others] = limit.parts;
  const head = textsAt(node, first);
  const tooShort = head.find((text) => stringLength(text.value) < (limit.min ?? 0));
  if (tooShort !== undefined) {
    return ctx.fail({ at: tooShort.path, data: { min: String(limit.min) } });
  }
  if (others.length === 0) {
    const tooLong = head.find((text) => stringLength(text.value) > limit.max);
    return (
      tooLong === undefined || ctx.fail({ at: tooLong.path, data: { max: String(limit.max) } })
    );
  }
  const values = [head, ...others.map((part) => textsAt(node, part))].flat();
  const length = values.reduce((sum, text) => sum + stringLength(text.value), 0);
  return (
    length <= limit.max || ctx.fail({ data: { length: String(length), max: String(limit.max) } })
  );
}

/**
 * The rule of a length limit.
 *
 * @param limit - The row.
 * @returns The rule.
 */
function lengthRule(limit: LengthLimit): Rule {
  return rule.custom(limit.id, {
    bt: limit.bt,
    context: (view: DocumentView) =>
      limit.context
        .flatMap((key) => select(view, key))
        .filter((hit) => limit.filter?.(hit.node) ?? true),
    family: FAMILY,
    message: lengthMessage(limit),
    severity: 'fatal',
    test: (node: object, ctx: RuleContext) => judgeLength(limit, node, ctx),
  });
}

/**
 * The rule of a decimal limit.
 *
 * @param limit - The row.
 * @returns The rule.
 */
function decimalRule(limit: DecimalLimit): Rule {
  return rule.custom(limit.id, {
    bt: limit.bt,
    context: (view: DocumentView) => select(view, limit.context),
    family: FAMILY,
    message: `${limit.label} shall have at most ${String(MAX_FRACTION_DIGITS)} decimals.`,
    severity: 'fatal',
    test: (node: object, ctx: RuleContext) => {
      const tooPrecise = textsAt(node, limit.part).find(
        (found) => ctx.fractionDigits(found.value) > MAX_FRACTION_DIGITS,
      );
      return tooPrecise === undefined || ctx.fail({ at: tooPrecise.path });
    },
  });
}

/** Every CIUS-ES-FACE rule, in id order. */
export const rules: readonly Rule[] = Object.freeze([
  rule.custom('ES-FACE-R001', {
    at: 'document',
    bt: ['BT-3'],
    family: FAMILY,
    message:
      'The Invoice type code (BT-3) shall be 380 (commercial invoice) or 384 (corrected invoice).',
    severity: 'fatal',
    test: (document, ctx) => {
      const [prop, code] =
        document.kind === 'Invoice'
          ? (['invoiceTypeCode', document.invoiceTypeCode] as const)
          : (['creditNoteTypeCode', document.creditNoteTypeCode] as const);
      return code === undefined || TYPE_CODES.has(ctx.normSpace(code)) || ctx.fail({ at: [prop] });
    },
  }),
  rule.custom('ES-FACE-R002', {
    at: 'additionalDocumentReference[].attachment',
    bt: ['BT-125-1'],
    family: FAMILY,
    message: 'The Attached document Mime code (BT-125-1) shall be text/html or application/pdf.',
    severity: 'fatal',
    test: (attachment, ctx) => {
      const mimeCode = attachment.embeddedDocumentBinaryObject?.mimeCode;
      return (
        mimeCode === undefined ||
        MIME_CODES.has(ctx.normSpace(mimeCode)) ||
        ctx.fail({ at: ['embeddedDocumentBinaryObject', 'mimeCode'] })
      );
    },
  }),
  rule.custom('ES-FACE-R003', {
    at: 'document',
    bt: ['BG-3'],
    family: FAMILY,
    message: 'An Invoice shall have at most one Preceding Invoice Reference (BG-3).',
    severity: 'fatal',
    test: (document, ctx) =>
      (document.billingReference?.length ?? 0) <= 1 || ctx.fail({ at: ['billingReference', 1] }),
  }),
  rule.custom('ES-FACE-R004', {
    at: 'document',
    bt: ['BT-10'],
    family: FAMILY,
    message:
      'An Invoice shall have a Buyer reference (BT-10) with the DIR3 codes of its accounting, managing and executing offices.',
    severity: 'fatal',
    test: (document, ctx) =>
      buyerReference(document) !== undefined || ctx.fail({ at: ['buyerReference'] }),
  }),
  rule.custom('ES-FACE-R005', {
    at: 'document',
    bt: ['BT-10'],
    family: FAMILY,
    message:
      'The Buyer reference (BT-10) shall be a list of DIR3 units "ID|CODE|", with a role from 01 to 09, an alphanumeric code and no role twice.',
    severity: 'fatal',
    test: (document, ctx) => {
      const value = buyerReference(document);
      return (
        value === undefined ||
        parseDir3Units(value) !== undefined ||
        ctx.fail({ at: ['buyerReference'] })
      );
    },
  }),
  rule.custom('ES-FACE-R006', {
    at: 'document',
    bt: ['BT-10'],
    family: FAMILY,
    message:
      'The Buyer reference (BT-10) shall identify the accounting office (01), the managing office (02) and the executing office (03).',
    severity: 'fatal',
    test: (document, ctx) => {
      const value = buyerReference(document);
      const units = value === undefined ? undefined : parseDir3Units(value);
      if (units === undefined) {
        return true;
      }
      const roles = new Set(units.map((unit) => unit.role));
      const missing = MANDATORY_ROLES.filter((role) => !roles.has(role));
      return (
        missing.length === 0 ||
        ctx.fail({ at: ['buyerReference'], data: { missing: missing.join(' ') } })
      );
    },
  }),
  rule.custom('ES-FACE-R007', {
    at: 'document',
    bt: ['BT-10'],
    family: FAMILY,
    message:
      'Each DIR3 unit of the Buyer reference (BT-10) shall end with "|", as in "01|EA4503152|".',
    severity: 'fatal',
    test: (document, ctx) => {
      const value = buyerReference(document);
      return (
        value === undefined ||
        parseDir3Units(value) === undefined ||
        value.endsWith('|') ||
        ctx.fail({ at: ['buyerReference'] })
      );
    },
  }),
  ...LENGTH_LIMITS.map(lengthRule),
  ...DECIMAL_LIMITS.map(decimalRule),
]);
