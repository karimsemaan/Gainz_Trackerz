'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, Plus, Loader2, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../lib/api'
import toast from 'react-hot-toast'

// No more hardcoded weights! Use API data directly.

// Food emoji mapping for better visual appeal
const getFoodEmoji = (foodName: string) => {
  const name = foodName.toLowerCase()
  
  if (name.includes('chicken') || name.includes('poultry')) return '🍗'
  if (name.includes('beef') || name.includes('steak') || name.includes('ground')) return '🥩'
  if (name.includes('fish') || name.includes('salmon') || name.includes('tuna')) return '🐟'
  if (name.includes('egg')) return '🥚'
  if (name.includes('milk') || name.includes('cheese') || name.includes('yogurt')) return '🥛'
  if (name.includes('apple')) return '🍎'
  if (name.includes('banana')) return '🍌'
  if (name.includes('orange')) return '🍊'
  if (name.includes('strawberry') || name.includes('berry')) return '🍓'
  if (name.includes('grape')) return '🍇'
  if (name.includes('bread') || name.includes('toast')) return '🍞'
  if (name.includes('rice')) return '🍚'
  if (name.includes('pasta') || name.includes('spaghetti')) return '🍝'
  if (name.includes('pizza')) return '🍕'
  if (name.includes('burger') || name.includes('sandwich')) return '🍔'
  if (name.includes('salad') || name.includes('lettuce') || name.includes('spinach')) return '🥗'
  if (name.includes('carrot')) return '🥕'
  if (name.includes('tomato')) return '🍅'
  if (name.includes('potato')) return '🥔'
  if (name.includes('avocado')) return '🥑'
  if (name.includes('broccoli')) return '🥦'
  if (name.includes('corn')) return '🌽'
  if (name.includes('bean') || name.includes('lentil')) return '🫘'
  if (name.includes('nut') || name.includes('almond') || name.includes('walnut')) return '🥜'
  if (name.includes('oat') || name.includes('cereal')) return '🥣'
  if (name.includes('soup')) return '🍲'
  if (name.includes('coffee')) return '☕'
  if (name.includes('tea')) return '🍵'
  if (name.includes('chocolate')) return '🍫'
  if (name.includes('cookie') || name.includes('cake')) return '🍪'
  
  // Default food emoji
  return '🍽️'
}

interface FoodSearchModalProps {
  isOpen: boolean
  onClose: () => void
  onFoodSelect: (food: any) => void
  title?: string
}

