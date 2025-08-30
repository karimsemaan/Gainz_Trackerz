export const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
} as const;

export const GOAL_CALORIE_ADJUSTMENTS = {
  cut: -0.15, // 15% deficit
  bulk: 0.15, // 15% surplus
  maintain: 0,
  recomp: -0.05, // 5% deficit
} as const;

export const PROTEIN_TARGETS = {
  cut: 2.2, // g/kg body weight
  bulk: 1.8,
  maintain: 1.6,
  recomp: 2.0,
} as const;

export const MACRO_RATIOS = {
  standard: {
    protein: 0.30,
    carbs: 0.40,
    fat: 0.30,
  },
  low_carb: {
    protein: 0.35,
    carbs: 0.20,
    fat: 0.45,
  },
  high_carb: {
    protein: 0.25,
    carbs: 0.50,
    fat: 0.25,
  },
} as const;

export const CALORIE_LIMITS = {
  minimum: {
    male: 1500,
    female: 1200,
  },
  maximum: {
    male: 4000,
    female: 3500,
  },
} as const;

export const RPE_SCALE = {
  1: 'Very easy',
  2: 'Easy',
  3: 'Moderate',
  4: 'Somewhat hard',
  5: 'Hard',
  6: 'Harder',
  7: 'Very hard',
  8: 'Very, very hard',
  9: 'Near maximal',
  10: 'Maximal',
} as const;

export const PORTION_UNITS = [
  'g',
  'oz',
  'cups',
  'tbsp',
  'tsp',
  'pieces',
  'slices',
  'ml',
  'fl oz',
  'serving',
] as const;

export const MEAL_TIMES = {
  breakfast: { start: '05:00', end: '11:00' },
  lunch: { start: '11:00', end: '15:00' },
  dinner: { start: '17:00', end: '21:00' },
  snack: { start: '00:00', end: '23:59' },
} as const;

export const WORKOUT_DURATION_LIMITS = {
  minimum: 15, // minutes
  maximum: 180, // minutes
  recommended: 60, // minutes
} as const;

export const REST_PERIODS = {
  strength: {
    compound: 180, // seconds
    isolation: 90,
  },
  hypertrophy: {
    compound: 120,
    isolation: 60,
  },
  endurance: {
    all: 30,
  },
} as const;

export const PROGRESSION_RULES = {
  beginner: {
    weightIncrease: 2.5, // kg
    repsRange: { min: 8, max: 12 },
  },
  intermediate: {
    weightIncrease: 1.25,
    repsRange: { min: 6, max: 10 },
  },
  advanced: {
    weightIncrease: 0.5,
    repsRange: { min: 4, max: 8 },
  },
} as const;

export const DELOAD_TRIGGERS = {
  consecutiveFailures: 3,
  weeksWithoutDeload: 6,
  rpeAverage: 9,
  fatigueSymptomsCount: 4,
} as const;

export const API_ENDPOINTS = {
  USDA_BASE: 'https://api.nal.usda.gov/fdc/v1',
  USDA_SEARCH: '/foods/search',
  USDA_FOOD: '/food',
} as const;

export const IMAGE_CONSTRAINTS = {
  maxSize: 10 * 1024 * 1024, // 10MB
  supportedFormats: ['image/jpeg', 'image/png', 'image/webp'],
  dimensions: {
    minWidth: 200,
    minHeight: 200,
    maxWidth: 4096,
    maxHeight: 4096,
  },
} as const;

export const CACHE_DURATIONS = {
  food: 86400, // 24 hours in seconds
  exercise: 604800, // 7 days
  userProfile: 3600, // 1 hour
  workoutProgram: 86400, // 24 hours
} as const;