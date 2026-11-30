/**
 * The OIOUBL rule-table generator: unit tests over small stylesheets in the skeleton's shape, with
 * made-up rules (no OIOUBL test or message text is kept here), then the counts and shapes of the
 * pinned release, read from `spec/vendor` at test time.
 */
import { brotliCompressSync, constants } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

import type { RuleTables } from '../../packages/validator/src/rule-table.ts';
import type * as Codegen from '../lib/codegen.ts';
import type { StylesheetRules } from './generate-oioubl-rules.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { holdsNeverCommitMark } from '../lib/generated-guard.ts';
import { NEVER_COMMIT_MARK, OIOUBL_RULES_PATH } from '../lib/generated-paths.ts';
import { readSpecFile, specProvenance } from '../lib/spec-files.ts';
import {
  generateOioublRules,
  OIOUBL_STYLESHEETS,
  oioublRuleTables,
  poolChecks,
  readCompiledSchematron,
  renderOioublRules,
  selfCheck,
  tableSize,
} from './generate-oioubl-rules.ts';

// The generator's run is tested without writing the table, which other test files read.
vi.mock('../lib/codegen.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof Codegen>()),
  writeGenerated: vi.fn(() => Promise.resolve()),
}));

const NS = 'xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:t="urn:test"';

/** The `<Xpath>` the skeleton writes into every `<Error>`. */
const LOCATION =
  '<Xpath><xsl:for-each select="ancestor-or-self::*">/<xsl:value-of select="name()"/>[<xsl:value-of select="count(preceding-sibling::*[name(.)=name(current())])+1"/>]</xsl:for-each></Xpath>';

/**
 * An `<Error>` as the skeleton writes it.
 *
 * @param description - The `<Description>` content.
 * @param location - The `<Xpath>` element.
 * @returns The markup.
 */
const error = (description: string, location = LOCATION): string =>
  `<Error><xsl:attribute name="context"><xsl:value-of select="concat(name(parent::*),'/',name())"/></xsl:attribute><Pattern>x</Pattern><Description>${description}</Description>${location}</Error>`;

/**
 * An assert as the skeleton compiles it.
 *
 * @param test - The test.
 * @param description - The message.
 * @returns The markup.
 */
const assert = (test: string, description: string): string =>
  `<xsl:choose><xsl:when test="${test}"/><xsl:otherwise>${error(description)}</xsl:otherwise></xsl:choose>`;

/**
 * A report as the skeleton compiles it.
 *
 * @param test - The test.
 * @param description - The message.
 * @returns The markup.
 */
const report = (test: string, description: string): string =>
  `<xsl:if test="${test}">${error(description)}</xsl:if>`;

/**
 * A rule template, ending with the skeleton's traversal.
 *
 * @param mode - Its mode.
 * @param match - Its pattern.
 * @param priority - Its priority.
 * @param body - Its variables and checks.
 * @returns The markup.
 */
const rule = (mode: string, match: string, priority: number, body: string): string =>
  `<xsl:template match="${match}" priority="${String(priority)}" mode="${mode}">${body}<xsl:apply-templates select="@*|*|comment()|processing-instruction()" mode="${mode}"/></xsl:template>`;

/**
 * The skeleton's default templates of a mode: text suppressed, and the traversal of attributes
 * and children, as release 1.17.2 writes them.
 *
 * @param mode - The mode.
 * @param descend - The `@*|node()` template's content; the skeleton's by default.
 * @returns The markup.
 */
const defaults = (
  mode: string,
  descend = `<xsl:choose><xsl:when test="not(@*)"><xsl:apply-templates select="node()" mode="${mode}"/></xsl:when><xsl:otherwise><xsl:apply-templates select="@*|node()" mode="${mode}"/></xsl:otherwise></xsl:choose>`,
): string =>
  `<xsl:template match="text()" priority="-1" mode="${mode}"/><xsl:template match="@*|node()" priority="-2" mode="${mode}">${descend}</xsl:template>`;

/**
 * A compiled stylesheet applying the given modes from its root template, with their default
 * templates.
 *
 * @param modes - The modes the root template applies, in order.
 * @param body - The rest of the stylesheet.
 * @param options - What differs from the skeleton's output.
 * @param options.attributes - The attributes of `xsl:stylesheet`.
 * @param options.defaults - The default templates; the skeleton's of each mode by default.
 * @returns The stylesheet.
 */
const stylesheet = (
  modes: readonly string[],
  body: string,
  options: { attributes?: string; defaults?: string } = {},
): string =>
  `<?xml version="1.0"?><xsl:stylesheet ${NS} ${options.attributes ?? 'version="2.0"'}><xsl:output method="xml"/><xsl:template match="*" mode="schematron-get-full-path"><xsl:text>/</xsl:text></xsl:template><xsl:template match="text()" priority="-1"/><xsl:template match="/"><Report>${modes.map((mode) => `<xsl:apply-templates select="/" mode="${mode}"/>`).join('')}</Report></xsl:template>${body}${options.defaults ?? [...new Set(modes)].map((mode) => defaults(mode)).join('')}</xsl:stylesheet>`;

/**
 * Reads a stylesheet with one rule in mode M1.
 *
 * @param body - The rule's variables and checks.
 * @returns What the stylesheet holds.
 */
const oneRule = (body: string): StylesheetRules =>
  readCompiledSchematron(stylesheet(['M1'], rule('M1', 't:a', 10, body)), 'test.xsl');

