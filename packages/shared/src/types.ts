export type Goal = 'cut' | 'bulk' | 'maintain' | 'recomp';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extra_active';
export type Sex = 'male' | 'female';
export type WeightUnit = 'kg' | 'lbs';
export type HeightUnit = 'cm' | 'ft';

export interface User {
  id: string;
  email: string;
  name: string;
  profile?: UserProfile;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile {
  id: string;
  userId: string;
  age: number;
  sex: Sex;
  height: number;
  heightUnit: HeightUnit;
  weight: number;
  weightUnit: WeightUnit;
  activityLevel: ActivityLevel;
  goal: Goal;
  targetPace?: number; // kg per week
  bodyFatPercentage?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
}

export interface Food {
  id: string;
  fdcId?: string; // USDA Food Data Central ID
  name: string;
  brand?: string;
  barcode?: string;
  imageUrl?: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  saturatedFat?: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FoodLog {
  id: string;
  userId: string;
  foodId: string;
  food: Food;
  mealType: MealType;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  loggedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Recipe {
  id: string;
  userId: string;
  name: string;
  description?: string;
  servings: number;
  ingredients: RecipeIngredient[];
  instructions?: string[];
  imageUrl?: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecipeIngredient {
  foodId: string;
  food: Food;
  quantity: number;
  unit: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscleGroups: MuscleGroup[];
  equipment: Equipment;
  videoUrl?: string;
  instructions?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type ExerciseCategory = 'strength' | 'cardio' | 'mobility' | 'plyometric';
export type MuscleGroup = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'legs' | 'glutes' | 'core' | 'full_body';
export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'bands' | 'kettlebell' | 'none';

export interface Workout {
  id: string;
  userId: string;
  name: string;
  programId?: string;
  exercises: WorkoutExercise[];
  notes?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  exerciseId: string;
  exercise: Exercise;
  sets: WorkoutSet[];
  notes?: string;
  order: number;
}

export interface WorkoutSet {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  targetReps?: number;
  actualReps?: number;
  weight?: number;
  rpe?: number; // Rate of Perceived Exertion (1-10)
  rir?: number; // Reps in Reserve
  duration?: number; // seconds
  distance?: number; // meters
  completedAt?: Date;
}

export interface WorkoutProgram {
  id: string;
  name: string;
  description?: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  goal: Goal;
  durationWeeks: number;
  daysPerWeek: number;
  workouts: ProgramWorkout[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProgramWorkout {
  week: number;
  day: number;
  workout: Workout;
}

export interface WeightLog {
  id: string;
  userId: string;
  weight: number;
  unit: WeightUnit;
  bodyFatPercentage?: number;
  notes?: string;
  loggedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface FoodRecognitionResult {
  items: RecognizedFood[];
  confidence: number;
  processedAt: Date;
}

export interface RecognizedFood {
  name: string;
  confidence: number;
  portion: {
    amount: number;
    unit: string;
  };
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}