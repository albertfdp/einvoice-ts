/**
 * How the elements of the structure become TypeScript interfaces: which aggregates share one
 * interface, what it is called, and which shared datatype object a basic element with attributes
 * maps to.
 *
 * Structurally identical aggregates (same children, cardinalities and attributes, recursively - see
 * `structuralSignature`) share one interface named by their local name: `Country`, `TaxScheme`,
 * `Contact`. When a local name is used by *different* structures each one is named
 * `<Parent><Local>` (`PriceAllowanceCharge`), except directly under the document root where the
 * local name is kept (`AllowanceCharge`). Two curated maps complete the rule:
 *
 * - {@link NamingMaps.overrides} names a structure explicitly, keyed by a path suffix of local
 *   names (`AccountingSupplierParty/Party` -> `SupplierParty`);
 * - {@link NamingMaps.merges} joins structurally identical aggregates that carry *different* local
 *   names into one interface (`DeliveryLocation/Address` -> `Address`, which the three
 *   `PostalAddress` elements then share).
 *
 * Anything the rule and the maps do not settle - one structure that would get two names, or two
 * structures that would get one - is an error, so a spec bump that changes the tree is reviewed
 * rather than silently renaming the public types.
 */
import type { ElementNode, StructureDocument } from './structure-ir.ts';

import { structuralSignature, walkElements } from './structure-ir.ts';

/** The two document kinds the model covers; also the `kind` discriminant of the model. */
export type DocumentKind = 'CreditNote' | 'Invoice';

/** The shared datatype objects a basic element with attributes becomes (`Amount { value; currencyId }`). */
export type LeafShape =
  | 'Amount'
  | 'BaseQuantity'
  | 'BinaryObject'
  | 'ClassificationCode'
  | 'Identifier'
  | 'PaymentMeansCode'
  | 'Quantity';

/** An attribute of a shared datatype object, as the object declares it. */
export interface LeafShapeAttribute {
  /** Attribute name in the XML, e.g. `unitCode`. */
  readonly name: string;
  /** Whether the object requires it. */
  readonly required: boolean;
}

/** The curated naming decisions the structural rule cannot make on its own. */
export interface NamingMaps {
  /**
   * Path suffix (local names, `/`-separated, optionally starting at the document root) to the
   * interface name every structurally identical aggregate joins, whatever its local name.
   */
  readonly merges: Readonly<Record<string, string>>;
  /** Path suffix to the interface name of the aggregate found there; longest suffix wins. */
  readonly overrides: Readonly<Record<string, string>>;
}

/** One place an aggregate occurs in a document tree. */
export interface ElementOccurrence {
  /** The document the occurrence belongs to. */
  readonly document: DocumentKind;
  /** The element. */
  readonly node: ElementNode;
  /** Local names from the document root down, e.g. `Invoice/AccountingSupplierParty/Party`. */
  readonly path: string;
}

/** The aggregates that share one generated interface. */
export interface InterfaceGroup {
  /** Which documents use the interface (decides the file it is generated into). */
  readonly documents: ReadonlySet<DocumentKind>;
  /** The interface name, e.g. `SupplierParty`. */
  readonly name: string;
  /** Every occurrence, in document order (invoice first, then credit note). */
  readonly occurrences: readonly ElementOccurrence[];
  /** The shared structural signature. */
  readonly signature: string;
}

/** The result of {@link groupInterfaces}. */
export interface InterfaceGroups {
  /** The group of every aggregate element of the documents (the roots are not in it). */
  readonly groupOf: ReadonlyMap<ElementNode, InterfaceGroup>;
  /** The groups, in order of first appearance. */
  readonly groups: readonly InterfaceGroup[];
}

const MODULE = 'scripts/codegen/lib/model-naming.ts';

/**
 * The naming decisions for Peppol BIS Billing 3.0.
 *
 * The overrides cover the local names the structure reuses for different shapes: `Party`
 * (seller and buyer differ in cardinalities and legal entity), `PartyLegalEntity` (three shapes),
 * `AllowanceCharge` (document, line and price level), `TaxCategory` (allowance and VAT breakdown),
 * `InvoicePeriod` (the line period has no VAT date code) and `PaymentMeans` (the credit note adds
 * `PaymentDueDate`). The single merge unifies the four address shapes under `Address`.
 */