describe('readCompiledSchematron', () => {
  it('reads namespaces, globals, patterns in run order and rules by priority', () => {
    const rules = readCompiledSchematron(
      stylesheet(
        ['M3', 'M1', 'M2'],
        [
          `<xsl:variable name="Codes" select="',A,B,'"/>`,
          rule('M1', 't:a', 3998, report('t:b', '[F-X002] Second')),
          rule('M1', '/', 3999, assert('t:a', '[F-X001] First')),
          `<xsl:variable name="Late" select="1"/>`,
          rule('M3', '@t:c', 3999, assert('. = 1', '[W-X003] Third')),
        ].join(''),
      ),
      'test.xsl',
    );
    expect(rules.namespaces).toEqual({
      t: 'urn:test',
      xsl: 'http://www.w3.org/1999/XSL/Transform',
    });
    expect(rules.globals).toEqual([
      { name: 'Codes', select: "',A,B,'" },
      { name: 'Late', select: '1' },
    ]);
    expect(rules.patterns.map((pattern) => pattern.map((entry) => entry.context))).toEqual([
      ['@t:c'],
      ['/', 't:a'],
      [],
    ]);
    expect(rules.patterns[1]?.[0]?.checks).toEqual([
      { id: 'F-X001', kind: 'assert', message: ['First'], severity: 'fatal', test: 't:a' },
    ]);
    expect(rules.patterns[1]?.[1]?.checks).toEqual([
      { id: 'F-X002', kind: 'report', message: ['Second'], severity: 'fatal', test: 't:b' },
    ]);
    expect(rules.patterns[0]?.[0]?.checks[0]?.severity).toBe('warning');
    expect(rules.errorSites).toBe(3);
    expect(rules.unapplied).toEqual([]);
  });

  it('keeps the rules of a mode the root template never applies apart', () => {
    const rules = readCompiledSchematron(
      stylesheet(
        ['M1'],
        rule('M1', 't:a', 10, assert('t:b', '[F-X001] One')) +
          rule('M0', 't:c', 10, assert('t:d', '[F-X002] Two')),
      ),
      'test.xsl',
    );
    expect(rules.patterns.flat().map((entry) => entry.context)).toEqual(['t:a']);
    expect(rules.unapplied.map((entry) => entry.context)).toEqual(['t:c']);
    expect(rules.errorSites).toBe(2);
  });

  it('reads the message parts as XSLT writes them, without the id prefix', () => {
    const rules = oneRule(
      assert(
        't:b',
        `
          [F-X001]   Value '<xsl:text/>
            <xsl:value-of select="@t:c"/>
            <xsl:text/>' and '<xsl:value-of select="t:d"/>'<xsl:text>  kept </xsl:text>
          end
        `,
      ) +
        assert('t:b', '[F-X002] <xsl:value-of select="t:e"/><?pi ignored?>') +
        assert('t:b', '[OIOUBL-Common-GP99] Plain'),
    );
    expect(rules.patterns[0]?.[0]?.checks.map((check) => [check.id, check.message])).toEqual([
      ['F-X001', ["Value '", { select: '@t:c' }, "' and '", { select: 't:d' }, "' kept end"]],
      ['F-X002', [{ select: 't:e' }]],
      ['OIOUBL-Common-GP99', ['Plain']],
    ]);
    expect(rules.patterns[0]?.[0]?.checks[2]?.severity).toBe('fatal');
  });

  it('reads the variables of a rule, the xsl:choose ones included', () => {
    const rules = oneRule(
      [
        '<xsl:variable name="v" select="t:b"/>',
        '<xsl:variable xmlns:x="urn:x" name="w"><xsl:choose><xsl:when test="$v = 0">zero</xsl:when><xsl:when test="$v = 1"><xsl:value-of select="$v"/></xsl:when><xsl:otherwise><xsl:value-of select="$v + 1"/></xsl:otherwise></xsl:choose></xsl:variable>',
        assert('$w', '[F-X001] One'),
      ].join(''),
    );
    expect(rules.patterns[0]?.[0]?.lets).toEqual([
      { name: 'v', select: 't:b' },
      {
        choose: [
          { test: '$v = 0', value: ['zero'] },
          { test: '$v = 1', value: [{ select: '$v' }] },
          { value: [{ select: '$v + 1' }] },
        ],
        name: 'w',
      },
    ]);
  });

  it('reads the xsl:for-each-group check, and a report that also writes a stray Description', () => {
    const rules = oneRule(
      `<xsl:for-each-group xmlns:sch="urn:sch" select="t:b" group-by="@t:lang"><xsl:if test="count(current-group()) &gt; 1">${error('[W-X001] Twice: \'<xsl:value-of select="@t:lang"/>\'')}</xsl:if></xsl:for-each-group>` +
        `<xsl:if test="t:c"><Description>[F-X002] Stray</Description>${error('[F-X002] Stray')}</xsl:if>`,
    );
    expect(rules.patterns[0]?.[0]?.checks).toEqual([
      {
        groupBy: '@t:lang',
        id: 'W-X001',
        kind: 'group',
        message: ["Twice: '", { select: '@t:lang' }, "'"],
        select: 't:b',
        severity: 'warning',
      },
      { id: 'F-X002', kind: 'report', message: ['Stray'], severity: 'fatal', test: 't:c' },
    ]);
  });

  it.each([
    [
      'a top-level instruction it does not know',
      stylesheet(['M1'], '<xsl:key name="k" match="a" use="b"/>'),
      'test.xsl: unsupported top-level <xsl:key>.',
    ],
    [
      'a stylesheet without a root template',
      `<xsl:stylesheet ${NS}/>`,
      'test.xsl: no root template',
    ],
    [
      'a root template applying a mode to something other than the document',
      `<xsl:stylesheet ${NS}><xsl:template match="/"><xsl:apply-templates select="*" mode="M1"/></xsl:template></xsl:stylesheet>`,
      'test.xsl: unsupported <xsl:apply-templates select="*" mode="M1"> in the root template.',
    ],
    [
      'a root template applying templates without a mode',
      `<xsl:stylesheet ${NS}><xsl:template match="/"><xsl:apply-templates select="/"/></xsl:template></xsl:stylesheet>`,
      'test.xsl: unsupported <xsl:apply-templates select="/" mode="undefined"> in the root template.',
    ],
    [
      'a template of a pattern without a match pattern',
      stylesheet(['M1'], '<xsl:template name="x" mode="M1"/>'),
      'test.xsl: a template of mode M1 without a match pattern.',
    ],
    [
      'a global of another shape',
      stylesheet(['M1'], '<xsl:variable name="g"><xsl:copy-of select="1"/></xsl:variable>'),
      'test.xsl: unsupported content of $g in the globals.',
    ],
    [
      'a root template applying a mode twice',
      stylesheet(['M1', 'M1'], ''),
      'test.xsl: the root template applies mode M1 twice.',
    ],
    [
      'a default template it does not know',
      stylesheet(['M1'], '<xsl:template match="t:a" priority="-1" mode="M1"/>'),
      'test.xsl: unsupported default template t:a in mode M1.',
    ],
    [
      'two rules of a mode with one priority',
      stylesheet(['M1'], rule('M1', 't:a', 10, '') + rule('M1', 't:b', 10, '')),
      'test.xsl: two rules of mode M1 share priority 10.',
    ],
    [
      'a duplicate global',
      stylesheet(['M1'], '<xsl:variable name="g" select="1"/><xsl:variable name="g" select="2"/>'),
      'test.xsl: the global $g is declared twice.',
    ],
    ['not a stylesheet', '<!-- nothing --><a/>', 'test.xsl: not an XSLT stylesheet: <a>.'],
  ])('rejects %s', (_name, xsl, message) => {
    expect(() => readCompiledSchematron(xsl, 'test.xsl')).toThrow(message);
  });

  it.each([
    [
      'an instruction it does not know',
      '<xsl:for-each select="t:b"/>',
      'unsupported <xsl:for-each>',
    ],
    [
      'an assert without its xsl:otherwise',
      '<xsl:choose><xsl:when test="t:b"/></xsl:choose>',
      'unsupported <xsl:choose>',
    ],
    [
      'an assert without an <Error>',
      '<xsl:choose><xsl:when test="t:b"/><xsl:otherwise><Other/></xsl:otherwise></xsl:choose>',
      'unsupported <xsl:choose>',
    ],
    [
      'an assert without a test',
      `<xsl:choose><xsl:when/><xsl:otherwise>${error('[F-X001] One')}</xsl:otherwise></xsl:choose>`,
      '<xsl:when> without @test',
    ],
    [
      'a report without a test',
      `<xsl:if>${error('[F-X001] One')}</xsl:if>`,
      '<xsl:if> without @test',
    ],
    [
      'a group check without its xsl:if',
      '<xsl:for-each-group select="t:b" group-by="."/>',
      'unsupported <xsl:for-each-group>',
    ],
    [
      'a group check without an <Error>',
      '<xsl:for-each-group select="t:b" group-by="."><xsl:if test="count(current-group()) &gt; 1"/></xsl:for-each-group>',
      'unsupported <xsl:for-each-group>',
    ],
    [
      'a group check without a key',
      `<xsl:for-each-group select="t:b"><xsl:if test="count(current-group()) &gt; 1">${error('[W-X001] One')}</xsl:if></xsl:for-each-group>`,
      '<xsl:for-each-group> without @group-by',
    ],
    [
      'a value without a selection',
      assert('t:b', '[F-X001] <xsl:value-of/>'),
      '<xsl:value-of> without @select',
    ],
    ['a variable without a name', '<xsl:variable select="1"/>', '<xsl:variable> without @name'],
    [
      'a variable with both a selection and content',
      '<xsl:variable name="v" select="1">x</xsl:variable>',
      'unsupported content of $v',
    ],
    [
      'a variable of text alone',
      '<xsl:variable name="v">x</xsl:variable>',
      'unsupported content of $v',
    ],
    [
      'a variable branch without a test',
      '<xsl:variable name="v"><xsl:choose><xsl:when>x</xsl:when></xsl:choose></xsl:variable>',
      'unsupported <xsl:when> in $v',
    ],
    [
      'a report whose <Error> has no message',
      `<xsl:if test="t:b"><Error>${LOCATION}</Error></xsl:if>`,
      'a message without a bracketed rule id',
    ],
    [
      'an <Error> without a location',
      '<xsl:if test="t:b"><Error><Description>[F-X001] One</Description></Error></xsl:if>',
      'F-X001 does not locate its node as the skeleton does',
    ],
    [
      'an <Error> located by other instructions',
      `<xsl:if test="t:b">${error('[F-X001] One', '<Xpath><xsl:text>/</xsl:text><?pi x?></Xpath>')}</xsl:if>`,
      'F-X001 does not locate its node as the skeleton does',
    ],
    [
      'an assert of another shape',
      `<xsl:choose><xsl:when test="t:b">${error('[F-X001] One')}</xsl:when><xsl:otherwise/></xsl:choose>`,
      'unsupported <xsl:choose>',
    ],
    ['a report without an <Error>', '<xsl:if test="t:b"><Other/></xsl:if>', 'unsupported <xsl:if>'],
    [
      'a group check whose test is not a duplicate count',
      `<xsl:for-each-group select="t:b" group-by="@t:c"><xsl:if test="count(current-group()) &gt; 2">${error('[F-X001] One')}</xsl:if></xsl:for-each-group>`,
      'unsupported <xsl:for-each-group>',
    ],
    [
      'a variable of another shape',
      '<xsl:variable name="v"><xsl:copy-of select="t:b"/></xsl:variable>',
      'unsupported content of $v',
    ],
    [
      'a variable branch of another shape',
      '<xsl:variable name="v"><xsl:choose><xsl:when test="1"><xsl:copy-of select="t:b"/></xsl:when></xsl:choose></xsl:variable>',
      'unsupported <xsl:copy-of> in $v',
    ],
    [
      'a variable branch that is not a branch',
      '<xsl:variable name="v"><xsl:choose><xsl:if test="1">x</xsl:if></xsl:choose></xsl:variable>',
      'unsupported <xsl:if> in $v',
    ],
    [
      'a variable that shadows a global',
      '<xsl:variable name="Codes" select="1"/>',
      '$Codes shadows another variable',
    ],
    [
      'a variable declared twice',
      '<xsl:variable name="v" select="1"/><xsl:variable name="v" select="2"/>',
      '$v shadows another variable',
    ],
    ['a message without an id', assert('t:b', 'No id'), 'a message without a bracketed rule id'],
    [
      'a message starting with a value',
      assert('t:b', '<xsl:value-of select="t:c"/>[F-X001] One'),
      'a message without a bracketed rule id',
    ],
    [
      'an id of a family it does not know',
      assert('t:b', '[I-X001] Info'),
      'rule id I-X001 is neither F-, W- nor OIOUBL-Common-GP',
    ],
    [
      'a message with an element it does not know',
      assert('t:b', '[F-X001] <b>bold</b>'),
      'unsupported <b> in the message of F-X001',
    ],
    [
      'an <Error> with another location',
      `<xsl:if test="t:b">${error('[F-X001] One', '<Xpath><xsl:value-of select="path()"/></Xpath>')}</xsl:if>`,
      'F-X001 does not locate its node as the skeleton does',
    ],
  ])('rejects a rule with %s, naming the rule', (_name, body, message) => {
    expect(() =>
      readCompiledSchematron(
        stylesheet(['M1'], `<xsl:variable name="Codes" select="1"/>${rule('M1', 't:a', 10, body)}`),
        'test.xsl',
      ),
    ).toThrow(`test.xsl: ${message} in the rule of mode M1 with priority 10.`);
  });

  it('rejects a rule template that does not end with the traversal of its mode', () => {
    const broken = (tail: string): string =>
      stylesheet(
        ['M1'],
        `<xsl:template match="t:a" priority="10" mode="M1">${tail}</xsl:template>`,
      );
    const message =
      'test.xsl: the rule of mode M1 with priority 10 does not end with the traversal of mode M1.';
    expect(() => readCompiledSchematron(broken(''), 'test.xsl')).toThrow(message);
    expect(() =>
      readCompiledSchematron(broken('<xsl:apply-templates select="*" mode="M1"/>'), 'test.xsl'),
    ).toThrow(message);
    const traversal =
      '<xsl:apply-templates select="@*|*|comment()|processing-instruction()" mode="M1"/>';
    expect(() =>
      readCompiledSchematron(broken(`${assert('t:b', '[F-X001] One')}${traversal}`), 'test.xsl'),
    ).not.toThrow();
    expect(() => readCompiledSchematron(broken(`${traversal}${traversal}`), 'test.xsl')).toThrow(
      'test.xsl: unsupported <xsl:apply-templates> in the rule of mode M1 with priority 10.',
    );
  });
});

