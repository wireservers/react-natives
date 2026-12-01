/**
 * Recipe live test: foods-test recipe -> ingredient nutrients -> per-serving NutritionLabel.
 *
 *   npm run test:recipe -- [--id 1] [--env <path>]
 *   npm run test:recipe:mock
 *
 * Read-only. Writes recipe-<id>-label.html and recipe-<id>-label.json next to this script.
 */
import { MongoClient, ObjectId, type Db } from 'mongodb';
import dotenv from 'dotenv';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNutritionRows, roundCalories, type NutrientValues } from '../../packages/react-natives/src/nutrition-label/fda';
import type { FdcNutrientDoc } from './fdc-map';
import { addScaled, divide, fdcPerGram, toGrams, v3PerGram, type FdcPortion, type V3NutritionFacts } from './recipe-map';
import { renderLabelPage } from './render-label';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const recipeId = arg('id') ?? '1';
const mock = process.argv.includes('--mock');

interface Ingredient { foodId?: unknown; fdcId?: unknown; quantity?: number; amount?: number; unit?: string; name?: string }
interface PerGram { calories: number; nutrients: NutrientValues }
interface Resolved { label: string; perGram: PerGram | null; portions: FdcPortion[]; servingGrams?: number; note?: string }

async function findRecipe(db: Db, col: string, id: string) {
  const ors: Record<string, unknown>[] = [{ id }, { recipeId: id }, { slug: id }];
  if (/^\d+$/.test(id)) ors.push({ id: Number(id) }, { recipeId: Number(id) });
  if (ObjectId.isValid(id) && id.length === 24) ors.push({ _id: new ObjectId(id) });
  return db.collection(col).findOne({ $or: ors });
}

async function resolveFood(db: Db, foodsCol: string, nutCol: string, rawId: unknown): Promise<Resolved> {
  const id = String(rawId);
  const ors: Record<string, unknown>[] = [{ slug: id }, { id }];
  if (/^\d+$/.test(id)) ors.push({ fdcId: Number(id) }, { id: Number(id) });
  if (ObjectId.isValid(id) && id.length === 24) ors.push({ _id: new ObjectId(id) });
  const food = await db.collection(foodsCol).findOne({ $or: ors });
  const label = String(food?.description ?? food?.name ?? id);
  const portions = (food?.foodPortions ?? []) as FdcPortion[];

  // Shape A: USDA FDC rows keyed by fdcId (per 100 g).
  const fdcId = food?.fdcId ?? (/^\d+$/.test(id) ? Number(id) : undefined);
  if (fdcId != null) {
    const docs = (await db.collection(nutCol).find({ fdcId }).toArray()) as unknown as FdcNutrientDoc[];
    if (docs.length) return { label, perGram: fdcPerGram(docs), portions };
  }
  // Shape B: v3 nutritionFacts doc keyed by foodId.
  const keys = [id, food?._id?.toString(), food?.slug].filter(Boolean);
  const v3 = (await db.collection(nutCol).findOne({ foodId: { $in: keys } })) as V3NutritionFacts | null;
  if (v3) {
    const pg = v3PerGram(v3);
    return { label, perGram: pg, portions, servingGrams: v3.servingSize, note: pg ? undefined : `serving unit "${v3.servingUnit}" not grams` };
  }
  return { label, perGram: null, portions, note: food ? 'no nutrition rows' : 'food not found' };
}

