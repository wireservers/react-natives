import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { ExampleSection } from '../example-section';
import { VariantPicker } from '../variant-picker';
import { useExampleCode } from '../example-code-context';
import { MaskedInput, MaskedInputField, MaskedInputReveal } from '@wireservers-ui/react-natives';

const roleOptions = ['admin', 'support', 'viewer'];
const durations = ['1500', '3000', '5000', '10000'];
const behaviors = ['hide', 'disable'];

export default function MaskedInputExamples() {
  const [role, setRole] = useState('admin');
  const [duration, setDuration] = useState('3000');
  const [behavior, setBehavior] = useState('hide');
  const [value, setValue] = useState('sk_live_51Hx9QfakeKey');
  const [last, setLast] = useState('none');

  useExampleCode(`import { MaskedInput, MaskedInputField, MaskedInputReveal } from '@wireservers-ui/react-natives';

export default function Example() {
  return (
    <MaskedInput
      revealDuration={${duration}}
      revealRoles={['admin', 'support']}
      userRoles={['${role}']}
      unauthorizedBehavior="${behavior}"
    >
      <MaskedInputField value={apiKey} onChangeText={setApiKey} />
      <MaskedInputReveal />
    </MaskedInput>
  );
}`, [role, duration, behavior]);

  return (
    <View style={{ gap: 24 }}>
      <ExampleSection title="Interactive" description="Reveal is limited to admin or support. Switch the current user's role to test the binding.">
        <View style={{ gap: 16 }}>
          <VariantPicker label="User role" options={roleOptions} value={role} onChange={setRole} />
          <VariantPicker label="Reveal ms" options={durations} value={duration} onChange={setDuration} />
          <VariantPicker label="Not permitted" options={behaviors} value={behavior} onChange={setBehavior} />
          <MaskedInput
            revealDuration={Number(duration)}
            revealRoles={['admin', 'support']}
            userRoles={[role]}
            unauthorizedBehavior={behavior as 'hide' | 'disable'}
            onReveal={() => setLast('revealed')}
            onHide={() => setLast('masked')}
            style={{ maxWidth: 420 }}
          >
            <MaskedInputField value={value} onChangeText={setValue} />
            <MaskedInputReveal />
          </MaskedInput>
          <Text>Last event: {last}</Text>
        </View>
      </ExampleSection>
    </View>
  );
}
