/**
 * Serialize, then parse back, documents no example holds: a complete fixture with a few of its
 * text values and attribute values replaced by generated strings.
 *
 * A replaced string either holds a character XML 1.0 does not allow, and then `serialize()`
 * throws and `validate()` reports it, or it does not, and then the document comes back unchanged.
 */
import type { Document, DocumentKind, Issue, ModelPath } from 'einvoice-ts';

import { nonXmlChar, parse, pathToString, serialize, validate, XSD_LEXICAL_ID } from 'einvoice-ts';
import { toXPath, walk } from 'einvoice-ts/schema';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { fullCreditNote, fullInvoice } from '../../serializer/test/fixtures.ts';

/** The base documents: every element and every attribute of their schema, at least once. */
const FIXTURES: Readonly<Record<DocumentKind, Document>> = {
  CreditNote: fullCreditNote,
  Invoice: fullInvoice,
};

/** A replaceable string of a document. */
interface Slot {
  /** Whether the string is an attribute value rather than the text of an element. */
  readonly attribute: boolean;
  /** The model path `validate()` reports the string at: the leaf, or the leaf's attribute. */
  readonly reported: ModelPath;
  /** The model path of the string itself, `value` included for a leaf object. */
  readonly target: ModelPath;
}

/** One generated string, written over one slot. */
interface Replacement {
  readonly slot: Slot;
  readonly text: string;
}

/**
 * The text values and attribute values of a document, in schema order.
 *
 * @param document - The document.
 * @returns Its slots.
 */
function slotsOf(document: Document): Slot[] {
  const slots: Slot[] = [];
  walk(document, document.kind, (node, value, path) => {
    if (node.kind !== 'text') {
      return;
    }
    if (typeof value === 'string') {
      slots.push({ attribute: false, reported: path, target: path });
      return;
    }
    const record = value as Readonly<Record<string, unknown>>;
    if (typeof record['value'] === 'string') {
      slots.push({ attribute: false, reported: path, target: [...path, 'value'] });
    }
    for (const { prop } of node.attrs ?? []) {
      if (typeof record[prop] === 'string') {
        slots.push({ attribute: true, reported: [...path, prop], target: [...path, prop] });
      }
    }
  });
  return slots;
}

/**
 * A copy of a document with the replacements written over it.
 *
 * @param document - The fixture.
 * @param replacements - What to write where.
 * @returns The new document.
 */
function replaced(document: Document, replacements: readonly Replacement[]): Document {
  const copy = structuredClone(document);
  for (const { slot, text } of replacements) {
    let parent = copy as unknown as Record<number | string, unknown>;
    for (const segment of slot.target.slice(0, -1)) {
      parent = parent[segment] as Record<number | string, unknown>;
    }
    parent[slot.target.at(-1)!] = text;
  }
  return copy;
}

/**
 * The parser's own findings, by what each is about, regardless of location and wording. The
 * `UBL-*` ids are the Schematron's syntax rules, and some of them read values (`UBL-SR-13`
 * counts the seller's tax schemes that are not `VAT`), so a generated value may rightly change
 * them; the oracle suite checks those against the Schematron. An `EINV-XML-*` finding about a
 * written document means the parser and the serializer disagree on its structure, except for the
 * one that reads a value, `EINV-XML-EMPTY`.
 *
 * @param issues - The diagnostics of a parse.
 * @returns The `EINV-XML-*` ones, as id and XPath, sorted.
 */
const ownFindings = (issues: readonly Issue[]): string[] =>
  issues
    .filter((issue) => issue.id.startsWith('EINV-XML-'))
    .map((issue) => `${issue.id} ${issue.xpath}`)
    .toSorted();

/**
 * One unit of a generated string. Printable ASCII is the most likely, so that most documents can
 * be written and exercise the round trip. The rest are what an XML writer must escape or reject:
 * markup, the whitespace a parser rewrites or a rule trims, Unicode spaces, and any code point at
 * all, the C0 controls and lone surrogates included.
 */