export const NAMING_MAPS: NamingMaps = {
  merges: { 'DeliveryLocation/Address': 'Address' },
  overrides: {
    'AccountingCustomerParty/Party': 'CustomerParty',
    'AccountingCustomerParty/Party/PartyLegalEntity': 'CustomerPartyLegalEntity',
    'AccountingSupplierParty/Party': 'SupplierParty',
    'AccountingSupplierParty/Party/PartyLegalEntity': 'SupplierPartyLegalEntity',
    'AllowanceCharge/TaxCategory': 'AllowanceChargeTaxCategory',
    'CreditNote/PaymentMeans': 'CreditNotePaymentMeans',
    'CreditNoteLine/AllowanceCharge': 'LineAllowanceCharge',
    'CreditNoteLine/InvoicePeriod': 'LinePeriod',
    'Invoice/PaymentMeans': 'InvoicePaymentMeans',
    'InvoiceLine/AllowanceCharge': 'LineAllowanceCharge',
    'InvoiceLine/InvoicePeriod': 'LinePeriod',
    'PayeeParty/PartyLegalEntity': 'PayeePartyLegalEntity',
    'Price/AllowanceCharge': 'PriceAllowanceCharge',
    'TaxSubtotal/TaxCategory': 'TaxSubtotalTaxCategory',
  },
};

/**
 * Attribute signature of a basic element, as `structuralSignature` renders it (sorted attribute
 * names, `!` required, `?` optional), to the datatype object it becomes. Required-ness is part of
 * the key, so `InvoicedQuantity` (`@unitCode!`) and `BaseQuantity` (`@unitCode?`) get different
 * objects; the one exception is `Identifier`, which the design pins to `{ value; schemeId? }`
 * whether or not the element requires its scheme.
 */
export const LEAF_SHAPES: Readonly<Record<string, LeafShape>> = {
  '@currencyID!': 'Amount',
  '@filename!@mimeCode!': 'BinaryObject',
  '@listID!@listVersionID?': 'ClassificationCode',
  '@name?': 'PaymentMeansCode',
  '@schemeID!': 'Identifier',
  '@schemeID?': 'Identifier',
  '@unitCode!': 'Quantity',
  '@unitCode?': 'BaseQuantity',
};

/** The attributes each datatype object declares, in the order they are emitted. */
export const LEAF_SHAPE_ATTRIBUTES: Readonly<Record<LeafShape, readonly LeafShapeAttribute[]>> = {
  Amount: [{ name: 'currencyID', required: true }],
  BaseQuantity: [{ name: 'unitCode', required: false }],
  BinaryObject: [
    { name: 'mimeCode', required: true },
    { name: 'filename', required: true },
  ],
  ClassificationCode: [
    { name: 'listID', required: true },
    { name: 'listVersionID', required: false },
  ],
  Identifier: [{ name: 'schemeID', required: false }],
  PaymentMeansCode: [{ name: 'name', required: false }],
  Quantity: [{ name: 'unitCode', required: true }],
};

/** A group while it is being assembled. */
interface MutableGroup {
  forcedName?: string;
  local: string;
  occurrences: ElementOccurrence[];
  signature: string;
}

/**
 * The document kind of a parsed structure, read off its root element.
 *
 * @param document - The parsed structure.
 * @returns `Invoice` or `CreditNote`.
 * @throws {Error} For any other root element.
 * @example
 * ```ts
 * documentKindOf(parseStructure(invoiceXml, options)); // 'Invoice'
 * ```
 */
export function documentKindOf(document: StructureDocument): DocumentKind {
  const { local } = document.root;
  if (local === 'Invoice' || local === 'CreditNote') {
    return local;
  }
  throw new Error(
    `Unsupported document root \`${document.root.term}\`: only ubl:Invoice and ubl:CreditNote are modelled.`,
  );
}

/**
 * The local name of the parent in an occurrence path, or the empty string when the parent is the
 * document root (children of the root keep their own name when disambiguation is needed).
 *
 * @param path - Occurrence path, e.g. `Invoice/InvoiceLine/AllowanceCharge`.
 * @returns The parent's local name, e.g. `InvoiceLine`.
 * @example
 * ```ts
 * parentLocalOf('Invoice/AllowanceCharge'); // ''
 * ```
 */
export function parentLocalOf(path: string): string {
  const segments = path.split('/');
  return segments.length <= 2 ? '' : (segments[segments.length - 2] ?? '');
}

/**
 * The local name of a `prefix:Local` term.
 *
 * @param term - The qualified term.
 * @returns The part after the colon.
 */
function localNameOf(term: string): string {
  return term.slice(term.indexOf(':') + 1);
}

