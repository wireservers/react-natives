/**
 * FDA Nutrition Facts rules — 21 CFR 101.9 (2016 final rule, effective 2020+).
 * Rounding per 101.9(c); Daily Values per 101.9(c)(8)(iv) & (c)(9) for adults/children ≥4.
 */

export type NutrientKey =
  | 'totalFat'
  | 'saturatedFat'
  | 'transFat'
  | 'cholesterol'
  | 'sodium'
  | 'totalCarbohydrate'
  | 'dietaryFiber'
  | 'totalSugars'
  | 'addedSugars'
  | 'protein'
  | 'vitaminD'
  | 'calcium'
  | 'iron'
  | 'potassium';

/** Reference Daily Values (2,000 kcal diet). `null` = no %DV is declared. */
export const DAILY_VALUES: Record<NutrientKey, number | null> = {
  totalFat: 78,
  saturatedFat: 20,
  transFat: null,
  cholesterol: 300,
  sodium: 2300,
  totalCarbohydrate: 275,
  dietaryFiber: 28,
  totalSugars: null,
  addedSugars: 50,
  protein: 50,
  vitaminD: 20,
  calcium: 1300,
  iron: 18,
  potassium: 4700,
};

export const UNITS: Record<NutrientKey, 'g' | 'mg' | 'mcg'> = {
  totalFat: 'g',
  saturatedFat: 'g',
  transFat: 'g',
  cholesterol: 'mg',
  sodium: 'mg',
  totalCarbohydrate: 'g',
  dietaryFiber: 'g',
  totalSugars: 'g',
  addedSugars: 'g',
  protein: 'g',
  vitaminD: 'mcg',
  calcium: 'mg',
  iron: 'mg',
  potassium: 'mg',
};

const roundTo = (v: number, step: number) =>
  Math.round(v / step) * step;

const trim = (n: number) => String(Number(n.toFixed(1)));

/** Calories: <5 → 0, ≤50 → nearest 5, >50 → nearest 10. */
export function roundCalories(kcal: number): number {
  if (kcal < 5) return 0;
  if (kcal <= 50) return roundTo(kcal, 5);
  return roundTo(kcal, 10);
}

/** Returns the declared amount string (e.g. "7.5g", "less than 1g", "690mg"). */
export function formatAmount(key: NutrientKey, value: number): string {
  const u = UNITS[key];
  switch (key) {
    case 'totalFat':
    case 'saturatedFat':
    case 'transFat':
      if (value < 0.5) return `0${u}`;
      if (value < 5) return `${trim(roundTo(value, 0.5))}${u}`;
      return `${Math.round(value)}${u}`;
    case 'cholesterol':
      if (value < 2) return `0${u}`;
      if (value <= 5) return `less than 5${u}`;
      return `${roundTo(value, 5)}${u}`;
    case 'sodium':
      if (value < 5) return `0${u}`;
      if (value <= 140) return `${roundTo(value, 5)}${u}`;
      return `${roundTo(value, 10)}${u}`;
    case 'totalCarbohydrate':
    case 'dietaryFiber':
    case 'totalSugars':
    case 'addedSugars':
    case 'protein':
      if (value < 0.5) return `0${u}`;
      if (value < 1) return `less than 1${u}`;
      return `${Math.round(value)}${u}`;
    case 'vitaminD':
      return `${trim(roundTo(value, 0.1))}${u}`;
    case 'iron':
      return `${trim(roundTo(value, 0.1))}${u}`;
    case 'calcium':
    case 'potassium':
      // FDA Food Labeling Guide App. H: nearest 10 mg
      return `${roundTo(value, 10)}${u}`;
  }
}

const VITAMINS_MINERALS: NutrientKey[] = ['vitaminD', 'calcium', 'iron', 'potassium'];

/**
 * %DV. Macronutrients: nearest 1%.
 * Vitamins/minerals: <2% → 0, ≤10% → nearest 2%, ≤50% → nearest 5%, >50% → nearest 10%.
 */
