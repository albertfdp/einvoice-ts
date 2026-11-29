import { compileRulesets, validateXml } from 'einvoice-ts';
import { describe, expect, it } from 'vitest';

import { faceSampleXml, validSampleXml } from '@/inspect/samples';
import {
  AUTO_RULES,
  compositionFor,
  describeAuto,
  HIDE_UBL_CR_ID,
  NATIONAL_RULESETS,
  POSTPONED_COUNTRIES,
  type RulesChoice,
  rulesetNames,
  withFace,
  withHideUblCr,
  withMode,
  withNational,
  withPeppol,
} from '@/lib/rules-choice';

const CUSTOM = withMode(AUTO_RULES, 'custom');

/** Every state the picker can reach from its initial state, one per distinct choice. */
function reachableStates(): RulesChoice[] {
  const actions: ((choice: RulesChoice) => RulesChoice)[] = [
    (choice) => withMode(choice, 'auto'),
    (choice) => withMode(choice, 'custom'),
    (choice) => withPeppol(choice, true),
    (choice) => withPeppol(choice, false),
    (choice) => withNational(choice, 'DK', true),
    (choice) => withNational(choice, 'DK', false),
    (choice) => withHideUblCr(choice, true),
    (choice) => withHideUblCr(choice, false),
    (choice) => withFace(choice, 'strict', true),
    (choice) => withFace(choice, 'strict', false),
    (choice) => withFace(choice, 'lenient', true),
    (choice) => withFace(choice, 'lenient', false),
  ];
  const key = (choice: RulesChoice) =>
    JSON.stringify({ ...choice, national: [...choice.national] });
  const seen = new Map([[key(AUTO_RULES), AUTO_RULES]]);
  const queue = [AUTO_RULES];
  for (let choice = queue.shift(); choice; choice = queue.shift()) {
    for (const action of actions) {
      const next = action(choice);
      if (!seen.has(key(next))) {
        seen.set(key(next), next);
        queue.push(next);
      }
    }
  }
  return [...seen.values()];
}

describe('compositionFor', () => {
  const states = reachableStates();
  const custom = states.filter((choice) => choice.mode === 'custom');

  it('validates without a ruleset in Auto, whatever the custom toggles say', () => {
    const auto = states.filter((choice) => choice.mode === 'auto');

    expect(auto).toHaveLength(custom.length);
    for (const choice of auto) expect(compositionFor(choice)).toBeUndefined();
  });

  it('reaches exactly the dependency-ordered compositions, each of which compiles', () => {
    const compositions = custom.map((choice) => compositionFor(choice) ?? []);

    const base = [
      'en16931',
      'en16931+peppol',
      'en16931+peppol+dk',
      `en16931+${HIDE_UBL_CR_ID}`,
      `en16931+peppol+${HIDE_UBL_CR_ID}`,
      `en16931+peppol+dk+${HIDE_UBL_CR_ID}`,
    ];
    const withCius = (cius: string) => base.map((ids) => ids.replace('en16931', `en16931+${cius}`));

    expect(compositions.map((list) => list.map(({ id }) => id).join('+')).sort()).toEqual(
      [...base, ...withCius('es-face'), ...withCius('es-face+es-face-lenient')].sort(),
    );
    for (const composition of compositions) {
      expect(() => compileRulesets(composition)).not.toThrow();
    }
  });

  it('never has national rules without Peppol', () => {
    expect(states.filter((choice) => choice.national.length > 0 && !choice.peppol)).toEqual([]);
    expect(states.some((choice) => choice.national.length > 0)).toBe(true);
  });
});