const unit = fc.oneof(
  {
    arbitrary: fc.integer({ max: 0x7e, min: 0x20 }).map((code) => String.fromCharCode(code)),
    weight: 8,
  },
  {
    arbitrary: fc.constantFrom(
      ']]>',
      '&',
      '&amp;',
      '<',
      '>',
      '"',
      "'",
      ' ',
      '\t',
      '\n',
      '\r',
      '\r\n',
      '\u00A0',
      '\u2028',
      '\uFEFF',
    ),
    weight: 4,
  },
  {
    arbitrary: fc.integer({ max: 0x10ffff, min: 0 }).map((code) => String.fromCodePoint(code)),
    weight: 2,
  },
  {
    arbitrary: fc.constantFrom(
      '\u0000',
      '\u0001',
      '\u000B',
      '\u000C',
      '\u001F',
      '\uFFFE',
      '\uFFFF',
      '\uD800',
      '\uDFFF',
    ),
    weight: 1,
  },
);

/**
 * A fixture, by kind, and one to three of its slots with a generated string each.
 *
 * @param kind - Which fixture.
 * @returns The arbitrary.
 */
function replacementsOf(kind: DocumentKind) {
  const slots = slotsOf(FIXTURES[kind]);
  return fc
    .uniqueArray(
      fc.record({
        slot: fc.nat({ max: slots.length - 1 }),
        text: fc.string({ maxLength: 8, unit }),
      }),
      { maxLength: 3, minLength: 1, selector: (entry) => entry.slot },
    )
    .map((entries) => ({
      kind,
      replacements: entries.map(({ slot, text }): Replacement => ({ slot: slots[slot]!, text })),
    }));
}

/** Text that `normalize-space()` turns into the empty string. */
const XML_BLANK = /^[\t\n\r ]*$/;

/** Every fixture, with generated strings. */
const generated = fc.oneof(replacementsOf('Invoice'), replacementsOf('CreditNote'));

/** Deterministic in CI; a failure prints the seed and the shrunk counterexample. */
const RUNS = { numRuns: 500, seed: 43 } as const;

/** About a second each locally, and coverage instrumentation doubles that; CI runners are slower. */
const TIMEOUT = { timeout: 30_000 } as const;

/**
 * The replacements that hold a character XML 1.0 does not allow.
 *
 * @param replacements - The generated strings.
 * @returns Those `nonXmlChar()` finds a code point in.
 */
const rejectedOf = (replacements: readonly Replacement[]): Replacement[] =>
  replacements.filter(({ text }) => nonXmlChar(text) !== undefined);

describe('serialize, then parse back, for generated text', () => {
  it(
    'refuses to write a character XML does not allow, which validate() reports',
    TIMEOUT,
    async () => {
      await fc.assert(
        fc.property(generated, ({ kind, replacements }) => {
          const rejected = rejectedOf(replacements);
          fc.pre(rejected.length > 0);
          const document = replaced(FIXTURES[kind], replacements);
          const lexical = validate(document)
            .issues.filter((issue) => issue.id === XSD_LEXICAL_ID)
            .map((issue) => issue.pathString);

          expect(() => serialize(document)).toThrow(RangeError);
          expect(lexical).toEqual(
            expect.arrayContaining(rejected.map(({ slot }) => pathToString(slot.reported))),
          );
        }),
        RUNS,
      );
    },
  );

  it('writes everything else, and parses it back unchanged', TIMEOUT, async () => {
    await fc.assert(
      fc.property(generated, ({ kind, replacements }) => {
        fc.pre(rejectedOf(replacements).length === 0);
        const document = replaced(FIXTURES[kind], replacements);
        // An element whose text is blank, as `normalize-space()` sees it, is `EINV-XML-EMPTY`
        // (no children and no text, as `PEPPOL-EN16931-R008` defines it).
        const emptied = replacements
          .filter(({ slot, text }) => !slot.attribute && XML_BLANK.test(text))
          .map(({ slot }) => `EINV-XML-EMPTY ${toXPath(slot.reported, kind)}`);
        const second = parse(serialize(document));

        expect(ownFindings(second.diagnostics)).toEqual(emptied.toSorted());
        expect(second.document).toEqual(document);
      }),
      RUNS,
    );
  });
});
