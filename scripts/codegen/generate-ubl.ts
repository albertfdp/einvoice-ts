/**
 * Generates what `readUbl()` needs from the pinned OASIS UBL 2.1 schemas: the grammar it walks
 * (`packages/core/src/ubl/grammar.generated.ts`) and the `Ubl*` types of the view it returns
 * (`packages/core/src/ubl/ubl.types.generated.ts`). Both come from one reading of the schemas, so
 * a property is a list in the types exactly where the grammar says the element repeats.
 *
 * The run fails when the Peppol structure stops sitting inside UBL 2.1
 * ({@link requirePeppolWithinUbl}). The reader walks the model with the UBL grammar alone, which
 * is right only while every element the model holds is one UBL 2.1 defines at that place, repeats
 * only where UBL lets it, and carries attributes only where the view keeps them.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { Generator } from '../lib/codegen.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { propertyName } from './lib/structure-ir.ts';

/** Repository-relative path of the generated grammar. */
export const GRAMMAR_FILE = 'packages/core/src/ubl/grammar.generated.ts';

/** Repository-relative path of the generated view types. */
export const TYPES_FILE = 'packages/core/src/ubl/ubl.types.generated.ts';

const GENERATOR = 'scripts/codegen/generate-ubl.ts';

/** The schema modules the reader reads, by what it reads in them. */
const MODULES = {
  aggregates: 'common/UBL-CommonAggregateComponents-2.1.xsd',
  basics: 'common/UBL-CommonBasicComponents-2.1.xsd',
  coreComponents: 'common/CCTS_CCT_SchemaModule-2.1.xsd',
  creditNote: 'maindoc/UBL-CreditNote-2.1.xsd',
  invoice: 'maindoc/UBL-Invoice-2.1.xsd',
  unqualified: 'common/UBL-UnqualifiedDataTypes-2.1.xsd',
} as const;

/**
 * How the view reads a basic element of each term. A term with a marker is read as
 * `{ value, ...attributes }`, and the marker starts its token in the grammar; a term marked `''` is
 * read as its text, without the attributes UBL gives it (`languageID`, `format`).
 */
const LEAF_MARKERS: Readonly<Record<string, string>> = {
  Amount: '$',
  BinaryObject: '!',
  Code: '@',
  Date: '',
  Identifier: '#',
  Indicator: '',
  Measure: '^',
  Numeric: '',
  Quantity: '&',
  Text: '',
  Time: '',
};

/** One child element of a UBL 2.1 complex type, as its `xsd:sequence` declares it. */
export type UblXsdChild = (
  | {
      /** A `cac:` element. */
      readonly kind: 'aggregate';
      /** Its complex type, without `Type`: `FinancialAccount`. */
      readonly type: string;
    }
  | {
      /** A `cbc:` element. */
      readonly kind: 'basic';
      /**
       * The core component type its unqualified data type derives from (`Amount`, `Text`), or the
       * unqualified data type itself where that derives from an XSD type (`Date`, `Indicator`).
       */
      readonly term: string;
    }
) & {
  /** Local name: `PaymentDueDate`. */
  readonly local: string;
  /** `minOccurs`. */
  readonly min: 0 | 1;
  /** Whether `maxOccurs` is `unbounded`; otherwise it is `1`. */
  readonly repeats: boolean;
};

/** What the generator reads off the UBL 2.1 schemas. */
export interface UblXsd {
  /** The attributes of each term, in schema order: those of its core component type, or none. */
  readonly attributes: ReadonlyMap<string, readonly string[]>;
  /**
   * `Invoice`, `CreditNote` and every complex type either reaches, without `Type`, sorted by
   * name, each with its children in sequence order. `ext:UBLExtensions` is left out: what an
   * extension states is in `ext:ExtensionContent`, under the extension's own schema, which the
   * view cannot type. The parser still records it in `dropped`.
   */
  readonly types: ReadonlyMap<string, readonly UblXsdChild[]>;
}