describe('strict reading', () => {
  const read = (xsl: string) => () => readCompiledSchematron(xsl, 'test.xsl');
  const inRule = (body: string, options?: Parameters<typeof stylesheet>[2]): string =>
    stylesheet(['M1'], rule('M1', 't:a', 10, body), options);
  const group = (attributes: string): string =>
    `<xsl:for-each-group select="t:b" group-by="@k" ${attributes}><xsl:if test="count(current-group()) &gt; 1">${error('[W-X002] Twice')}</xsl:if></xsl:for-each-group>`;

  it.each([
    [
      'a value-of with a separator',
      inRule(report('t:b', '[F-X001] Found <xsl:value-of select="t:b" separator=", "/>.')),
      'test.xsl: unsupported @separator on <xsl:value-of> in the rule of mode M1 with priority 10.',
    ],
    [
      'a for-each-group with a collation',
      inRule(
        group(
          'collation="http://www.w3.org/2005/xpath-functions/collation/html-ascii-case-insensitive"',
        ),
      ),
      'test.xsl: unsupported @collation on <xsl:for-each-group> in the rule of mode M1 with priority 10.',
    ],
    [
      'a variable with a type',
      inRule(
        `<xsl:variable name="v" select="1" as="xs:integer"/>${report('$v = 1', '[F-X001] One')}`,
      ),
      'test.xsl: unsupported @as on <xsl:variable> in the rule of mode M1 with priority 10.',
    ],
    [
      'an xpath-default-namespace on the stylesheet',
      inRule(report('b', '[F-X001] One'), {
        attributes: 'version="2.0" xpath-default-namespace="urn:test"',
      }),
      'test.xsl: unsupported @xpath-default-namespace on <xsl:stylesheet>.',
    ],
    [
      'an xpath-default-namespace on a check',
      inRule(
        `<xsl:if test="b" xpath-default-namespace="urn:test">${error('[F-X001] One')}</xsl:if>`,
      ),
      'test.xsl: unsupported @xpath-default-namespace on <xsl:if> in the rule of mode M1 with priority 10.',
    ],
    [
      'an XSLT attribute on a literal result element',
      inRule(
        `<xsl:if test="t:b">${error('[F-X001] One').replace('<Error>', '<Error xsl:version="1.0">')}</xsl:if>`,
      ),
      'test.xsl: unsupported @xsl:version on <Error> in the rule of mode M1 with priority 10.',
    ],
    [
      'version 1.0, which runs in backwards-compatible mode',
      inRule(report('t:b', '[F-X001] One'), { attributes: 'version="1.0"' }),
      'test.xsl: unsupported version="1.0" on <xsl:stylesheet>: the table models XSLT 2.0 only.',
    ],
    [
      'a stylesheet without a version',
      inRule(report('t:b', '[F-X001] One'), { attributes: '' }),
      'test.xsl: unsupported version="undefined" on <xsl:stylesheet>: the table models XSLT 2.0 only.',
    ],
    [
      'a check that rebinds a prefix its test uses',
      inRule(`<xsl:if xmlns:t="urn:other" test="t:c">${error('[F-X001] Has a c')}</xsl:if>`),
      'test.xsl: the @test of <xsl:if> uses the prefix t, which it binds to another namespace than the stylesheet does, in the rule of mode M1 with priority 10.',
    ],
    [
      'a variable that binds a prefix the stylesheet lacks and its select uses',
      inRule(
        `<xsl:variable xmlns:o="urn:other" name="v" select="o:c"/>${report('$v', '[F-X001] One')}`,
      ),
      'test.xsl: the @select of <xsl:variable> uses the prefix o, which it binds to another namespace than the stylesheet does, in the rule of mode M1 with priority 10.',
    ],
    [
      'a rule template whose match uses a prefix it rebinds',
      stylesheet(
        ['M1'],
        `<xsl:template xmlns:t="urn:other" match="t:a" priority="10" mode="M1"><xsl:apply-templates select="@*|*|comment()|processing-instruction()" mode="M1"/></xsl:template>`,
      ),
      'test.xsl: the @match of <xsl:template> uses the prefix t, which it binds to another namespace than the stylesheet does, in the rule of mode M1 with priority 10.',
    ],
    [
      'a message value under a rebound prefix',
      inRule(
        `<xsl:if xmlns:t="urn:other" test="1">${error('[F-X001] <xsl:value-of select="t:c"/>')}</xsl:if>`,
      ),
      'test.xsl: the @select of <xsl:value-of> uses the prefix t, which it binds to another namespace than the stylesheet does, in the rule of mode M1 with priority 10.',
    ],
    [
      'a rebinding of the xsl prefix',
      inRule(`<xsl:if xmlns:xsl="urn:not-xslt" test="1">${error('[F-X001] One')}</xsl:if>`),
      'test.xsl: <xsl:if> binds the prefix xsl to another namespace than the stylesheet does, in the rule of mode M1 with priority 10.',
    ],
    [
      'an instruction it does not know outside the rules',
      stylesheet(
        ['M1'],
        '<xsl:template match="a" mode="other"><xsl:message terminate="yes"/></xsl:template>',
      ),
      'test.xsl: unsupported <xsl:message> in the template for a of mode other.',
    ],
    [
      'a condition in the root template',
      `<?xml version="1.0"?><xsl:stylesheet ${NS} version="2.0"><xsl:template match="/"><Report><xsl:if test="t:a"><xsl:apply-templates select="/" mode="M1"/></xsl:if></Report></xsl:template>${defaults('M1')}</xsl:stylesheet>`,
      'test.xsl: unsupported <xsl:if> in the root template.',
    ],
    [
      'a default template that does not descend',
      inRule(report('t:b', '[F-X001] Found b'), {
        defaults:
          '<xsl:template match="text()" priority="-1" mode="M1"/><xsl:template match="@*|node()" priority="-2" mode="M1"/>',
      }),
      "test.xsl: the default template for @*|node() of mode M1 is not the skeleton's.",
    ],
    [
      'a default template that descends without the attributes',
      inRule(report('t:b', '[F-X001] Found b'), {
        defaults: defaults('M1', '<xsl:apply-templates select="node()" mode="M1"/>'),
      }),
      "test.xsl: the default template for @*|node() of mode M1 is not the skeleton's.",
    ],
    [
      'a text template that writes something',
      inRule(report('t:b', '[F-X001] Found b'), {
        defaults: defaults('M1').replace(
          '<xsl:template match="text()" priority="-1" mode="M1"/>',
          '<xsl:template match="text()" priority="-1" mode="M1"><xsl:value-of select="."/></xsl:template>',
        ),
      }),
      "test.xsl: the default template for text() of mode M1 is not the skeleton's.",
    ],
    [
      'a mode without its default templates',
      inRule(report('t:b', '[F-X001] Found b'), { defaults: '' }),
      "test.xsl: mode M1 lacks the skeleton's default template for @*|node().",
    ],
    [
      'a mode without its text template',
      inRule(report('t:b', '[F-X001] Found b'), {
        defaults: defaults('M1').replace(
          '<xsl:template match="text()" priority="-1" mode="M1"/>',
          '',
        ),
      }),
      "test.xsl: mode M1 lacks the skeleton's default template for text().",
    ],
  ])('fails on %s, naming the construct', (_name, xsl, message) => {
    expect(read(xsl)).toThrow(message);
  });

  it('accepts a binding of another prefix that no XPath in its scope uses, as release 1.17.2 has', () => {
    const rules = readCompiledSchematron(
      inRule(
        `<xsl:if xmlns:sch="urn:other-schematron" xmlns:t="urn:test" test="t:c">${error('[F-X001] <xsl:value-of select="name(t:c)"/>')}</xsl:if>`,
      ),
      'test.xsl',
    );
    expect(rules.patterns[0]?.[0]?.checks.map((check) => check.id)).toEqual(['F-X001']);
  });

  it('accepts the plain traversal as a default template, which descends the same way', () => {
    expect(
      read(
        inRule(report('t:b', '[F-X001] Found b'), {
          defaults: defaults('M1', '<xsl:apply-templates select="@*|node()" mode="M1"/>'),
        }),
      ),
    ).not.toThrow();
  });
});

