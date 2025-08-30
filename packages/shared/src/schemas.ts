import { z } from 'zod';

export const UserProfileSchema = z.object({
  age: z.number().min(13).max(120),
  sex: z.enum(['male', 'female']),
  height: z.number().positive(),
  heightUnit: z.enum(['cm', 'ft']),
  weight: z.number().positive(),
  weightUnit: z.enum(['kg', 'lbs']),
  activityLevel: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active']),
  goal: z.enum(['cut', 'bulk', 'maintain', 'recomp']),
  targetPace: z.number().optional(),
  bodyFatPercentage: z.number().min(3).max(50).optional(),
});

export const FoodLogSchema = z.object({
  foodId: z.string(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  quantity: z.number().positive(),
  unit: z.string(),
  loggedAt: z.date().optional(),
});

export const WorkoutSetSchema = z.object({
  setNumber: z.number().positive(),
  targetReps: z.number().positive().optional(),
  actualReps: z.number().positive().optional(),
  weight: z.number().nonnegative().optional(),
  rpe: z.number().min(1).max(10).optional(),
  rir: z.number().min(0).max(10).optional(),
  duration: z.number().positive().optional(),
  distance: z.number().positive().optional(),
});

export const RecipeIngredientSchema = z.object({
  foodId: z.string(),
  quantity: z.number().positive(),
  unit: z.string(),
});

export const CreateRecipeSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  servings: z.number().positive(),
  ingredients: z.array(RecipeIngredientSchema).min(1),
  instructions: z.array(z.string()).optional(),
});

export const FoodSearchSchema = z.object({
  query: z.string().min(2),
  barcode: z.string().optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export const PhotoRecognitionSchema = z.object({
  image: z.string(), // base64 encoded
  multiItem: z.boolean().default(true),
  includePortions: z.boolean().default(true),
});

export const VoiceLogSchema = z.object({
  transcript: z.string(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
});

export const WorkoutGenerationSchema = z.object({
  goal: z.enum(['cut', 'bulk', 'maintain', 'recomp']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  daysPerWeek: z.number().min(1).max(7),
  equipment: z.array(z.enum(['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'bands', 'kettlebell', 'none'])),
  focusAreas: z.array(z.enum(['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core'])).optional(),
  durationWeeks: z.number().min(1).max(52).default(12),
});

export const MacroTargetUpdateSchema = z.object({
  calories: z.number().min(800).max(5000).optional(),
  protein: z.number().min(50).max(500).optional(),
  carbs: z.number().min(0).max(800).optional(),
  fat: z.number().min(20).max(300).optional(),
  autoAdjust: z.boolean().default(true),
});

export const WeightLogSchema = z.object({
  weight: z.number().positive(),
  unit: z.enum(['kg', 'lbs']),
  bodyFatPercentage: z.number().min(3).max(50).optional(),
  notes: z.string().max(500).optional(),
  loggedAt: z.date().optional(),
});

export const TDEECalculationSchema = z.object({
  profile: UserProfileSchema,
  includeActivityBoost: z.boolean().default(true),
  customMultiplier: z.number().min(0.8).max(2.0).optional(),
});

export const ProgressUpdateSchema = z.object({
  workoutId: z.string(),
  exerciseId: z.string(),
  sets: z.array(WorkoutSetSchema),
  notes: z.string().max(500).optional(),
});

export const MealTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  foods: z.array(FoodLogSchema),
  isPublic: z.boolean().default(false),
});

export const BarcodeSearchSchema = z.object({
  barcode: z.string().regex(/^\d{8,13}$/),
  country: z.string().length(2).optional(), // ISO country code
});

export const NutritionInsightsSchema = z.object({
  startDate: z.date(),
  endDate: z.date(),
  metrics: z.array(z.enum(['adherence', 'trends', 'deficiencies', 'habits'])),
});

export const DeloadCheckSchema = z.object({
  userId: z.string(),
  averageRPE: z.number().min(1).max(10),
  weeksTraining: z.number().positive(),
  failureCount: z.number().nonnegative(),
  fatigueSymptoms: z.array(z.string()).optional(),
});