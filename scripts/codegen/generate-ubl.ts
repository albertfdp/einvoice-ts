/**
 * Generates the UBL 2.1 grammar from the pinned OASIS UBL 2.1 schemas, and the `Ubl*` types of the
 * view it is read into, in one reading of the schemas:
 *
 * - `packages/core/src/ubl/grammar.generated.ts`: each complex type an invoice or a credit note
 *   reaches, with its child elements in sequence order and how often each occurs, the XSD type of
 *   every leaf's value and the attributes it may carry. `readUbl()` walks it, and so does the UBL
 *   2.1 structure step of `@einvoice-ts/parser/oioubl`, which checks a document against it.
 * - `packages/core/src/ubl/ubl.types.generated.ts`: the view types, a property a list exactly where
 *   the grammar says the element repeats.
 * - `packages/parser/src/oioubl/schema-set.generated.ts`: what the structure step needs of the rest
 *   of the schema set to read an extension's content: the target namespace of every module, and
 *   the global elements the signature schemas declare.
 *
 * The run fails when the Peppol structure stops sitting inside UBL 2.1
 * ({@link requirePeppolWithinUbl}). The reader walks the model with the UBL grammar alone, which
 * is right only while every element the model holds is one UBL 2.1 defines at that place, repeats
 * only where UBL lets it, and carries attributes only where the view keeps them.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { Generator } from '../lib/codegen.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { listSpecFiles, readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { propertyName } from './lib/structure-ir.ts';

/** Repository-relative path of the generated grammar. */
export const GRAMMAR_FILE = 'packages/core/src/ubl/grammar.generated.ts';

/** Repository-relative path of the generated view types. */
export const TYPES_FILE = 'packages/core/src/ubl/ubl.types.generated.ts';

/** Repository-relative path of the generated schema set the parser's structure step reads. */
export const SCHEMA_SET_FILE = 'packages/parser/src/oioubl/schema-set.generated.ts';

/** The modules of the signature schemas UBL 2.1 imports for `sig:UBLDocumentSignatures`. */
const SIGNATURE_MODULE = /(?:Signature|xmldsig|XAdES)[^/]*\.xsd$/u;

const GENERATOR = 'scripts/codegen/generate-ubl.ts';

/** The schema modules the reader reads, by what it reads in them. */
const MODULES = {
  aggregates: 'common/UBL-CommonAggregateComponents-2.1.xsd',
  basics: 'common/UBL-CommonBasicComponents-2.1.xsd',
  coreComponents: 'common/CCTS_CCT_SchemaModule-2.1.xsd',
  creditNote: 'maindoc/UBL-CreditNote-2.1.xsd',
  extensionContent: 'common/UBL-ExtensionContentDataType-2.1.xsd',
  extensions: 'common/UBL-CommonExtensionComponents-2.1.xsd',
  invoice: 'maindoc/UBL-Invoice-2.1.xsd',
  unqualified: 'common/UBL-UnqualifiedDataTypes-2.1.xsd',
} as const;

/** A namespace prefix of the elements an invoice or a credit note holds. */
export type UblPrefix = 'cac' | 'cbc' | 'ext';

/**
 * The marker of each leaf term in the grammar, and whether the view reads it as
 * `{ value, ...attributes }` (`valued`) or as its text, without the attributes UBL gives it.
 */
const TERMS: Readonly<Record<string, { readonly marker: string; readonly valued: boolean }>> = {
  Amount: { marker: '$', valued: true },
  BinaryObject: { marker: '!', valued: true },
  Code: { marker: '@', valued: true },
  Date: { marker: '%', valued: false },
  Identifier: { marker: '#', valued: true },
  Indicator: { marker: '?', valued: false },
  Measure: { marker: '^', valued: true },
  Numeric: { marker: '.', valued: false },
  Quantity: { marker: '&', valued: true },
  Text: { marker: '', valued: false },
  Time: { marker: ':', valued: false },
};

/** The marker of an element of the `ext:` namespace, before its own marker. */
const EXT_MARKER = '~';

/** The marker of a `cac:` (or an `ext:`) aggregate. */
const AGGREGATE_MARKER = '+';

/** The suffix of a token by its occurrences, keyed `min..max`. */
const OCCURS: Readonly<Record<string, string>> = {
  '0..1': '',
  '0..n': '*',
  '1..1': '!',
  '1..n': '+',
};