async function main() {
  let recipe: Record<string, any>;
  let resolve: (fid: unknown) => Promise<Resolved>;
  let close = async () => {};

  if (mock) {
    recipe = {
      id: 1, title: 'Mock oatmeal bowl', servings: 2,
      ingredients: [
        { foodId: '100', quantity: 80, unit: 'g' },
        { foodId: '200', quantity: 1, unit: 'cup' },
        { foodId: '300', quantity: 1, unit: 'tbsp' },
      ],
      nutrition: { calories: 400 },
    };
    const db: Record<string, Resolved> = {
      '100': { label: 'Oats', portions: [], perGram: { calories: 3.79, nutrients: { totalFat: 0.065, saturatedFat: 0.011, sodium: 0.06, totalCarbohydrate: 0.677, dietaryFiber: 0.101, totalSugars: 0.01, protein: 0.132, iron: 0.0425, potassium: 3.62, calcium: 0.52 } } },
      '200': { label: 'Milk, 2%', portions: [{ amount: 1, gramWeight: 244, measureUnit: { name: 'cup' } }], perGram: { calories: 0.5, nutrients: { totalFat: 0.0198, saturatedFat: 0.0126, cholesterol: 0.08, sodium: 0.47, totalCarbohydrate: 0.048, totalSugars: 0.051, protein: 0.033, calcium: 1.2, potassium: 1.5, vitaminD: 0.012 } } },
      '300': { label: 'Honey', portions: [], perGram: { calories: 3.04, nutrients: { totalCarbohydrate: 0.824, totalSugars: 0.821, addedSugars: 0.821, sodium: 0.04, potassium: 0.52 } } },
    };
    resolve = async (fid) => db[String(fid)] ?? { label: String(fid), perGram: null, portions: [], note: 'food not found' };
  } else {
    const envPath = arg('env') ?? path.join(os.homedir(), 'source/nutri-platform-operational-v3/apps/api/.env');
    dotenv.config({ path: envPath });
    const { MONGO_URI, DB_NAME } = process.env;
    if (!MONGO_URI || !DB_NAME) throw new Error(`MONGO_URI/DB_NAME missing in ${envPath}`);
    const foodsCol = process.env.DB_FOODS_COLLECTION ?? 'foundationfoods';
    const nutCol = process.env.DB_NUTRITION_COLLECTION ?? process.env.DB_NUTRIENTS_COLLECTION ?? 'nutritionfacts';
    const recipesCol = process.env.DB_RECIPES_COLLECTION ?? 'recipes';
    const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 20000 });
    await client.connect();
    close = () => client.close();
    const db = client.db(DB_NAME);
    console.log(`Connected to ${DB_NAME}`);
    const r = await findRecipe(db, recipesCol, recipeId);
    if (!r) {
      const sample = await db.collection(recipesCol).find({}, { projection: { _id: 1, id: 1, recipeId: 1, slug: 1, title: 1 } }).limit(5).toArray();
      await close();
      throw new Error(`Recipe "${recipeId}" not found in ${recipesCol}. First recipes: ${JSON.stringify(sample)}`);
    }
    recipe = r;
    resolve = (fid) => resolveFood(db, foodsCol, nutCol, fid);
  }

  try {
    console.log(`Recipe: ${recipe.title} | fields: ${Object.keys(recipe).join(', ')}`);
    const servings = Number(recipe.servings) || 1;
    const ingredients = (recipe.ingredients ?? []) as Ingredient[];
    const total: PerGram = { calories: 0, nutrients: {} };
    const notes: string[] = [];
    let totalGrams = 0;

    for (const ing of ingredients) {
      const fid = ing.foodId ?? ing.fdcId;
      const qty = Number(ing.quantity ?? ing.amount ?? 0);
      const unit = String(ing.unit ?? 'g');
      const food = await resolve(fid);
      const g = toGrams(qty, unit, food.portions, food.servingGrams);
      const line = `${qty} ${unit} ${food.label} -> ${g.grams == null ? '?' : g.grams.toFixed(1) + ' g'} (${g.method})`;
      if (!food.perGram || g.grams == null) {
        notes.push(`EXCLUDED: ${line}; ${food.note ?? 'cannot convert to grams'}`);
        console.log('  x', line, food.note ?? '');
        continue;
      }
      if (g.method.startsWith('ASSUMED')) notes.push(`Assumed water density: ${qty} ${unit} ${food.label}`);
      addScaled(total, food.perGram, g.grams);
      totalGrams += g.grams;
      console.log('  +', line);
    }

    const per = divide(total, servings);
    const servingG = Math.round(totalGrams / servings);
    const rows = buildNutritionRows(per.nutrients);
    console.log(`\n=== Per serving (1 of ${servings}, ${servingG} g)`);
    console.log(`Calories ${roundCalories(per.calories)}`);
    for (const r of [...rows.macros, ...rows.micros]) {
      const ind = '  '.repeat(r.indent);
      console.log(`${ind}${r.label.padEnd(20 - ind.length)} ${r.amount.padStart(12)}  ${r.percent == null ? '' : r.percent + '%'}`);
    }

    const snap = recipe.nutrition ?? recipe.nutritionSnapshot;
    if (snap?.calories != null) {
      const msg = `Stored recipe snapshot: ${snap.calories} kcal vs computed ${Math.round(per.calories)} kcal per serving`;
      console.log(msg); notes.push(msg);
    }
    notes.push(`${ingredients.length} ingredients, ${totalGrams.toFixed(0)} g total, ${servings} servings; FDA 2020+ Daily Values.`);

    const base = path.join(here, `recipe-${recipeId}${mock ? '-mock' : ''}-label`);
    fs.writeFileSync(`${base}.json`, JSON.stringify({ recipe: { id: recipeId, title: recipe.title, servings }, servingGrams: servingG, perServing: per, notes }, null, 2));
    renderLabelPage({
      title: String(recipe.title ?? `Recipe ${recipeId}`),
      subtitle: `Recipe ${recipeId}${mock ? ' (mock data)' : ' - live data from foods-test'}`,
      servingsPerContainer: servings,
      servingSize: `1 serving (${servingG}g)`,
      calories: per.calories,
      nutrients: per.nutrients,
      notes,
    }, `${base}.html`);
    console.log(`\nWrote ${base}.html and .json`);
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error('FAILED:', String(e?.message ?? e).replace(/mongodb(\+srv)?:\/\/[^@]*@/g, '***@'));
  process.exit(1);
});
