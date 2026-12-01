/**
 * Live test: foods-test (Cosmos DB Mongo) -> nutrient mapping -> FDA label rows.
 *
 *   npm i && npm run test:live -- [--env <path to .env>] [--fdcId <id>] [--grams <serving g>]
 *
 * Default env: ~/source/nutri-platform-operational-v3/apps/api/.env
 * (MONGO_URI, DB_NAME=foods-test, DB_FOODS_COLLECTION, DB_NUTRITION_COLLECTION).
 * Read-only: only find()/listCollections are used.
 */
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import {
  buildNutritionRows,
  roundCalories,
  DAILY_VALUES,
  type DailyValueMap,
} from '../../packages/react-natives/src/nutrition-label/fda';
import { mapFdcToLabel, type FdcNutrientDoc } from './fdc-map';

const arg = (n: string) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const grams = Number(arg('grams') ?? 100);

function print(title: string, calories: number, rows: ReturnType<typeof buildNutritionRows>) {
  console.log(`\n=== ${title} (${grams} g serving)`);
  console.log(`Calories ${roundCalories(calories)}`);
  for (const r of [...rows.macros, ...rows.micros]) {
    const indent = '  '.repeat(r.indent);
    console.log(`${indent}${r.label.padEnd(20 - indent.length)} ${r.amount.padStart(12)}  ${r.percent == null ? '' : r.percent + '%'}`);
  }
}

async function main() {
  if (process.argv.includes('--mock')) {
    const docs: FdcNutrientDoc[] = [
      { fdcId: 1, amount: 250, nutrient: { number: '208', unitName: 'KCAL' } },
      { fdcId: 1, amount: 3.2, nutrient: { number: '204', unitName: 'G' } },
      { fdcId: 1, amount: 0.7, nutrient: { number: '606', unitName: 'G' } },
      { fdcId: 1, amount: 400, nutrient: { number: '307', unitName: 'MG' } },
      { fdcId: 1, amount: 50, nutrient: { number: '205', unitName: 'G' } },
      { fdcId: 1, amount: 8, nutrient: { number: '203', unitName: 'G' } },
      { fdcId: 1, amount: 120, nutrient: { number: '328', unitName: 'IU' } },
      { fdcId: 1, amount: 2, nutrient: { number: '999', name: 'Unknown', unitName: 'G' } },
    ];
    const m = mapFdcToLabel(docs, grams);
    print('MOCK', m.calories, buildNutritionRows(m.nutrients));
    console.log('unmapped:', m.unmapped);
    return;
  }

  const envPath = arg('env') ?? path.join(os.homedir(), 'source/nutri-platform-operational-v3/apps/api/.env');
  dotenv.config({ path: envPath });
  const { MONGO_URI, DB_NAME } = process.env;
  if (!MONGO_URI || !DB_NAME) throw new Error(`MONGO_URI/DB_NAME missing in ${envPath}`);
  const foodsCol = process.env.DB_FOODS_COLLECTION ?? 'foundationfoods';
  const nutCol = process.env.DB_NUTRITION_COLLECTION ?? process.env.DB_NUTRIENTS_COLLECTION ?? 'nutritionfacts';

  const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db(DB_NAME);
    console.log(`Connected to ${DB_NAME}`);

    // 1) Is there a Daily Values collection? Use it if so; otherwise FDA defaults.
    const cols = (await db.listCollections().toArray()).map((c) => c.name);
    const dvCol = cols.find((c) => /daily.?value|dri|rdi|drv/i.test(c));
    let dailyValues: DailyValueMap | undefined;
    if (dvCol) {
      const dvDocs = await db.collection(dvCol).find().limit(50).toArray();
      console.log(`Daily Values collection found: ${dvCol} (${dvDocs.length} docs). Sample:`, dvDocs[0]);
    } else {
      console.log('No Daily Values collection in', DB_NAME, '- using FDA defaults:', DAILY_VALUES);
    }

    // 2) Pick a food.
    const fdcIdArg = arg('fdcId');
    const food = fdcIdArg
      ? await db.collection(foodsCol).findOne({ fdcId: Number(fdcIdArg) })
      : await db.collection(foodsCol).findOne({});
    if (!food) throw new Error('No food found');
    console.log(`Food: ${food.description} (fdcId ${food.fdcId})`);

    // 3) Load its nutrients and map.
    const docs = (await db.collection(nutCol).find({ fdcId: food.fdcId }).toArray()) as unknown as FdcNutrientDoc[];
    console.log(`${docs.length} nutrient docs in ${nutCol}`);
    const m = mapFdcToLabel(docs, grams);
    print(String(food.description), m.calories, buildNutritionRows(m.nutrients, { dailyValues }));
    if (m.unmapped.length) console.log(`\n${m.unmapped.length} nutrients not on the label (expected), e.g.`, m.unmapped.slice(0, 5));
  } finally {
    await client.close();
  }
}

main().catch((e) => {
  console.error('FAILED:', String(e?.message ?? e).replace(/mongodb(\+srv)?:\/\/[^@]*@/g, '***@'));
  process.exit(1);
});
