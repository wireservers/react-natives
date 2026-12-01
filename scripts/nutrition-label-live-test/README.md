# NutritionLabel — live data path (foods-test)

How live data in the `foods-test` Cosmos DB (Mongo API) database reaches the `NutritionLabel` component in `@wireservers-ui/react-natives` and `@wireservers-ui/next-natives`.

## Summary

```
foods-test (Cosmos DB Mongo, ws-cloud-mongo)
 ├─ foundationfoods   ── pick a food (fdcId, description)
 └─ nutritionfacts    ── per-food nutrient amounts, per 100 g
        │  find({ fdcId })
        ▼
 mapFdcToLabel(docs, servingGrams)          scripts/nutrition-label-live-test/fdc-map.ts
        │  USDA nutrient number → label key, scale to serving, IU → mcg
        ▼
 { calories, nutrients: NutrientValues }
        │
        ▼
 <NutritionLabel calories nutrients servingSize dailyValues? />
        │  FDA rounding + %DV (fda.ts)
        ▼
 Rendered Nutrition Facts panel (21 CFR 101.9)
```

## Connection

| Setting | Value / source |
|---|---|
| Cluster | `ws-cloud-mongo.global.mongocluster.cosmos.azure.com` (Cosmos DB for MongoDB vCore, SRV, TLS, SCRAM-SHA-256, `retrywrites=false`) |
| Database | `DB_NAME=foods-test` |
| Foods | `DB_FOODS_COLLECTION=foundationfoods` |
| Nutrients | `DB_NUTRITION_COLLECTION=nutritionfacts` (wsapi calls it `DB_NUTRIENTS_COLLECTION`) |
| Env files that already have these | `nutri-platform-operational-v3/apps/api/.env`, `nutri-platform-operational-v3/.env`, `wireservers/apis/wsapi/.env`, `wireservers/apis/food-api/.env` |

Never commit `MONGO_URI`; read it from one of the env files above.

## `nutritionfacts` document shape

From `wireservers/apis/wsapi/Models/Nutrition.js` (USDA FoodData Central format):

```js
{
  fdcId: Number,                 // parent food (foundationfoods.fdcId)
  nutrient: { id, number, name, rank, unitName },   // number = USDA nutrient number, e.g. "204"
  amount: Number,                // per 100 g of food
  foodNutrientDerivation: { … },
  foodClass: ObjectId            // ref FoodClass
}
```

## Nutrient mapping (USDA number → label key)

| USDA # | Label key | Unit |
|---|---|---|
| 208 (fallback 958, 957 Atwater) | calories | kcal |
| 204 | totalFat | g |
| 606 | saturatedFat | g |
| 605 | transFat | g |
| 601 | cholesterol | mg |
| 307 | sodium | mg |
| 205 (alias 205.2) | totalCarbohydrate | g |
| 291 | dietaryFiber | g |
| 269 (alias 269.3) | totalSugars | g |
| 539 | addedSugars | g |
| 203 | protein | g |
| 328 | vitaminD | mcg (IU ÷ 40) |
| 301 | calcium | mg |
| 303 | iron | mg |
| 306 | potassium | mg |

Amounts are per 100 g; scale by `servingGrams / 100`. Nutrients not in the table are ignored (they are not on the FDA panel).

## Daily Values

`foods-test` has no Daily Values collection in any of the API code. That means:

- `NutritionLabel` uses the FDA 2020+ adult Daily Values built into `fda.ts` by default.
- If a DV collection is added later, load it and pass it as the `dailyValues` prop (`DailyValueMap`). Missing keys fall back to FDA defaults. The live test script checks for a collection named like `dailyvalues` / `dri` / `rdi` / `drv` and reports it.

## Live test

Location: `react-natives/scripts/nutrition-label-live-test/`

```bash
cd ~/source/wireservers/internal/react-natives/scripts/nutrition-label-live-test
npm install
npm run test:live                               # first food, 100 g serving
npm run test:live -- --fdcId 321358 --grams 55  # specific food and serving size
npm run test:live -- --env ~/source/wireservers/apis/wsapi/.env
npm run test:mock                               # no DB, verifies the mapping
```

It is read-only (listCollections + find). It prints the database, whether a DV collection exists, the food, the nutrient-doc count, the rendered label rows with FDA rounding and %DV, and any unmapped nutrients.

## Known gaps

- Serving size (household measure + grams) is not in `nutritionfacts`; the app must supply it (from `foundationfoods.foodPortions` if present, or the recipe).
- Added sugars (539) are rarely present in Foundation Foods; the label then shows 0g, which is only correct for whole foods.
- Recipes need summing across ingredients before mapping; not covered here.

## Recipe labels

`recipe-test.ts` builds a per-serving label for a whole recipe:

1. Find the recipe in `recipes` by `id`, `recipeId`, `slug` or `_id`.
2. For each ingredient, resolve `foodId` against `foundationfoods` (by `fdcId`, `_id`, `slug` or `id`).
3. Convert `quantity` + `unit` to grams: mass units directly; `cup`/`tbsp`/`tsp`/`piece` via the food's `foodPortions`; otherwise water density (flagged in the notes). Ingredients that can't be converted are excluded and listed.
4. Load the food's `nutritionfacts` rows (flat `nutrientId`/`nutrientNumber`/`unitName`/`amount` per 100 g, or the nested wsapi shape), scale to grams, and sum.
5. Divide by `servings`; serving size is `1 serving (Xg)` from total grams / servings.
6. Compare with the stored `nutrition` / `nutritionSnapshot` calories, then write `recipe-<id>-label.html` (rendered with the real next-natives component) and `recipe-<id>-label.json`.

```bash
npm run test:recipe -- --id 1
npm run test:recipe:mock
```