export function FoodSearchModal({ isOpen, onClose, onFoodSelect, title }: FoodSearchModalProps) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  // Proper debounce implementation
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const { data: foods, isLoading, error } = useQuery({
    queryKey: ['foods', debouncedQuery],
    queryFn: () => apiClient.searchFoods(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    retry: 2,
  })

  const handleFoodSelect = async (food: any) => {
    let finalFood = food
    
    // If this is a Nutritionix common food, get detailed nutrition data
    if (food.source === 'nutritionix_common') {
      try {
        finalFood = await apiClient.getFoodDetails(food)
      } catch (error) {
        console.log('Failed to get detailed nutrition, using basic data')
      }
    }
    
    onFoodSelect(finalFood)
    toast.success(`Added ${finalFood.description || finalFood.name}`)
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 max-h-[90vh] sm:max-h-[85vh] overflow-hidden mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200/50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl">
                  <Search className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {title || 'Search Foods'}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {title ? 'Select a food to add' : 'Find nutrition info for any food'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100/80 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-6">
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                  <Search className="text-gray-400 h-5 w-5" />
                  <Sparkles className="text-primary-500 h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search for foods (e.g., chicken breast, greek yogurt, quinoa...)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-16 pr-4 py-4 bg-gray-50/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white/90 transition-all text-gray-900 placeholder-gray-500"
                  autoFocus
                />
                {isLoading && (
                  <Loader2 className="absolute right-4 top-1/2 transform -translate-y-1/2 text-primary-500 h-5 w-5 animate-spin" />
                )}
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto max-h-[50vh] px-6 pb-6">
              {query.length < 2 ? (
                <div className="p-12 text-center">
                  <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-2xl p-8 mb-6">
                    <div className="text-4xl mb-4">🔍</div>
                    <p className="text-lg font-medium text-gray-700 mb-2">Start searching for foods</p>
                    <p className="text-gray-500">Try "chicken breast", "greek yogurt", or "quinoa"</p>
                  </div>
                </div>
              ) : error ? (
                <div className="p-8 text-center">
                  <div className="bg-red-50 rounded-2xl p-6 mb-4">
                    <div className="text-2xl mb-2">⚠️</div>
                    <div className="text-red-600 font-medium mb-2">Search failed</div>
                    <p className="text-gray-600 text-sm">
                      Food database is temporarily unavailable
                    </p>
                  </div>
                  <button
                    onClick={() => window.location.reload()}
                    className="btn-primary px-6 py-3 rounded-xl"
                  >
                    Try Again
                  </button>
                </div>
              ) : isLoading ? (
                <div className="p-12 text-center">
                  <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-2xl p-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-4" />
                    <p className="text-gray-600 font-medium">Searching foods...</p>
                    <p className="text-sm text-gray-500 mt-1">Finding the best matches</p>
                  </div>
                </div>
              ) : foods && foods.length > 0 ? (
                <div className="grid gap-3">
                  {foods.map((food: any, index: number) => {
                    // Use API's natural portion data directly
                    let displayCalories = food.calories || 0
                    let displayProtein = food.protein || 0
                    let displayCarbs = food.carbs || 0
                    let displayFat = food.fat || 0
                    let servingDescription = `per ${food.servingSize || 100}${food.servingUnit || 'g'}`
                    
                    // If API provided natural portion weight, calculate for that portion
                    if (food.naturalPortionWeight && food.naturalPortionWeight !== 100) {
                      const multiplier = food.naturalPortionWeight / 100
                      displayCalories = Math.round((food.calories || 0) * multiplier)
                      displayProtein = Math.round((food.protein || 0) * multiplier * 10) / 10
                      displayCarbs = Math.round((food.carbs || 0) * multiplier * 10) / 10
                      displayFat = Math.round((food.fat || 0) * multiplier * 10) / 10
                      servingDescription = `per ${food.servingSize} ${food.servingUnit}`
                    }

                    return (
                      <motion.div
                        key={food.fdcId || index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="group bg-white/60 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-4 hover:bg-white/90 hover:border-primary-200 hover:shadow-lg transition-all cursor-pointer w-full"
                        onClick={() => handleFoodSelect(food)}
                      >
                        <div className="flex items-start space-x-4">
                          {/* Food Emoji */}
                          <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl flex items-center justify-center text-xl sm:text-2xl border border-gray-200/50 group-hover:from-primary-50 group-hover:to-primary-100 group-hover:border-primary-200 transition-all">
                            {getFoodEmoji(food.description || food.name)}
                          </div>
                          
                          <div className="flex-1 min-w-0 overflow-hidden">
                            <div className="flex items-start justify-between mb-1 gap-2">
                              <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors leading-5 min-w-0 flex-1">
                                {food.description || food.name}
                              </h3>
                              {/* API Source Badge */}
                              <span className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap flex-shrink-0 ${
                                food.source === 'nutritionix' ? 'bg-blue-100 text-blue-800' :
                                food.source === 'usda' ? 'bg-green-100 text-green-800' :
                                food.source === 'nutritionix_common' ? 'bg-purple-100 text-purple-800' :
                                'bg-orange-100 text-orange-800'
                              }`}>
                                {food.source === 'nutritionix' ? 'Premium' :
                                 food.source === 'usda' ? 'USDA' :
                                 food.source === 'nutritionix_common' ? 'Common' :
                                 'Basic'}
                              </span>
                            </div>
                            {food.brandOwner && food.brandOwner !== 'USDA' && food.brandOwner !== 'Common' && (
                              <p className="text-sm text-gray-500 truncate mb-1">
                                by {food.brandOwner}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                              <span className="font-medium bg-primary-50 text-primary-700 px-2 py-1 rounded-lg whitespace-nowrap">
                                {displayCalories} cal
                              </span>
                              <span className="bg-green-50 text-green-700 px-2 py-1 rounded-lg whitespace-nowrap">
                                {displayProtein}g protein
                              </span>
                              <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-lg whitespace-nowrap">
                                {displayCarbs}g carbs
                              </span>
                              <span className="bg-orange-50 text-orange-700 px-2 py-1 rounded-lg whitespace-nowrap">
                                {displayFat}g fat
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-gray-400">
                                Nutrition {servingDescription}
                              </p>
                              {food.naturalPortionWeight && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                                  Natural portion
                                </span>
                              )}
                            </div>
                          </div>
                        
                        <div className="flex-shrink-0">
                          <div className="bg-primary-100 group-hover:bg-primary-200 rounded-xl p-2 transition-colors">
                            <Plus className="h-5 w-5 text-primary-600" />
                          </div>
                        </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-12 text-center">
                  <div className="bg-gray-50 rounded-2xl p-8">
                    <div className="text-4xl mb-4">🤔</div>
                    <p className="text-lg font-medium text-gray-700 mb-2">No foods found for "{query}"</p>
                    <p className="text-gray-500">Try a different search term or check spelling</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}