/** The part of a Peppol structure element {@link requirePeppolWithinUbl} checks. */
export interface PeppolElement {
  /** The attributes the structure declares on it. */
  readonly attributes: readonly { readonly name: string }[];
  /** Its child elements. */
  readonly children: readonly PeppolElement[];
  /** Its local name. */
  readonly local: string;
  /** How often the model holds it. */
  readonly max: number;
  /** Its namespace prefix. */
  readonly ns: string;
}

/**
 * The element children of an element.
 *
 * @param element - The element.
 * @param name - Only those of this name, when given.
 * @returns The children, in document order.
 */
function elementsOf(element: XmlElement, name?: string): XmlElement[] {
  return element.children.filter(
    (child): child is XmlElement =>
      child instanceof XmlElement && (name === undefined || child.name === name),
  );
}

/**
 * The top-level declarations of a schema module.
 *
 * @param read - Reads a file of the `ubl-2.1` source.
 * @param path - The module.
 * @returns The children of `xsd:schema`.
 * @throws {Error} When the module is not a schema.
 */
function schemaOf(read: (path: string) => string, path: string): XmlElement[] {
  const root = parseXml(read(path)).root;
  if (root?.name !== 'xsd:schema') {
    throw new Error(`${path} is not an XML schema.`);
  }
  return elementsOf(root);
}

/**
 * A type reference without its prefix and its `Type` suffix: `udt:AmountType` is `Amount`.
 *
 * @param reference - The `type` or `base` attribute.
 * @returns The name, or `undefined` when it does not end in `Type`.
 */
function typeName(reference: string): string | undefined {
  const local = reference.slice(reference.indexOf(':') + 1);
  return local.endsWith('Type') ? local.slice(0, -'Type'.length) : undefined;
}

/**
 * The `type` of each global element of a module, by element name.
 *
 * @param declarations - The module's declarations.
 * @returns `PaymentMeans` to `PaymentMeansType`.
 */
function globalElements(declarations: readonly XmlElement[]): Map<string, string> {
  return new Map(
    declarations.flatMap((declaration) => {
      const { name, type } = declaration.attributes;
      return declaration.name === 'xsd:element' && name !== undefined && type !== undefined
        ? [[name, type]]
        : [];
    }),
  );
}

/**
 * The complex types of a module, by name.
 *
 * @param declarations - The module's declarations.
 * @returns `PaymentMeansType` to its declaration.
 */
function complexTypes(declarations: readonly XmlElement[]): Map<string, XmlElement> {
  return new Map(
    declarations.flatMap((declaration) => {
      const { name } = declaration.attributes;
      return declaration.name === 'xsd:complexType' && name !== undefined
        ? [[name, declaration]]
        : [];
    }),
  );
}

/**
 * The derivation of a simple-content type: its `xsd:extension` or `xsd:restriction`.
 *
 * @param type - The complex type.
 * @returns The derivation, or `undefined` for a type without simple content.
 */
function derivationOf(type: XmlElement): undefined | XmlElement {
  const [content] = elementsOf(type, 'xsd:simpleContent');
  return content === undefined
    ? undefined
    : elementsOf(content).find(
        (child) => child.name === 'xsd:extension' || child.name === 'xsd:restriction',
      );
}

/**
 * The element references of a complex type that is one sequence of them.
 *
 * @param name - The type's name, for errors.
 * @param type - The complex type.
 * @returns The references, with their occurrences.
 * @throws {Error} When the type holds anything else.
 */
