'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

interface ManualFoodModalProps {
  isOpen: boolean
  onClose: () => void
  onFoodAdd: (food: any) => void
  title?: string
}

interface ManualFoodForm {
  name: string
  servingSize: number
  servingUnit: string
  calories: number
  protein: number
  carbs: number
  fat: number
  quantity: number
}

export function ManualFoodModal({ isOpen, onClose, onFoodAdd, title }: ManualFoodModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<ManualFoodForm>({
    defaultValues: {
      name: '',
      servingSize: 100,
      servingUnit: 'g',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      quantity: 1
    }
  })

  const watchedValues = watch()

  const onSubmit = async (data: ManualFoodForm) => {
    setIsLoading(true)
    
    try {
      const food = {
        id: Date.now(),
        name: data.name,
        time: new Date().toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true 
        }),
        calories: Math.round(data.calories * data.quantity),
        protein: Math.round(data.protein * data.quantity * 10) / 10,
        carbs: Math.round(data.carbs * data.quantity * 10) / 10,
        fat: Math.round(data.fat * data.quantity * 10) / 10,
        servingSize: data.servingSize,
        servingUnit: data.servingUnit,
        quantity: data.quantity,
        source: 'manual'
      }
      
      onFoodAdd(food)
      toast.success(`Added ${data.name}!`)
      reset()
      onClose()
    } catch (error) {
      toast.error('Failed to add food')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  // Calculate totals based on quantity
  const totalCalories = Math.round((watchedValues.calories || 0) * (watchedValues.quantity || 1))
  const totalProtein = Math.round(((watchedValues.protein || 0) * (watchedValues.quantity || 1)) * 10) / 10
  const totalCarbs = Math.round(((watchedValues.carbs || 0) * (watchedValues.quantity || 1)) * 10) / 10
  const totalFat = Math.round(((watchedValues.fat || 0) * (watchedValues.quantity || 1)) * 10) / 10

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-2xl bg-white rounded-xl shadow-2xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                {title || 'Add Food Manually'}
              </h2>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
              {/* Food Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Food Name *
                </label>
                <input
                  {...register('name', { required: 'Food name is required' })}
                  placeholder="e.g., Grilled Chicken Breast"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              {/* Serving Size */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Serving Size *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('servingSize', { 
                      required: 'Serving size is required',
                      min: { value: 0.1, message: 'Must be greater than 0' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                  {errors.servingSize && (
                    <p className="mt-1 text-sm text-red-600">{errors.servingSize.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit
                  </label>
                  <select
                    {...register('servingUnit')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="g">grams (g)</option>
                    <option value="oz">ounces (oz)</option>
                    <option value="cups">cups</option>
                    <option value="tbsp">tablespoons</option>
                    <option value="tsp">teaspoons</option>
                    <option value="pieces">pieces</option>
                    <option value="slices">slices</option>
                    <option value="serving">serving</option>
                  </select>
                </div>
              </div>

              {/* Macros */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Calories *
                  </label>
                  <input
                    type="number"
                    step="1"
                    {...register('calories', { 
                      required: 'Calories is required',
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                  {errors.calories && (
                    <p className="mt-1 text-sm text-red-600">{errors.calories.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('protein', { 
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('carbs', { 
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('fat', { 
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  How many servings? *
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...register('quantity', { 
                    required: 'Quantity is required',
                    min: { value: 0.1, message: 'Must be greater than 0' }
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                {errors.quantity && (
                  <p className="mt-1 text-sm text-red-600">{errors.quantity.message}</p>
                )}
              </div>

              {/* Total Preview */}
              {watchedValues.name && watchedValues.quantity > 0 && (
                <div className="bg-primary-50 rounded-lg p-4">
                  <h3 className="font-medium text-primary-900 mb-2">
                    Total for {watchedValues.quantity} serving(s):
                  </h3>
                  <div className="grid grid-cols-4 gap-4 text-sm">
                    <div className="text-center">
                      <div className="font-semibold text-primary-700">{totalCalories}</div>
                      <div className="text-primary-600">calories</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-primary-700">{totalProtein}g</div>
                      <div className="text-primary-600">protein</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-primary-700">{totalCarbs}g</div>
                      <div className="text-primary-600">carbs</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-primary-700">{totalFat}g</div>
                      <div className="text-primary-600">fat</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="flex space-x-4 pt-4 border-t">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 btn-secondary py-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 btn-primary py-3 disabled:opacity-50"
                >
                  {isLoading ? (
                    'Adding...'
                  ) : (
                    <>
                      <Plus className="h-5 w-5 mr-2" />
                      Add Food
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}