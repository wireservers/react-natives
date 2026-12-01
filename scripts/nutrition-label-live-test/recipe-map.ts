/**
 * Recipe -> NutritionLabel values.
 * Sums every ingredient's nutrients (scaled to the ingredient's grams), then divides by servings.
 */
import type { NutrientKey, NutrientValues } from '../../packages/react-natives/src/nutrition-label/fda';
import { mapFdcToLabel, type FdcNutrientDoc } from './fdc-map';

export const MASS_G: Record<string, number> = { g: 1, mg: 0.001, mcg: 1e-6, oz: 28.3495, lb: 453.592, kg: 1000 };
/** Volume in ml; converted with the food's own portion data when available, else water density. */
export const VOLUME_ML: Record<string, number> = { ml: 1, l: 1000, tsp: 4.92892, tbsp: 14.7868, cup: 236.588 };

export interface FdcPortion {
  amount?: number;
  gramWeight?: number;
  modifier?: string;
  portionDescription?: string;
  measureUnit?: { name?: string; abbreviation?: string };
}

export interface GramsResult { grams: number | null; method: string }

const unitAliases: Record<string, string[]> = {
  tsp: ['tsp', 'teaspoon'], tbsp: ['tbsp', 'tablespoon'], cup: ['cup'],
  piece: ['piece', 'each', 'whole', 'item', 'medium', 'large', 'small', 'slice', 'fruit'],
  serving: ['serving'],
};

export function toGrams(quantity: number, unitRaw: string, portions: FdcPortion[] = [], servingGrams?: number): GramsResult {
  const unit = unitRaw.toLowerCase().replace(/s$/, '');
  if (MASS_G[unit] != null) return { grams: quantity * MASS_G[unit], method: 'mass' };
  const names = unitAliases[unit] ?? [unit];
  const p = portions.find((x) => {
    const n = `${x.measureUnit?.name ?? ''} ${x.measureUnit?.abbreviation ?? ''} ${x.modifier ?? ''} ${x.portionDescription ?? ''}`.toLowerCase();
    return x.gramWeight && names.some((a) => n.includes(a));
  });
  if (p?.gramWeight) return { grams: quantity * (p.gramWeight / (p.amount || 1)), method: `portion "${p.measureUnit?.name ?? p.modifier ?? p.portionDescription}"` };
  if (unit === 'serving' && servingGrams) return { grams: quantity * servingGrams, method: 'food serving size' };
  if (VOLUME_ML[unit] != null) return { grams: quantity * VOLUME_ML[unit], method: 'ASSUMED water density' };
  return { grams: null, method: 'UNRESOLVED unit' };
}

/** v3 nutritionFacts shape: { foodId, servingSize, servingUnit, calories, nutrients: [{ nutrient, unit, value }] } */
export interface V3NutritionFacts {
  servingSize?: number;
  servingUnit?: string;
  calories?: number;
  nutrients?: Array<{ nutrient: string; unit?: string; value: number }>;
}

const NAME_TO_KEY: Array<[RegExp, NutrientKey]> = [
  [/^(total )?fat|total lipid/i, 'totalFat'],
  [/saturated/i, 'saturatedFat'],
  [/trans/i, 'transFat'],
  [/cholesterol/i, 'cholesterol'],
  [/sodium/i, 'sodium'],
  [/added sugar/i, 'addedSugars'],
  [/sugar/i, 'totalSugars'],
  [/fiber/i, 'dietaryFiber'],
  [/carbohydrate|^carbs?$/i, 'totalCarbohydrate'],
  [/protein/i, 'protein'],
  [/vitamin d/i, 'vitaminD'],
  [/calcium/i, 'calcium'],
  [/iron/i, 'iron'],
  [/potassium/i, 'potassium'],
];

/** Per-gram nutrient values from a v3 nutritionFacts doc. */
export function v3PerGram(nf: V3NutritionFacts) {
  const base = nf.servingSize && (nf.servingUnit ?? 'g').toLowerCase() === 'g' ? nf.servingSize : null;
  if (!base) return null;
  const nutrients: NutrientValues = {};
  for (const n of nf.nutrients ?? []) {
    const hit = NAME_TO_KEY.find(([re]) => re.test(n.nutrient));
    if (hit && nutrients[hit[1]] === undefined) nutrients[hit[1]] = n.value / base;
  }
  return { calories: (nf.calories ?? 0) / base, nutrients };
}

/** Per-gram nutrient values from FDC nutritionfacts docs (amounts are per 100 g). */
export function fdcPerGram(docs: FdcNutrientDoc[]) {
  const m = mapFdcToLabel(docs, 1);
  return { calories: m.calories, nutrients: m.nutrients };
}

export function addScaled(total: { calories: number; nutrients: NutrientValues }, perGram: { calories: number; nutrients: NutrientValues }, grams: number) {
  total.calories += perGram.calories * grams;
  for (const [k, v] of Object.entries(perGram.nutrients) as [NutrientKey, number][]) {
    total.nutrients[k] = (total.nutrients[k] ?? 0) + v * grams;
  }
}

export function divide(total: { calories: number; nutrients: NutrientValues }, by: number) {
  const out: NutrientValues = {};
  for (const [k, v] of Object.entries(total.nutrients) as [NutrientKey, number][]) out[k] = v / by;
  return { calories: total.calories / by, nutrients: out };
}
