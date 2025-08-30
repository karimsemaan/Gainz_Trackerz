'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus } from 'lucide-react'

interface PortionSelectionModalProps {
  isOpen: boolean
  onClose: () => void
  onPortionSelect: (portionText: string) => void
  food: any
}

export function PortionSelectionModal({ 
  isOpen, 
  onClose, 
  onPortionSelect, 
  food 
}: PortionSelectionModalProps) {
  if (!food) return null

  // Generate portion options based on food type and API data
  const generatePortionOptions = () => {
    const options = []
    const foodName = food.description || food.name
    const lowerName = foodName.toLowerCase()

    // Always add the natural portion option if available
    if (food.naturalPortionWeight && food.servingUnit) {
      options.push({
        text: `1 whole ${lowerName}`,
        description: `Complete ${food.servingUnit} (${food.naturalPortionWeight}g)`,
        icon: '🍎',
        isNatural: true
      })
    }

    // Add common portion sizes
    if (lowerName.includes('apple') || lowerName.includes('banana') || lowerName.includes('orange')) {
      options.push(
        { text: '1 whole fruit', description: 'Complete fruit', icon: '🍎', isNatural: true },
        { text: 'Half fruit', description: 'Half portion', icon: '🍎', isNatural: true },
        { text: 'Quarter fruit', description: 'Quarter portion', icon: '🍎', isNatural: true }
      )
    } else if (lowerName.includes('egg')) {
      options.push(
        { text: '1 whole egg', description: 'Complete egg', icon: '🥚', isNatural: true },
        { text: '2 whole eggs', description: 'Two complete eggs', icon: '🥚', isNatural: true },
        { text: '3 whole eggs', description: 'Three complete eggs', icon: '🥚', isNatural: true }
      )
    } else if (lowerName.includes('sandwich') || lowerName.includes('burger') || lowerName.includes('big mac')) {
      const itemType = lowerName.includes('big mac') ? 'Big Mac' : 
                       lowerName.includes('burger') ? 'burger' : 'sandwich'
      const emoji = lowerName.includes('big mac') ? '🍔' : lowerName.includes('burger') ? '🍔' : '🥪'
      
      options.push(
        { text: `1 whole ${itemType.toLowerCase()}`, description: `Complete ${itemType.toLowerCase()}`, icon: emoji, isNatural: true },
        { text: `Half ${itemType.toLowerCase()}`, description: 'Half portion', icon: emoji, isNatural: true }
      )
    } else if (lowerName.includes('pizza')) {
      options.push(
        { text: '1 slice', description: 'Single pizza slice', icon: '🍕', isNatural: true },
        { text: '2 slices', description: 'Two pizza slices', icon: '🍕', isNatural: true },
        { text: '3 slices', description: 'Three pizza slices', icon: '🍕', isNatural: true }
      )
    } else if (lowerName.includes('cookie') || lowerName.includes('donut') || lowerName.includes('muffin')) {
      options.push(
        { text: '1 whole item', description: 'Complete item', icon: '🍪', isNatural: true },
        { text: '2 whole items', description: 'Two complete items', icon: '🍪', isNatural: true },
        { text: 'Half item', description: 'Half portion', icon: '🍪', isNatural: true }
      )
    } else {
      // Generic options for any food
      options.push(
        { text: '1 whole portion', description: 'Complete serving', icon: '🍽️', isNatural: true },
        { text: 'Half portion', description: 'Half serving', icon: '🍽️', isNatural: true },
        { text: '2 whole portions', description: 'Double serving', icon: '🍽️', isNatural: true }
      )
    }

    // Always add the API standard portion (usually 100g)
    options.push({
      text: `${food.servingSize || 100}${food.servingUnit || 'g'}`,
      description: 'Standard API portion',
      icon: '⚖️',
      isNatural: false
    })

    // Add custom weight options
    if (food.servingUnit === 'g' || !food.servingUnit) {
      options.push(
        { text: '200g', description: 'Double standard portion', icon: '⚖️', isNatural: false },
        { text: '50g', description: 'Half standard portion', icon: '⚖️', isNatural: false }
      )
    }

    return options
  }

  const portionOptions = generatePortionOptions()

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
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-500 to-purple-600 p-6 text-white rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Choose Portion Size</h2>
                  <p className="text-primary-100 text-sm mt-1">
                    {food.description || food.name}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="grid gap-3">
                {portionOptions.map((option, index) => (
                  <motion.button
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => onPortionSelect(option.text)}
                    className={`group p-4 rounded-xl border-2 transition-all hover:scale-105 ${
                      option.isNatural 
                        ? 'bg-green-50 border-green-200 hover:bg-green-100 hover:border-green-300' 
                        : 'bg-blue-50 border-blue-200 hover:bg-blue-100 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="text-2xl">{option.icon}</div>
                      <div className="flex-1 text-left">
                        <h3 className={`font-semibold ${
                          option.isNatural ? 'text-green-900' : 'text-blue-900'
                        }`}>
                          {option.text}
                        </h3>
                        <p className={`text-sm ${
                          option.isNatural ? 'text-green-600' : 'text-blue-600'
                        }`}>
                          {option.description}
                        </p>
                      </div>
                      <Plus className={`h-5 w-5 ${
                        option.isNatural ? 'text-green-600' : 'text-blue-600'
                      } group-hover:scale-110 transition-transform`} />
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Info */}
              <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-600 text-center">
                  <span className="text-green-600 font-medium">🍎 Green options</span> use natural portion sizes • 
                  <span className="text-blue-600 font-medium">⚖️ Blue options</span> use weight measurements
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}