'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Save, LogOut, Target, Activity, TrendingUp, Settings, Bell, Heart, Zap } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

interface UserProfileModalProps {
  isOpen: boolean
  onClose: () => void
  onLogout: () => void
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

export function UserProfileModal({ isOpen, onClose, onLogout }: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'goals' | 'settings'>('profile')
  const [isLoading, setIsLoading] = useState(false)
  
  const { register, handleSubmit, watch, formState: { errors } } = useForm<UserProfileForm>({
    defaultValues: {
      name: 'John Doe',
      email: 'john@example.com',
      age: 28,
      height: 5.9,
      heightUnit: 'ft',
      weight: 165,
      weightUnit: 'lbs',
      activityLevel: 'moderately_active',
      goal: 'maintain_weight',
      targetWeight: 165
    }
  })

  const watchedValues = watch()

  const onSubmit = async (data: UserProfileForm) => {
    setIsLoading(true)
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      toast.success('Profile updated successfully!')
      onClose()
    } catch (error) {
      toast.error('Failed to update profile')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    toast.success('Logged out successfully!')
    onLogout()
    onClose()
  }

  const activityLevels = [
    { value: 'sedentary', label: 'Sedentary', description: 'Little or no exercise' },
    { value: 'lightly_active', label: 'Lightly Active', description: 'Light exercise 1-3 days/week' },
    { value: 'moderately_active', label: 'Moderately Active', description: 'Moderate exercise 3-5 days/week' },
    { value: 'very_active', label: 'Very Active', description: 'Hard exercise 6-7 days/week' },
    { value: 'extra_active', label: 'Extra Active', description: 'Very hard exercise, physical job' }
  ]

  const goals = [
    { value: 'lose_weight', label: 'Lose Weight', icon: TrendingUp, color: 'text-red-600' },
    { value: 'maintain_weight', label: 'Maintain Weight', icon: Target, color: 'text-blue-600' },
    { value: 'gain_weight', label: 'Gain Weight', icon: TrendingUp, color: 'text-green-600' },
    { value: 'gain_muscle', label: 'Gain Muscle', icon: Activity, color: 'text-purple-600' }
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-2xl bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold">
                  U
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    User Profile
                  </h2>
                  <p className="text-sm text-gray-500">Manage your account settings</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
              <div className="flex px-6">
                {[
                  { id: 'profile', label: 'Profile', icon: User },
                  { id: 'goals', label: 'Goals', icon: Target }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name
                      </label>
                      <input
                        {...register('name', { required: 'Name is required' })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        {...register('email', { required: 'Email is required' })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                      {errors.email && (
                        <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Age
                    </label>
                    <input
                      type="number"
                      {...register('age', { 
                        required: 'Age is required',
                        min: { value: 13, message: 'Must be at least 13' },
                        max: { value: 120, message: 'Must be less than 120' }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                    {errors.age && (
                      <p className="mt-1 text-sm text-red-600">{errors.age.message}</p>
                    )}
                  </div>

                  {/* Height */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Height
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        step="0.1"
                        {...register('height', { 
                          required: 'Height is required',
                          min: { value: 1, message: 'Must be greater than 0' }
                        })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                      <select
                        {...register('heightUnit')}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="ft">ft</option>
                        <option value="cm">cm</option>
                      </select>
                    </div>
                    {errors.height && (
                      <p className="mt-1 text-sm text-red-600">{errors.height.message}</p>
                    )}
                  </div>

                  {/* Weight */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Current Weight
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        step="0.1"
                        {...register('weight', { 
                          required: 'Weight is required',
                          min: { value: 1, message: 'Must be greater than 0' }
                        })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                      <select
                        {...register('weightUnit')}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="lbs">lbs</option>
                        <option value="kg">kg</option>
                      </select>
                    </div>
                    {errors.weight && (
                      <p className="mt-1 text-sm text-red-600">{errors.weight.message}</p>
                    )}
                  </div>

                  {/* Activity Level */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Activity Level
                    </label>
                    <div className="space-y-2">
                      {activityLevels.map((level) => (
                        <label key={level.value} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input
                            type="radio"
                            value={level.value}
                            {...register('activityLevel')}
                            className="mr-3 text-primary-600 focus:ring-primary-500"
                          />
                          <div>
                            <div className="font-medium text-gray-900">{level.label}</div>
                            <div className="text-sm text-gray-500">{level.description}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'goals' && (
                <div className="space-y-6">
                  {/* Goal Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-4">
                      What's your primary goal?
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {goals.map((goal) => (
                        <label key={goal.value} className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input
                            type="radio"
                            value={goal.value}
                            {...register('goal')}
                            className="mr-3 text-primary-600 focus:ring-primary-500"
                          />
                          <goal.icon className={`h-5 w-5 mr-2 ${goal.color}`} />
                          <span className="font-medium text-gray-900">{goal.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Target Weight */}
                  {(watchedValues.goal === 'lose_weight' || watchedValues.goal === 'gain_weight') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Target Weight
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="number"
                          step="0.1"
                          {...register('targetWeight', { 
                            required: 'Target weight is required',
                            min: { value: 1, message: 'Must be greater than 0' }
                          })}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                        <span className="flex items-center px-3 py-2 text-gray-500 border border-gray-300 rounded-lg bg-gray-50">
                          {watchedValues.weightUnit}
                        </span>
                      </div>
                      {errors.targetWeight && (
                        <p className="mt-1 text-sm text-red-600">{errors.targetWeight.message}</p>
                      )}
                    </div>
                  )}

                  {/* Goal Summary */}
                  <div className="bg-primary-50 rounded-lg p-4">
                    <h3 className="font-medium text-primary-900 mb-2">Your Goal Summary</h3>
                    <div className="text-sm text-primary-700 space-y-1">
                      <p><strong>Goal:</strong> {goals.find(g => g.value === watchedValues.goal)?.label}</p>
                      <p><strong>Current Weight:</strong> {watchedValues.weight} {watchedValues.weightUnit}</p>
                      {watchedValues.targetWeight && (
                        <p><strong>Target Weight:</strong> {watchedValues.targetWeight} {watchedValues.weightUnit}</p>
                      )}
                      <p><strong>Activity Level:</strong> {activityLevels.find(a => a.value === watchedValues.activityLevel)?.label}</p>
                    </div>
                  </div>
                </div>
              )}
            </form>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t bg-gray-50">
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
              
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit(onSubmit)}
                  disabled={isLoading}
                  className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  <span>{isLoading ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}