/**
 * The occurrence path of an element: the document kind and the local names down to it,
 * `/`-separated, e.g. `Invoice/AccountingSupplierParty/Party`.
 *
 * @param kind - The document the element belongs to.
 * @param node - The element.
 * @returns The path.
 * @example
 * ```ts
 * occurrencePathOf('Invoice', lineExtensionAmount); // 'Invoice/InvoiceLine/LineExtensionAmount'
 * ```
 */
export function occurrencePathOf(kind: DocumentKind, node: ElementNode): string {
  return [kind, ...node.path.map(localNameOf)].join('/');
}

/**
 * Whether an occurrence path ends with a map key, on segment boundaries.
 *
 * @param path - Occurrence path.
 * @param suffix - Map key, e.g. `TaxSubtotal/TaxAmount`.
 * @returns `true` when the key matches.
 * @example
 * ```ts
 * matchesPathSuffix('Invoice/TaxTotal/TaxAmount', 'TaxTotal/TaxAmount'); // true
 * matchesPathSuffix('Invoice/WithholdingTaxTotal', 'TaxTotal'); // false
 * ```
 */
export function matchesPathSuffix(path: string, suffix: string): boolean {
  return path === suffix || path.endsWith(`/${suffix}`);
}

/**
 * The override for an occurrence path, preferring the longest matching key.
 *
 * @param path - Occurrence path.
 * @param overrides - The override map.
 * @returns The interface name, or `undefined` when no key matches.
 */
function overrideFor(
  path: string,
  overrides: Readonly<Record<string, string>>,
): string | undefined {
  let best: undefined | { key: string; name: string };
  for (const [key, name] of Object.entries(overrides)) {
    if (matchesPathSuffix(path, key) && (best === undefined || key.length > best.key.length)) {
      best = { key, name };
    }
  }
  return best?.name;
}

/**
 * The paths of a group's occurrences, for error messages.
 *
 * @param occurrences - The group's occurrences.
 * @returns The paths, comma-separated.
 */
function pathsOf(occurrences: readonly ElementOccurrence[]): string {
  return occurrences.map((occurrence) => occurrence.path).join(', ');
}

/**
 * Collects every aggregate of the documents into groups of identical structure and local name.
 *
 * @param documents - The parsed structures.
 * @returns The groups, in order of first appearance.
 */
function collectGroups(documents: readonly StructureDocument[]): MutableGroup[] {
  const byKey = new Map<string, MutableGroup>();
  for (const document of documents) {
    const kind = documentKindOf(document);
    walkElements(document.root, (node, parent) => {
      if (parent === undefined || node.ns === 'cbc') {
        return;
      }
      const signature = structuralSignature(node);
      const key = `${node.local} ${signature}`;
      let group = byKey.get(key);
      if (group === undefined) {
        group = { local: node.local, occurrences: [], signature };
        byKey.set(key, group);
      }
      group.occurrences.push({ document: kind, node, path: occurrencePathOf(kind, node) });
    });
  }
  return [...byKey.values()];
}

/**
 * Applies the merge map: every group with the structure found at a key joins one group named by
 * the value.
 *
 * @param groups - The groups by local name and structure.
 * @param merges - The merge map.
 * @returns The groups after merging, keeping the position of the first merged group.
 */
function applyMerges(
  groups: readonly MutableGroup[],
  merges: Readonly<Record<string, string>>,
): MutableGroup[] {
  let result = [...groups];
  for (const [suffix, name] of Object.entries(merges)) {
    const anchor = result.find((group) =>
      group.occurrences.some((occurrence) => matchesPathSuffix(occurrence.path, suffix)),
    );
    if (anchor === undefined) {
      throw new Error(
        `Merge map entry \`${suffix}\` matches no element; remove it from NAMING_MAPS in ${MODULE}.`,
      );
    }
    const members = result.filter((group) => group.signature === anchor.signature);
    const merged: MutableGroup = {
      forcedName: name,
      local: name,
      occurrences: members.flatMap((group) => group.occurrences),
      signature: anchor.signature,
    };
    result = result.flatMap((group) => {
      if (group === members[0]) {
        return [merged];
      }
      return members.includes(group) ? [] : [group];
    });
  }
  return result;
}

/**
 * Names one group by the rule (override, unique local name, or `<Parent><Local>`).
 *
 * @param group - The group.
 * @param uniqueLocal - Whether no other group has this local name.
 * @param overrides - The override map.
 * @returns The interface name.
 */