describe('selfCheck', () => {
  it('accepts rules with one check per <Error> site whose every XPath compiles', () => {
    expect(() => {
      selfCheck(
        readCompiledSchematron(
          stylesheet(
            ['M1'],
            `<xsl:variable name="Codes" select="$Later"/><xsl:variable name="Later" select="1"/>${rule(
              'M1',
              't:a',
              10,
              '<xsl:variable name="v" select="t:b"/><xsl:variable name="w" select="$v"/>' +
                assert('$w = $Codes', '[F-X001] <xsl:value-of select="$v"/>'),
            )}`,
          ),
          'test.xsl',
        ),
        'test.xsl',
      );
    }).not.toThrow();
  });

  it.each([
    [
      'a check',
      assert('$missing', '[F-X001] One'),
      'F-X001 of rule 1.1 (F-X001) does not compile: The variable $missing is not declared. (XPST0008)',
    ],
    [
      'a variable of a rule, which sees only the variables before it',
      '<xsl:variable name="w" select="$v"/><xsl:variable name="v" select="1"/>',
      '$w of rule 1.1 does not compile: The variable $v is not declared. (XPST0008)',
    ],
  ])('fails when %s refers to a variable not in scope', (_name, body, message) => {
    expect(() => {
      selfCheck(oneRule(body), 'test.xsl');
    }).toThrow(`test.xsl: ${message}`);
  });

  it('fails when the checks are fewer than the <Error> sites', () => {
    const rules = readCompiledSchematron(
      stylesheet(
        ['M1'],
        `<xsl:template match="*" mode="other">${error('[F-X009] Elsewhere')}</xsl:template>${rule('M1', 't:a', 10, assert('t:b', '[F-X001] One'))}`,
      ),
      'test.xsl',
    );
    expect(() => {
      selfCheck(rules, 'test.xsl');
    }).toThrow('test.xsl: 1 checks read, but the stylesheet has 2 <Error> sites.');
  });

  it.each([
    ['the context', rule('M1', 't:a[', 10, ''), 'the context of rule 1.1'],
    ['a global', '<xsl:variable name="g" select="upper-case(1)"/>', 'the global $g'],
    [
      'a variable',
      rule('M1', 't:a', 10, '<xsl:variable name="v" select="for $x in 1 return $x"/>'),
      '$v of rule 1.1',
    ],
    [
      'a branch test',
      rule(
        'M1',
        't:a',
        10,
        '<xsl:variable name="v"><xsl:choose><xsl:when test="x:y">1</xsl:when></xsl:choose></xsl:variable>',
      ),
      '$v of rule 1.1',
    ],
    [
      'a branch value',
      rule(
        'M1',
        't:a',
        10,
        '<xsl:variable name="v"><xsl:choose><xsl:otherwise><xsl:value-of select="x:y"/></xsl:otherwise></xsl:choose></xsl:variable>',
      ),
      '$v of rule 1.1',
    ],
    [
      'a test',
      rule('M1', 't:a', 10, assert('if (1) then 2 else 3', '[F-X001] One')),
      'F-X001 of rule 1.1 (F-X001)',
    ],
    [
      'a message value',
      rule('M1', 't:a', 10, assert('1', '[F-X001] <xsl:value-of select="upper-case(.)"/>')),
      'F-X001 of rule 1.1 (F-X001)',
    ],
    [
      'a group selection',
      rule(
        'M1',
        't:a',
        10,
        `<xsl:for-each-group select="x:b" group-by="1"><xsl:if test="count(current-group()) &gt; 1">${error('[W-X001] One')}</xsl:if></xsl:for-each-group>`,
      ),
      'W-X001 of rule 1.1 (W-X001)',
    ],
    [
      'an unapplied rule',
      rule('M7', 't:z', 10, assert('x:y', '[F-X001] One')),
      'F-X001 of unapplied rule 1 (F-X001)',
    ],
  ])('fails when %s is outside the XPath subset, naming the construct', (_name, body, where) => {
    const rules = readCompiledSchematron(stylesheet(['M1'], body), 'test.xsl');
    expect(() => {
      selfCheck(rules, 'test.xsl');
    }).toThrow(
      new RegExp(
        `^test\\.xsl: ${where.replaceAll(/[$[.()]/gu, '\\$&')} does not compile: .+ \\((?:XPST0003|XPST0017|XPST0081)\\)$`,
        'u',
      ),
    );
  });

  it('never quotes the expression it could not compile, which may be the stylesheet text', () => {
    const rules = oneRule(assert("t:b[@made-up = 'x'", '[F-X001] One'));
    expect(() => {
      selfCheck(rules, 'test.xsl');
    }).toThrow(
      /^test\.xsl: F-X001 of rule 1\.1 \(F-X001\) does not compile: .+ of the expression\. \(XPST0003\)$/u,
    );
    expect(() => {
      selfCheck(rules, 'test.xsl');
    }).not.toThrow('made-up');
  });

  it('names a rule by its place and first check, never by its context, which is the stylesheet text', () => {
    const context = 't:made-up-context[t:made-up-child]';
    const read = (body: string): StylesheetRules =>
      readCompiledSchematron(
        stylesheet(['M1', 'M2'], `${rule('M1', 't:a', 10, '')}${rule('M2', context, 10, body)}`),
        'test.xsl',
      );
    const failure = (run: () => unknown): string => {
      try {
        run();
      } catch (error) {
        return (error as Error).message;
      }
      return '';
    };
    const compiling = failure(() => {
      selfCheck(read(assert('t:b[', '[F-X002] Two')), 'test.xsl');
    });
    const reading = failure(() => read('<xsl:sort/>'));
    expect(compiling).toMatch(/^test\.xsl: F-X002 of rule 2\.1 \(F-X002\) does not compile: /u);
    expect(reading).toBe(
      'test.xsl: unsupported <xsl:sort> in the rule of mode M2 with priority 10.',
    );
    expect([compiling, reading].filter((message) => message.includes('made-up'))).toEqual([]);
  });

  it('names the construct the evaluator lacks', () => {
    const rules = oneRule(assert('upper-case(t:b) = 1', '[F-X001] One'));
    expect(() => {
      selfCheck(rules, 'test.xsl');
    }).toThrow(
      'test.xsl: F-X001 of rule 1.1 (F-X001) does not compile: The function upper-case() is outside the XPath subset this evaluator implements. (XPST0017)',
    );
  });
});

