import type { RulesetComposition, ValidationRulesetInfo } from '@albertfdp/einvoice';

import { useId } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  describeAuto,
  NATIONAL_RULESETS,
  POSTPONED_COUNTRIES,
  type RulesChoice,
  withFace,
  withHideUblCr,
  withMode,
  withNational,
  withPeppol,
} from '@/lib/rules-choice';

/** The rules choice `App` shares between the tabs, with the composition it stands for. */
export interface SharedRules {
  readonly choice: RulesChoice;
  readonly onChange: (choice: RulesChoice) => void;
  /** `compositionFor(choice)`, memoized so that validation reruns only when the choice changes. */
  readonly ruleset: RulesetComposition | undefined;
}

interface RulesPickerProps {
  readonly choice: RulesChoice;
  readonly onChange: (choice: RulesChoice) => void;
  /** The rulesets of the latest validation, for Auto to show what they were resolved to. */
  readonly resolved: undefined | ValidationRulesetInfo;
}

/** Auto or a custom composition of the rulesets, listed in dependency order. */
export function RulesPicker({ choice, onChange, resolved }: RulesPickerProps) {
  const id = useId();

  return (
    <Card>
      <CardContent>
        <FieldSet>
          <FieldLegend>Validation rules</FieldLegend>
          <RadioGroup
            onValueChange={(mode) => {
              onChange(withMode(choice, mode === 'custom' ? 'custom' : 'auto'));
            }}
            value={choice.mode}
          >
            <Option
              description={
                choice.mode === 'auto' && resolved
                  ? describeAuto(resolved)
                  : "Picked from each document's customization id"
              }
              id={`${id}-auto`}
              label="Auto"
              value="auto"
            />
            <Option
              description="Choose the rulesets; each builds on the ones above it"
              id={`${id}-custom`}
              label="Custom"
              value="custom"
            />
          </RadioGroup>

          {choice.mode === 'custom' && (
            <FieldGroup className="gap-3 border-l pl-4">
              <RuleCheckbox
                checked
                description="Always on: every other ruleset builds on it"
                disabled
                id={`${id}-en16931`}
                label="EN 16931"
              />
              <RuleCheckbox
                checked={choice.peppol}
                description="Unticking it also unticks the national rules"
                id={`${id}-peppol`}
                label="Peppol BIS Billing 3.0"
                onCheckedChange={(on) => {
                  onChange(withPeppol(choice, on));
                }}
              />
              <FieldSet className="gap-3">
                <FieldLegend variant="label">National rules</FieldLegend>
                {NATIONAL_RULESETS.map(({ code, country }) => (
                  <RuleCheckbox
                    checked={choice.national.includes(code)}
                    description={`Only apply to suppliers in ${country}; ticking it also ticks Peppol`}
                    id={`${id}-${code}`}
                    key={code}
                    label={`${country} (${code})`}
                    onCheckedChange={(on) => {
                      onChange(withNational(choice, code, on));
                    }}
                  />
                ))}
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {POSTPONED_COUNTRIES.map(({ code, country }) => (
                    <RuleCheckbox
                      checked={false}
                      className="w-auto"
                      describedBy={`${id}-postponed`}
                      disabled
                      id={`${id}-${code}`}
                      key={code}
                      label={`${country} (${code})`}
                    />
                  ))}
                </div>
                <FieldDescription id={`${id}-postponed`}>
                  Other countries: postponed, not in this release
                </FieldDescription>
              </FieldSet>
              <FieldSet className="gap-3">
                <FieldLegend variant="label">CIUS</FieldLegend>
                <RuleCheckbox
                  checked={choice.face !== 'off'}
                  description="Spanish public administrations, through FACe; builds on EN 16931 only"
                  id={`${id}-es-face`}
                  label="CIUS-ES-FACE 1.0.0"
                  onCheckedChange={(on) => {
                    onChange(withFace(choice, 'strict', on));
                  }}
                />
                <RuleCheckbox
                  checked={choice.face === 'lenient'}
                  description="Accepts a last DIR3 unit without its closing |, as in FACe's own samples; ticking it also ticks CIUS-ES-FACE"
                  id={`${id}-es-face-lenient`}
                  label="Lenient DIR3 units (BT-10)"
                  onCheckedChange={(on) => {
                    onChange(withFace(choice, 'lenient', on));
                  }}
                />
              </FieldSet>
              <RuleCheckbox
                checked={choice.hideUblCr}
                description="Adds a ruleset that disables UBL-CR-*; only parsed XML has these warnings"
                id={`${id}-hide-ubl-cr`}
                label="Hide UBL-CR warnings"
                onCheckedChange={(on) => {
                  onChange(withHideUblCr(choice, on));
                }}
              />
            </FieldGroup>
          )}
        </FieldSet>
      </CardContent>
    </Card>
  );
}

interface OptionProps {
  readonly description: string;
  readonly id: string;
  readonly label: string;
  readonly value: RulesChoice['mode'];
}

function Option({ description, id, label, value }: OptionProps) {
  return (
    <Field orientation="horizontal">
      <RadioGroupItem aria-describedby={`${id}-hint`} id={id} value={value} />
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>
      </FieldContent>
    </Field>
  );
}

interface RuleCheckboxProps {
  readonly checked: boolean;
  readonly className?: string;
  /** The id of a description shared with other checkboxes, when it has none of its own. */
  readonly describedBy?: string;
  readonly description?: string;
  readonly disabled?: boolean;
  readonly id: string;
  readonly label: string;
  readonly onCheckedChange?: (checked: boolean) => void;
}

function RuleCheckbox({
  checked,
  className,
  describedBy,
  description,
  disabled = false,
  id,
  label,
  onCheckedChange,
}: RuleCheckboxProps) {
  const hint = description === undefined ? describedBy : `${id}-hint`;
  return (
    <Field className={className} data-disabled={disabled} orientation="horizontal">
      <Checkbox
        aria-describedby={hint}
        checked={checked}
        disabled={disabled}
        id={id}
        onCheckedChange={(state) => onCheckedChange?.(state === true)}
      />
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description !== undefined && (
          <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>
        )}
      </FieldContent>
    </Field>
  );
}