function sequenceOf(name: string, type: XmlElement): { max: string; min: string; ref: string }[] {
  const content = elementsOf(type).filter((child) => child.name !== 'xsd:annotation');
  const [sequence] = content;
  const references =
    sequence?.name === 'xsd:sequence'
      ? elementsOf(sequence).filter((child) => child.name !== 'xsd:annotation')
      : [];
  if (
    sequence?.name !== 'xsd:sequence' ||
    content.length !== 1 ||
    references.some(
      (reference) => reference.name !== 'xsd:element' || reference.attributes['ref'] === undefined,
    )
  ) {
    throw new Error(
      `\`${name}\` is not one xsd:sequence of element references; teach ${GENERATOR} its shape.`,
    );
  }
  return references.map((reference) => ({
    max: reference.attributes['maxOccurs'] ?? '1',
    min: reference.attributes['minOccurs'] ?? '1',
    ref: reference.attributes['ref'] ?? '',
  }));
}

/**
 * Reads the pinned UBL 2.1 schemas. UBL's naming and design rules make them regular: every
 * complex type of the aggregate and document modules is one `xsd:sequence` of `xsd:element ref`,
 * every `cbc:` type extends one unqualified data type, and that one derives from a core component
 * type or from an XSD type. The reader fails where they are not, rather than guess.
 *
 * @param read - Reads a file of the `ubl-2.1` spec source by its source-relative path.
 * @returns The types an invoice or a credit note reaches, and the attributes of each term.
 * @throws {Error} When a schema is not as regular as described, or a reference does not resolve.
 * @example
 * ```ts
 * readUblXsd((path) => readSpecFile('ubl-2.1', path)).types.get('PaymentMeans')?.[2]?.local;
 * // 'PaymentDueDate'
 * ```
 */
export function readUblXsd(read: (path: string) => string): UblXsd {
  const aggregates = schemaOf(read, MODULES.aggregates);
  const basics = schemaOf(read, MODULES.basics);
  const aggregateElements = globalElements(aggregates);
  const basicElements = globalElements(basics);
  const basicTypes = complexTypes(basics);
  const unqualifiedTypes = complexTypes(schemaOf(read, MODULES.unqualified));
  const coreComponentTypes = complexTypes(schemaOf(read, MODULES.coreComponents));
  const sequences = new Map([
    ...complexTypes(aggregates),
    ...complexTypes(schemaOf(read, MODULES.invoice)),
    ...complexTypes(schemaOf(read, MODULES.creditNote)),
  ]);

  const attributes = new Map<string, readonly string[]>();
  const baseOf = (types: ReadonlyMap<string, XmlElement>, name: string) => {
    const declaration = types.get(name);
    return declaration === undefined ? undefined : derivationOf(declaration)?.attributes['base'];
  };
  const termOf = (local: string): string => {
    const type = basicElements.get(local) ?? '';
    const base = baseOf(basicTypes, type) ?? '';
    const origin = base.startsWith('udt:') ? baseOf(unqualifiedTypes, base.slice(4)) : undefined;
    if (origin === undefined) {
      throw new Error(
        `\`cbc:${local}\` has the type \`${type}\`, which extends no udt: type; teach ${GENERATOR} its shape.`,
      );
    }
    const coreComponent = origin.startsWith('ccts-cct:') ? origin.slice(9) : undefined;
    const term = typeName(coreComponent ?? base) ?? '';
    if (!attributes.has(term)) {
      const declaration =
        coreComponent === undefined ? undefined : coreComponentTypes.get(coreComponent);
      const derivation = declaration === undefined ? undefined : derivationOf(declaration);
      attributes.set(
        term,
        derivation === undefined
          ? []
          : elementsOf(derivation, 'xsd:attribute').map(
              (attribute) => attribute.attributes['name'] ?? '',
            ),
      );
    }
    return term;
  };

  const types = new Map<string, readonly UblXsdChild[]>();
  const pending = ['Invoice', 'CreditNote'];
  for (const name of pending) {
    const owner = `${name}Type`;
    const declaration = sequences.get(owner);
    if (types.has(name)) {
      continue;
    }
    if (declaration === undefined) {
      throw new Error(`\`${owner}\` has no declaration in the schemas ${GENERATOR} reads.`);
    }
    const children = sequenceOf(owner, declaration).flatMap(({ max, min, ref }): UblXsdChild[] => {
      const [prefix, local = ''] = ref.split(':');
      if (prefix === 'ext') {
        return [];
      }
      if ((min !== '0' && min !== '1') || (max !== '1' && max !== 'unbounded')) {
        throw new Error(
          `\`${ref}\` in \`${owner}\` occurs ${min}..${max}; ${GENERATOR} reads only 0 or 1 to 1 or unbounded.`,
        );
      }
      const occurs = { local, min: min === '0' ? 0 : 1, repeats: max === 'unbounded' } as const;
      if (prefix === 'cac') {
        const type = typeName(aggregateElements.get(local) ?? '');
        if (type !== undefined) {
          pending.push(type);
          return [{ ...occurs, kind: 'aggregate', type }];
        }
      } else if (prefix === 'cbc' && basicElements.has(local)) {
        return [{ ...occurs, kind: 'basic', term: termOf(local) }];
      }
      throw new Error(
        `\`${ref}\` in \`${owner}\` has no global declaration ${GENERATOR} can read.`,
      );
    });
    types.set(name, children);
  }

  return {
    attributes,
    types: new Map([...types].sort(([a], [b]) => (a < b ? -1 : 1))),
  };
}