describe('poolChecks', () => {
  it('holds each distinct check once, shared by rules and documents, in id order', () => {
    const one = assert('t:b', '[F-X002] Two');
    const other = report('t:c', '[F-X001] One');
    const a = readCompiledSchematron(
      stylesheet(['M1'], rule('M1', 't:a', 10, one + other) + rule('M1', 't:z', 9, one)),
      'a.xsl',
    );
    const b = readCompiledSchematron(
      stylesheet(['M1'], rule('M1', 't:b', 10, other) + rule('M2', 't:y', 10, one)),
      'b.xsl',
    );
    const tables = poolChecks({ A: a, B: b }, 'test@1');
    expect(tables.checks.map((check) => check.id)).toEqual(['F-X001', 'F-X002']);
    expect(tables.ruleset).toBe('test@1');
    expect(tables.documents.A.patterns).toEqual([
      [
        { checks: [1, 0], context: 't:a', lets: [] },
        { checks: [1], context: 't:z', lets: [] },
      ],
    ]);
    expect(tables.documents.B.patterns).toEqual([[{ checks: [0], context: 't:b', lets: [] }]]);
    expect(tables.documents.B.unapplied).toEqual([{ checks: [1], context: 't:y', lets: [] }]);
    expect(tables.documents.A.namespaces).toEqual(a.namespaces);
  });

  it('keeps checks of one id with different tests apart, ordered by their content', () => {
    const tables = poolChecks(
      {
        A: oneRule(assert('t:c', '[F-X001] One') + assert('t:b', '[F-X001] One')),
      },
      'test@1',
    );
    expect(tables.checks.map((check) => (check.kind === 'group' ? '' : check.test))).toEqual([
      't:b',
      't:c',
    ]);
    expect(tables.documents.A.patterns[0]?.[0]?.checks).toEqual([1, 0]);
  });
});

