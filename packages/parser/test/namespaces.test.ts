import { NS } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import {
  childScope,
  EXT_NAMESPACE,
  isNamespaceDeclaration,
  localNameOf,
  qualify,
  qualifyAttribute,
  resolveAttribute,
  resolveElement,
  ROOT_SCOPE,
  XML_NAMESPACE,
  XSI_NAMESPACE,
} from '../src/namespaces.ts';

describe('isNamespaceDeclaration', () => {
  it('recognises the default declaration and a prefixed one', () => {
    expect(isNamespaceDeclaration('xmlns')).toBe(true);
    expect(isNamespaceDeclaration('xmlns:cac')).toBe(true);
    expect(isNamespaceDeclaration('xmlnsish')).toBe(false);
    expect(isNamespaceDeclaration('schemeID')).toBe(false);
  });
});

describe('localNameOf', () => {
  it('drops the prefix', () => {
    expect(localNameOf('cbc:ID')).toBe('ID');
    expect(localNameOf('Invoice')).toBe('Invoice');
  });
});

describe('childScope', () => {
  it('binds a prefix and the default namespace, and inherits the rest', () => {
    const outer = childScope(ROOT_SCOPE, { xmlns: NS.invoice, 'xmlns:cbc': NS.cbc });
    const inner = childScope(outer, { 'xmlns:cac': NS.cac });

    expect(resolveElement(inner, 'cbc:ID').namespace).toBe(NS.cbc);
    expect(resolveElement(inner, 'cac:Party').namespace).toBe(NS.cac);
    expect(resolveElement(inner, 'Invoice').namespace).toBe(NS.invoice);
  });

  it('lets an inner element rebind a prefix and undeclare the default namespace', () => {
    const outer = childScope(ROOT_SCOPE, { xmlns: NS.invoice, 'xmlns:n1': NS.cbc });
    const inner = childScope(outer, { xmlns: '', 'xmlns:n1': NS.cac });

    expect(resolveElement(inner, 'n1:Party').namespace).toBe(NS.cac);
    expect(resolveElement(inner, 'Party').namespace).toBe('');
    expect(resolveElement(outer, 'n1:ID').namespace).toBe(NS.cbc);
  });

  it('returns the same scope when an element declares no namespace', () => {
    const outer = childScope(ROOT_SCOPE, { xmlns: NS.invoice });

    expect(childScope(outer, { schemeID: '0088' })).toBe(outer);
  });

  it('knows the reserved xml prefix without a declaration', () => {
    expect(resolveAttribute(ROOT_SCOPE, 'xml:lang').namespace).toBe(
      'http://www.w3.org/XML/1998/namespace',
    );
  });
});

describe('resolveElement', () => {
  it('leaves an unbound prefix without a namespace', () => {
    expect(resolveElement(ROOT_SCOPE, 'foo:Bar')).toEqual({ local: 'Bar', namespace: '' });
  });
});

describe('resolveAttribute', () => {
  it('puts an unprefixed attribute in no namespace, never the default one', () => {
    const scope = childScope(ROOT_SCOPE, { xmlns: NS.invoice });

    expect(resolveAttribute(scope, 'schemeID')).toEqual({ local: 'schemeID', namespace: '' });
  });

  it('resolves a prefixed attribute through the scope', () => {
    const scope = childScope(ROOT_SCOPE, { 'xmlns:xsi': XSI_NAMESPACE });

    expect(resolveAttribute(scope, 'xsi:schemaLocation').namespace).toBe(XSI_NAMESPACE);
  });

  it.each(['foo:bar', ':bar', 'empty:bar'])(
    'keeps the whole name of %s, whose prefix is not bound, so it is never the attribute bar',
    (name) => {
      const scope = childScope(ROOT_SCOPE, { xmlns: NS.invoice, 'xmlns:empty': '' });

      expect(resolveAttribute(scope, name)).toEqual({ local: name, namespace: '' });
    },
  );
});

describe('qualifyAttribute', () => {
  it('spells an attribute in no namespace, or with an unbound prefix, by its name', () => {
    expect(qualifyAttribute('', 'schemeID')).toBe('schemeID');
    expect(qualifyAttribute('', 'zz:schemeID')).toBe('zz:schemeID');
  });

  it('spells an attribute in a namespace as an EQName, a UBL namespace included', () => {
    expect(qualifyAttribute('http://example.test/a', 'b')).toBe('Q{http://example.test/a}b');
    expect(qualifyAttribute(NS.cbc, 'schemeID')).toBe(`Q{${NS.cbc}}schemeID`);
  });

  it('keeps the reserved xml prefix', () => {
    expect(qualifyAttribute(XML_NAMESPACE, 'lang')).toBe('xml:lang');
  });
});

describe('qualify', () => {
  it('spells a UBL namespace with the prefix the documentation uses', () => {
    expect(qualify(NS.cbc, 'ID', 'cbc:ID')).toBe('cbc:ID');
    expect(qualify(NS.cac, 'Party', 'n1:Party')).toBe('cac:Party');
    expect(qualify(EXT_NAMESPACE, 'UBLExtensions', 'ext:UBLExtensions')).toBe('ext:UBLExtensions');
  });

  it('spells any other namespace as an EQName, whatever prefix the document uses', () => {
    expect(qualify('urn:acme', 'Thing', 'a:Thing')).toBe('Q{urn:acme}Thing');
    expect(qualify('urn:acme', 'Note', 'cbc:Note')).toBe('Q{urn:acme}Note');
    expect(qualify('http://example.test/a/b', 'Thing', 'Thing')).toBe(
      'Q{http://example.test/a/b}Thing',
    );
  });

  it('spells an element in no namespace as an EQName with an empty URI', () => {
    expect(qualify('', 'Thing', 'Thing')).toBe('Q{}Thing');
    expect(qualify('', 'cac:Signature', 'q:cac:Signature')).toBe('Q{}cac:Signature');
  });

  it('spells the invoice and credit note namespaces below the document element as EQNames', () => {
    expect(qualify(NS.invoice, 'Note', 'Note')).toBe(`Q{${NS.invoice}}Note`);
    expect(qualify(NS.creditNote, 'Note', 'cn:Note')).toBe(`Q{${NS.creditNote}}Note`);
  });
});
