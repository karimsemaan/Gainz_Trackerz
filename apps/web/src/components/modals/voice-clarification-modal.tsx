'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mic, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

interface VoiceClarificationModalProps {
  isOpen: boolean
  onClose: () => void
  onFoodSelect: (food: string) => void
  transcript: string
  foodName: string
}

export function VoiceClarificationModal({ 
  isOpen, 
  onClose, 
  onFoodSelect, 
  transcript, 
  foodName 
}: VoiceClarificationModalProps) {
  const [customFood, setCustomFood] = useState('')
  const [showCustomInput, setShowCustomInput] = useState(false)

  const categorizeFoodAndGetOptions = (food: string) => {
    const lowerFood = food.toLowerCase()
    
    // Japanese/Sushi foods
    if (lowerFood.includes('sushi') || lowerFood.includes('sashimi') || lowerFood.includes('maki')) {
      return {
        category: 'Japanese',
        question: 'How much sushi?',
        options: [
          { name: '6 pieces sushi', description: 'Small portion', icon: '🍣' },
          { name: '12 pieces sushi', description: 'Regular portion', icon: '🍣' },
          { name: '18 pieces sushi', description: 'Large portion', icon: '🍣' },
          { name: '1 sushi roll', description: '6-8 pieces', icon: '🍱' },
          { name: '2 sushi rolls', description: '12-16 pieces', icon: '🍱' },
          { name: '3 sushi rolls', description: '18-24 pieces', icon: '🍱' }
        ]
      }
    }
    
    // Seafood
    if (lowerFood.includes('octopus') || lowerFood.includes('squid') || lowerFood.includes('tako')) {
      return {
        category: 'Seafood',
        question: 'How much octopus?',
        options: [
          { name: '100g grilled octopus', description: 'Small serving', icon: '🐙' },
          { name: '150g grilled octopus', description: 'Medium serving', icon: '🐙' },
          { name: '200g grilled octopus', description: 'Large serving', icon: '🐙' },
          { name: '6 pieces takoyaki', description: 'Octopus balls', icon: '🍡' },
          { name: '8 pieces takoyaki', description: 'Regular portion', icon: '🍡' },
          { name: '12 pieces takoyaki', description: 'Large portion', icon: '🍡' }
        ]
      }
    }
    
    // Pizza
    if (lowerFood.includes('pizza')) {
      return {
        category: 'Pizza',
        question: 'How much pizza?',
        options: [
          { name: '1 slice pizza', description: '1/8 of large pizza', icon: '🍕' },
          { name: '2 slices pizza', description: '1/4 of large pizza', icon: '🍕' },
          { name: '3 slices pizza', description: '3/8 of large pizza', icon: '🍕' },
          { name: '1 personal pizza', description: 'Small 6-8 inch', icon: '🍕' },
          { name: '1 medium pizza', description: '12 inch pizza', icon: '🍕' },
          { name: '1 large pizza', description: '14-16 inch pizza', icon: '🍕' }
        ]
      }
    }
    
    // Pasta
    if (lowerFood.includes('pasta') || lowerFood.includes('spaghetti') || lowerFood.includes('noodles')) {
      return {
        category: 'Pasta',
        question: 'What size portion?',
        options: [
          { name: '1 cup cooked pasta', description: 'Small portion', icon: '🍝' },
          { name: '1.5 cups cooked pasta', description: 'Medium portion', icon: '🍝' },
          { name: '2 cups cooked pasta', description: 'Large portion', icon: '🍝' },
          { name: '1 restaurant portion pasta', description: 'Typical restaurant size', icon: '🍝' },
          { name: '100g dry pasta', description: 'Before cooking', icon: '🍜' },
          { name: '200g dry pasta', description: '2 servings dry', icon: '🍜' }
        ]
      }
    }
    
    // Rice dishes
    if (lowerFood.includes('rice') && !lowerFood.includes('rice cake')) {
      return {
        category: 'Rice',
        question: 'How much rice?',
        options: [
          { name: '1/2 cup cooked rice', description: 'Small portion', icon: '🍚' },
          { name: '1 cup cooked rice', description: 'Medium portion', icon: '🍚' },
          { name: '1.5 cups cooked rice', description: 'Large portion', icon: '🍚' },
          { name: '1 bowl rice', description: 'Restaurant bowl', icon: '🍛' },
          { name: '1 rice bowl with toppings', description: 'Donburi style', icon: '🍛' },
          { name: '1 cup rice pilaf', description: 'With seasonings', icon: '🍚' }
        ]
      }
    }
    
    // Meat portions
    if (lowerFood.includes('steak') || lowerFood.includes('beef')) {
      return {
        category: 'Beef',
        question: 'What size steak/beef?',
        options: [
          { name: '4oz beef steak', description: 'Small cut', icon: '🥩' },
          { name: '6oz beef steak', description: 'Medium cut', icon: '🥩' },
          { name: '8oz beef steak', description: 'Large cut', icon: '🥩' },
          { name: '12oz beef steak', description: 'Extra large', icon: '🥩' },
          { name: '100g ground beef', description: 'Lean ground', icon: '🍖' },
          { name: '1 beef patty', description: 'Burger patty', icon: '🍔' }
        ]
      }
    }
    
    // Eggs (keep existing)
    if (lowerFood.includes('egg') && !lowerFood.includes('eggplant')) {
      return {
        category: 'Eggs',
        question: 'How many eggs and how cooked?',
        options: [
          { name: '1 scrambled egg', description: 'Single egg', icon: '🍳' },
          { name: '2 scrambled eggs', description: 'Common portion', icon: '🍳' },
          { name: '3 scrambled eggs', description: 'Large portion', icon: '🍳' },
          { name: '2 boiled eggs', description: 'Hard or soft', icon: '🥚' },
          { name: '2 fried eggs', description: 'Sunny side up', icon: '🍳' },
          { name: '1 cheese omelette', description: '2-3 eggs + cheese', icon: '🧀' }
        ]
      }
    }
    
    // Chicken (keep existing)  
    if (lowerFood.includes('chicken')) {
      return {
        category: 'Chicken',
        question: 'What cut and how much?',
        options: [
          { name: '4oz chicken breast', description: 'Small portion', icon: '🍗' },
          { name: '6oz chicken breast', description: 'Medium portion', icon: '🍗' },
          { name: '8oz chicken breast', description: 'Large portion', icon: '🍗' },
          { name: '2 chicken thighs', description: 'Dark meat', icon: '🍖' },
          { name: '6 chicken wings', description: 'Appetizer portion', icon: '🔥' },
          { name: '1 piece fried chicken', description: 'Breast/thigh/leg', icon: '🍗' }
        ]
      }
    }
    
    // Fruits  
    if (lowerFood.includes('apple') || lowerFood.includes('banana') || lowerFood.includes('orange')) {
      const fruitName = lowerFood.includes('apple') ? 'apple' : lowerFood.includes('banana') ? 'banana' : 'orange'
      const emoji = fruitName === 'apple' ? '🍎' : fruitName === 'banana' ? '🍌' : '🍊'
      
      return {
        category: 'Fruit',
        question: `How many ${fruitName}s?`,
        options: [
          { name: `1 medium ${fruitName}`, description: 'Standard size', icon: emoji },
          { name: `1 large ${fruitName}`, description: 'Big piece', icon: emoji },
          { name: `2 medium ${fruitName}s`, description: 'Two pieces', icon: emoji },
          { name: `1 small ${fruitName}`, description: 'Mini size', icon: emoji },
          { name: `1/2 cup ${fruitName} slices`, description: 'Chopped up', icon: emoji },
          { name: `1 cup ${fruitName} slices`, description: 'Large chopped', icon: emoji }
        ]
      }
    }
    
    // Generic fallback for any other food with more realistic portions
    const isLiquid = food.toLowerCase().includes('soup') || food.toLowerCase().includes('smoothie') || food.toLowerCase().includes('drink')
    const isBowlDish = food.toLowerCase().includes('bowl') || food.toLowerCase().includes('burrito') || food.toLowerCase().includes('salad')
    
    if (isLiquid) {
      return {
        category: 'Liquid Portion',
        question: `How much ${food}?`,
        options: [
          { name: `1 cup ${food}`, description: '240ml serving', icon: '🥤' },
          { name: `1.5 cups ${food}`, description: '360ml serving', icon: '🥤' },
          { name: `2 cups ${food}`, description: '480ml large', icon: '🥤' },
          { name: `8oz ${food}`, description: 'Small cup', icon: '☕' },
          { name: `12oz ${food}`, description: 'Medium cup', icon: '☕' },
          { name: `16oz ${food}`, description: 'Large cup', icon: '☕' }
        ]
      }
    }
    
    if (isBowlDish) {
      return {
        category: 'Bowl/Dish Portion',
        question: `What size ${food}?`,
        options: [
          { name: `1 small ${food}`, description: '~300g portion', icon: '🥣' },
          { name: `1 medium ${food}`, description: '~400g portion', icon: '🥣' },
          { name: `1 large ${food}`, description: '~500g portion', icon: '🥣' },
          { name: `1 restaurant ${food}`, description: 'Typical restaurant size', icon: '🍽️' },
          { name: `half ${food}`, description: 'Half portion', icon: '🥣' },
          { name: `1 serving ${food}`, description: 'Standard home serving', icon: '🍽️' }
        ]
      }
    }
    
    // Fast Food Items
    if (lowerFood.includes('big mac') || lowerFood.includes('burger') || lowerFood.includes('sandwich')) {
      return {
        category: 'Fast Food',
        question: `How many ${food}?`,
        options: [
          { name: `1 ${food}`, description: 'Single item', icon: '🍔' },
          { name: `2 ${food}s`, description: 'Double order', icon: '🍔' },
          { name: `1 large ${food}`, description: 'Large size', icon: '🍔' },
          { name: `1 small ${food}`, description: 'Small/junior size', icon: '🍔' },
          { name: `half ${food}`, description: 'Half portion', icon: '🍔' }
        ]
      }
    }
    
    // Pizza
    if (lowerFood.includes('pizza')) {
      return {
        category: 'Pizza',
        question: `How much pizza?`,
        options: [
          { name: '1 pizza slice', description: 'Single slice', icon: '🍕' },
          { name: '2 pizza slices', description: 'Two slices', icon: '🍕' },
          { name: '3 pizza slices', description: 'Three slices', icon: '🍕' },
          { name: '1 personal pizza', description: 'Small whole pizza', icon: '🍕' },
          { name: 'half pizza', description: 'Half of medium pizza', icon: '🍕' }
        ]
      }
    }
    
    // Snacks & Desserts
    if (lowerFood.includes('cookie') || lowerFood.includes('donut') || lowerFood.includes('muffin')) {
      return {
        category: 'Snacks',
        question: `How many ${food}?`,
        options: [
          { name: `1 ${food}`, description: 'Single item', icon: '🍪' },
          { name: `2 ${food}s`, description: 'Two items', icon: '🍪' },
          { name: `3 ${food}s`, description: 'Three items', icon: '🍪' },
          { name: `1 large ${food}`, description: 'Large size', icon: '🍪' },
          { name: `1 small ${food}`, description: 'Mini/small size', icon: '🍪' }
        ]
      }
    }
    
    return {
      category: 'Portion Size',
      question: `How much ${food}?`,
      options: [
        { name: `1 ${food}`, description: 'Single portion', icon: '🍽️' },
        { name: `2 ${food}s`, description: 'Double portion', icon: '🍽️' },
        { name: `1 large ${food}`, description: 'Large portion', icon: '🍽️' },
        { name: `1 small ${food}`, description: 'Small portion', icon: '🍽️' },
        { name: `1 serving ${food}`, description: 'Standard serving', icon: '🍽️' }
      ]
    }
  }
  
  const { category, question, options } = categorizeFoodAndGetOptions(foodName)

  const handleFoodSelect = (foodName: string) => {
    onFoodSelect(foodName)
    onClose()
    toast.success(`Selected: ${foodName}`)
  }

  const handleCustomSubmit = () => {
    if (!customFood.trim()) {
      toast.error('Please enter a food name')
      return
    }
    handleFoodSelect(customFood.trim())
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-lg bg-white rounded-xl shadow-2xl max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-primary-500 to-primary-600 text-white">
              <div className="flex items-center space-x-3">
                <Mic className="h-6 w-6" />
                <div>
                  <h2 className="text-lg font-semibold">Voice Recognition</h2>
                  <p className="text-sm text-primary-100">Clarify what you said</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* What you said */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Mic className="h-4 w-4 text-primary-600" />
                  <span className="text-sm font-medium text-gray-700">You said:</span>
                </div>
                <p className="text-lg font-semibold text-gray-900">"{transcript}"</p>
              </div>

              {/* Question */}
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {question}
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Choose the closest match for "{foodName}":
              </p>

              {/* Options */}
              <div className="space-y-3 mb-6">
                {options.map((option, idx) => (
                  <motion.button
                    key={option.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => handleFoodSelect(option.name)}
                    className="w-full flex items-center space-x-4 p-4 text-left bg-gray-50 hover:bg-primary-50 hover:border-primary-200 border border-gray-200 rounded-lg transition-all group"
                  >
                    <span className="text-2xl">{option.icon}</span>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 group-hover:text-primary-700">
                        {option.name}
                      </div>
                      <div className="text-sm text-gray-500 group-hover:text-primary-600">
                        {option.description}
                      </div>
                    </div>
                    <Plus className="h-5 w-5 text-gray-400 group-hover:text-primary-600" />
                  </motion.button>
                ))}
              </div>

              {/* Other option */}
              <div className="border-t pt-4">
                {!showCustomInput ? (
                  <button
                    onClick={() => setShowCustomInput(true)}
                    className="w-full flex items-center justify-center space-x-2 p-3 text-primary-600 hover:text-primary-700 hover:bg-primary-50 border border-primary-200 rounded-lg transition-colors"
                  >
                    <Plus className="h-5 w-5" />
                    <span className="font-medium">Other / Enter manually</span>
                  </button>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Enter food name (e.g., 'spinach omelette', 'western omelette')"
                      value={customFood}
                      onChange={(e) => setCustomFood(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      autoFocus
                      onKeyPress={(e) => e.key === 'Enter' && handleCustomSubmit()}
                    />
                    <div className="flex space-x-3">
                      <button
                        onClick={handleCustomSubmit}
                        className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors font-medium"
                      >
                        Add This Food
                      </button>
                      <button
                        onClick={() => setShowCustomInput(false)}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}