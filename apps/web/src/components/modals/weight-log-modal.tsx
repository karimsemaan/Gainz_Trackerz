'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, Scale, ChevronUp, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

interface WeightLogModalProps {
  isOpen: boolean
  onClose: () => void
  day: string
  currentWeight: number
  weightUnit: string
  onWeightUpdate: (day: string, weight: number) => void
}

export function WeightLogModal({ 
  isOpen, 
  onClose, 
  day, 
  currentWeight, 
  weightUnit, 
  onWeightUpdate 
}: WeightLogModalProps) {
  const [weight, setWeight] = useState(currentWeight)
  const [inputValue, setInputValue] = useState(currentWeight.toString())

  useEffect(() => {
    setWeight(currentWeight)
    setInputValue(currentWeight.toString())
  }, [currentWeight, isOpen])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (weight <= 0) {
      toast.error('Please enter a valid weight')
      return
    }

    const minWeight = weightUnit === 'kg' ? 30 : 66  // 30kg or 66lbs minimum
    const maxWeight = weightUnit === 'kg' ? 300 : 660 // 300kg or 660lbs maximum
    
    if (weight < minWeight || weight > maxWeight) {
      toast.error(`Weight must be between ${minWeight} and ${maxWeight} ${weightUnit}`)
      return
    }

    onWeightUpdate(day, Math.round(weight * 10) / 10) // Round to 1 decimal place
  }

  const handleReset = () => {
    setWeight(currentWeight)
    setInputValue(currentWeight.toString())
  }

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
            className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200/50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl">
                  <Scale className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Log Weight - {day}
                  </h2>
                  <p className="text-sm text-gray-500">Track your weight progress</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100/80 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Weight Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Weight ({weightUnit})
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={inputValue}
                    onChange={(e) => {
                      const value = e.target.value
                      // Allow empty string, numbers, and decimal point
                      if (value === '' || /^\d*\.?\d*$/.test(value)) {
                        setInputValue(value)
                        const numValue = parseFloat(value)
                        setWeight(isNaN(numValue) ? 0 : numValue)
                      }
                    }}
                    onBlur={() => {
                      // Clean up the input on blur
                      if (inputValue === '' || isNaN(parseFloat(inputValue))) {
                        setInputValue('0')
                        setWeight(0)
                      } else {
                        const cleanValue = parseFloat(inputValue).toString()
                        setInputValue(cleanValue)
                        setWeight(parseFloat(cleanValue))
                      }
                    }}
                    className="w-full px-4 py-3 bg-gray-50/80 border border-gray-200/50 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white/90 transition-all text-lg font-medium text-right pr-20"
                    placeholder={`Enter weight`}
                    autoFocus
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 font-medium text-sm bg-gray-100 px-2 py-1 rounded-md border">
                    {weightUnit}
                  </div>
                </div>
                
                {/* Modern Quick Adjustment */}
                <div className="mt-4 bg-gray-50/60 rounded-2xl p-4">
                  <p className="text-sm font-medium text-gray-600 text-center mb-3">Quick Adjust</p>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const newWeight = Math.max(0, weight - 0.5)
                        setWeight(newWeight)
                        setInputValue(newWeight.toString())
                      }}
                      className="flex flex-col items-center justify-center px-3 py-2 bg-white/80 hover:bg-white border border-gray-200/50 rounded-xl transition-all hover:shadow-sm text-xs font-medium"
                    >
                      <ChevronDown className="h-4 w-4 text-red-500 mb-1" />
                      <span className="text-gray-700">-0.5</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newWeight = Math.max(0, weight - 0.1)
                        setWeight(newWeight)
                        setInputValue(newWeight.toString())
                      }}
                      className="flex flex-col items-center justify-center px-3 py-2 bg-white/80 hover:bg-white border border-gray-200/50 rounded-xl transition-all hover:shadow-sm text-xs font-medium"
                    >
                      <ChevronDown className="h-4 w-4 text-red-400 mb-1" />
                      <span className="text-gray-700">-0.1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newWeight = weight + 0.1
                        setWeight(newWeight)
                        setInputValue(newWeight.toString())
                      }}
                      className="flex flex-col items-center justify-center px-3 py-2 bg-white/80 hover:bg-white border border-gray-200/50 rounded-xl transition-all hover:shadow-sm text-xs font-medium"
                    >
                      <ChevronUp className="h-4 w-4 text-green-400 mb-1" />
                      <span className="text-gray-700">+0.1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newWeight = weight + 0.5
                        setWeight(newWeight)
                        setInputValue(newWeight.toString())
                      }}
                      className="flex flex-col items-center justify-center px-3 py-2 bg-white/80 hover:bg-white border border-gray-200/50 rounded-xl transition-all hover:shadow-sm text-xs font-medium"
                    >
                      <ChevronUp className="h-4 w-4 text-green-500 mb-1" />
                      <span className="text-gray-700">+0.5</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Progress indicator if target weight exists */}
              {currentWeight !== weight && (
                <div className="bg-blue-50 rounded-xl p-4">
                  <h4 className="font-medium text-blue-900 mb-2">Weight Change</h4>
                  <div className="text-sm text-blue-700">
                    {weight > currentWeight ? (
                      <span className="flex items-center space-x-1">
                        <span>📈</span>
                        <span>+{(weight - currentWeight).toFixed(1)}{weightUnit}</span>
                        <span className="text-blue-600">increase</span>
                      </span>
                    ) : weight < currentWeight ? (
                      <span className="flex items-center space-x-1">
                        <span>📉</span>
                        <span>-{(currentWeight - weight).toFixed(1)}{weightUnit}</span>
                        <span className="text-green-600">decrease</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-3">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all font-medium flex items-center justify-center space-x-2"
                >
                  <Save className="h-4 w-4" />
                  <span>Save Weight</span>
                </button>
                
                {currentWeight !== weight && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-3 text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                    title="Reset to original weight"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}