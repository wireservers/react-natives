import React, { useState } from 'react';
import { View } from 'react-native';
import { ExampleSection } from '../example-section';
import { VariantPicker } from '../variant-picker';
import { useExampleCode } from '../example-code-context';
import { NutritionLabel } from '@wireservers-ui/react-natives';

const sizes = ['sm', 'md', 'lg'] as const;

const sample = {
  totalFat: 7.8,
  saturatedFat: 0.9,
  transFat: 0,
  cholesterol: 0,
  sodium: 690.5,
  totalCarbohydrate: 122.2,
  dietaryFiber: 22.2,
  totalSugars: 13.7,
  addedSugars: 4,
  protein: 29.4,
  vitaminD: 0,
  calcium: 154.7,
  iron: 10.1,
  potassium: 880.3,
};

export default function NutritionLabelExamples() {
  const [size, setSize] = useState<string>('md');

  useExampleCode(`import { NutritionLabel } from '@wireservers-ui/react-natives';

export default function Example() {
  return (
    <NutritionLabel
      size="${size}"
      servingsPerContainer={4}
      servingSize="1 cup (240g)"
      calories={670}
      nutrients={${JSON.stringify(sample)}}
    />
  );
}`, [size]);

  return (
    <View style={{ gap: 24 }}>
      <ExampleSection title="Interactive" description="Raw values in; FDA rounding and current Daily Values applied.">
        <View style={{ gap: 16 }}>
          <VariantPicker label="Size" options={[...sizes]} value={size} onChange={setSize} />
          <NutritionLabel
            size={size as (typeof sizes)[number]}
            servingsPerContainer={4}
            servingSize="1 cup (240g)"
            calories={670}
            nutrients={sample}
          />
        </View>
      </ExampleSection>
      <ExampleSection title="Small amounts" description='Shows "less than" and zero rounding thresholds, plus optional protein %DV.'>
        <NutritionLabel
          servingsPerContainer="About 12"
          servingSize="2 tbsp (15g)"
          calories={42}
          showProteinDV
          nutrients={{ totalFat: 0.3, cholesterol: 3, sodium: 4, totalCarbohydrate: 0.7, dietaryFiber: 0.4, totalSugars: 0.2, protein: 0.6, calcium: 20, iron: 0.4, potassium: 60 }}
        />
      </ExampleSection>
    </View>
  );
}
