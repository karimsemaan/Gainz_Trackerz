import { ACTIVITY_MULTIPLIERS, GOAL_CALORIE_ADJUSTMENTS, PROTEIN_TARGETS, CALORIE_LIMITS } from './constants';
import type { UserProfile, MacroTargets, Sex, ActivityLevel, Goal } from './types';

export function calculateBMR(profile: UserProfile): number {
  const { age, sex, height, weight, bodyFatPercentage } = profile;
  
  // Convert to metric if needed
  const weightKg = profile.weightUnit === 'lbs' ? weight * 0.453592 : weight;
  const heightCm = profile.heightUnit === 'ft' ? height * 30.48 : height;
  
  if (bodyFatPercentage) {
    // Katch-McArdle Formula (when body fat % is known)
    const leanMass = weightKg * (1 - bodyFatPercentage / 100);
    return 370 + (21.6 * leanMass);
  } else {
    // Mifflin-St Jeor Formula
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return sex === 'male' ? base + 5 : base - 161;
  }
}

export function calculateTDEE(profile: UserProfile): number {
  const bmr = calculateBMR(profile);
  const activityMultiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel];
  return Math.round(bmr * activityMultiplier);
}

export function calculateMacroTargets(profile: UserProfile): MacroTargets {
  const tdee = calculateTDEE(profile);
  const goalAdjustment = GOAL_CALORIE_ADJUSTMENTS[profile.goal];
  
  // Calculate adjusted calories
  let targetCalories = Math.round(tdee * (1 + goalAdjustment));
  
  // Apply safety limits
  const limits = CALORIE_LIMITS[profile.sex === 'male' ? 'minimum' : 'maximum'];
  targetCalories = Math.max(
    CALORIE_LIMITS.minimum[profile.sex],
    Math.min(targetCalories, CALORIE_LIMITS.maximum[profile.sex])
  );
  
  // Calculate protein target
  const weightKg = profile.weightUnit === 'lbs' ? profile.weight * 0.453592 : profile.weight;
  const proteinGramsPerKg = PROTEIN_TARGETS[profile.goal];
  const proteinGrams = Math.round(weightKg * proteinGramsPerKg);
  
  // Calculate fat (25-35% of calories)
  const fatCalories = targetCalories * 0.3;
  const fatGrams = Math.round(fatCalories / 9);
  
  // Calculate carbs (remaining calories)
  const proteinCalories = proteinGrams * 4;
  const carbCalories = targetCalories - proteinCalories - fatCalories;
  const carbGrams = Math.round(carbCalories / 4);
  
  // Calculate fiber (14g per 1000 calories)
  const fiberGrams = Math.round((targetCalories / 1000) * 14);
  
  return {
    calories: targetCalories,
    protein: proteinGrams,
    carbs: carbGrams,
    fat: fatGrams,
    fiber: fiberGrams,
  };
}

export function adaptTDEE(
  currentTDEE: number,
  actualIntake: number[],
  weightChanges: number[],
  timeframeWeeks: number = 1
): number {
  // Calculate average intake and weight change
  const avgIntake = actualIntake.reduce((a, b) => a + b, 0) / actualIntake.length;
  const totalWeightChange = weightChanges.reduce((a, b) => a + b, 0);
  
  // 1 kg of fat ≈ 7700 calories
  const expectedCalorieBalance = totalWeightChange * 7700 / (timeframeWeeks * 7);
  const actualBalance = avgIntake - currentTDEE;
  
  // Bayesian update with conservative adjustment
  const adjustment = (expectedCalorieBalance - actualBalance) * 0.5;
  const newTDEE = Math.round(currentTDEE + adjustment);
  
  // Limit adjustment to ±10% per update
  const maxAdjustment = currentTDEE * 0.1;
  return Math.max(
    currentTDEE - maxAdjustment,
    Math.min(newTDEE, currentTDEE + maxAdjustment)
  );
}

export function calculateProgressiveOverload(
  previousWeight: number,
  previousReps: number,
  targetReps: { min: number; max: number },
  level: 'beginner' | 'intermediate' | 'advanced'
): { weight: number; targetReps: number } {
  // Double progression logic
  if (previousReps >= targetReps.max) {
    // Increase weight
    const increment = level === 'beginner' ? 2.5 : level === 'intermediate' ? 1.25 : 0.5;
    return {
      weight: previousWeight + increment,
      targetReps: targetReps.min,
    };
  } else if (previousReps < targetReps.min) {
    // Reduce weight
    const decrement = level === 'beginner' ? 2.5 : level === 'intermediate' ? 1.25 : 0.5;
    return {
      weight: Math.max(0, previousWeight - decrement),
      targetReps: targetReps.min,
    };
  } else {
    // Keep weight, increase reps
    return {
      weight: previousWeight,
      targetReps: Math.min(previousReps + 1, targetReps.max),
    };
  }
}

export function estimateOneRepMax(weight: number, reps: number): number {
  // Epley Formula
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export function calculateTrainingVolume(sets: { reps: number; weight: number }[]): number {
  return sets.reduce((total, set) => total + set.reps * set.weight, 0);
}

export function shouldDeload(
  averageRPE: number,
  weeksTraining: number,
  failureCount: number
): boolean {
  return (
    averageRPE >= 9 ||
    weeksTraining >= 6 ||
    failureCount >= 3
  );
}

export function convertWeight(value: number, from: 'kg' | 'lbs', to: 'kg' | 'lbs'): number {
  if (from === to) return value;
  if (from === 'kg' && to === 'lbs') return value * 2.20462;
  if (from === 'lbs' && to === 'kg') return value * 0.453592;
  return value;
}

export function convertHeight(value: number, from: 'cm' | 'ft', to: 'cm' | 'ft'): number {
  if (from === to) return value;
  if (from === 'cm' && to === 'ft') return value / 30.48;
  if (from === 'ft' && to === 'cm') return value * 30.48;
  return value;
}

export function formatMacros(macros: MacroTargets): string {
  return `${macros.calories}cal | P: ${macros.protein}g | C: ${macros.carbs}g | F: ${macros.fat}g`;
}

export function calculateMealMacros(
  foods: { calories: number; protein: number; carbs: number; fat: number; quantity: number }[]
): MacroTargets {
  return foods.reduce(
    (total, food) => ({
      calories: total.calories + food.calories * food.quantity,
      protein: total.protein + food.protein * food.quantity,
      carbs: total.carbs + food.carbs * food.quantity,
      fat: total.fat + food.fat * food.quantity,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getDayOfWeek(date: Date): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
}

export function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const daysSinceFirstDay = Math.floor((date.getTime() - firstDayOfYear.getTime()) / 86400000);
  return Math.ceil((daysSinceFirstDay + firstDayOfYear.getDay() + 1) / 7);
}