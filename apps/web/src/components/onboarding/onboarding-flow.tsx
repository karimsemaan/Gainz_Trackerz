'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, ChevronLeft, User, Activity, Target, Zap, Check, Heart, TrendingUp, Scale } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

interface OnboardingData {
  name: string
  email: string
  age: number
  gender: 'male' | 'female'
  height: number
  heightUnit: 'ft' | 'cm'
  weight: number
  weightUnit: 'lbs' | 'kg'
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extra_active'
  goal: 'lose_weight' | 'maintain_weight' | 'gain_weight' | 'gain_muscle'
  targetWeight?: number
}

interface OnboardingFlowProps {
  onComplete: (data: OnboardingData & { calories: number; protein: number; carbs: number; fat: number }) => void
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isCalculating, setIsCalculating] = useState(false)

  const { register, handleSubmit, watch, setValue, formState: { errors }, trigger } = useForm<OnboardingData>({
    defaultValues: {
      heightUnit: 'ft',
      weightUnit: 'lbs',
      gender: 'male',
      activityLevel: 'moderately_active',
      goal: 'maintain_weight'
    }
  })

  const watchedValues = watch()

  const steps = [
    { id: 'welcome', title: 'Welcome!', icon: Heart },
    { id: 'basic', title: 'Basic Info', icon: User },
    { id: 'measurements', title: 'Measurements', icon: Scale },
    { id: 'activity', title: 'Activity Level', icon: Activity },
    { id: 'goals', title: 'Your Goals', icon: Target },
    { id: 'summary', title: 'Summary', icon: Check }
  ]

  const activityLevels = [
    { 
      value: 'sedentary', 
      label: 'Sedentary', 
      description: 'Little or no exercise',
      emoji: '😴',
      multiplier: 1.2
    },
    { 
      value: 'lightly_active', 
      label: 'Lightly Active', 
      description: 'Light exercise 1-3 days/week',
      emoji: '🚶',
      multiplier: 1.375
    },
    { 
      value: 'moderately_active', 
      label: 'Moderately Active', 
      description: 'Moderate exercise 3-5 days/week',
      emoji: '🏃',
      multiplier: 1.55
    },
    { 
      value: 'very_active', 
      label: 'Very Active', 
      description: 'Hard exercise 6-7 days/week',
      emoji: '💪',
      multiplier: 1.725
    },
    { 
      value: 'extra_active', 
      label: 'Extra Active', 
      description: 'Very hard exercise/sports & physical job',
      emoji: '🏋️',
      multiplier: 1.9
    }
  ]

  const goals = [
    { 
      value: 'lose_weight', 
      label: 'Lose Weight', 
      description: 'Create a calorie deficit',
      emoji: '📉',
      color: 'from-red-500 to-pink-500',
      calorieAdjustment: -500
    },
    { 
      value: 'maintain_weight', 
      label: 'Maintain Weight', 
      description: 'Keep current weight',
      emoji: '⚖️',
      color: 'from-blue-500 to-cyan-500',
      calorieAdjustment: 0
    },
    { 
      value: 'gain_weight', 
      label: 'Gain Weight', 
      description: 'Create a calorie surplus',
      emoji: '📈',
      color: 'from-green-500 to-emerald-500',
      calorieAdjustment: 300
    },
    { 
      value: 'gain_muscle', 
      label: 'Build Muscle', 
      description: 'Gain lean muscle mass',
      emoji: '💪',
      color: 'from-purple-500 to-violet-500',
      calorieAdjustment: 500
    }
  ]

  const calculateNutrition = (data: OnboardingData) => {
    // Convert height to cm if needed
    let heightInCm = data.height
    if (data.heightUnit === 'ft') {
      const feet = Math.floor(data.height)
      const inches = Math.round((data.height - feet) * 10)
      heightInCm = (feet * 30.48) + (inches * 2.54)
    }

    // Convert weight to kg if needed
    let weightInKg = data.weight
    if (data.weightUnit === 'lbs') {
      weightInKg = data.weight * 0.453592
    }

    // Calculate BMR using Mifflin-St Jeor Equation
    let bmr: number
    if (data.gender === 'male') {
      bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * data.age) + 5
    } else {
      bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * data.age) - 161
    }

    // Calculate TDEE (Total Daily Energy Expenditure)
    const activityMultiplier = activityLevels.find(a => a.value === data.activityLevel)?.multiplier || 1.55
    const tdee = bmr * activityMultiplier

    // Adjust calories based on goal with HEALTHY LIMITS
    let targetCalories = tdee
    
    switch (data.goal) {
      case 'lose_weight':
        // Safe weight loss: 0.5-1kg per week = 500-750 calorie deficit
        // But never go below 1200 calories (female) or 1500 calories (male)
        const minCalories = data.gender === 'male' ? 1500 : 1200
        const safeDeficit = Math.min(500, tdee - minCalories) // Max 500 cal deficit or to minimum safe level
        targetCalories = Math.max(tdee - safeDeficit, minCalories)
        break
      case 'gain_weight':
        targetCalories = tdee + 300 // Moderate surplus for healthy weight gain
        break
      case 'gain_muscle':
        targetCalories = tdee + 300 // Slight surplus for muscle building
        break
      default: // maintain_weight
        targetCalories = tdee
        break
    }

    targetCalories = Math.round(targetCalories)

    // Calculate macros using science-based approach
    
    // Step 1: Calculate protein based on body weight (1.6-2.2g per kg)
    let proteinGramsPerKg: number
    switch (data.goal) {
      case 'lose_weight':
        proteinGramsPerKg = 2.0 // Higher protein to preserve muscle during deficit
        break
      case 'gain_muscle':
        proteinGramsPerKg = 2.2 // Maximum protein for muscle building
        break
      case 'gain_weight':
        proteinGramsPerKg = 1.8 // Moderate protein for healthy weight gain
        break
      default: // maintain_weight
        proteinGramsPerKg = 1.6 // Base protein requirement
    }
    
    const protein = Math.round(weightInKg * proteinGramsPerKg)
    const proteinCalories = protein * 4
    
    // Step 2: Calculate fat as 25-35% of total calories
    let fatPercentage: number
    switch (data.goal) {
      case 'lose_weight':
        fatPercentage = 0.30 // 30% for hormone support during deficit
        break
      case 'gain_muscle':
        fatPercentage = 0.25 // Lower fat to make room for carbs
        break
      case 'gain_weight':
        fatPercentage = 0.35 // Higher fat for healthy weight gain
        break
      default: // maintain_weight
        fatPercentage = 0.30 // Moderate fat intake
    }
    
    const fatCalories = Math.round(targetCalories * fatPercentage)
    const fat = Math.round(fatCalories / 9) // 9 calories per gram
    
    // Step 3: Carbs fill the remaining calories
    const remainingCalories = targetCalories - proteinCalories - fatCalories
    const carbs = Math.round(remainingCalories / 4) // 4 calories per gram
    
    // Ensure we don't go negative on carbs
    const finalCarbs = Math.max(carbs, 50) // Minimum 50g carbs for brain function

    return { calories: targetCalories, protein, carbs: finalCarbs, fat }
  }

  const handleNext = async () => {
    if (currentStep === 1) {
      const isValid = await trigger(['name', 'email', 'age', 'gender'])
      if (!isValid) return
    } else if (currentStep === 2) {
      const isValid = await trigger(['height', 'weight'])
      if (!isValid) return
    }

    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const onSubmit = async (data: OnboardingData) => {
    setIsCalculating(true)
    
    try {
      // Calculate personalized nutrition targets
      const nutrition = calculateNutrition(data)
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      // Complete onboarding with calculated values
      onComplete({
        ...data,
        ...nutrition
      })
      
      toast.success('Welcome to Gainz Trackerz! 🎉')
    } catch (error) {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setIsCalculating(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Welcome
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-6"
          >
            <div className="w-24 h-24 mx-auto bg-gradient-to-r from-primary-500 to-purple-600 rounded-full flex items-center justify-center">
              <Zap className="h-12 w-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900">
              Welcome to Gainz Trackerz!
            </h2>
            <p className="text-lg text-gray-600 max-w-md mx-auto">
              Let's personalize your nutrition journey. We'll calculate your ideal calorie and macro targets based on your unique profile.
            </p>
            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto pt-4">
              <div className="bg-primary-50 p-4 rounded-xl">
                <div className="text-2xl mb-2">🎯</div>
                <p className="text-sm font-medium text-gray-900">Personalized Goals</p>
              </div>
              <div className="bg-green-50 p-4 rounded-xl">
                <div className="text-2xl mb-2">📊</div>
                <p className="text-sm font-medium text-gray-900">Track Progress</p>
              </div>
            </div>
          </motion.div>
        )

      case 1: // Basic Info
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold text-gray-900">Tell us about yourself</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name
                </label>
                <input
                  {...register('name', { required: 'Name is required' })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  placeholder="Enter your name"
                />
                {errors.name && <p className="mt-2 text-sm text-red-600">{errors.name.message}</p>}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address'
                    }
                  })}
                  type="email"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  placeholder="Enter your email"
                />
                {errors.email && <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Age
                  </label>
                  <input
                    {...register('age', { 
                      required: 'Age is required',
                      min: { value: 13, message: 'Must be at least 13' },
                      max: { value: 120, message: 'Must be less than 120' }
                    })}
                    type="number"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                    placeholder="Your age"
                  />
                  {errors.age && <p className="mt-2 text-sm text-red-600">{errors.age.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    {...register('gender')}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )

      case 2: // Measurements
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold text-gray-900">Your measurements</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Height
                </label>
                <div className="space-y-3">
                  <div className="flex items-center justify-center">
                    <div className="bg-gray-100 p-1 rounded-2xl flex relative">
                      <button
                        type="button"
                        onClick={() => setValue('heightUnit', 'ft')}
                        className={`px-6 py-2 rounded-xl font-medium transition-all duration-200 relative z-10 ${
                          watchedValues.heightUnit === 'ft'
                            ? 'text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        🇺🇸 ft
                      </button>
                      <button
                        type="button"
                        onClick={() => setValue('heightUnit', 'cm')}
                        className={`px-6 py-2 rounded-xl font-medium transition-all duration-200 relative z-10 ${
                          watchedValues.heightUnit === 'cm'
                            ? 'text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        📏 cm
                      </button>
                      <div
                        className={`absolute top-1 bottom-1 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl transition-all duration-300 ease-out ${
                          watchedValues.heightUnit === 'ft' ? 'left-1 right-1/2' : 'left-1/2 right-1'
                        }`}
                      />
                    </div>
                  </div>
                  <input
                    {...register('height', { 
                      required: 'Height is required',
                      validate: (value) => {
                        const heightUnit = watchedValues.heightUnit
                        if (heightUnit === 'cm') {
                          if (value < 100 || value > 250) {
                            return 'Height must be between 100-250 cm'
                          }
                        } else { // ft
                          if (value < 3 || value > 8.5) {
                            return 'Height must be between 3.0-8.5 ft'
                          }
                        }
                        return true
                      }
                    })}
                    type="number"
                    step={watchedValues.heightUnit === 'cm' ? '1' : '0.1'}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                    placeholder={watchedValues.heightUnit === 'cm' ? 'e.g. 175 cm' : 'e.g. 5.9 ft'}
                  />
                </div>
                {errors.height && <p className="mt-2 text-sm text-red-600">{errors.height.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Weight
                </label>
                <div className="space-y-3">
                  <div className="flex items-center justify-center">
                    <div className="bg-gray-100 p-1 rounded-2xl flex relative">
                      <button
                        type="button"
                        onClick={() => setValue('weightUnit', 'lbs')}
                        className={`px-6 py-2 rounded-xl font-medium transition-all duration-200 relative z-10 ${
                          watchedValues.weightUnit === 'lbs'
                            ? 'text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        🇺🇸 lbs
                      </button>
                      <button
                        type="button"
                        onClick={() => setValue('weightUnit', 'kg')}
                        className={`px-6 py-2 rounded-xl font-medium transition-all duration-200 relative z-10 ${
                          watchedValues.weightUnit === 'kg'
                            ? 'text-white shadow-md'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        🌍 kg
                      </button>
                      <div
                        className={`absolute top-1 bottom-1 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl transition-all duration-300 ease-out ${
                          watchedValues.weightUnit === 'lbs' ? 'left-1 right-1/2' : 'left-1/2 right-1'
                        }`}
                      />
                    </div>
                  </div>
                  <input
                    {...register('weight', { 
                      required: 'Weight is required',
                      validate: (value) => {
                        const weightUnit = watchedValues.weightUnit
                        if (weightUnit === 'kg') {
                          if (value < 30 || value > 300) {
                            return 'Weight must be between 30-300 kg'
                          }
                        } else { // lbs
                          if (value < 66 || value > 660) {
                            return 'Weight must be between 66-660 lbs'
                          }
                        }
                        return true
                      }
                    })}
                    type="number"
                    step="0.1"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                    placeholder={watchedValues.weightUnit === 'kg' ? 'e.g. 70 kg' : 'e.g. 154 lbs'}
                  />
                </div>
                {errors.weight && <p className="mt-2 text-sm text-red-600">{errors.weight.message}</p>}
              </div>

              <div className="bg-blue-50 p-4 rounded-xl">
                <p className="text-sm text-blue-800">
                  💡 We use your measurements to calculate your personalized calorie needs and macro targets.
                </p>
              </div>
            </div>
          </motion.div>
        )

      case 3: // Activity Level
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold text-gray-900">How active are you?</h2>
            <div className="space-y-3">
              {activityLevels.map((level) => (
                <label
                  key={level.value}
                  className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    watchedValues.activityLevel === level.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <input
                    {...register('activityLevel')}
                    type="radio"
                    value={level.value}
                    className="sr-only"
                  />
                  <div className="flex items-center space-x-4 flex-1">
                    <span className="text-2xl">{level.emoji}</span>
                    <div>
                      <h4 className="font-semibold text-gray-900">{level.label}</h4>
                      <p className="text-sm text-gray-600">{level.description}</p>
                    </div>
                  </div>
                  {watchedValues.activityLevel === level.value && (
                    <Check className="h-5 w-5 text-primary-600" />
                  )}
                </label>
              ))}
            </div>
          </motion.div>
        )

      case 4: // Goals
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold text-gray-900">What's your primary goal?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals.map((goal) => (
                <label
                  key={goal.value}
                  className={`relative cursor-pointer p-6 rounded-xl border-2 transition-all ${
                    watchedValues.goal === goal.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <input
                    {...register('goal')}
                    type="radio"
                    value={goal.value}
                    className="sr-only"
                  />
                  <div className="space-y-3">
                    <div className={`inline-block p-3 rounded-xl bg-gradient-to-r ${goal.color} text-white`}>
                      <span className="text-2xl">{goal.emoji}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{goal.label}</h4>
                      <p className="text-sm text-gray-600">{goal.description}</p>
                    </div>
                  </div>
                  {watchedValues.goal === goal.value && (
                    <Check className="absolute top-4 right-4 h-5 w-5 text-primary-600" />
                  )}
                </label>
              ))}
            </div>

            {(watchedValues.goal === 'lose_weight' || watchedValues.goal === 'gain_weight') && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Weight ({watchedValues.weightUnit})
                </label>
                <input
                  {...register('targetWeight', { 
                    min: { value: 1, message: 'Must be greater than 0' }
                  })}
                  type="number"
                  step="0.1"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  placeholder={`Enter your target weight in ${watchedValues.weightUnit}`}
                />
                {errors.targetWeight && <p className="mt-2 text-sm text-red-600">{errors.targetWeight.message}</p>}
              </motion.div>
            )}
          </motion.div>
        )

      case 5: // Summary
        const nutrition = calculateNutrition(watchedValues as OnboardingData)
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="text-center">
              <div className="w-20 h-20 mx-auto bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-4">
                <Check className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Your Personalized Plan
              </h2>
              <p className="text-gray-600">
                Based on your profile, here are your daily targets:
              </p>
            </div>

            <div className="bg-gradient-to-br from-primary-50 to-purple-50 p-6 rounded-2xl space-y-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">Daily Calorie Target</p>
                <p className="text-4xl font-bold text-primary-600">{nutrition.calories}</p>
                <p className="text-sm text-gray-500">calories/day</p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-primary-200/50">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                    <span className="text-lg">💪</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{nutrition.protein}g</p>
                  <p className="text-xs text-gray-600">Protein</p>
                  <p className="text-xs text-blue-600 font-medium">
                    {Math.round((nutrition.protein * 4 / nutrition.calories) * 100)}%
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-orange-100 rounded-lg flex items-center justify-center mb-2">
                    <span className="text-lg">🌾</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{nutrition.carbs}g</p>
                  <p className="text-xs text-gray-600">Carbs</p>
                  <p className="text-xs text-orange-600 font-medium">
                    {Math.round((nutrition.carbs * 4 / nutrition.calories) * 100)}%
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-purple-100 rounded-lg flex items-center justify-center mb-2">
                    <span className="text-lg">🥑</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{nutrition.fat}g</p>
                  <p className="text-xs text-gray-600">Fat</p>
                  <p className="text-xs text-purple-600 font-medium">
                    {Math.round((nutrition.fat * 9 / nutrition.calories) * 100)}%
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-xl">
              <h3 className="font-semibold text-blue-900 mb-2">🔬 Science-Based Approach</h3>
              <div className="space-y-1 text-sm text-blue-800">
                <p>• <strong>Protein:</strong> {watchedValues.goal === 'lose_weight' ? '2.0' : 
                  watchedValues.goal === 'gain_muscle' ? '2.2' : 
                  watchedValues.goal === 'gain_weight' ? '1.8' : '1.6'}g per kg body weight {watchedValues.goal === 'lose_weight' ? '(muscle preservation)' : 
                  watchedValues.goal === 'gain_muscle' ? '(optimal building)' : ''}</p>
                <p>• <strong>Fat:</strong> {watchedValues.goal === 'lose_weight' ? '30' : 
                  watchedValues.goal === 'gain_muscle' ? '25' : 
                  watchedValues.goal === 'gain_weight' ? '35' : '30'}% of total calories (hormone support)</p>
                <p>• <strong>Carbs:</strong> Remaining calories (energy & brain function)</p>
                <p>• <strong>Deficit:</strong> {watchedValues.goal === 'lose_weight' ? 'Safe 500 cal max, never below 1200/1500' : 'No deficit needed'}</p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl">
              <h3 className="font-semibold text-gray-900 mb-2">Your Profile Summary:</h3>
              <div className="space-y-1 text-sm text-gray-600">
                <p>• <strong>Name:</strong> {watchedValues.name}</p>
                <p>• <strong>Age:</strong> {watchedValues.age} years old</p>
                <p>• <strong>Current Weight:</strong> {watchedValues.weight} {watchedValues.weightUnit}</p>
                <p>• <strong>Activity Level:</strong> {activityLevels.find(a => a.value === watchedValues.activityLevel)?.label}</p>
                <p>• <strong>Goal:</strong> {goals.find(g => g.value === watchedValues.goal)?.label}</p>
              </div>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-purple-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
      >
        {/* Progress Bar */}
        <div className="bg-gray-100 h-2 relative">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            className="h-full bg-gradient-to-r from-primary-500 to-purple-600"
          />
        </div>

        {/* Step Indicators */}
        <div className="flex items-center justify-between px-8 py-4 border-b border-gray-200/50">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className={`flex items-center ${idx < steps.length - 1 ? 'flex-1' : ''}`}
            >
              <div className={`flex items-center space-x-2 ${
                idx <= currentStep ? 'text-primary-600' : 'text-gray-400'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  idx < currentStep ? 'bg-primary-600 text-white' :
                  idx === currentStep ? 'bg-primary-100 text-primary-600' :
                  'bg-gray-100 text-gray-400'
                }`}>
                  {idx < currentStep ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <step.icon className="h-4 w-4" />
                  )}
                </div>
                <span className="text-xs font-medium hidden sm:inline">{step.title}</span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${
                  idx < currentStep ? 'bg-primary-600' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-8">
          <AnimatePresence mode="wait">
            {renderStepContent()}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8">
            <button
              type="button"
              onClick={handleBack}
              disabled={currentStep === 0}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors ${
                currentStep === 0
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            {currentStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all"
              >
                <span>Continue</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isCalculating}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-700 text-white rounded-xl hover:from-green-700 hover:to-emerald-800 transition-all disabled:opacity-50"
              >
                {isCalculating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Creating Your Plan...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Start Your Journey</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  )
}