describe('toggles', () => {
  it('starts in Auto, with Peppol ticked for when Custom is chosen', () => {
    expect(AUTO_RULES).toEqual({
      face: 'off',
      hideUblCr: false,
      mode: 'auto',
      national: [],
      peppol: true,
    });
  });

  it('ticks CIUS-ES-FACE when its lenient buyer reference is ticked, and unticks both together', () => {
    const lenient = withFace(CUSTOM, 'lenient', true);

    expect(lenient.face).toBe('lenient');
    expect(withFace(lenient, 'lenient', false).face).toBe('strict');
    expect(withFace(lenient, 'strict', false).face).toBe('off');
    expect(withFace(lenient, 'strict', true).face).toBe('lenient');
    expect(withFace(CUSTOM, 'lenient', false).face).toBe('off');
  });

  it('keeps CIUS-ES-FACE independent of Peppol', () => {
    const face = withFace(withPeppol(CUSTOM, false), 'strict', true);

    expect(face).toMatchObject({ face: 'strict', peppol: false });
    expect(withPeppol(face, true)).toMatchObject({ face: 'strict', peppol: true });
  });

  it('ticks Peppol when Denmark is ticked', () => {
    expect(withNational(withPeppol(CUSTOM, false), 'DK', true)).toMatchObject({
      national: ['DK'],
      peppol: true,
    });
  });

  it('unticks Denmark when Peppol is unticked', () => {
    expect(withPeppol(withNational(CUSTOM, 'DK', true), false)).toMatchObject({
      national: [],
      peppol: false,
    });
  });

  it('keeps Peppol when Denmark is unticked, and lists a country once', () => {
    const danish = withNational(withNational(CUSTOM, 'DK', true), 'DK', true);

    expect(danish.national).toEqual(['DK']);
    expect(withNational(danish, 'DK', false)).toMatchObject({ national: [], peppol: true });
  });

  it('keeps the custom toggles through Auto', () => {
    const chosen = withHideUblCr(withNational(CUSTOM, 'DK', true), true);

    expect(withMode(withMode(chosen, 'auto'), 'custom')).toEqual(chosen);
  });
});

describe('national rulesets', () => {
  it('offers Denmark and lists the postponed countries', () => {
    expect(NATIONAL_RULESETS.map(({ code, ruleset }) => [code, ruleset.id])).toEqual([
      ['DK', 'dk'],
    ]);
    expect(POSTPONED_COUNTRIES.map(({ code }) => code)).toEqual([
      'DE',
      'GR',
      'IS',
      'IT',
      'NL',
      'NO',
      'SE',
      'SK',
    ]);
  });
});

describe('describing the rules that ran', () => {
  it('names each ruleset, leaving out the UBL-CR configuration', () => {
    expect(rulesetNames(['en16931', 'peppol', 'dk', HIDE_UBL_CR_ID])).toBe(
      'EN 16931 + Peppol BIS Billing 3.0 + Danish national rules',
    );
    expect(rulesetNames(['en16931', 'es-face', 'es-face-lenient'])).toBe(
      'EN 16931 + CIUS-ES-FACE + lenient DIR3 units',
    );
  });

  it('offers a FACe sample that is valid under its default composition', () => {
    const result = validateXml(faceSampleXml());

    expect(result.issues.filter((issue) => issue.severity === 'fatal')).toEqual([]);
    expect(result.ruleset.ids).toEqual(['en16931', 'es-face']);
  });

  it.each([
    {
      expected: 'EN 16931 + Peppol BIS Billing 3.0 (from the customization id)',
      name: 'a Peppol document',
      xml: validSampleXml(),
    },
    {
      expected: 'EN 16931 (from the customization id)',
      name: 'a plain EN 16931 document',
      xml: validSampleXml().replace(
        /<cbc:CustomizationID>[^<]*<\/cbc:CustomizationID>/,
        '<cbc:CustomizationID>urn:cen.eu:en16931:2017</cbc:CustomizationID>',
      ),
    },
    {
      expected: 'EN 16931 + CIUS-ES-FACE (from the customization id)',
      name: 'a FACe document',
      xml: faceSampleXml(),
    },
    {
      expected: 'EN 16931 (no customization id)',
      name: 'a document without a customization id',
      xml: validSampleXml().replace(/\s*<cbc:CustomizationID>[^<]*<\/cbc:CustomizationID>/, ''),
    },
  ])('shows what Auto resolved for $name', ({ expected, xml }) => {
    expect(describeAuto(validateXml(xml).ruleset)).toBe(expected);
  });
});
