---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

A document that holds a character XML 1.0 does not allow (a control character other than tab,
line feed and carriage return, `U+FFFE`, `U+FFFF`, or half of a surrogate pair) in any text or
attribute value no longer passes `validate()` and then serializes to XML that no parser accepts.

- `validate()` reports each such value as a fatal `EINV-XSD-LEXICAL` issue at its path, an
  attribute value at the attribute's path. Text without a decimal, boolean or date datatype is in
  the new `xs:string` lexical space (`LexicalSpace`), and `lexicalSpaceOf()` returns it for every
  such leaf. The message names the code point (`U+000C`); `data.value` keeps the text as it is.
- `serialize()` throws a `RangeError` naming the XPath and the code point instead of writing it.
- `nonXmlChar()` from `@einvoice-ts/core` returns the first such code point of a string.
