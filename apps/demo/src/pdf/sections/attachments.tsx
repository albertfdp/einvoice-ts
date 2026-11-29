import { Text } from '@/components/pdf/text/text';
import { View } from '@/lib/pdf-primitives';
import { attachmentLines } from '@/pdf/theme/select';

import { SectionHeading, type SectionRenderer } from './shared';

export const Notes: SectionRenderer = ({ theme, view }) => (
  <View>
    <SectionHeading section="notes" theme={theme} />
    {view.notes.map((note, index) => (
      <Text key={String(index)} theme={theme.tokens} variant="sm">
        {note}
      </Text>
    ))}
  </View>
);

export const Attachments: SectionRenderer = ({ theme, view }) => (
  <View>
    <SectionHeading section="attachments" theme={theme} />
    {attachmentLines(view).map((line, index) => (
      <Text key={`${line}-${String(index)}`} noMargin theme={theme.tokens} variant="xs">
        {line}
      </Text>
    ))}
  </View>
);