/** One child element of a UBL 2.1 complex type, as its `xsd:sequence` declares it. */
export type UblXsdChild = (
  | {
      /** A `cac:` or `ext:` element with element content. */
      readonly kind: 'aggregate';
      /** Its complex type, without `Type`: `FinancialAccount`. */
      readonly type: string;
    }
  | {
      /** A `cbc:` or `ext:` element with simple content. */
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
  /** Its namespace prefix: `cac`, `cbc` or `ext`. */
  readonly prefix: UblPrefix;
  /** Whether `maxOccurs` is `unbounded`; otherwise it is `1`. */
  readonly repeats: boolean;
};

/** An attribute a term declares. */
export interface UblXsdAttribute {
  /** Its name: `currencyID`. */
  readonly name: string;
  /** Whether it is `use="required"`, in the core component type or the unqualified data type. */
  readonly required: boolean;
  /** Its XSD type, without the prefix: `normalizedString`, `language`, `anyURI`. */
  readonly type: string;
}

/** What a leaf of a term holds. */
export interface UblXsdTerm {
  /** Its attributes, in schema order. */
  readonly attributes: readonly UblXsdAttribute[];
  /** The XSD type of its value, without the prefix: `decimal`, `date`, `normalizedString`. */
  readonly value: string;
}

/** What the generator reads off the UBL 2.1 schemas. */
export interface UblXsd {
  /** The namespace URI of each prefix, from the modules' `targetNamespace`. */
  readonly namespaces: Readonly<Record<UblPrefix, string>>;
  /** Each term a leaf of an invoice or a credit note has, by name, sorted by name. */
  readonly terms: ReadonlyMap<string, UblXsdTerm>;
  /**
   * `Invoice`, `CreditNote` and every complex type either reaches, without `Type`, sorted by
   * name, each with its children in sequence order. A type whose content is one wildcard
   * (`ExtensionContent`) has no children; {@link UblXsd.wildcards} has it.
   */
  readonly types: ReadonlyMap<string, readonly UblXsdChild[]>;
  /**
   * The types whose content is one `xsd:any`, with the namespaces it allows: `ExtensionContent`
   * holds one element of a namespace other than `ext:` (`##other`).
   */
  readonly wildcards: ReadonlyMap<string, string>;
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
 * The root of a schema module.
 *
 * @param read - Reads a file of the `ubl-2.1` source.
 * @param path - The module.
 * @returns Its `xsd:schema` element.
 * @throws {Error} When the module is not a schema.
 */
function schemaOf(read: (path: string) => string, path: string): XmlElement {
  const root = parseXml(read(path)).root;
  if (root?.name !== 'xsd:schema') {
    throw new Error(`${path} is not an XML schema.`);
  }
  return root;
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
 * @param schema - The module.
 * @returns `PaymentMeans` to `PaymentMeansType`.
 */
function globalElements(schema: XmlElement): Map<string, string> {
  return new Map(
    elementsOf(schema, 'xsd:element').flatMap((declaration) => {
      const { name, type } = declaration.attributes;
      return name !== undefined && type !== undefined ? [[name, type]] : [];
    }),
  );
}

/**
 * The complex types of a module, by name.
 *
 * @param schema - The module.
 * @returns `PaymentMeansType` to its declaration.
 */
function complexTypes(schema: XmlElement): Map<string, XmlElement> {
  return new Map(
    elementsOf(schema, 'xsd:complexType').flatMap((declaration) => {
      const { name } = declaration.attributes;
      return name === undefined ? [] : [[name, declaration]];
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

/** What a complex type of the aggregate, extension and document modules holds. */
type Content =
  | { readonly any: string }
  | { readonly references: readonly { max: string; min: string; ref: string }[] };

/**
 * The content of a complex type: one sequence of element references, or one `xsd:any`.
 *
 * @param name - The type's name, for errors.
 * @param type - The complex type.
 * @returns The references, with their occurrences, or the wildcard's namespaces.
 * @throws {Error} When the type holds anything else.
 */
function contentOf(name: string, type: XmlElement): Content {
  const content = elementsOf(type).filter((child) => child.name !== 'xsd:annotation');
  const [sequence] = content;
  const particles =
    sequence?.name === 'xsd:sequence'
      ? elementsOf(sequence).filter((child) => child.name !== 'xsd:annotation')
      : [];
  const [wildcard] = particles;
  if (
    content.length === 1 &&
    particles.length === 1 &&
    wildcard?.name === 'xsd:any' &&
    (wildcard.attributes['minOccurs'] ?? '1') === '1' &&
    (wildcard.attributes['maxOccurs'] ?? '1') === '1'
  ) {
    return { any: wildcard.attributes['namespace'] ?? '##any' };
  }
  if (
    sequence?.name !== 'xsd:sequence' ||
    content.length !== 1 ||
    particles.some(
      (particle) => particle.name !== 'xsd:element' || particle.attributes['ref'] === undefined,
    )
  ) {
    throw new Error(
      `\`${name}\` is not one xsd:sequence of element references; teach ${GENERATOR} its shape.`,
    );
  }
  return {
    references: particles.map((reference) => ({
      max: reference.attributes['maxOccurs'] ?? '1',
      min: reference.attributes['minOccurs'] ?? '1',
      ref: reference.attributes['ref'] ?? '',
    })),
  };
}

/**
 * The attributes a simple-content derivation declares.
 *
 * @param derivation - The `xsd:extension` or `xsd:restriction`.
 * @returns Its attributes, in schema order.
 */
function attributesOf(derivation: undefined | XmlElement): UblXsdAttribute[] {
  return (derivation === undefined ? [] : elementsOf(derivation, 'xsd:attribute')).map(
    (attribute) => ({
      name: attribute.attributes['name'] ?? '',
      required: attribute.attributes['use'] === 'required',
      type: (attribute.attributes['type'] ?? 'xsd:string').replace(/^xsd:/, ''),
    }),
  );
}

/**
 * Reads the pinned UBL 2.1 schemas. UBL's naming and design rules make them regular: every
 * complex type of the aggregate, extension and document modules is one `xsd:sequence` of
 * `xsd:element ref` (or, for `ExtensionContentType`, one `xsd:any`), every `cbc:` and `ext:` leaf
 * type extends one unqualified data type, and that one derives from a core component type or from
 * an XSD type. The reader fails where they are not, rather than guess.
 *
 * @param read - Reads a file of the `ubl-2.1` spec source by its source-relative path.
 * @returns The types an invoice or a credit note reaches, and the terms of their leaves.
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
  const extensions = schemaOf(read, MODULES.extensions);
  const elements: Readonly<Record<UblPrefix, Map<string, string>>> = {
    cac: globalElements(aggregates),
    cbc: globalElements(basics),
    ext: globalElements(extensions),
  };
  const leafTypes: Readonly<Record<'cbc' | 'ext', Map<string, XmlElement>>> = {
    cbc: complexTypes(basics),
    ext: complexTypes(extensions),
  };
  const unqualifiedTypes = complexTypes(schemaOf(read, MODULES.unqualified));
  const coreComponentTypes = complexTypes(schemaOf(read, MODULES.coreComponents));
  const extensionContent = schemaOf(read, MODULES.extensionContent);
  const sequences = new Map([
    ...complexTypes(aggregates),
    ...complexTypes(extensions),
    ...complexTypes(extensionContent),
    ...complexTypes(schemaOf(read, MODULES.invoice)),
    ...complexTypes(schemaOf(read, MODULES.creditNote)),
  ]);

  const terms = new Map<string, UblXsdTerm>();
  const termOf = (prefix: 'cbc' | 'ext', local: string): string => {
    const type = elements[prefix].get(local) ?? '';
    const declaration = leafTypes[prefix].get(type);
    const base = (declaration === undefined ? undefined : derivationOf(declaration))?.attributes[
      'base'
    ];
    const unqualified = base?.startsWith('udt:') ? unqualifiedTypes.get(base.slice(4)) : undefined;
    const derivation = unqualified === undefined ? undefined : derivationOf(unqualified);
    const origin = derivation?.attributes['base'];
    if (base === undefined || origin === undefined) {
      throw new Error(
        `\`${prefix}:${local}\` has the type \`${type}\`, which extends no udt: type; teach ${GENERATOR} its shape.`,
      );
    }
    const coreComponent = origin.startsWith('ccts-cct:') ? origin.slice(9) : undefined;
    const core = coreComponent === undefined ? undefined : coreComponentTypes.get(coreComponent);
    const coreDerivation = core === undefined ? undefined : derivationOf(core);
    const term = typeName(coreComponent ?? base) ?? '';
    // A restriction of the core component type redeclares the attributes it tightens.
    const overrides = new Map(
      attributesOf(derivation).map((attribute) => [attribute.name, attribute]),
    );
    const read: UblXsdTerm = {
      attributes: attributesOf(coreDerivation).map(
        (attribute) => overrides.get(attribute.name) ?? attribute,
      ),
      value: (coreDerivation?.attributes['base'] ?? origin).replace(/^xsd:/, ''),
    };
    const known = terms.get(term);
    if (known === undefined) {
      terms.set(term, read);
    } else if (JSON.stringify(known) !== JSON.stringify(read)) {
      throw new Error(
        `\`${prefix}:${local}\` reads the term ${term} unlike its other elements; teach ${GENERATOR} the difference.`,
      );
    }
    return term;
  };

  const types = new Map<string, readonly UblXsdChild[]>();
  const wildcards = new Map<string, string>();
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
    const content = contentOf(owner, declaration);
    if ('any' in content) {
      wildcards.set(name, content.any);
      types.set(name, []);
      continue;
    }
    const children = content.references.map(({ max, min, ref }): UblXsdChild => {
      // The extension module refers to its own elements without a prefix.
      const [prefix, local = ''] = ref.includes(':') ? ref.split(':') : ['ext', ref];
      if ((min !== '0' && min !== '1') || (max !== '1' && max !== 'unbounded')) {
        throw new Error(
          `\`${ref}\` in \`${owner}\` occurs ${min}..${max}; ${GENERATOR} reads only 0 or 1 to 1 or unbounded.`,
        );
      }
      const occurs = { local, min: min === '0' ? 0 : 1, repeats: max === 'unbounded' } as const;
      const declared =
        prefix === 'cac' || prefix === 'cbc' || prefix === 'ext'
          ? elements[prefix].get(local)
          : undefined;
      const aggregate = declared === undefined ? undefined : typeName(declared);
      const sequence = sequences.get(declared ?? '');
      // An `ext:` element is an aggregate when its type has element content, a leaf otherwise.
      if (
        (prefix === 'cac' || prefix === 'ext') &&
        aggregate !== undefined &&
        sequence !== undefined &&
        derivationOf(sequence) === undefined
      ) {
        pending.push(aggregate);
        return { ...occurs, kind: 'aggregate', prefix, type: aggregate };
      }
      if ((prefix === 'cbc' || prefix === 'ext') && declared !== undefined) {
        return { ...occurs, kind: 'basic', prefix, term: termOf(prefix, local) };
      }
      throw new Error(
        `\`${ref}\` in \`${owner}\` has no global declaration ${GENERATOR} can read.`,
      );
    });
    types.set(name, children);
  }

  const namespace = (schema: XmlElement): string => schema.attributes['targetNamespace'] ?? '';
  return {
    namespaces: { cac: namespace(aggregates), cbc: namespace(basics), ext: namespace(extensions) },
    terms: new Map([...terms].sort(([a], [b]) => (a < b ? -1 : 1))),
    types: new Map([...types].sort(([a], [b]) => (a < b ? -1 : 1))),
    wildcards,
  };
}

/**
 * The qualified name of a child, as a `DroppedElement` spells it.
 *
 * @param child - The child.
 * @returns `cac:TaxTotal`, `cbc:PaymentDueDate`, `ext:UBLExtensions`.
 */
function qualifiedName(child: UblXsdChild): string {
  return `${child.prefix}:${child.local}`;
}

/**
 * How the grammar marks a term, and how the view reads it.
 *
 * @param term - The term.
 * @param local - The local name of an element of the term, for the error.
 * @returns Its marker and whether the view reads it as `{ value, ...attributes }`.
 * @throws {Error} When {@link TERMS} has no reading for the term.
 */
function readingOf(term: string, local: string): { marker: string; valued: boolean } {
  const reading = TERMS[term];
  if (reading === undefined) {
    throw new Error(
      `UBL 2.1 term \`${term}\` (\`${local}\`) has no reading; add it to TERMS in ${GENERATOR}.`,
    );
  }
  return reading;
}

/**
 * The attributes the view keeps on an element of a term: all of them for a valued term, none for
 * one it reads as text.
 *
 * @param xsd - What the schemas say.
 * @param term - The term.
 * @param local - The local name of an element of the term, for the error.
 * @returns The attribute names.
 */
function keptAttributes(xsd: UblXsd, term: string, local: string): string[] {
  return readingOf(term, local).valued
    ? (xsd.terms.get(term)?.attributes ?? []).map((attribute) => attribute.name)
    : [];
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
      const kept = keptAttributes(xsd, ubl.term, qualifiedName(ubl));
      for (const { name } of child.attributes.filter(({ name }) => !kept.includes(name))) {
        problems.push(
          readingOf(ubl.term, qualifiedName(ubl)).valued
            ? `- ${at}/@${name}: UBL 2.1 gives a ${ubl.term} no such attribute`
            : `- ${at}/@${name}: UBL 2.1 reads a ${ubl.term} as text, with no attributes`,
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
 * @returns `+PayeeFinancialAccount=FinancialAccount`, `#PaymentID*`, `%IssueDate!`,
 *   `~+UBLExtensions`.
 * @throws {Error} When the local name holds a character a marker or a suffix could be read as.
 */
function tokenOf(child: UblXsdChild): string {
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(child.local)) {
    throw new Error(
      `\`${qualifiedName(child)}\` is not a name of letters and digits, which the grammar's tokens rely on.`,
    );
  }
  const namespace = child.prefix === 'ext' ? EXT_MARKER : '';
  const occurs = OCCURS[`${String(child.min)}..${child.repeats ? 'n' : '1'}`] ?? '';
  if (child.kind === 'aggregate') {
    const type = child.type === child.local ? '' : `=${child.type}`;
    return `${namespace}${AGGREGATE_MARKER}${child.local}${type}${occurs}`;
  }
  return `${namespace}${readingOf(child.term, qualifiedName(child)).marker}${child.local}${occurs}`;
}

/**
 * The attribute token of a term: its name, `:type` where its XSD type has a lexical space of its
 * own (`language`, `anyURI`), and `!` when it is required.
 *
 * @param attribute - The attribute.
 * @returns `currencyID!`, `languageID:language`, `schemeName`.
 */
function attributeToken(attribute: UblXsdAttribute): string {
  const typed = attribute.type === 'string' || attribute.type === 'normalizedString';
  return `${attribute.name}${typed ? '' : `:${attribute.type}`}${attribute.required ? '!' : ''}`;
}

/**
 * Renders the grammar module.
 *
 * @param xsd - The IR.
 * @param provenance - `<origin>@<revision> (<version>)` of the schemas.
 * @returns The module source, before oxfmt.
 * @throws {Error} When a term has no reading in {@link TERMS}.
 * @example
 * ```ts
 * renderGrammar(readUblXsd(read), specProvenance('ubl-2.1'));
 * ```
 */
export function renderGrammar(xsd: UblXsd, provenance: string): string {
  const entries = [...xsd.types].map(
    ([type, children]) => `  ${type}: ${JSON.stringify(children.map(tokenOf).join(' '))},`,
  );
  const terms = [...xsd.terms].map(([term, { attributes, value }]) => {
    const { marker, valued } = readingOf(term, term);
    return `  ${JSON.stringify(marker)}: { attributes: ${JSON.stringify(attributes.map(attributeToken))}, term: ${JSON.stringify(term)}, valued: ${String(valued)}, value: ${JSON.stringify(value)} },`;
  });
  const markers = [...xsd.terms.keys()]
    .map((term) => `\`${readingOf(term, term).marker || 'none'}\` ${term}`)
    .join(', ');
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '// The UBL 2.1 content model of an invoice and a credit note, as readUbl() walks it and the UBL 2.1',
    '// structure step checks it.',
    '',
    '/** A complex type of UBL 2.1 an invoice or a credit note reaches, without `Type`. */',
    `export type UblTypeName = ${[...xsd.types.keys()].map((type) => JSON.stringify(type)).join(' | ')};`,
    '',
    '/**',
    ' * The child elements of each type, in schema order, one token each:',
    ' *',
    ' * - a marker and `Name`: a `cbc:` element of the term {@link UBL_TERMS} has under the marker:',
    ` *   ${markers};`,
    ' * - `+Name`: a `cac:` element of type `Name`, and `+Name=Type` one of type `Type`;',
    ' * - `~` before either: an element of the `ext:` namespace instead;',
    ' * - after the name, how often it occurs: nothing for 0..1, `*` for 0..n, `!` for 1..1 and `+`',
    ' *   for 1..n.',
    ' *',
    ' * A type of {@link UBL_WILDCARDS} has no children.',
    ' */',
    'export const UBL_GRAMMAR: Readonly<Record<UblTypeName, string>> = {',
    ...entries,
    '};',
    '',
    '/**',
    ' * The types whose content is one element of any namespace the value allows (`##other`: any',
    ' * namespace other than `ext:`), which the schemas validate only where they declare it.',
    ' */',
    'export const UBL_WILDCARDS: Readonly<Partial<Record<UblTypeName, string>>> = {',
    ...[...xsd.wildcards].map(([type, any]) => `  ${type}: ${JSON.stringify(any)},`),
    '};',
    '',
    '/** The marker of a leaf term in {@link UBL_GRAMMAR}. */',
    `export type UblTermMarker = ${[...xsd.terms.keys()].map((term) => JSON.stringify(readingOf(term, term).marker)).join(' | ')};`,
    '',
    '/**',
    ' * The terms of the leaves, by the marker of their tokens: the attributes UBL 2.1 gives each, the',
    ' * XSD type of its value, and whether the view reads it as `{ value, ...attributes }` (`valued`)',
    ' * or as its text. An attribute is its name, then `:type` when its XSD type is not a string, then',
    ' * `!` when it is required.',
    ' */',
    'export const UBL_TERMS: Readonly<Record<UblTermMarker, { readonly attributes: readonly string[]; readonly term: string; readonly valued: boolean; readonly value: string }>> = {',
    ...terms,
    '};',
    '',
    '/** The namespace URI of each prefix the grammar uses. */',
    'export const UBL_NAMESPACES = {',
    ...Object.entries(xsd.namespaces).map(
      ([prefix, uri]) => `  ${prefix}: ${JSON.stringify(uri)},`,
    ),
    '} as const;',
    '',
  ].join('\n');
}

/**
 * The type of a child's property in the view.
 *
 * @param child - The child, a `cac:` or `cbc:` one.
 * @returns `UblTaxTotal[]`, `UblAmount`, `string`.
 */
function propertyTypeOf(child: UblXsdChild): string {
  const base =
    child.kind === 'aggregate'
      ? `Ubl${child.type}`
      : readingOf(child.term, qualifiedName(child)).valued
        ? `Ubl${child.term}`
        : 'string';
  return child.repeats ? `${base}[]` : base;
}

/**
 * The types the view has an interface for: every type a document reaches without passing through
 * an `ext:` element, whose content follows the extension's own schema.
 *
 * @param xsd - The IR.
 * @returns The types, in the IR's order, with their `cac:` and `cbc:` children.
 */
function viewTypes(xsd: UblXsd): [string, readonly UblXsdChild[]][] {
  const reached = new Set(['CreditNote', 'Invoice']);
  for (const type of reached) {
    for (const child of xsd.types.get(type) ?? []) {
      if (child.kind === 'aggregate' && child.prefix !== 'ext') {
        reached.add(child.type);
      }
    }
  }
  return [...xsd.types]
    .filter(([type]) => reached.has(type))
    .map(([type, children]) => [type, children.filter((child) => child.prefix !== 'ext')]);
}

/**
 * Renders the view types module.
 *
 * @param xsd - The IR.
 * @param provenance - `<origin>@<revision> (<version>)` of the schemas.
 * @returns The module source, before oxfmt.
 * @throws {Error} When a term has no reading in {@link TERMS}.
 * @example
 * ```ts
 * renderTypes(readUblXsd(read), specProvenance('ubl-2.1'));
 * ```
 */
export function renderTypes(xsd: UblXsd, provenance: string): string {
  const types = viewTypes(xsd);
  const used = new Set(
    types.flatMap(([, children]) =>
      children.flatMap((child) => (child.kind === 'basic' ? [child.term] : [])),
    ),
  );
  // In the order of their markers, as the view's leaves were first written.
  const leaves = [...xsd.terms]
    .filter(([term]) => used.has(term) && readingOf(term, term).valued)
    .sort(([a], [b]) => (readingOf(a, a).marker < readingOf(b, b).marker ? -1 : 1))
    .flatMap(([term, { attributes }]) => [
      `/** A UBL 2.1 \`${term}\`: its value, as written, with the attributes UBL gives the term. */`,
      `export interface Ubl${term} {`,
      '  /** The value, as written. */',
      '  value: string;',
      ...attributes.flatMap(({ name }) => [
        `  /** Attribute \`${name}\`. */`,
        `  ${propertyName(name)}?: string;`,
      ]),
      '}',
      '',
    ]);
  const interfaces = types.flatMap(([type, children]) => {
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
 * What the structure step needs of the schema set beyond the grammar: the target namespace of
 * every module, and the global elements of each signature schema.
 *
 * @example
 * ```ts
 * const set: UblSchemaSet = { namespaces: ['urn:x'], signatures: [{ elements: ['Signature'], namespace: 'urn:x' }] };
 * ```
 */
export interface UblSchemaSet {
  /** The target namespaces, each once, in the order of the modules' paths. */
  readonly namespaces: readonly string[];
  /** The global elements of each signature schema, sorted, in the order of the modules' paths. */
  readonly signatures: readonly {
    readonly elements: readonly string[];
    readonly namespace: string;
  }[];
}

/**
 * Reads the schema set: every module's target namespace, and the global elements of the
 * signature schemas (`sig`, `sac`, `sbc`, XML Signature and XAdES).
 *
 * @param read - Reads a file of the `ubl-2.1` source.
 * @param paths - The modules.
 * @returns The namespaces and the signature schemas' elements.
 * @throws {Error} When a module is not a schema, or has no target namespace.
 * @example
 * ```ts
 * readSchemaSet((path) => readSpecFile('ubl-2.1', path), listSpecFiles('ubl-2.1', '**\/*.xsd'));
 * ```
 */
export function readSchemaSet(
  read: (path: string) => string,
  paths: readonly string[],
): UblSchemaSet {
  const namespaces: string[] = [];
  const signatures: { elements: string[]; namespace: string }[] = [];
  const local = (name: string): string => name.slice(name.indexOf(':') + 1);
  for (const path of [...paths].sort()) {
    const { root } = parseXml(read(path));
    if (root === null || local(root.name) !== 'schema') {
      throw new Error(`${path} is not an XML schema.`);
    }
    const namespace = root.attributes['targetNamespace'];
    if (namespace === undefined) {
      throw new Error(`${path} has no target namespace.`);
    }
    if (!namespaces.includes(namespace)) {
      namespaces.push(namespace);
    }
    if (SIGNATURE_MODULE.test(path)) {
      const elements = elementsOf(root).flatMap((child) => {
        const { name } = child.attributes;
        return local(child.name) === 'element' && name !== undefined ? [name] : [];
      });
      signatures.push({ elements: elements.sort(), namespace });
    }
  }
  return { namespaces, signatures };
}

/**
 * Renders the schema set module of the parser.
 *
 * @param set - The schema set.
 * @param provenance - `<origin>@<revision> (<version>)` of the schemas.
 * @returns The module source, before oxfmt.
 * @example
 * ```ts
 * renderSchemaSet(readSchemaSet(read, paths), specProvenance('ubl-2.1'));
 * ```
 */
export function renderSchemaSet(set: UblSchemaSet, provenance: string): string {
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '// The pinned UBL 2.1 schema set beyond the grammar, as the UBL 2.1 structure step of',
    "// @einvoice-ts/parser/oioubl reads an extension's content against it.",
    '',
    '/** The target namespace of every module of the schema set: a type resolves only in one of them. */',
    `export const SCHEMA_NAMESPACES: readonly string[] = ${JSON.stringify(set.namespaces)};`,
    '',
    '/**',
    ' * The global elements of the signature schemas UBL 2.1 imports, by namespace, separated by',
    ' * spaces: what an extension may hold that the structure step does not check.',
    ' */',
    'export const SIGNATURE_ELEMENTS: Readonly<Record<string, string>> = {',
    ...set.signatures.map(
      ({ elements, namespace }) =>
        `  ${JSON.stringify(namespace)}: ${JSON.stringify(elements.join(' '))},`,
    ),
    '};',
    '',
  ].join('\n');
}

/**
 * The UBL generator, as `scripts/codegen.ts` runs it. Its files sit next to the hand-written
 * reader, so it lists them rather than the directory.
 */
export const generateUbl: Generator = {
  name: 'ubl',
  outputs: [GRAMMAR_FILE, TYPES_FILE, SCHEMA_SET_FILE],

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
    const set = readSchemaSet(
      (path) => readSpecFile('ubl-2.1', path),
      listSpecFiles('ubl-2.1', '**/*.xsd'),
    );
    await writeGenerated(
      SCHEMA_SET_FILE,
      await formatGenerated(SCHEMA_SET_FILE, renderSchemaSet(set, provenance)),
    );
    return [GRAMMAR_FILE, TYPES_FILE, SCHEMA_SET_FILE];
  },
};