describe('renderOioublRules', () => {
  const tables: RuleTables<'CreditNote' | 'Invoice'> = poolChecks(
    {
      CreditNote: oneRule(assert('t:b', "[F-X001] It's")),
      Invoice: oneRule(report('t:c', '[W-X002] Two')),
    },
    'oioubl@0.0.1',
  );

  it('renders a module that lint accepts as it is, with a header naming its source', async () => {
    const source = renderOioublRules(tables, {
      provenance: 'owner/repo@abc (0.0.1)',
      sources: 'Stylesheets/a.xsl, Stylesheets/b.xsl',
    });
    expect(source.split('\n').slice(0, 2)).toEqual([
      '// AUTO-GENERATED from owner/repo@abc (0.0.1) by scripts/codegen/generate-oioubl-rules.ts — do not edit.',
      '// Source: Stylesheets/a.xsl, Stylesheets/b.xsl.',
    ]);
    expect(source).toContain("import type { RuleTables } from '../rule-table';");
    expect(source).toContain("export const OIOUBL_RULES: RuleTables<'CreditNote' | 'Invoice'> = {");
    const formatted = await formatGenerated(OIOUBL_RULES_PATH, source);
    expect(formatted).toContain(`message: ["It's"],`);
    const data = /= (\{[\s\S]*\});\n/u.exec(source)?.[1] ?? '';
    expect(JSON.parse(data)).toEqual(tables);
  });

  it('marks the module in its header and on its last line, so any copy is recognised', async () => {
    const source = renderOioublRules(tables, { provenance: 'p', sources: 's' });
    for (const text of [source, await formatGenerated(OIOUBL_RULES_PATH, source)]) {
      const lines = text.trimEnd().split('\n');
      expect(lines.slice(0, 5).filter(holdsNeverCommitMark)).toEqual([
        `// ${NEVER_COMMIT_MARK}: the pre-commit guard rejects any file holding this mark.`,
      ]);
      expect(lines.at(-1)).toBe(`// ${NEVER_COMMIT_MARK}`);
    }
  });

  it('writes every object with its keys in natural order', () => {
    const source = renderOioublRules(tables, { provenance: 'p', sources: 's' });
    const data = /= (\{[\s\S]*\});\n/u.exec(source)?.[1] ?? '';
    const keys: string[][] = [];
    JSON.parse(data, function collect(this: unknown, _key: string, value: unknown) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        keys.push(Object.keys(value));
      }
      return value;
    });
    for (const list of keys) {
      expect(list).toEqual(list.toSorted((x, y) => x.localeCompare(y, 'en', { numeric: true })));
    }
  });
});