function nameOf(
  group: MutableGroup,
  uniqueLocal: boolean,
  overrides: Readonly<Record<string, string>>,
): string {
  if (group.forcedName !== undefined) {
    return group.forcedName;
  }
  const candidates = new Set(
    group.occurrences.map(
      (occurrence) =>
        overrideFor(occurrence.path, overrides) ??
        `${uniqueLocal ? '' : parentLocalOf(occurrence.path)}${group.local}`,
    ),
  );
  const [first, ...rest] = candidates;
  if (first === undefined || rest.length > 0) {
    throw new Error(
      `The structure of \`${group.local}\` at ${pathsOf(group.occurrences)} resolves to several interface names (${[...candidates].join(', ')}); add an override to NAMING_MAPS in ${MODULE}.`,
    );
  }
  return first;
}

/**
 * Groups the aggregates of the documents into the interfaces the model generates and names them.
 *
 * @param documents - The parsed structures (invoice and credit note).
 * @param maps - The curated naming decisions; defaults to {@link NAMING_MAPS}.
 * @returns The named groups and the group of every aggregate element.
 * @throws {Error} When a merge entry matches nothing, one structure would get several names, or
 *   several structures would get one name.
 * @example
 * ```ts
 * const { groupOf } = groupInterfaces([invoice, creditNote]);
 * groupOf.get(supplierPartyNode)?.name; // 'SupplierParty'
 * ```
 */
export function groupInterfaces(
  documents: readonly StructureDocument[],
  maps: NamingMaps = NAMING_MAPS,
): InterfaceGroups {
  const groups = applyMerges(collectGroups(documents), maps.merges);

  const localCounts = new Map<string, number>();
  for (const group of groups) {
    if (group.forcedName === undefined) {
      localCounts.set(group.local, (localCounts.get(group.local) ?? 0) + 1);
    }
  }

  const named = groups.map((group): InterfaceGroup => ({
    documents: new Set(group.occurrences.map((occurrence) => occurrence.document)),
    name: nameOf(group, localCounts.get(group.local) === 1, maps.overrides),
    occurrences: group.occurrences,
    signature: group.signature,
  }));

  const byName = new Map<string, InterfaceGroup>();
  for (const group of named) {
    const other = byName.get(group.name);
    if (other !== undefined) {
      throw new Error(
        `Interface name \`${group.name}\` is claimed by different structures: ${pathsOf(other.occurrences)} and ${pathsOf(group.occurrences)}; add an override to NAMING_MAPS in ${MODULE}.`,
      );
    }
    byName.set(group.name, group);
  }

  const groupOf = new Map<ElementNode, InterfaceGroup>();
  for (const group of named) {
    for (const occurrence of group.occurrences) {
      groupOf.set(occurrence.node, group);
    }
  }
  return { groupOf, groups: named };
}

/**
 * The shared datatype object a basic element becomes, decided by its attributes.
 *
 * @param node - A basic element.
 * @returns The shape, or `undefined` for an element without attributes (a plain string).
 * @throws {Error} When the attribute set matches none of the known shapes.
 * @example
 * ```ts
 * leafShapeOf(lineExtensionAmount); // 'Amount'
 * ```
 */
export function leafShapeOf(node: ElementNode): LeafShape | undefined {
  if (node.attributes.length === 0) {
    return undefined;
  }
  const signature = structuralSignature(node);
  const shape = LEAF_SHAPES[signature];
  if (shape === undefined) {
    throw new Error(
      `\`${node.term}\` carries the attributes ${signature}, which no shared datatype object covers; extend LEAF_SHAPES in ${MODULE}.`,
    );
  }
  return shape;
}

/**
 * Checks that an element may use a datatype object: every attribute the object declares is on
 * the element, and none the object declares required is optional on the element. The object may
 * be weaker than the element (`Identifier` never requires `schemeID`), never stronger.
 *
 * @param shape - The datatype object.
 * @param node - A basic element mapped to it.
 * @throws {Error} When the element's attributes do not support the object's declaration.
 * @example
 * ```ts
 * assertLeafShapeUsage('Quantity', invoicedQuantity); // ok: unitCode is required there
 * ```
 */
export function assertLeafShapeUsage(shape: LeafShape, node: ElementNode): void {
  for (const declared of LEAF_SHAPE_ATTRIBUTES[shape]) {
    const attribute = node.attributes.find((candidate) => candidate.name === declared.name);
    if (attribute === undefined) {
      throw new Error(
        `\`${node.term}\` cannot use ${shape}: it has no \`${declared.name}\` attribute; fix LEAF_SHAPES in ${MODULE}.`,
      );
    }
    if (declared.required && !attribute.required) {
      throw new Error(
        `\`${node.term}\` cannot use ${shape}: its \`${declared.name}\` attribute is optional but ${shape} requires it; fix LEAF_SHAPES in ${MODULE}.`,
      );
    }
  }
}