/**
 * The qualified name of a child, as a `DroppedElement` spells it.
 *
 * @param child - The child.
 * @returns `cac:TaxTotal`, `cbc:PaymentDueDate`.
 */
function qualifiedName(child: UblXsdChild): string {
  return `${child.kind === 'aggregate' ? 'cac' : 'cbc'}:${child.local}`;
}

/**
 * The marker of a basic element's term.
 *
 * @param child - The basic element.
 * @param child.local - Its local name, for the error.
 * @param child.term - Its term.
 * @returns `''` for a term read as text, its marker for a valued one.
 * @throws {Error} When {@link LEAF_MARKERS} has no reading for the term.
 */
function markerOf({ local, term }: { local: string; term: string }): string {
  const marker = LEAF_MARKERS[term];
  if (marker === undefined) {
    throw new Error(
      `UBL 2.1 term \`${term}\` (\`cbc:${local}\`) has no reading; add it to LEAF_MARKERS in ${GENERATOR}.`,
    );
  }
  return marker;
}

/**
 * Fails the run when the Peppol structure and the UBL 2.1 schemas stop agreeing on what
 * `readUbl()` relies on to read the model with the UBL grammar alone: every element the structure
 * has is one UBL 2.1 defines at that place, it repeats only where UBL lets it, and each attribute
 * it declares is one the view keeps on that element's term. The model property of an element is
 * `propertyName()` of its local name, as in the view, by construction: both name it with that one
 * function.
 *
 * @param roots - The document elements of the Peppol structure (`ubl:Invoice`, `ubl:CreditNote`).
 * @param xsd - What the UBL 2.1 schemas say.
 * @throws {Error} Naming every element and attribute where one of the three does not hold.
 * @example
 * ```ts
 * requirePeppolWithinUbl(
 *   loadStructureDocuments().map((document) => document.root),
 *   readUblXsd((path) => readSpecFile('ubl-2.1', path)),
 * );
 * ```
 */
