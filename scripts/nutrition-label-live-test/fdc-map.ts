/**
 * Maps USDA FoodData Central nutrient numbers (nutritionfacts.nutrient.number)
 * to NutritionLabel keys. Amounts in nutritionfacts are per 100 g of food.
 */
import type { NutrientKey, NutrientValues } from '../../packages/react-natives/src/nutrition-label/fda';

export const FDC_TO_LABEL: Record<string, NutrientKey> = {
  '204': 'totalFat',
  '606': 'saturatedFat',
  '605': 'transFat',
  '601': 'cholesterol',
  '307': 'sodium',
  '205': 'totalCarbohydrate',
  '291': 'dietaryFiber',
  '269': 'totalSugars',
  '539': 'addedSugars',
  '203': 'protein',
  '328': 'vitaminD', // D2 + D3, mcg
  '301': 'calcium',
  '303': 'iron',
  '306': 'potassium',
};

/** Energy: 208 (kcal); Foundation Foods often only have Atwater 957/958. */
export const ENERGY_NUMBERS = ['208', '958', '957'];

/** Some foundation foods report carbohydrate by summation (205.2) or sugars as 269.3. */
const ALIASES: Record<string, string> = { '205.2': '205', '269.3': '269' };

/** Accepts both the nested (wsapi model) and flat (live foods-test) nutritionfacts shapes. */
export interface FdcNutrientDoc {
  fdcId: number;
  amount?: number;
  nutrient?: { id?: number; number?: string; name?: string; unitName?: string };
  nutrientId?: number;
  nutrientNumber?: string | number;
  nutrientName?: string;
  unitName?: string;
}

/** FDC nutrient ids -> legacy numbers, for docs that only carry nutrientId. */
const ID_TO_NUMBER: Record<number, string> = {
  1008: '208', 2047: '957', 2048: '958', 1004: '204', 1258: '606', 1257: '605', 1253: '601',
  1093: '307', 1005: '205', 1050: '205.2', 1079: '291', 2000: '269', 1063: '269.3', 1235: '539',
  1003: '203', 1114: '328', 1110: '324', 1087: '301', 1089: '303', 1092: '306',
};

export function mapFdcToLabel(docs: FdcNutrientDoc[], servingGrams: number) {
  const scale = servingGrams / 100;
  const nutrients: NutrientValues = {};
  let calories: number | undefined;
  const unmapped: string[] = [];
  for (const d of docs) {
    const id = d.nutrientId ?? d.nutrient?.id;
    const raw = String(d.nutrientNumber ?? d.nutrient?.number ?? (id != null ? ID_TO_NUMBER[id] ?? '' : ''));
    const num = ALIASES[raw] ?? raw;
    const unit = (d.unitName ?? d.nutrient?.unitName ?? '').toLowerCase();
    const name = d.nutrientName ?? d.nutrient?.name ?? '';
    if (d.amount == null) continue;
    if (ENERGY_NUMBERS.includes(num) && unit === 'kcal') {
      // Prefer 208 over Atwater values.
      if (calories === undefined || num === '208') calories = d.amount * scale;
      continue;
    }
    const key = FDC_TO_LABEL[num];
    if (!key) { unmapped.push(`${raw} ${name}`); continue; }
    let amt = d.amount;
    if (key === 'vitaminD' && unit === 'iu') amt = amt / 40; // IU -> mcg
    if (nutrients[key] === undefined || num === raw) nutrients[key] = amt * scale;
  }
  return { calories: calories ?? 0, nutrients, unmapped };
}
