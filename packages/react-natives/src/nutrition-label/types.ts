import type { View } from 'react-native';
import type { DailyValueMap, NutrientValues } from './fda';

export type NutritionLabelSize = 'sm' | 'md' | 'lg';

export interface NutritionLabelProps
  extends React.ComponentPropsWithoutRef<typeof View> {
  className?: string;
  size?: NutritionLabelSize;
  /** e.g. "8" or "About 4". */
  servingsPerContainer?: string | number;
  /** Household measure + metric, e.g. "2/3 cup (55g)". */
  servingSize: string;
  /** Raw calories per serving; FDA rounding is applied. */
  calories: number;
  /** Raw amounts per serving (g / mg / mcg). FDA rounding and %DV are applied. */
  nutrients: NutrientValues;
  /** Protein %DV is voluntary unless a protein claim is made. */
  showProteinDV?: boolean;
  /**
   * Daily Value reference amounts, e.g. loaded from your database.
   * Keys not provided fall back to the FDA 2020+ adult values.
   */
  dailyValues?: DailyValueMap;
}