export type DailyValueMap = Partial<Record<NutrientKey, number | null>>;

export function percentDailyValue(
  key: NutrientKey,
  value: number,
  dailyValues: DailyValueMap = DAILY_VALUES,
): number | null {
  const dv = key in dailyValues ? dailyValues[key] : DAILY_VALUES[key];
  if (dv == null) return null;
  const pct = (value / dv) * 100;
  if (!VITAMINS_MINERALS.includes(key)) return Math.round(pct);
  if (pct < 2) return 0;
  if (pct <= 10) return roundTo(pct, 2);
  if (pct <= 50) return roundTo(pct, 5);
  return roundTo(pct, 10);
}

/** Raw (unrounded) amounts per serving, in g / mg / mcg as listed in UNITS. */
export type NutrientValues = Partial<Record<NutrientKey, number>>;

export interface NutritionRow {
  key: NutrientKey;
  label: string;
  /** Label is bold (top-level nutrient). */
  bold: boolean;
  /** 0 = flush, 1 = indented, 2 = double-indented (Added Sugars). */
  indent: 0 | 1 | 2;
  amount: string;
  percent: number | null;
}

const ROWS: Array<Omit<NutritionRow, 'amount' | 'percent'>> = [
  { key: 'totalFat', label: 'Total Fat', bold: true, indent: 0 },
  { key: 'saturatedFat', label: 'Saturated Fat', bold: false, indent: 1 },
  { key: 'transFat', label: 'Trans Fat', bold: false, indent: 1 },
  { key: 'cholesterol', label: 'Cholesterol', bold: true, indent: 0 },
  { key: 'sodium', label: 'Sodium', bold: true, indent: 0 },
  { key: 'totalCarbohydrate', label: 'Total Carbohydrate', bold: true, indent: 0 },
  { key: 'dietaryFiber', label: 'Dietary Fiber', bold: false, indent: 1 },
  { key: 'totalSugars', label: 'Total Sugars', bold: false, indent: 1 },
  { key: 'addedSugars', label: 'Added Sugars', bold: false, indent: 2 },
  { key: 'protein', label: 'Protein', bold: true, indent: 0 },
];

const MICRO_ROWS: Array<{ key: NutrientKey; label: string }> = [
  { key: 'vitaminD', label: 'Vitamin D' },
  { key: 'calcium', label: 'Calcium' },
  { key: 'iron', label: 'Iron' },
  { key: 'potassium', label: 'Potassium' },
];

export interface BuildOptions {
  /** Protein %DV is voluntary unless a protein claim is made. Default false. */
  showProteinDV?: boolean;
  /** Daily Values to use (e.g. loaded from your DB). Missing keys fall back to FDA defaults. */
  dailyValues?: DailyValueMap;
}

/** Mandatory nutrients default to 0 when omitted, as the FDA format requires them all. */
export function buildNutritionRows(values: NutrientValues, opts: BuildOptions = {}) {
  const v = (k: NutrientKey) => values[k] ?? 0;
  // A nutrient declared as 0 must not show a non-zero %DV.
  const pct = (k: NutrientKey) =>
    /^0(?:[a-z]|$)/.test(formatAmount(k, v(k))) ? (DAILY_VALUES[k] == null && !(opts.dailyValues && opts.dailyValues[k] != null) ? null : 0)
      : percentDailyValue(k, v(k), opts.dailyValues);
  const macros: NutritionRow[] = ROWS.map((r) => ({
    ...r,
    amount: formatAmount(r.key, v(r.key)),
    percent:
      r.key === 'protein' && !opts.showProteinDV
        ? null
        : pct(r.key),
  }));
  const micros: NutritionRow[] = MICRO_ROWS.map((r) => ({
    ...r,
    bold: false,
    indent: 0,
    amount: formatAmount(r.key, v(r.key)),
    percent: pct(r.key),
  }));
  return { macros, micros };
}

export const NUTRITION_FOOTNOTE =
  '* The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.';
