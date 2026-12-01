import React from 'react';
import { Text, View } from 'react-native';
import { nutritionLabelStyle } from './styles';
import type { NutritionLabelProps } from './types';
import {
  buildNutritionRows,
  NUTRITION_FOOTNOTE,
  roundCalories,
  type NutritionRow,
} from './fda';

const INDENT = ['', 'pl-4', 'pl-8'] as const;

export const NutritionLabel = React.forwardRef<
  React.ElementRef<typeof View>,
  NutritionLabelProps
>(
  (
    {
      size = 'md',
      servingsPerContainer,
      servingSize,
      calories,
      nutrients,
      showProteinDV = false,
      dailyValues,
      className,
      ...props
    },
    ref,
  ) => {
    const s = nutritionLabelStyle({ size });
    const { macros, micros } = buildNutritionRows(nutrients, { showProteinDV, dailyValues });
    const kcal = roundCalories(calories);

    const renderRow = (row: NutritionRow, first: boolean) => {
      const label =
        row.key === 'addedSugars' ? (
          <Text className={s.text()}>
            Includes {row.amount} Added Sugars
          </Text>
        ) : (
          <Text className={s.text()}>
            {row.key === 'transFat' ? (
              <Text className={`${row.bold ? s.bold() : s.text()} italic`}>Trans</Text>
            ) : null}
            <Text className={row.bold ? s.bold() : s.text()}>
              {row.key === 'transFat' ? ' Fat' : row.label}
            </Text>{' '}
            {row.amount}
          </Text>
        );
      return (
        <View key={row.key}>
          {!first && <View className={s.hair()} />}
          <View
            className={`flex-row justify-between py-0.5 ${INDENT[row.indent]}`}
            accessible
            accessibilityLabel={`${row.label} ${row.amount}${row.percent != null ? `, ${row.percent} percent daily value` : ''}`}
          >
            {label}
            {row.percent != null && (
              <Text className={s.bold()}>{row.percent}%</Text>
            )}
          </View>
        </View>
      );
    };

    return (
      <View
        ref={ref}
        accessibilityRole="summary"
        accessibilityLabel="Nutrition Facts"
        className={s.root({ class: className })}
        {...props}
      >
        <Text className={s.title()} accessibilityRole="header">Nutrition Facts</Text>
        <View className={s.hair()} />
        {servingsPerContainer != null && (
          <Text className={s.text()}>{servingsPerContainer} servings per container</Text>
        )}
        <View className="flex-row justify-between">
          <Text className={s.bold()}>Serving size</Text>
          <Text className={s.bold()}>{servingSize}</Text>
        </View>
        <View className={s.thick()} />
        <Text className={s.bold()}>Amount per serving</Text>
        <View className="flex-row items-end justify-between">
          <Text className={s.calories()}>Calories</Text>
          <Text className={s.calories()}>{kcal}</Text>
        </View>
        <View className={s.medium()} />
        <Text className={`${s.bold()} text-right`}>% Daily Value*</Text>
        <View className={s.hair()} />
        {macros.map((r, i) => renderRow(r, i === 0))}
        <View className={s.thick()} />
        {micros.map((r, i) => renderRow(r, i === 0))}
        <View className={s.medium()} />
        <Text className={s.footnote()}>{NUTRITION_FOOTNOTE}</Text>
      </View>
    );
  },
);

NutritionLabel.displayName = 'NutritionLabel';
