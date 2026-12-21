/**
 * Phase 6: Home Recipe Scaler & Per-Serving Macro Analyzer
 */

export interface ScalableIngredient {
  id: string;
  name: string;
  amount: number;
  unit: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ScaledRecipeResult {
  factor: number;
  totalKcal: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  kcalPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  scaledIngredients: Array<ScalableIngredient & { scaledAmount: number }>;
}

export function scaleRecipe(
  ingredients: ScalableIngredient[],
  baseServings: number,
  targetServings: number,
): ScaledRecipeResult {
  const base = Math.max(1, Number(baseServings || 1));
  const target = Math.max(1, Number(targetServings || 1));
  const factor = target / base;

  const round1 = (n: number) => Math.round(n * 10) / 10;

  const scaledIngredients = ingredients.map((it) => ({
    ...it,
    scaledAmount: round1(Math.max(0, Number(it.amount || 0)) * factor),
  }));

  const rawKcal = ingredients.reduce((s, it) => s + Math.max(0, Number(it.kcal || 0)), 0) * factor;
  const rawP = ingredients.reduce((s, it) => s + Math.max(0, Number(it.protein || 0)), 0) * factor;
  const rawC = ingredients.reduce((s, it) => s + Math.max(0, Number(it.carbs || 0)), 0) * factor;
  const rawF = ingredients.reduce((s, it) => s + Math.max(0, Number(it.fat || 0)), 0) * factor;

  return {
    factor: Math.round(factor * 100) / 100,
    totalKcal: Math.round(rawKcal),
    totalProtein: round1(rawP),
    totalCarbs: round1(rawC),
    totalFat: round1(rawF),
    kcalPerServing: Math.round(rawKcal / target),
    proteinPerServing: round1(rawP / target),
    carbsPerServing: round1(rawC / target),
    fatPerServing: round1(rawF / target),
    scaledIngredients,
  };
}
