'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Save, LogOut, Target, Activity, TrendingUp, Settings, Bell, Heart, Zap, Camera, Edit3 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

interface UserProfileModalProps {
  isOpen: boolean
  onClose: () => void
  onLogout: () => void
  userProfile?: any
  onProfileUpdate?: (profile: any) => void
}

interface UserProfileForm {
  name: string
  email: string
  age: number
  height: number
  heightUnit: 'ft' | 'cm'
  weight: number
  weightUnit: 'lbs' | 'kg'
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extra_active'
  goal: 'lose_weight' | 'maintain_weight' | 'gain_weight' | 'gain_muscle'
  targetWeight: number
}

export function ModernUserProfileModal({ isOpen, onClose, onLogout, userProfile, onProfileUpdate }: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'goals' | 'settings'>('profile')
  const [isLoading, setIsLoading] = useState(false)
  const [profileImage, setProfileImage] = useState<string>(userProfile?.profileImage || '')
  
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<UserProfileForm>({
    defaultValues: {
      name: userProfile?.name || 'User',
      email: userProfile?.email || '',
      age: userProfile?.age || 28,
      height: userProfile?.height || 5.9,
      heightUnit: userProfile?.heightUnit || 'ft',
      weight: userProfile?.weight || 165,
      weightUnit: userProfile?.weightUnit || 'lbs',
      activityLevel: userProfile?.activityLevel || 'moderately_active',
      goal: userProfile?.goal || 'maintain_weight',
      targetWeight: userProfile?.targetWeight || 160
    }
  })

  const watchedValues = watch()

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('Image size must be less than 5MB')
        return
      }
      
      const reader = new FileReader()
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string
        setProfileImage(imageUrl)
      }
      reader.readAsDataURL(file)
    }
  }

  const calculateNutrition = (data: UserProfileForm) => {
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

    // Activity multipliers
    const activityMultipliers = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extra_active: 1.9
    }

    // Calculate BMR using Mifflin-St Jeor Equation (need gender from userProfile)
    const gender = userProfile?.gender || 'male'
    let bmr: number
    if (gender === 'male') {
      bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * data.age) + 5
    } else {
      bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * data.age) - 161
    }

    // Calculate TDEE
    const tdee = bmr * activityMultipliers[data.activityLevel]

    // Adjust calories based on goal with HEALTHY LIMITS
    let targetCalories = tdee
    
    switch (data.goal) {
      case 'lose_weight':
        // Safe weight loss: never go below 1200 calories (female) or 1500 calories (male)
        const minCalories = gender === 'male' ? 1500 : 1200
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

    return {
      calories: targetCalories,
      protein,
      carbs: finalCarbs,
      fat
    }
  }

  const onSubmit = async (data: UserProfileForm) => {
    setIsLoading(true)
    
    try {
      // Calculate nutrition targets
      const nutrition = calculateNutrition(data)
      
      // Create updated profile
      const updatedProfile = {
        ...data,
        ...nutrition,
        profileImage
      }

      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Update profile if callback provided
      if (onProfileUpdate) {
        onProfileUpdate(updatedProfile)
      }

      toast.success('Profile updated successfully! 🎉', {
        style: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
        }
      })
      onClose()
    } catch (error) {
      toast.error('Failed to update profile')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    toast.success('Logged out successfully! 👋', {
      icon: '👋',
      style: {
        background: '#ef4444',
        color: 'white',
      }
    })
    onLogout()
    onClose()
  }

  const activityLevels = [
    { value: 'sedentary', label: 'Sedentary', description: 'Little or no exercise', icon: '😴' },
    { value: 'lightly_active', label: 'Lightly Active', description: 'Light exercise 1-3 days/week', icon: '🚶' },
    { value: 'moderately_active', label: 'Moderately Active', description: 'Moderate exercise 3-5 days/week', icon: '🏃' },
    { value: 'very_active', label: 'Very Active', description: 'Hard exercise 6-7 days/week', icon: '💪' },
    { value: 'extra_active', label: 'Extra Active', description: 'Very hard exercise/sports', icon: '🏋️' }
  ]

  const goals = [
    { value: 'lose_weight', label: 'Lose Weight', icon: TrendingUp, color: 'from-red-500 to-pink-500', emoji: '📉' },
    { value: 'maintain_weight', label: 'Maintain Weight', icon: Target, color: 'from-blue-500 to-cyan-500', emoji: '⚖️' },
    { value: 'gain_weight', label: 'Gain Weight', icon: TrendingUp, color: 'from-green-500 to-emerald-500', emoji: '📈' },
    { value: 'gain_muscle', label: 'Gain Muscle', icon: Activity, color: 'from-purple-500 to-violet-500', emoji: '💪' }
  ]

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'settings', label: 'Settings', icon: Settings }
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-lg"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Profile Avatar */}
            <div className="relative bg-gradient-to-br from-primary-600 via-primary-500 to-purple-600 p-6 md:p-8 text-white">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
              
              <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
                {/* Profile Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20 overflow-hidden">
                    {profileImage ? (
                      <img 
                        src={profileImage} 
                        alt="Profile" 
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    ) : (
                      <User className="h-10 w-10 md:h-12 md:w-12 text-white" />
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="profile-image-upload"
                  />
                  <label
                    htmlFor="profile-image-upload"
                    className="absolute -bottom-1 -right-1 md:-bottom-2 md:-right-2 p-1.5 md:p-2 bg-white text-primary-600 rounded-lg md:rounded-xl hover:bg-gray-100 transition-colors shadow-lg cursor-pointer"
                  >
                    <Camera className="h-3 w-3 md:h-4 md:w-4" />
                  </label>
                </div>
                
                {/* Profile Info */}
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">{watchedValues.name}</h2>
                  <p className="text-primary-100 mb-3 md:mb-4 text-sm md:text-base">{watchedValues.email}</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-4 text-xs md:text-sm">
                    <div className="flex items-center justify-center md:justify-start space-x-2 bg-white/10 rounded-lg px-3 py-2 md:bg-transparent md:px-0 md:py-0">
                      <Heart className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
                      <span>{watchedValues.age} years</span>
                    </div>
                    <div className="flex items-center justify-center md:justify-start space-x-2 bg-white/10 rounded-lg px-3 py-2 md:bg-transparent md:px-0 md:py-0">
                      <Activity className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
                      <span>Start: {watchedValues.weight} {watchedValues.weightUnit}</span>
                    </div>
                    <div className="flex items-center justify-center md:justify-start space-x-2 bg-white/10 rounded-lg px-3 py-2 md:bg-transparent md:px-0 md:py-0">
                      <Target className="h-3 w-3 md:h-4 md:w-4 flex-shrink-0" />
                      <span>Goal: {watchedValues.targetWeight} {watchedValues.weightUnit}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200/50 bg-white/50 backdrop-blur-sm">
              <div className="flex justify-center md:justify-start space-x-4 md:space-x-8 px-4 md:px-8 overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-2 py-3 md:py-4 px-3 md:px-2 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <tab.icon className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="p-4 md:p-8 max-h-[60vh] overflow-y-auto">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {activeTab === 'profile' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Full Name
                        </label>
                        <input
                          {...register('name', { required: 'Name is required' })}
                          className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                          placeholder="Enter your full name"
                        />
                        {errors.name && <p className="mt-2 text-sm text-red-600">{errors.name.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Email Address
                        </label>
                        <input
                          {...register('email', { required: 'Email is required' })}
                          type="email"
                          className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                          placeholder="Enter your email"
                        />
                        {errors.email && <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Age
                        </label>
                        <input
                          {...register('age', { required: 'Age is required', min: 13, max: 120 })}
                          type="number"
                          className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                          placeholder="Enter your age"
                        />
                        {errors.age && <p className="mt-2 text-sm text-red-600">{errors.age.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Height
                        </label>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-3">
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
                              className="flex-1 px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                              placeholder={watchedValues.heightUnit === 'cm' ? 'e.g. 175' : 'e.g. 5.9'}
                            />
                            <div className="bg-gray-100/80 p-0.5 rounded-lg flex relative backdrop-blur-sm w-fit">
                              <button
                                type="button"
                                onClick={() => setValue('heightUnit', 'ft')}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                  watchedValues.heightUnit === 'ft'
                                    ? 'text-white shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                ft
                              </button>
                              <button
                                type="button"
                                onClick={() => setValue('heightUnit', 'cm')}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                  watchedValues.heightUnit === 'cm'
                                    ? 'text-white shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                cm
                              </button>
                              <div
                                className={`absolute top-0.5 bottom-0.5 bg-gradient-to-r from-primary-500 to-primary-600 rounded-md transition-all duration-300 ease-out ${
                                  watchedValues.heightUnit === 'ft' ? 'left-0.5 right-1/2' : 'left-1/2 right-0.5'
                                }`}
                              />
                            </div>
                          </div>
                        </div>
                        {errors.height && <p className="mt-2 text-sm text-red-600">{errors.height.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Starting Weight
                        </label>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-3">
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
                              className="flex-1 px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                              placeholder={watchedValues.weightUnit === 'kg' ? 'e.g. 70' : 'e.g. 154'}
                            />
                            <div className="bg-gray-100/80 p-0.5 rounded-lg flex relative backdrop-blur-sm w-fit">
                              <button
                                type="button"
                                onClick={() => setValue('weightUnit', 'lbs')}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                  watchedValues.weightUnit === 'lbs'
                                    ? 'text-white shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                lbs
                              </button>
                              <button
                                type="button"
                                onClick={() => setValue('weightUnit', 'kg')}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                  watchedValues.weightUnit === 'kg'
                                    ? 'text-white shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                kg
                              </button>
                              <div
                                className={`absolute top-0.5 bottom-0.5 bg-gradient-to-r from-primary-500 to-primary-600 rounded-md transition-all duration-300 ease-out ${
                                  watchedValues.weightUnit === 'lbs' ? 'left-0.5 right-1/2' : 'left-1/2 right-0.5'
                                }`}
                              />
                            </div>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">Your weight when you started your fitness journey</p>
                        {errors.weight && <p className="mt-2 text-sm text-red-600">{errors.weight.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Target Weight
                        </label>
                        <div className="flex items-center space-x-3">
                          <input
                            {...register('targetWeight', { 
                              required: 'Target weight is required',
                              validate: (value) => {
                                const weightUnit = watchedValues.weightUnit
                                if (weightUnit === 'kg') {
                                  if (value < 30 || value > 300) {
                                    return 'Target weight must be between 30-300 kg'
                                  }
                                } else { // lbs
                                  if (value < 66 || value > 660) {
                                    return 'Target weight must be between 66-660 lbs'
                                  }
                                }
                                return true
                              }
                            })}
                            type="number"
                            step="0.1"
                            className="flex-1 px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all"
                            placeholder={watchedValues.weightUnit === 'kg' ? 'Your starting weight in kg' : 'Your starting weight in lbs'}
                          />
                          <div className="bg-gray-100/80 p-0.5 rounded-lg flex relative backdrop-blur-sm w-fit">
                            <button
                              type="button"
                              onClick={() => setValue('weightUnit', 'lbs')}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                watchedValues.weightUnit === 'lbs'
                                  ? 'text-white shadow-sm'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              lbs
                            </button>
                            <button
                              type="button"
                              onClick={() => setValue('weightUnit', 'kg')}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 relative z-10 ${
                                watchedValues.weightUnit === 'kg'
                                  ? 'text-white shadow-sm'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              kg
                            </button>
                            <div
                              className={`absolute top-0.5 bottom-0.5 bg-gradient-to-r from-primary-500 to-primary-600 rounded-md transition-all duration-300 ease-out ${
                                watchedValues.weightUnit === 'lbs' ? 'left-0.5 right-1/2' : 'left-1/2 right-0.5'
                              }`}
                            />
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">Set your goal weight for progress tracking</p>
                        {errors.targetWeight && <p className="mt-2 text-sm text-red-600">{errors.targetWeight.message}</p>}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'goals' && (
                  <div className="space-y-8">
                    {/* Goal Selection */}
                    <div>
                      <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-4">What's your primary goal?</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                        {goals.map((goal) => (
                          <label
                            key={goal.value}
                            className={`relative cursor-pointer p-4 md:p-6 rounded-xl md:rounded-2xl border-2 transition-all ${
                              watchedValues.goal === goal.value
                                ? 'border-primary-500 bg-primary-50 shadow-sm'
                                : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-sm'
                            }`}
                          >
                            <input
                              {...register('goal')}
                              type="radio"
                              value={goal.value}
                              className="sr-only"
                            />
                            <div className="flex items-center space-x-3 md:space-x-4">
                              <div className={`p-2 md:p-3 rounded-lg md:rounded-xl bg-gradient-to-r ${goal.color} text-white flex-shrink-0`}>
                                <span className="text-xl md:text-2xl">{goal.emoji}</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-semibold text-gray-900 text-sm md:text-base">{goal.label}</h4>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Activity Level */}
                    <div>
                      <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-4">How active are you?</h3>
                      <div className="space-y-2 md:space-y-3">
                        {activityLevels.map((level) => (
                          <label
                            key={level.value}
                            className={`flex items-center p-3 md:p-4 rounded-xl md:rounded-2xl border-2 cursor-pointer transition-all ${
                              watchedValues.activityLevel === level.value
                                ? 'border-primary-500 bg-primary-50 shadow-sm'
                                : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-sm'
                            }`}
                          >
                            <input
                              {...register('activityLevel')}
                              type="radio"
                              value={level.value}
                              className="sr-only"
                            />
                            <div className="flex items-center space-x-3 md:space-x-4 flex-1 min-w-0">
                              <span className="text-xl md:text-2xl flex-shrink-0">{level.icon}</span>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-semibold text-gray-900 text-sm md:text-base">{level.label}</h4>
                                <p className="text-xs md:text-sm text-gray-600 truncate">{level.description}</p>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'settings' && (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-2xl p-6 border border-red-200">
                      <h3 className="text-lg font-semibold text-red-900 mb-4 flex items-center space-x-2">
                        <LogOut className="h-5 w-5" />
                        <span>Account Actions</span>
                      </h3>
                      <p className="text-red-700 mb-4">
                        Ready to sign out? You can always log back in anytime.
                      </p>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl transition-colors font-medium flex items-center space-x-2"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {activeTab !== 'settings' && (
                  <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200/50">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-6 py-3 text-gray-600 hover:text-gray-800 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-8 py-3 rounded-2xl transition-all font-medium flex items-center space-x-2 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          <span>Save Profile</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}