describe('tableSize', () => {
  it('measures a module raw and brotli-compressed at the highest quality', () => {
    const source = 'export const a = 1;\n'.repeat(100);
    expect(tableSize(source)).toEqual({
      brotli: brotliCompressSync(source, {
        params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
      }).length,
      raw: 2000,
    });
  });
});

describe('the pinned OIOUBL 2.1 stylesheets', () => {
  const read = {
    CreditNote: readCompiledSchematron(
      readSpecFile('oioubl', OIOUBL_STYLESHEETS.CreditNote),
      OIOUBL_STYLESHEETS.CreditNote,
    ),
    Invoice: readCompiledSchematron(
      readSpecFile('oioubl', OIOUBL_STYLESHEETS.Invoice),
      OIOUBL_STYLESHEETS.Invoice,
    ),
  };
  const sites = (rules: StylesheetRules) =>
    [...rules.patterns.flat(), ...rules.unapplied].flatMap((entry) => entry.checks);
  const kinds = (rules: StylesheetRules): Record<string, number> => {
    const counts: Record<string, number> = {};
    for (const check of sites(rules)) {
      counts[check.kind] = (counts[check.kind] ?? 0) + 1;
    }
    return counts;
  };

  it('holds one check per <Error> site of each stylesheet, and passes the self-check', () => {
    expect(read.Invoice.errorSites).toBe(2298);
    expect(read.CreditNote.errorSites).toBe(1600);
    expect(sites(read.Invoice)).toHaveLength(2298);
    expect(sites(read.CreditNote)).toHaveLength(1600);
    expect(() => {
      selfCheck(read.Invoice, 'Invoice');
      selfCheck(read.CreditNote, 'CreditNote');
    }).not.toThrow();
  });

  it('has the patterns, globals and check kinds of release 1.17.2', () => {
    expect([read.Invoice.patterns.length, read.CreditNote.patterns.length]).toEqual([33, 26]);
    expect([read.Invoice.globals.length, read.CreditNote.globals.length]).toEqual([221, 221]);
    expect([read.Invoice, read.CreditNote].map(kinds)).toEqual([
      { assert: 927, group: 28, report: 1343 },
      { assert: 690, group: 22, report: 888 },
    ]);
  });

  it('keeps apart the Invoice rule outside any pattern, which the stylesheet never applies', () => {
    expect(read.Invoice.unapplied.map((entry) => entry.checks.map((check) => check.id))).toEqual([
      ['F-LIB013', 'F-LIB014'],
    ]);
    expect(read.CreditNote.unapplied).toEqual([]);
  });

  it('pools the checks of both stylesheets into one table, every expression compiling', () => {
    const tables = oioublRuleTables();
    const referenced = Object.values(tables.documents)
      .flatMap((table) => [...table.patterns.flat(), ...table.unapplied])
      .flatMap((entry) => entry.checks);
    expect(referenced).toHaveLength(2298 + 1600);
    expect(new Set(referenced).size).toBe(tables.checks.length);
    expect(tables.checks).toHaveLength(609);
    expect(tables.ruleset).toBe('oioubl@1.17.2');
  });
});