export function requirePeppolWithinUbl(roots: readonly PeppolElement[], xsd: UblXsd): void {
  const problems: string[] = [];
  const visit = (element: PeppolElement, children: readonly UblXsdChild[], path: string) => {
    for (const child of element.children) {
      const at = `${path}/${child.ns}:${child.local}`;
      const ubl = children.find(
        (candidate) => qualifiedName(candidate) === `${child.ns}:${child.local}`,
      );
      if (ubl === undefined) {
        problems.push(`- ${at}: UBL 2.1 does not define it there`);
        continue;
      }
      if (child.max > 1 && !ubl.repeats) {
        problems.push(`- ${at}: Peppol lets it repeat, UBL 2.1 does not`);
      }
      if (ubl.kind === 'aggregate') {
        visit(child, xsd.types.get(ubl.type) ?? [], at);
        continue;
      }
      const kept = markerOf(ubl) === '' ? [] : (xsd.attributes.get(ubl.term) ?? []);
      for (const { name } of child.attributes.filter(({ name }) => !kept.includes(name))) {
        problems.push(
          kept.length === 0
            ? `- ${at}/@${name}: UBL 2.1 reads a ${ubl.term} as text, with no attributes`
            : `- ${at}/@${name}: UBL 2.1 gives a ${ubl.term} no such attribute`,
        );
      }
    }
  };
  for (const root of roots) {
    const children = xsd.types.get(root.local);
    if (children === undefined) {
      problems.push(`- /${root.local}: UBL 2.1 does not define it there`);
    } else {
      visit(root, children, `/${root.local}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(
      [
        'The Peppol structure no longer sits inside UBL 2.1, which readUbl() relies on:',
        ...problems,
        `Teach readUbl() and ${GENERATOR} the difference before pinning this structure.`,
      ].join('\n'),
    );
  }
}

/**
 * The grammar token of a child.
 *
 * @param child - The child.
 * @returns `+PayeeFinancialAccount=FinancialAccount`, `#PaymentID*`, `PaymentDueDate`.
 */
function tokenOf(child: UblXsdChild): string {
  const repeats = child.repeats ? '*' : '';
  if (child.kind === 'aggregate') {
    return `+${child.local}${child.type === child.local ? '' : `=${child.type}`}${repeats}`;
  }
  return `${markerOf(child)}${child.local}${repeats}`;
}

/**
 * The valued terms an IR uses, with their markers, in marker order.
 *
 * @param xsd - The IR.
 * @returns `[marker, term]` pairs.
 */
function valuedTerms(xsd: UblXsd): [string, string][] {
  return Object.entries(LEAF_MARKERS)
    .filter(([term, marker]) => marker !== '' && xsd.attributes.has(term))
    .map(([term, marker]): [string, string] => [marker, term])
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

/**
 * Renders the grammar module.
 *
 * @param xsd - The IR.
 * @param provenance - `<origin>@<revision> (<version>)` of the schemas.
 * @returns The module source, before oxfmt.
 * @throws {Error} When a term has no reading in {@link LEAF_MARKERS}.
 * @example
 * ```ts
 * renderGrammar(readUblXsd(read), specProvenance('ubl-2.1'));
 * ```
 */
export function renderGrammar(xsd: UblXsd, provenance: string): string {
  const entries = [...xsd.types].map(
    ([type, children]) => `  ${type}: ${JSON.stringify(children.map(tokenOf).join(' '))},`,
  );
  const valued = valuedTerms(xsd);
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '// The UBL 2.1 content model of an invoice and a credit note, as readUbl() walks it.',
    '',
    '/** A complex type of UBL 2.1 an invoice or a credit note reaches, without `Type`. */',
    `export type UblTypeName = ${[...xsd.types.keys()].map((type) => JSON.stringify(type)).join(' | ')};`,
    '',
    '/**',
    ' * The child elements of each type, in schema order, one token each:',
    ' *',
    ' * - `Name`: a `cbc:` element, read as its text;',
    ' * - a marker and `Name`: a `cbc:` element, read as `{ value, ...attributes }` with the',
    ' *   attributes {@link UBL_ATTRIBUTES} lists for the marker of its term:',
    ` *   ${valued.map(([marker, term]) => `\`${marker}\` ${term}`).join(', ')};`,
    ' * - `+Name`: a `cac:` element of type `Name`, and `+Name=Type` one of type `Type`;',
    ' * - a trailing `*`: the element repeats.',
    ' */',
    'export const UBL_GRAMMAR: Readonly<Record<UblTypeName, string>> = {',
    ...entries,
    '};',
    '',
    '/** The attributes UBL 2.1 gives the term of a valued element, by the marker of its token. */',
    'export const UBL_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {',
    ...valued.map(
      ([marker, term]) =>
        `  ${JSON.stringify(marker)}: ${JSON.stringify(xsd.attributes.get(term))},`,
    ),
    '};',
    '',
  ].join('\n');
}

/**
 * The type of a child's property in the view.
 *
 * @param child - The child.
 * @returns `UblTaxTotal[]`, `UblAmount`, `string`.
 */
function propertyTypeOf(child: UblXsdChild): string {
  const base =
    child.kind === 'aggregate'
      ? `Ubl${child.type}`
      : markerOf(child) === ''
        ? 'string'
        : `Ubl${child.term}`;
  return child.repeats ? `${base}[]` : base;
}

/**
 * Renders the view types module.
 *
 * @param xsd - The IR.
 * @param provenance - `<origin>@<revision> (<version>)` of the schemas.
 * @returns The module source, before oxfmt.
 * @throws {Error} When a term has no reading in {@link LEAF_MARKERS}.
 * @example
 * ```ts
 * renderTypes(readUblXsd(read), specProvenance('ubl-2.1'));
 * ```
 */
export function renderTypes(xsd: UblXsd, provenance: string): string {
  const leaves = valuedTerms(xsd).flatMap(([, term]) => [
    `/** A UBL 2.1 \`${term}\`: its value, as written, with the attributes UBL gives the term. */`,
    `export interface Ubl${term} {`,
    '  /** The value, as written. */',
    '  value: string;',
    ...(xsd.attributes.get(term) ?? []).flatMap((attribute) => [
      `  /** Attribute \`${attribute}\`. */`,
      `  ${propertyName(attribute)}?: string;`,
    ]),
    '}',
    '',
  ]);
  const interfaces = [...xsd.types].flatMap(([type, children]) => {
    const document = type === 'Invoice' || type === 'CreditNote';
    return [
      document
        ? `/** \`ubl:${type}\`, as UBL 2.1 defines it, with \`kind\` to tell the two apart. */`
        : `/** UBL 2.1 \`${type}Type\`. */`,
      `export interface Ubl${type} {`,
      ...(document
        ? [`  /** Discriminant of the view union: always \`${type}\`. */`, `  kind: '${type}';`]
        : []),
      ...children.flatMap((child) => [
        `  /** \`${qualifiedName(child)}\`, ${String(child.min)}..${child.repeats ? 'n' : '1'}. */`,
        `  ${propertyName(child.local)}?: ${propertyTypeOf(child)};`,
      ]),
      '}',
      '',
    ];
  });
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '// The types of the UBL 2.1 view readUbl() returns: one interface per complex type an invoice or',
    '// a credit note reaches, named as the schemas name it, and one per valued term. Every property',
    '// is optional and every value is text, as written. Nothing is validated.',
    '',
    ...leaves,
    ...interfaces,
  ].join('\n');
}

/**
 * The UBL generator, as `scripts/codegen.ts` runs it. Its files sit next to the hand-written
 * reader, so it lists them rather than the directory.
 */
export const generateUbl: Generator = {
  name: 'ubl',
  outputs: [GRAMMAR_FILE, TYPES_FILE],

  /** @inheritDoc */
  async run() {
    const xsd = readUblXsd((path) => readSpecFile('ubl-2.1', path));
    requirePeppolWithinUbl(
      loadStructureDocuments().map((document) => document.root),
      xsd,
    );
    const provenance = specProvenance('ubl-2.1');
    await writeGenerated(
      GRAMMAR_FILE,
      await formatGenerated(GRAMMAR_FILE, renderGrammar(xsd, provenance)),
    );
    await writeGenerated(
      TYPES_FILE,
      await formatGenerated(TYPES_FILE, renderTypes(xsd, provenance)),
    );
    return [GRAMMAR_FILE, TYPES_FILE];
  },
};
