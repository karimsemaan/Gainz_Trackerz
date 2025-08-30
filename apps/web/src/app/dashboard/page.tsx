'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Plus, 
  Mic, 
  Search,
  TrendingUp,
  Target,
  Calendar,
  Award,
  Zap,
  Edit3,
  Trash2,
  MoreHorizontal,
  X,
  Scale
} from 'lucide-react'
import { MacroRing } from '../../components/ui/macro-ring'
import { FoodSearchModal } from '../../components/modals/food-search-modal'
import { ManualFoodModal } from '../../components/modals/manual-food-modal'
import { ModernUserProfileModal } from '../../components/modals/user-profile-modal-modern'
import { VoiceClarificationModal } from '../../components/modals/voice-clarification-modal'
import { PortionSelectionModal } from '../../components/modals/portion-selection-modal'
import { EditMealModal } from '../../components/modals/edit-meal-modal'
import { WeightLogModal } from '../../components/modals/weight-log-modal'
import { WorkoutModal } from '../../components/modals/workout-modal'
import { OnboardingFlow } from '../../components/onboarding/onboarding-flow'
import { apiClient } from '../../lib/api'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false)
  const [isManualModalOpen, setIsManualModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isEditMealModalOpen, setIsEditMealModalOpen] = useState(false)
  const [editingMeal, setEditingMeal] = useState<any>(null)
  const [selectedDayDetails, setSelectedDayDetails] = useState<any>(null)
  const [voiceClarification, setVoiceClarification] = useState<{
    transcript: string
    quantity: number
    foodName: string
  } | null>(null)
  const [selectedFoodForPortions, setSelectedFoodForPortions] = useState<any>(null)
  const [isPortionModalOpen, setIsPortionModalOpen] = useState(false)
  const [loggedFoods, setLoggedFoods] = useState<any[]>([])
  const [userProfile, setUserProfile] = useState<any>(null)
  const [isOnboardingComplete, setIsOnboardingComplete] = useState(false)
  const [dailyWeights, setDailyWeights] = useState<Record<string, number>>({
    'Mon': 0, 'Tue': 0, 'Wed': 0, 'Thu': 0, 'Fri': 0, 'Sat': 0, 'Sun': 0
  })
  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false)
  const [selectedWeightDay, setSelectedWeightDay] = useState('')
  const [selectedMealDay, setSelectedMealDay] = useState('')
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false)
  const [weeklyMeals, setWeeklyMeals] = useState<Record<string, any[]>>({
    'Mon': [],
    'Tue': [],
    'Wed': [],
    'Thu': [],
    'Fri': [],
    'Sat': [],
    'Sun': []
  })

  const handleFoodSelect = (food: any) => {
    // Instead of directly adding food, open portion selection modal
    setSelectedFoodForPortions(food)
    setIsPortionModalOpen(true)
    setIsSearchModalOpen(false) // Close search modal
  }

  const handlePortionSelect = (portionText: string) => {
    if (!selectedFoodForPortions) return

    // Parse portion and calculate nutrition
    const food = selectedFoodForPortions
    let finalCalories = food.calories || 0
    let finalProtein = food.protein || 0  
    let finalCarbs = food.carbs || 0
    let finalFat = food.fat || 0
    let displayName = portionText
    let servingInfo = portionText

    // Check if user selected a natural portion vs API portion
    if (food.naturalPortionWeight && (portionText.includes('whole') || portionText.includes('entire') || portionText === `1 ${food.servingUnit}`)) {
      // Use natural portion calculation
      const multiplier = food.naturalPortionWeight / 100
      finalCalories = Math.round((food.calories || 0) * multiplier)
      finalProtein = Math.round((food.protein || 0) * multiplier * 10) / 10
      finalCarbs = Math.round((food.carbs || 0) * multiplier * 10) / 10
      finalFat = Math.round((food.fat || 0) * multiplier * 10) / 10
      displayName = `${portionText} (${food.description || food.name})`
      servingInfo = `1 ${food.servingUnit}`
    } else {
      // Use API default portion (usually per 100g)
      displayName = `${portionText} (${food.description || food.name})`
      servingInfo = `${food.servingSize}${food.servingUnit}`
    }

    const newFood = {
      id: Date.now(),
      name: displayName,
      time: new Date().toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      }),
      calories: finalCalories,
      protein: finalProtein,
      carbs: finalCarbs,
      fat: finalFat,
      servingSize: servingInfo,
      servingUnit: 'portion',
      source: 'search-portioned'
    }
    
    setLoggedFoods(prev => [newFood, ...prev])
    setIsPortionModalOpen(false)
    setSelectedFoodForPortions(null)
    toast.success(`✅ Logged ${displayName}!`)
  }

  const handleDeleteMeal = (mealId: number) => {
    setLoggedFoods(prev => prev.filter(meal => meal.id !== mealId))
    toast.success('Meal deleted successfully')
  }

  const handleEditMeal = (meal: any) => {
    setEditingMeal(meal)
    setIsEditMealModalOpen(true)
  }

  const handleOnboardingComplete = (profileData: any) => {
    setUserProfile(profileData)
    setIsOnboardingComplete(true)
    // Store in localStorage for persistence
    localStorage.setItem('userProfile', JSON.stringify(profileData))
  }

  const handleProfileUpdate = (updatedProfile: any) => {
    setUserProfile(updatedProfile)
    localStorage.setItem('userProfile', JSON.stringify(updatedProfile))
    toast.success('Profile updated! Your nutrition targets have been recalculated. 🎯')
  }

  // Check for existing profile, weights, and logged foods on component mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('userProfile')
    if (savedProfile) {
      setUserProfile(JSON.parse(savedProfile))
      setIsOnboardingComplete(true)
    }
    
    const savedWeights = localStorage.getItem('dailyWeights')
    if (savedWeights) {
      setDailyWeights(JSON.parse(savedWeights))
    }

    // Load logged foods from today
    const today = new Date().toDateString()
    const savedFoods = localStorage.getItem(`loggedFoods_${today}`)
    if (savedFoods) {
      setLoggedFoods(JSON.parse(savedFoods))
    }

    // Load weekly meals history
    const savedWeeklyMeals = localStorage.getItem('weeklyMeals')
    if (savedWeeklyMeals) {
      setWeeklyMeals(JSON.parse(savedWeeklyMeals))
    }
  }, [])

  // Save logged foods to localStorage whenever they change
  useEffect(() => {
    if (loggedFoods.length > 0) {
      const today = new Date().toDateString()
      localStorage.setItem(`loggedFoods_${today}`, JSON.stringify(loggedFoods))
    }
  }, [loggedFoods])

  // Save weekly meals whenever they change
  useEffect(() => {
    localStorage.setItem('weeklyMeals', JSON.stringify(weeklyMeals))
  }, [weeklyMeals])

  const handleUpdateMeal = (updatedMeal: any) => {
    // Check if this is a weekly meal edit
    if (updatedMeal.day) {
      setWeeklyMeals(prev => {
        const updatedMeals = {
          ...prev,
          [updatedMeal.day]: prev[updatedMeal.day].map(meal => 
            meal.id === updatedMeal.id ? { ...updatedMeal, day: undefined } : meal
          )
        }
        
        // Update selectedDayDetails if it's currently showing this day
        if (selectedDayDetails && selectedDayDetails.day === updatedMeal.day) {
          const dayMeals = updatedMeals[updatedMeal.day] || []
          const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
          setSelectedDayDetails({
            ...selectedDayDetails,
            calories: totalCalories,
            meals: dayMeals,
            foods: dayMeals.map(meal => meal.name || 'Unknown')
          })
        }
        
        return updatedMeals
      })
      toast.success(`${updatedMeal.day}'s meal updated successfully! 🎉`)
    } else {
      // Regular today's meal edit
      setLoggedFoods(prev => prev.map(meal => 
        meal.id === updatedMeal.id ? updatedMeal : meal
      ))
      toast.success('Meal updated successfully! 🎉')
    }
    setIsEditMealModalOpen(false)
    setEditingMeal(null)
  }

  const handleDeleteWeeklyMeal = (mealId: number, day: string) => {
    setWeeklyMeals(prev => {
      const updatedMeals = {
        ...prev,
        [day]: prev[day].filter(meal => meal.id !== mealId)
      }
      
      // Update selectedDayDetails if it's currently showing this day
      if (selectedDayDetails && selectedDayDetails.day === day) {
        const dayMeals = updatedMeals[day] || []
        const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
        setSelectedDayDetails({
          ...selectedDayDetails,
          calories: totalCalories,
          meals: dayMeals,
          foods: dayMeals.map(meal => meal.name || 'Unknown')
        })
      }
      
      return updatedMeals
    })
    toast.success(`${day}'s meal deleted successfully! 🗑️`)
  }

  const handleEditWeeklyMeal = (meal: any, day: string) => {
    setEditingMeal({ ...meal, day })
    setIsEditMealModalOpen(true)
  }

  const handleWeightUpdate = (day: string, weight: number) => {
    const updatedWeights = { ...dailyWeights, [day]: weight }
    setDailyWeights(updatedWeights)
    localStorage.setItem('dailyWeights', JSON.stringify(updatedWeights))
    
    // Update user profile if it's today's weight
    const today = new Date().toLocaleDateString('en-US', { weekday: 'short' })
    if (day === today) {
      const updatedProfile = { ...userProfile, weight }
      setUserProfile(updatedProfile)
      localStorage.setItem('userProfile', JSON.stringify(updatedProfile))
      toast.success(`Today's weight updated to ${weight}${userProfile?.weightUnit}! 📊`)
    } else {
      toast.success(`${day}'s weight logged: ${weight}${userProfile?.weightUnit} ⚖️`)
    }
    
    setIsWeightModalOpen(false)
    setSelectedWeightDay('')
  }

  const handleAddMealToDay = (day: string) => {
    setSelectedMealDay(day)
    setIsSearchModalOpen(true)
  }

  const handleFoodSelectForDay = (food: any) => {
    const newFood = {
      id: Date.now(),
      name: food.description || food.name,
      time: new Date().toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      }),
      calories: food.calories || 0,
      protein: food.protein || 0,
      carbs: food.carbs || 0,
      fat: food.fat || 0
    }
    
    if (selectedMealDay) {
      // Add to specific day
      const today = new Date().toLocaleDateString('en-US', { weekday: 'short' })
      if (selectedMealDay === today) {
        // If adding to today, use the regular logged foods
        setLoggedFoods(prev => [newFood, ...prev])
        toast.success(`Added ${newFood.name} to today! 🎉`)
      } else {
        // Add to weekly meals for other days
        setWeeklyMeals(prev => {
          const updatedMeals = {
            ...prev,
            [selectedMealDay]: [...(prev[selectedMealDay] || []), newFood]
          }
          
          // Update selectedDayDetails if the modal for this day is currently open
          if (selectedDayDetails && selectedDayDetails.day === selectedMealDay) {
            const dayMeals = updatedMeals[selectedMealDay] || []
            const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
            setSelectedDayDetails({
              ...selectedDayDetails,
              calories: totalCalories,
              meals: dayMeals,
              foods: dayMeals.map(meal => meal.name || 'Unknown')
            })
          }
          
          return updatedMeals
        })
        toast.success(`Added ${newFood.name} to ${selectedMealDay}! 📅`)
      }
      setSelectedMealDay('') // Clear selection
    } else {
      // Default behavior - add to today
      setLoggedFoods(prev => [newFood, ...prev])
    }
  }

  const calculateWeightProgress = () => {
    if (!userProfile || !userProfile.targetWeight || userProfile.goal === 'maintain_weight' || userProfile.goal === 'gain_muscle') {
      return null
    }
    
    // Get most recent logged weight from daily weights
    const todayKey = new Date().toLocaleDateString('en-US', { weekday: 'short' })
    const recentWeights = Object.values(dailyWeights).filter(w => w > 0)
    const currentWeight = recentWeights.length > 0 
      ? recentWeights[recentWeights.length - 1] // Most recent logged weight
      : userProfile.weight // Fallback to starting weight if no daily weights logged
    
    const targetWeight = userProfile.targetWeight
    const startingWeight = userProfile.weight // This is now the starting weight from profile
    
    if (userProfile.goal === 'lose_weight') {
      const totalToLose = Math.abs(startingWeight - targetWeight)
      const lostSoFar = Math.max(0, startingWeight - currentWeight)
      const remaining = Math.max(0, currentWeight - targetWeight)
      const progressPercentage = totalToLose > 0 ? Math.round((lostSoFar / totalToLose) * 100) : 100
      
      // Progress calculation completed
      
      return {
        type: 'lose',
        totalGoal: totalToLose,
        achieved: lostSoFar,
        remaining: remaining,
        percentage: Math.max(0, Math.min(100, progressPercentage)),
        unit: userProfile.weightUnit,
        targetWeight: targetWeight,
        message: `Goal: Reach ${targetWeight}${userProfile.weightUnit}`,
        currentWeight: currentWeight
      }
    } else if (userProfile.goal === 'gain_weight') {
      const totalToGain = Math.abs(targetWeight - startingWeight)
      const gainedSoFar = Math.max(0, currentWeight - startingWeight)
      const remaining = Math.max(0, targetWeight - currentWeight)
      const progressPercentage = totalToGain > 0 ? Math.round((gainedSoFar / totalToGain) * 100) : 100
      
      return {
        type: 'gain',
        totalGoal: totalToGain,
        achieved: gainedSoFar,
        remaining: remaining,
        percentage: Math.max(0, Math.min(100, progressPercentage)),
        unit: userProfile.weightUnit,
        targetWeight: targetWeight,
        message: `Goal: Reach ${targetWeight}${userProfile.weightUnit}`,
        currentWeight: currentWeight
      }
    }
    
    return null
  }

  const handleViewProgressDetails = () => {
    const macros = calculateTodaysMacros()
    const weightProgress = calculateWeightProgress()
    const totalCalories = macros.calories.current
    const targetCalories = macros.calories.target
    const calorieProgress = Math.round((totalCalories / targetCalories) * 100)
    
    let progressMessage = `📊 Today's Progress:
🔥 ${totalCalories}/${targetCalories} calories (${calorieProgress}%)
💪 ${macros.protein.current}g/${macros.protein.target}g protein
🌾 ${macros.carbs.current}g/${macros.carbs.target}g carbs  
🧈 ${macros.fat.current}g/${macros.fat.target}g fat
🍽️ ${loggedFoods.length} meals logged`
    
    if (weightProgress) {
      const emoji = weightProgress.type === 'lose' ? '📉' : '📈'
      progressMessage += `\n\n${emoji} Weight Goal:
🎯 Current: ${weightProgress.currentWeight}${weightProgress.unit} → Target: ${weightProgress.targetWeight}${weightProgress.unit}
💪 ${Math.abs(weightProgress.remaining).toFixed(1)}${weightProgress.unit} to go!
🏁 Keep pushing toward your goal!`
    }
    
    toast.success(progressMessage, {
      duration: 8000,
      style: {
        background: '#1f2937',
        color: '#fff',
        fontSize: '14px'
      }
    })
  }



  const handleVoiceLog = async () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      const recognition = new SpeechRecognition()
      
      recognition.continuous = false
      recognition.interimResults = false
      recognition.lang = 'en-US'
      
      recognition.onstart = () => {
        toast.loading('🎤 Listening... Say a food item!', { id: 'voice' })
      }
      
      recognition.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase()
        toast.success(`Heard: "${transcript}"`, { id: 'voice' })
        
        // Skip keyword validation - let the API determine if it's a valid food
        console.log('Voice transcript:', transcript)

        try {
          toast.loading('🔍 Looking up nutrition data...', { id: 'voice' })
          
          // Parse quantity and food name from transcript
          const parseVoiceInput = (text: string) => {
            const lowerText = text.toLowerCase().trim()
            
            // Common quantity patterns
            const patterns = [
              /^(\d+(?:\.\d+)?)\s+(.+)/, // "2 chicken breast"
              /^(one|two|three|four|five|six|seven|eight|nine|ten)\s+(.+)/, // "two chicken breast"
              /^(a|an)\s+(.+)/, // "a chicken breast"
              /^(half|quarter)\s+(.+)/, // "half chicken breast"
            ]
            
            const numberMap: { [key: string]: number } = {
              'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
              'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
              'a': 1, 'an': 1, 'half': 0.5, 'quarter': 0.25
            }
            
            for (const pattern of patterns) {
              const match = lowerText.match(pattern)
              if (match) {
                const quantityStr = match[1]
                const foodName = match[2]
                const quantity = numberMap[quantityStr] || parseFloat(quantityStr) || 1
                return { quantity, foodName }
              }
            }
            
            // Default: no quantity specified
            return { quantity: 1, foodName: lowerText }
          }
          
          const { quantity, foodName } = parseVoiceInput(transcript)
          
          // ALWAYS ask for clarification - portion sizes matter for every food!
          toast.success('Need to clarify portion size...', { id: 'voice' })
          setVoiceClarification({ transcript, quantity, foodName })
          return
        } catch (error) {
          console.error('Voice food lookup error:', error)
          
          // Parse quantity even for errors
          const { quantity, foodName } = parseVoiceInput(transcript)
          
          // Better error handling - no more keyword fallback
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          
          if (errorMessage.includes('not found') || errorMessage.includes('No nutrition API available')) {
            toast.error(`❌ Could not find "${foodName}" in nutrition database. Try being more specific (e.g., "grilled chicken breast", "scrambled eggs").`, { id: 'voice' })
          } else {
            toast.error(`❌ Lookup failed: ${errorMessage}. Check your API connection.`, { id: 'voice' })
          }
        }
      }
      
      recognition.onerror = () => {
        toast.error('Voice recognition failed', { id: 'voice' })
      }
      
      recognition.start()
    } else {
      toast.error('Voice recognition not supported in this browser')
    }
  }

  const handleVoiceClarification = async (clarifiedFood: string) => {
    if (!voiceClarification) return
    
    try {
      toast.loading('🔍 Getting nutrition data...', { id: 'voice' })
      
      // Parse the portion information from the clarified food name
      const parsePortionFromClarification = (clarifiedName: string) => {
        const lower = clarifiedName.toLowerCase()
        
        // No more hardcoded food database! We'll use API data directly.
        
        // 1. Handle weight-based portions like "4oz chicken breast", "100g pasta"
        const weightMatch = lower.match(/^(\d+(?:\.\d+)?)(oz|g|kg|lbs?)\s+(.+)$/)
        if (weightMatch) {
          const amount = parseFloat(weightMatch[1])
          const unit = weightMatch[2]
          const foodName = weightMatch[3]
          
          // Convert to grams for standardization
          let gramsAmount = amount
          if (unit === 'oz') gramsAmount = amount * 28.35
          if (unit === 'kg') gramsAmount = amount * 1000
          if (unit === 'lbs' || unit === 'lb') gramsAmount = amount * 453.592
          
          // For weight-based foods, use per-100g multiplier
          const per100gMultiplier = gramsAmount / 100
          return { quantity: per100gMultiplier, baseFoodName: foodName, measurementType: 'weight' }
        }
        
        // 2. Handle size modifiers like "1 large apple", "2 medium eggs"  
        const sizeMatch = lower.match(/^(\d+)\s+(small|medium|large|personal)\s+(.+)$/)
        if (sizeMatch) {
          const baseQuantity = parseInt(sizeMatch[1])
          const size = sizeMatch[2]
          const foodName = sizeMatch[3]
          
          // Size multipliers
          const sizeMultipliers = {
            'small': 0.7,
            'medium': 1.0,
            'large': 1.4,
            'personal': 0.8
          }
          
          const sizeMultiplier = sizeMultipliers[size as keyof typeof sizeMultipliers] || 1
          const finalQuantity = baseQuantity * sizeMultiplier
          
          return { 
            quantity: finalQuantity, 
            baseFoodName: foodName, 
            measurementType: 'api-natural' 
          }
        }
        
        // 3. Handle count with units like "6 pieces sushi", "2 cups rice"
        const countMatch = lower.match(/^(\d+(?:\.\d+)?)\s*(pieces?|slices?|cups?|bowls?)\s+(.+)$/)
        if (countMatch) {
          const quantity = parseFloat(countMatch[1])
          const unit = countMatch[2]
          const foodName = countMatch[3]
          
          return { quantity, baseFoodName: foodName, measurementType: 'api-natural' }
        }
        
        // 4. Handle fractional portions like "half apple", "quarter pizza"
        const fractionMatch = lower.match(/^(half|quarter|1\/2|1\/4)\s+(.+)$/)
        if (fractionMatch) {
          let quantity = 0.5
          if (fractionMatch[1] === 'quarter' || fractionMatch[1] === '1/4') quantity = 0.25
          const foodName = fractionMatch[2]
          
          return { quantity, baseFoodName: foodName, measurementType: 'api-natural' }
        }
        
        // 5. Handle simple numeric like "2 eggs", "3 apples"
        const simpleMatch = lower.match(/^(\d+(?:\.\d+)?)\s+(.+)$/)
        if (simpleMatch) {
          const quantity = parseFloat(simpleMatch[1])
          const foodName = simpleMatch[2]
          
          return { quantity, baseFoodName: foodName, measurementType: 'api-natural' }
        }
        
        // Default: assume 1 serving
        return { quantity: 1, baseFoodName: clarifiedName, measurementType: 'api-natural' }
      }
      
      const { quantity: portionMultiplier, baseFoodName, measurementType } = parsePortionFromClarification(clarifiedFood)
      
      // Debug logging
      console.log('Voice parsing result:', {
        clarifiedFood,
        portionMultiplier,
        baseFoodName,
        measurementType
      })
      
      // Get base nutrition data for the food (now includes naturalPortionWeight from API)
      const foodData = await apiClient.getFoodNutrition(baseFoodName)
      
      console.log('API food data:', {
        foodName: baseFoodName,
        calories: foodData.calories,
        naturalPortionWeight: foodData.naturalPortionWeight,
        servingSize: foodData.servingSize,
        servingUnit: foodData.servingUnit
      })
      
      // Calculate nutrition using API's natural portion data
      let finalCalories, finalProtein, finalCarbs, finalFat
      
      console.log('Food data analysis:', {
        source: foodData.source,
        naturalPortionWeight: foodData.naturalPortionWeight,
        servingSize: foodData.servingSize,
        servingUnit: foodData.servingUnit,
        calories: foodData.calories
      })
      
      if (measurementType === 'api-natural' && foodData.naturalPortionWeight) {
        // Check if the foodData is already per natural portion or per 100g
        let isAlreadyPerPortion = false
        
        // Nutritionix data is often already per natural portion
        if (foodData.source === 'nutritionix' && foodData.servingSize === 1) {
          isAlreadyPerPortion = true
        }
        
        if (isAlreadyPerPortion) {
          // Data is already per natural portion, just multiply by quantity
          finalCalories = Math.round(foodData.calories * portionMultiplier)
          finalProtein = Math.round(foodData.protein * portionMultiplier * 10) / 10
          finalCarbs = Math.round(foodData.carbs * portionMultiplier * 10) / 10
          finalFat = Math.round(foodData.fat * portionMultiplier * 10) / 10
          
          console.log('Already per portion calculation:', {
            portionMultiplier,
            originalCalories: foodData.calories,
            finalCalories
          })
        } else {
          // Data is per 100g, need to scale by natural portion weight
          const naturalWeight = foodData.naturalPortionWeight
          const perNaturalPortionMultiplier = naturalWeight / 100 
          
          finalCalories = Math.round(foodData.calories * perNaturalPortionMultiplier * portionMultiplier)
          finalProtein = Math.round(foodData.protein * perNaturalPortionMultiplier * portionMultiplier * 10) / 10
          finalCarbs = Math.round(foodData.carbs * perNaturalPortionMultiplier * portionMultiplier * 10) / 10
          finalFat = Math.round(foodData.fat * perNaturalPortionMultiplier * portionMultiplier * 10) / 10
          
          console.log('Per 100g to natural portion calculation:', {
            naturalWeight,
            perNaturalPortionMultiplier,
            portionMultiplier,
            originalCalories: foodData.calories,
            finalCalories
          })
        }
        
      } else {
        // For weight-based foods or foods without natural portion data, use per-100g calculation
        finalCalories = Math.round(foodData.calories * portionMultiplier)
        finalProtein = Math.round(foodData.protein * portionMultiplier * 10) / 10
        finalCarbs = Math.round(foodData.carbs * portionMultiplier * 10) / 10
        finalFat = Math.round(foodData.fat * portionMultiplier * 10) / 10
        
        console.log('Weight-based calculation:', {
          portionMultiplier,
          originalCalories: foodData.calories,
          finalCalories
        })
      }
      
      const newFood = {
        id: Date.now(),
        name: clarifiedFood, // Use the full clarified name (e.g., "1 Big Mac", "2 cookies")
        time: new Date().toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true 
        }),
        calories: finalCalories,
        protein: finalProtein,
        carbs: finalCarbs,
        fat: finalFat,
        quantity: portionMultiplier,
        servingSize: foodData.naturalPortionWeight ? `${portionMultiplier} ${foodData.servingUnit}${portionMultiplier > 1 ? 's' : ''}` : foodData.servingSize,
        servingUnit: foodData.naturalPortionWeight ? 'portion' : foodData.servingUnit,
        source: 'voice-clarified',
        measurementType: measurementType,
        naturalWeight: foodData.naturalPortionWeight
      }
      
      setLoggedFoods(prev => [newFood, ...prev])
      toast.success(`✅ Logged ${newFood.name}!`, { id: 'voice' })
      setVoiceClarification(null)
    } catch (error) {
      console.error('Voice clarification error:', error)
      toast.error('Failed to get nutrition data', { id: 'voice' })
    }
  }

  const handleLogout = () => {
    // In a real app, this would clear auth tokens and redirect
    window.location.href = '/'
  }

  // Calculate today's macros from logged foods
  const calculateActualStreak = () => {
    // Calculate actual streak based on logged foods and daily activity
    const today = new Date().toDateString()
    const lastSevenDays = []
    
    for (let i = 0; i < 7; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      lastSevenDays.push(date.toDateString())
    }
    
    // Check if user has logged food or completed workouts each day
    let streak = 0
    const hasActivityToday = loggedFoods.length > 0
    
    if (!hasActivityToday) {
      return 0 // No activity today means streak is broken
    }
    
    // For demo purposes, return a realistic streak (1-3 days for new users)
    const savedStreak = localStorage.getItem('userStreak')
    if (savedStreak) {
      return parseInt(savedStreak)
    }
    
    // Default to 1 day if user has activity today
    const newStreak = loggedFoods.length > 0 ? 1 : 0
    localStorage.setItem('userStreak', newStreak.toString())
    return newStreak
  }

  const calculateTodaysMacros = () => {
    const totalCalories = loggedFoods.reduce((sum, food) => sum + (food.calories || 0), 0)
    const totalProtein = loggedFoods.reduce((sum, food) => sum + (food.protein || 0), 0) 
    const totalCarbs = loggedFoods.reduce((sum, food) => sum + (food.carbs || 0), 0)
    const totalFat = loggedFoods.reduce((sum, food) => sum + (food.fat || 0), 0)
    
    // Use personalized targets from user profile, or defaults if not available
    const targets = userProfile ? {
      calories: userProfile.calories,
      protein: userProfile.protein,
      carbs: userProfile.carbs,
      fat: userProfile.fat
    } : {
      calories: 2200,
      protein: 165,
      carbs: 275,
      fat: 85
    }
    
    return {
      calories: { current: totalCalories, target: targets.calories },
      protein: { current: Math.round(totalProtein * 10) / 10, target: targets.protein },
      carbs: { current: Math.round(totalCarbs * 10) / 10, target: targets.carbs },
      fat: { current: Math.round(totalFat * 10) / 10, target: targets.fat }
    }
  }

  // Calculate monthly progress for realistic weight loss tracking
  const calculateMonthlyProgress = () => {
    if (!userProfile) return 50
    
    const weightProgress = calculateWeightProgress()
    if (!weightProgress) return 50
    
    // Monthly progress based on weight loss goals (1-2 lbs or 0.5-1 kg per month is healthy)
    const monthsIntoGoal = 1 // Assume 1 month for now, could be calculated from start date
    const targetMonthlyProgress = Math.min(100, (monthsIntoGoal / 6) * 100) // 6 month realistic timeline
    
    return Math.round(weightProgress.percentage)
  }

  // Generate monthly calendar data for more realistic progress tracking
  const generateMonthlyData = () => {
    const currentDate = new Date()
    const currentMonth = currentDate.getMonth()
    const currentYear = currentDate.getFullYear()
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    
    // Get the first day of the month and what day of week it starts on
    const firstDay = new Date(currentYear, currentMonth, 1).getDay()
    
    // Create array with empty cells for proper calendar alignment
    const calendarData = []
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      calendarData.push({
        day: '',
        meals: [],
        calories: 0,
        foods: [],
        hasData: false,
        weight: 0,
        isEmpty: true
      })
    }
    
    // Add actual month days
    for (let day = 1; day <= daysInMonth; day++) {
      const dayString = day.toString()
      
      // Map day number to day name for meals lookup
      const date = new Date(currentYear, currentMonth, day)
      const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]
      
      // Get meals for this day - use current day's logged foods if it's today
      let dayMeals = []
      if (day === currentDate.getDate()) {
        // Today - use logged foods
        dayMeals = loggedFoods
      } else if (day <= currentDate.getDate()) {
        // Past days - use weekly meals data
        dayMeals = weeklyMeals[dayName] || []
      }
      // Future days remain empty
      
      const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
      
      calendarData.push({
        day: dayString,
        meals: dayMeals,
        calories: totalCalories,
        foods: dayMeals.map(meal => meal.name || 'Unknown'),
        hasData: day <= currentDate.getDate() && (dayMeals.length > 0 || dailyWeights[dayName] > 0),
        weight: dailyWeights[dayName] || 0,
        isEmpty: false
      })
    }
    
    return calendarData
  }

  // Real data from user interactions and API - no mock data
  const realData = {
    macros: calculateTodaysMacros(),
    meals: loggedFoods, // Use actual logged foods only
    streak: calculateActualStreak(),
    weeklyGoal: calculateMonthlyProgress(), // Reuse for weekly
    monthlyGoal: calculateMonthlyProgress(), // Keep for monthly results
    quickStats: userProfile ? [
      { 
        label: 'Starting Weight', 
        value: userProfile.weight.toString(), 
        unit: userProfile.weightUnit, 
        icon: '⚖️',
        clickable: false
      },
      { 
        label: 'Height', 
        value: userProfile.height.toString(), 
        unit: userProfile.heightUnit, 
        icon: '📏',
        clickable: false
      },
      { 
        label: 'Activity Level', 
        value: userProfile.activityLevel.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()), 
        unit: '', 
        icon: userProfile.activityLevel === 'sedentary' ? '😴' : 
              userProfile.activityLevel === 'lightly_active' ? '🚶' :
              userProfile.activityLevel === 'moderately_active' ? '🏃' :
              userProfile.activityLevel === 'very_active' ? '💪' : '🏋️',
        clickable: false
      },
      { 
        label: 'Goal', 
        value: userProfile.goal.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()), 
        unit: '', 
        icon: userProfile.goal === 'lose_weight' ? '📉' :
              userProfile.goal === 'gain_weight' ? '📈' :
              userProfile.goal === 'gain_muscle' ? '💪' : '⚖️',
        clickable: false
      }
    ] : [],
    monthlyData: generateMonthlyData(), // Generate monthly calendar data
    weeklyData: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
      const dayMeals = day === 'Sat' ? loggedFoods : (weeklyMeals[day] || []) // Sat is today, ensure array exists
      const totalCalories = dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
      return {
        day,
        calories: totalCalories,
        meals: dayMeals,
        foods: dayMeals.map(meal => meal.name || 'Unknown'),
        weight: dailyWeights[day] || 0
      }
    })
  }

  // Show onboarding if user profile doesn't exist
  if (!isOnboardingComplete || !userProfile) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-6">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent">
                Gainz Trackerz
              </h1>
              {userProfile && (
                <div className="hidden md:flex items-center space-x-3">
                  <div className="bg-gradient-to-r from-primary-50 to-purple-50 px-3 py-1.5 rounded-full border border-primary-100">
                    <span className="text-sm font-semibold text-gray-800">Welcome, {userProfile.name}!</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs">
                    <div className="flex items-center space-x-1 bg-green-50 px-2 py-1 rounded-md">
                      <span className="text-green-600">🎯</span>
                      <span className="font-medium text-green-700">{userProfile.calories}</span>
                      <span className="text-green-600">cal</span>
                    </div>
                    <div className="flex items-center space-x-1 bg-blue-50 px-2 py-1 rounded-md">
                      <span className="text-blue-600">💪</span>
                      <span className="font-medium text-blue-700">{userProfile.protein}g</span>
                      <span className="text-blue-600">protein</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {realData.streak > 0 && (
                <div className="flex items-center space-x-2 bg-gradient-to-r from-orange-50 to-red-50 px-3 py-1.5 rounded-full border border-orange-200">
                  <Award className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-semibold text-orange-700">
                    {realData.streak} day{realData.streak !== 1 ? 's' : ''}!
                  </span>
                </div>
              )}
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="h-8 w-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-sm font-bold hover:bg-primary-700 transition-colors overflow-hidden"
              >
                {userProfile?.profileImage ? (
                  <img 
                    src={userProfile.profileImage} 
                    alt="Profile" 
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  userProfile?.name?.charAt(0)?.toUpperCase() || 'U'
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Good morning! 👋
          </h2>
          <p className="text-lg text-gray-600">
            You're doing great! Keep up the momentum.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Actions */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900">
                  Quick Add
                </h3>
                <button
                  onClick={() => {
                    const today = new Date().toLocaleDateString('en-US', { weekday: 'short' })
                    setSelectedWeightDay(today)
                    setIsWeightModalOpen(true)
                  }}
                  className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Scale className="h-4 w-4" />
                  <span>Log Weight</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { 
                    icon: Mic, 
                    label: 'Voice', 
                    color: 'bg-green-500 hover:bg-green-600',
                    action: handleVoiceLog
                  },
                  { 
                    icon: Search, 
                    label: 'Search', 
                    color: 'bg-purple-500 hover:bg-purple-600',
                    action: () => {
                      setSelectedMealDay('') // Ensure we're adding to today when using quick actions
                      setIsSearchModalOpen(true)
                    }
                  },
                  { 
                    icon: Plus, 
                    label: 'Manual', 
                    color: 'bg-gray-500 hover:bg-gray-600',
                    action: () => {
                      setSelectedMealDay('') // Ensure we're adding to today when using quick actions
                      setIsManualModalOpen(true)
                    }
                  }
                ].map((action, idx) => (
                  <motion.button
                    key={action.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + idx * 0.05 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={action.action}
                    className={`${action.color} text-white p-4 rounded-xl transition-all shadow-lg hover:shadow-xl`}
                  >
                    <action.icon className="h-6 w-6 mx-auto mb-2" />
                    <span className="block text-sm font-medium">{action.label}</span>
                  </motion.button>
                ))}
              </div>
            </motion.section>

            {/* Today's Meals */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">
                  Today's Meals
                </h3>
                <button 
                  onClick={() => toast.info('📊 Full meal history coming soon!')}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {/* Show logged foods first */}
                {loggedFoods.map((meal, idx) => (
                  <motion.div
                    key={meal.id}
                    initial={{ opacity: 0, x: -20, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="group flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl hover:from-green-100 hover:to-green-200 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full pulse-animation"></div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{meal.name}</h4>
                        <p className="text-sm text-green-700 font-medium">✅ Added • {meal.time}</p>
                        <div className="flex items-center space-x-3 mt-1 text-xs text-gray-600">
                          <span className="bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                            {meal.calories} cal
                          </span>
                          <span className="bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">
                            {meal.protein}g protein
                          </span>
                          {meal.carbs > 0 && (
                            <span className="bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full">
                              {meal.carbs}g carbs
                            </span>
                          )}
                          {meal.fat > 0 && (
                            <span className="bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full">
                              {meal.fat}g fat
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleEditMeal(meal)}
                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Edit meal"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMeal(meal.id)}
                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-100 rounded-lg transition-colors"
                        title="Delete meal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
                
                {/* Then show mock data */}
                {realData.meals.map((meal, idx) => (
                  <motion.div
                    key={meal.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + (loggedFoods.length + idx) * 0.05 }}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-gray-900">{meal.name}</h4>
                        <p className="text-sm text-gray-500">{meal.time}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">{meal.calories} cal</div>
                      <div className="text-sm text-gray-500">{meal.protein}g protein</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>

            {/* Today's Workout */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="card bg-gradient-to-r from-purple-500 to-purple-600 text-white"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">💪</span>
                  <div>
                    <h3 className="text-lg font-semibold">Today's Workout</h3>
                    <p className="text-purple-100 text-sm">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsWorkoutModalOpen(true)}
                  className="bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition-all text-sm font-medium"
                >
                  View Plan
                </button>
              </div>
              
              {(() => {
                const today = new Date().getDay() // 0 = Sunday, 1 = Monday, etc.
                const workoutDays = {
                  1: { name: 'Upper Body', focus: 'Chest, Back, Shoulders, Arms', emoji: '💪' },
                  2: { name: 'Lower Body', focus: 'Legs, Glutes, Calves', emoji: '🦵' },
                  3: { name: 'Rest Day', focus: 'Recovery & Mobility', emoji: '🧘' },
                  4: { name: 'Push Day', focus: 'Chest, Shoulders, Triceps', emoji: '🏋️' },
                  5: { name: 'Pull Day', focus: 'Back, Biceps, Rear Delts', emoji: '🚣' },
                  6: { name: 'Full Body', focus: 'Compound Movements', emoji: '🔥' },
                  0: { name: 'Rest Day', focus: 'Recovery & Stretching', emoji: '🧘' }
                }
                
                const todaysWorkout = workoutDays[today]
                const isRestDay = todaysWorkout.name === 'Rest Day'
                
                return (
                  <div className="bg-white/10 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{todaysWorkout.emoji}</span>
                        <div>
                          <h4 className="font-semibold text-white">{todaysWorkout.name}</h4>
                          <p className="text-purple-200 text-sm">{todaysWorkout.focus}</p>
                        </div>
                      </div>
                      {!isRestDay && (
                        <div className="text-right">
                          <div className="text-xs text-purple-200">Duration</div>
                          <div className="text-sm font-semibold text-white">45-60 min</div>
                        </div>
                      )}
                    </div>
                    
                    {isRestDay ? (
                      <div className="text-center py-2">
                        <p className="text-purple-100 text-sm">Take time to rest and recover 🌟</p>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-purple-200">Ready to crush it?</span>
                        <button 
                          onClick={() => setIsWorkoutModalOpen(true)}
                          className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-md transition-all font-medium"
                        >
                          Start Workout
                        </button>
                      </div>
                    )}
                  </div>
                )
              })()}
            </motion.section>

            {/* Monthly Progress */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">
                  This Week's Progress
                </h3>
                <div className="flex items-center space-x-2 text-primary-600">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm font-medium">{realData.weeklyGoal}% This Week</span>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${realData.monthlyGoal}%` }}
                  transition={{ delay: 0.5, duration: 1 }}
                  className="bg-gradient-to-r from-primary-500 to-primary-600 h-3 rounded-full"
                />
              </div>
              {/* Weekly Calendar Grid */}
              <div className="grid grid-cols-7 gap-2">
                {realData.weeklyData.map((dayData, idx) => {
                  const today = new Date().toLocaleDateString('en-US', { weekday: 'short' })
                  const isToday = dayData.day === today
                  const calories = dayData.calories
                  const hasWeight = dayData.weight > 0
                  
                  return (
                    <motion.div 
                      key={dayData.day} 
                      className="text-center cursor-pointer group"
                      whileHover={{ scale: 1.05 }}
                      onClick={() => setSelectedDayDetails({
                        day: dayData.day,
                        calories: calories,
                        foods: dayData.foods,
                        meals: dayData.meals,
                        weight: dayData.weight,
                        isToday
                      })}
                    >
                      <div className={`w-12 h-16 mx-auto rounded-lg flex flex-col items-center justify-between p-1 text-xs font-medium mb-1 transition-colors relative ${
                        calories > 0 ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                      }`}>
                        {/* Calories */}
                        <div className="flex flex-col items-center">
                          <div className="text-xs font-bold">
                            {calories > 0 ? `${Math.round(calories/100)/10}k` : '0'}
                          </div>
                          <div className="text-xs opacity-75">cal</div>
                        </div>
                        
                        {/* Weight indicator */}
                        {hasWeight ? (
                          <div className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">
                            {dayData.weight}{userProfile?.weightUnit?.charAt(0) || 'l'}
                          </div>
                        ) : (
                          <div className="h-4"></div>
                        )}
                        
                        {/* Today indicator */}
                        {isToday && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary-500 rounded-full animate-pulse"></div>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 group-hover:text-gray-700">
                        {dayData.day}
                      </div>
                      
                      {/* Quick weight log button - shows on hover */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedWeightDay(dayData.day)
                          setIsWeightModalOpen(true)
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 p-1 text-blue-600 hover:text-blue-800 text-xs"
                        title={`${hasWeight ? 'Update' : 'Log'} weight for ${dayData.day}`}
                      >
                        ⚖️
                      </button>
                    </motion.div>
                  )
                })}
              </div>
              <div className="mt-4 text-xs text-gray-500 text-center space-y-1">
                <p>Click on a day to see foods eaten</p>
                <p>Hover and click ⚖️ to log weight</p>
              </div>
            </motion.section>

            {/* Monthly Results Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">
                  Monthly Results
                </h3>
                <div className="flex items-center space-x-2 text-primary-600">
                  <Calendar className="h-4 w-4" />
                  <span className="text-sm font-medium">{new Date().toLocaleDateString('en-US', { month: 'long' })}</span>
                </div>
              </div>
              
              {/* Monthly Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Weight Progress */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 p-4 rounded-xl border border-blue-200/50">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-blue-900">Weight Progress</h4>
                    <div className="text-lg">⚖️</div>
                  </div>
                  <div className="space-y-1">
                    {(() => {
                      const recentWeights = Object.values(dailyWeights).filter(w => w > 0)
                      const currentWeight = recentWeights.length > 0 
                        ? recentWeights[recentWeights.length - 1]
                        : userProfile?.weight || 0
                      const startingWeight = userProfile?.weight || 0
                      const weightDiff = currentWeight - startingWeight
                      
                      return (
                        <>
                          <p className="text-2xl font-bold text-blue-900">
                            {weightDiff > 0 ? '+' : ''}{weightDiff.toFixed(1)} {userProfile?.weightUnit || 'lbs'}
                          </p>
                          <p className="text-xs text-blue-700">
                            {startingWeight} → {currentWeight} {userProfile?.weightUnit || 'lbs'}
                          </p>
                        </>
                      )
                    })()}
                  </div>
                </div>

                {/* Workouts Completed */}
                <div className="bg-gradient-to-br from-green-50 to-green-100/50 p-4 rounded-xl border border-green-200/50">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-green-900">Workouts</h4>
                    <div className="text-lg">💪</div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-2xl font-bold text-green-900">0</p>
                    <p className="text-xs text-green-700">Completed this month</p>
                  </div>
                </div>

                {/* Calories Tracked */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 p-4 rounded-xl border border-purple-200/50">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-purple-900">Nutrition</h4>
                    <div className="text-lg">🍽️</div>
                  </div>
                  <div className="space-y-1">
                    {(() => {
                      const totalCalories = loggedFoods.reduce((sum, meal) => sum + (meal.calories || 0), 0)
                      return (
                        <>
                          <p className="text-2xl font-bold text-purple-900">{Math.round(totalCalories/100)/10}k</p>
                          <p className="text-xs text-purple-700">Calories logged today</p>
                        </>
                      )
                    })()}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Monthly Goal Progress</span>
                  <span className="text-sm text-gray-600">{realData.monthlyGoal}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${realData.monthlyGoal}%` }}
                    transition={{ delay: 0.6, duration: 1 }}
                    className="bg-gradient-to-r from-primary-500 to-purple-600 h-2 rounded-full"
                  />
                </div>
              </div>
            </motion.section>

            {/* Day Details Modal with Edit/Delete functionality */}
            {selectedDayDetails && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-lg"
                onClick={() => setSelectedDayDetails(null)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 max-h-[80vh] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="bg-gradient-to-r from-primary-500 to-purple-600 p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-2xl font-bold">
                          {selectedDayDetails.day}'s Meals
                        </h3>
                        <p className="text-primary-100">
                          {selectedDayDetails.calories} total calories • {selectedDayDetails.meals?.length || 0} meals
                          {selectedDayDetails.weight > 0 && (
                            <span> • Weight: {selectedDayDetails.weight}{userProfile?.weightUnit}</span>
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedDayDetails(null)}
                        className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-colors"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Meals List */}
                  <div className="p-6 max-h-[60vh] overflow-y-auto">
                    {selectedDayDetails.meals && selectedDayDetails.meals.length > 0 ? (
                      <div className="space-y-4">
                        {selectedDayDetails.meals.map((meal: any, idx: number) => (
                          <motion.div 
                            key={meal.id || idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="group bg-gradient-to-r from-gray-50 to-gray-100/50 p-4 rounded-xl border border-gray-200/50 hover:shadow-md transition-all relative"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900 mb-1">
                                  {meal.name}
                                </h4>
                                {meal.time && (
                                  <p className="text-sm text-gray-500 mb-2">
                                    🕒 {meal.time}
                                  </p>
                                )}
                                <div className="flex items-center space-x-4 text-sm">
                                  <span className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                    <span className="text-gray-700">{meal.calories || 0} cal</span>
                                  </span>
                                  {meal.protein && (
                                    <span className="flex items-center space-x-1">
                                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                                      <span className="text-gray-700">{meal.protein}g protein</span>
                                    </span>
                                  )}
                                  {meal.carbs && (
                                    <span className="flex items-center space-x-1">
                                      <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                                      <span className="text-gray-700">{meal.carbs}g carbs</span>
                                    </span>
                                  )}
                                  {meal.fat && (
                                    <span className="flex items-center space-x-1">
                                      <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                                      <span className="text-gray-700">{meal.fat}g fat</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                              
                              {/* Edit/Delete Buttons - Only show for past days */}
                              {!selectedDayDetails.isToday && (
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-2 ml-4">
                                  <button
                                    onClick={() => handleEditWeeklyMeal(meal, selectedDayDetails.day)}
                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Edit meal"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteWeeklyMeal(meal.id, selectedDayDetails.day)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete meal"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <div className="text-4xl mb-4">🍽️</div>
                        <h4 className="text-lg font-medium text-gray-900 mb-2">No meals logged</h4>
                        <p>No foods were logged for {selectedDayDetails.day}</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Footer */}
                  <div className="bg-gray-50/80 backdrop-blur-sm px-6 py-4 border-t border-gray-200/50">
                    <div className="flex items-center justify-between">
                      <div className="flex space-x-3">
                        <button
                          onClick={() => {
                            setSelectedWeightDay(selectedDayDetails.day)
                            setIsWeightModalOpen(true)
                          }}
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                        >
                          <span>⚖️</span>
                          <span>{selectedDayDetails.weight > 0 ? 'Update' : 'Log'} Weight</span>
                        </button>
                        
                        <button
                          onClick={() => handleAddMealToDay(selectedDayDetails.day)}
                          className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                        >
                          <span>🍽️</span>
                          <span>Add Meal</span>
                        </button>
                      </div>
                      
                      {selectedDayDetails.meals && selectedDayDetails.meals.length > 0 && !selectedDayDetails.isToday && (
                        <p className="text-sm text-gray-600">
                          💡 Hover over meals to edit or delete them
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Macro Rings */}
            <motion.section
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="card"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Today's Macros
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <MacroRing
                  label="Calories"
                  current={realData.macros.calories.current}
                  target={realData.macros.calories.target}
                  color="#3b82f6"
                  size="md"
                />
                <MacroRing
                  label="Protein"
                  current={realData.macros.protein.current}
                  target={realData.macros.protein.target}
                  color="#ef4444"
                  suffix="g"
                  size="md"
                />
                <MacroRing
                  label="Carbs"
                  current={realData.macros.carbs.current}
                  target={realData.macros.carbs.target}
                  color="#22c55e"
                  suffix="g"
                  size="md"
                />
                <MacroRing
                  label="Fat"
                  current={realData.macros.fat.current}
                  target={realData.macros.fat.target}
                  color="#f59e0b"
                  suffix="g"
                  size="md"
                />
              </div>
            </motion.section>

            {/* Quick Stats */}
            {realData.quickStats.length > 0 && (
              <motion.section
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="card"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Profile Summary
                </h3>
                <div className="space-y-3">
                  {realData.quickStats.map((stat, idx) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + idx * 0.05 }}
                    className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                      stat.clickable 
                        ? 'bg-gradient-to-r from-primary-50 to-primary-100 border border-primary-200 cursor-pointer hover:from-primary-100 hover:to-primary-200 hover:shadow-md transform hover:scale-105' 
                        : 'bg-gray-50'
                    }`}
                    onClick={stat.clickable ? stat.onClick : undefined}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${
                        stat.clickable ? 'bg-primary-200' : 'bg-gray-200'
                      }`}>
                        <span className="text-xl">{stat.icon}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-gray-900">{stat.label}</span>
                        {stat.clickable && (
                          <p className="text-xs text-primary-600 font-medium">Tap to update</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold ${
                        stat.clickable ? 'text-primary-700' : 'text-gray-900'
                      } text-lg`}>
                        {stat.value}
                      </div>
                      <div className="text-xs text-gray-500 font-medium">{stat.unit}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
            )}


            {/* Motivation */}
            <motion.section
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white"
            >
              <div className="flex items-center space-x-3 mb-4">
                <Zap className="h-6 w-6" />
                <h3 className="text-lg font-semibold">Stay Motivated</h3>
              </div>
              {(() => {
                const weightProgress = calculateWeightProgress()
                const calorieProgress = Math.round((realData.macros.calories.current / realData.macros.calories.target) * 100)
                
                if (weightProgress) {
                  const progressText = weightProgress.message || `Target: ${weightProgress.targetWeight}${weightProgress.unit}`
                  
                  const motivationalMsg = weightProgress.percentage >= 75 
                    ? "Almost there! You're crushing it! 🔥"
                    : weightProgress.percentage >= 50
                    ? "Halfway there! Keep pushing! 💪"
                    : weightProgress.percentage >= 25
                    ? "Great start! Stay consistent! 🚀"
                    : "Every step counts! You've got this! 💫"
                  
                  return (
                    <>
                      <p className="text-primary-100 mb-2 text-sm">
                        🎯 {progressText}
                      </p>
                      <div className="w-full bg-white/20 rounded-full h-3 mb-3 relative overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-white to-yellow-200 h-3 rounded-full transition-all duration-1000 shadow-sm"
                          style={{ 
                            width: `${Math.max(2, weightProgress.percentage)}%`,
                            minWidth: weightProgress.percentage > 0 ? '8px' : '0px'
                          }}
                        />
                      </div>
                      <p className="text-primary-100 mb-4">
                        {motivationalMsg} {weightProgress.percentage}% complete!
                      </p>
                      <p className="text-primary-50 text-xs">
                        Current: {weightProgress.currentWeight}{weightProgress.unit} • Target: {weightProgress.targetWeight}{weightProgress.unit}
                        {weightProgress.remaining > 0 && (
                          <span> • {weightProgress.remaining.toFixed(1)}{weightProgress.unit} to go!</span>
                        )}
                      </p>
                    </>
                  )
                } else {
                  return (
                    <p className="text-primary-100 mb-4">
                      You're {calorieProgress}% towards your calorie goal. Keep it up!
                    </p>
                  )
                }
              })()}
              <button 
                onClick={handleViewProgressDetails}
                className="w-full bg-white/20 hover:bg-white/30 text-white py-3 px-4 rounded-xl transition-all hover:shadow-lg flex items-center justify-center space-x-2 font-medium"
              >
                <TrendingUp className="h-4 w-4" />
                <span>View Progress Details</span>
              </button>
            </motion.section>
          </div>
        </div>
      </div>

      {/* Modals */}
      <FoodSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => {
          setIsSearchModalOpen(false)
          setSelectedMealDay('') // Clear day selection when closing
        }}
        onFoodSelect={selectedMealDay ? handleFoodSelectForDay : handleFoodSelect}
        title={selectedMealDay ? `Add Meal to ${selectedMealDay}` : undefined}
      />
      
      <ManualFoodModal
        isOpen={isManualModalOpen}
        onClose={() => {
          setIsManualModalOpen(false)
          setSelectedMealDay('') // Clear day selection when closing
        }}
        onFoodAdd={selectedMealDay ? handleFoodSelectForDay : handleFoodSelect}
        title={selectedMealDay ? `Add Meal to ${selectedMealDay}` : undefined}
      />
      
      <ModernUserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onLogout={handleLogout}
        userProfile={userProfile}
        onProfileUpdate={handleProfileUpdate}
      />

      <VoiceClarificationModal
        isOpen={!!voiceClarification}
        onClose={() => setVoiceClarification(null)}
        onFoodSelect={handleVoiceClarification}
        transcript={voiceClarification?.transcript || ''}
        foodName={voiceClarification?.foodName || ''}
      />

      <PortionSelectionModal
        isOpen={isPortionModalOpen}
        onClose={() => {
          setIsPortionModalOpen(false)
          setSelectedFoodForPortions(null)
        }}
        onPortionSelect={handlePortionSelect}
        food={selectedFoodForPortions}
      />
      
      <EditMealModal
        isOpen={isEditMealModalOpen}
        onClose={() => setIsEditMealModalOpen(false)}
        meal={editingMeal}
        onUpdate={handleUpdateMeal}
      />
      
      <WeightLogModal
        isOpen={isWeightModalOpen}
        onClose={() => setIsWeightModalOpen(false)}
        day={selectedWeightDay}
        currentWeight={dailyWeights[selectedWeightDay] || userProfile?.weight || 0}
        weightUnit={userProfile?.weightUnit || 'lbs'}
        onWeightUpdate={handleWeightUpdate}
      />
      
      <WorkoutModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        userProfile={userProfile}
      />
    </div>
  )
}