describe('generateOioublRules', () => {
  it('writes the table to its gitignored path, outside what is committed', () => {
    expect(generateOioublRules.outputs).toEqual([OIOUBL_RULES_PATH]);
    expect(generateOioublRules.uncommitted).toBe(true);
    expect(OIOUBL_RULES_PATH).toBe('packages/validator/src/generated/oioubl.rules.generated.ts');
  });

  it('writes the formatted module of the pinned release, and prints its size', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    expect(await generateOioublRules.run()).toEqual([OIOUBL_RULES_PATH]);
    const expected = await formatGenerated(
      OIOUBL_RULES_PATH,
      renderOioublRules(oioublRuleTables(), {
        provenance: specProvenance('oioubl'),
        sources: `${OIOUBL_STYLESHEETS.CreditNote}, ${OIOUBL_STYLESHEETS.Invoice}`,
      }),
    );
    // Compared as a boolean: a failing diff of the module would print the OIOUBL text.
    const calls = vi.mocked(writeGenerated).mock.calls;
    expect(calls.map(([path]) => path)).toEqual([OIOUBL_RULES_PATH]);
    expect(calls[0]?.[1] === expected, 'the module written is not the formatted table').toBe(true);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^packages\/validator\/src\/generated\/oioubl\.rules\.generated\.ts: 609 distinct checks; module [\d.]+ kB, [\d.]+ kB brotli; data as compact JSON [\d.]+ kB, [\d.]+ kB brotli$/u,
      ),
    );
    log.mockRestore();
  });
});
