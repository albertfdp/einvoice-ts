import type {
  Issue,
  RulesetComposition,
  UncheckedDocument,
  XmlValidationResult,
} from 'einvoice-ts';

import { parse, UnsupportedDocumentError, validateXml, XmlSyntaxError } from 'einvoice-ts';

/** A document to inspect and where it came from (file name, sample, pasted text). */
export interface InspectSource {
  /** Unique per load, so loading the same text again starts from a fresh view. */
  readonly id: number;
  readonly name: string;
  /** Pasted or generated text, or a file's bytes, which `inspectXml` decodes as UTF-8. */
  readonly xml: string | Uint8Array;
}

let loads = 0;

/** A source for `xml`; call it once per load (from an event handler, not while rendering). */
export function createSource(name: string, xml: string | Uint8Array): InspectSource {
  loads += 1;
  return { id: loads, name, xml };
}

export interface InspectOptions {
  /** The rulesets to validate against; by default, those the customization id resolves to. */
  readonly ruleset?: RulesetComposition;
}

/** The file could not be read as an invoice at all. */
export interface InspectRejected {
  readonly location?: { readonly column: number; readonly excerpt: string; readonly line: number };
  readonly message: string;
  readonly status: 'rejected';
  readonly title: string;
}

/** The file was parsed (possibly with diagnostics) and validated. */
export interface InspectParsed {
  /** The unchecked model, mapped as far as the XML allows, even when the document is invalid. */
  readonly document: UncheckedDocument;
  /** Structural diagnostics and rule issues as one list: `validation.issues`. */
  readonly issues: readonly Issue[];
  readonly status: 'parsed';
  /** `validateXml`'s result; `validation.diagnostics` holds the raw parser diagnostics. */
  readonly validation: XmlValidationResult;
  /** The text that was parsed: the source's text, or its bytes decoded. */
  readonly xml: string;
}

export type InspectResult = InspectParsed | InspectRejected;

/**
 * What the library makes of a UBL file. `validateXml` parses and validates in one call, merging the
 * parser's diagnostics into the rule issues; it returns a document only when that document is
 * valid, so `parse` supplies the unchecked model the tree and the PDF show for any file. It never
 * throws: whatever goes wrong becomes a rejected result.
 */
export function inspectXml(
  source: string | Uint8Array,
  options: InspectOptions = {},
): InspectResult {
  const xml = typeof source === 'string' ? source : decodeUtf8(source);
  if (xml === undefined) {
    return {
      message:
        'Peppol BIS Billing 3.0 requires UTF-8, and this file is not valid UTF-8. It may be ' +
        'Latin-1, Windows-1252 or UTF-16. Save it as UTF-8 and load it again.',
      status: 'rejected',
      title: 'Not a UTF-8 file',
    };
  }
  try {
    const { document } = parse(xml);
    const validation = validateXml(xml, { ruleset: options.ruleset });
    return { document, issues: validation.issues, status: 'parsed', validation, xml };
  } catch (error) {
    return rejection(error);
  }
}

const utf8 = new TextDecoder('utf-8', { fatal: true });

function decodeUtf8(bytes: Uint8Array): string | undefined {
  try {
    return utf8.decode(bytes);
  } catch {
    return undefined;
  }
}

function rejection(error: unknown): InspectRejected {
  if (error instanceof XmlSyntaxError) {
    return {
      location: { column: error.column, excerpt: error.excerpt, line: error.line },
      message: error.message,
      status: 'rejected',
      title: 'Not well-formed XML',
    };
  }
  if (error instanceof UnsupportedDocumentError) {
    return {
      message: error.message,
      status: 'rejected',
      title: 'Not a UBL invoice or credit note',
    };
  }
  // Anything else is unexpected, for example the XML library overflowing its call stack on very
  // deeply nested elements. Report it instead of letting it take the page down.
  return {
    message: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    status: 'rejected',
    title: 'The file could not be processed',
  };
}
