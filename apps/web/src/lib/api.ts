const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const FOOD_SERVICE_URL = 'http://localhost:5001'
const ML_SERVICE_URL = 'http://localhost:5000'
const WORKOUT_SERVICE_URL = 'http://localhost:5002'

class ApiClient {
  private token: string | null = null

  setToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('gainz_token', token)
    }
  }

  getToken(): string | null {
    if (typeof window !== 'undefined' && !this.token) {
      this.token = localStorage.getItem('gainz_token')
    }
    return this.token
  }

  clearToken() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('gainz_token')
    }
  }

  private async request(url: string, options: RequestInit = {}) {
    const token = this.getToken()
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    })

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`)
    }

    return response.json()
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const data = await this.request(`${API_BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    this.setToken(data.access_token)
    return data
  }

  async register(email: string, name: string, password: string) {
    const data = await this.request(`${API_BASE_URL}/api/v1/auth/register`, {
      method: 'POST',
      body: JSON.stringify({ email, name, password }),
    })
    this.setToken(data.access_token)
    return data
  }

  async logout() {
    await this.request(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
    })
    this.clearToken()
  }

  // Food endpoints
  async searchFoods(query: string, limit = 20) {
    const allFoods: any[] = []
    
    // Search all APIs simultaneously for better coverage
    const searchPromises = [
      this.searchNutritionix(query),
      this.searchUSDA(query),
      this.searchSpoonacular(query)
    ]
    
    try {
      const results = await Promise.allSettled(searchPromises)
      
      // Combine results from all APIs
      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allFoods.push(...result.value)
        }
      })
      
      // Sort by priority: Nutritionix branded foods first (best portion data), then USDA, then others
      const sortedFoods = allFoods.sort((a, b) => {
        // Priority scoring
        const getPriority = (food: any) => {
          if (food.source === 'nutritionix' && food.naturalPortionWeight) return 10 // Nutritionix with portion weight
          if (food.source === 'nutritionix') return 9 // Nutritionix branded
          if (food.source === 'usda' && food.naturalPortionWeight) return 8 // USDA with portion weight  
          if (food.source === 'usda') return 7 // USDA
          if (food.source === 'nutritionix_common') return 6 // Nutritionix common
          return 5 // Others
        }
        
        return getPriority(b) - getPriority(a)
      })
      
      // Filter out foods with missing/incomplete nutrition data and remove duplicates
      const uniqueFoods = []
      const seen = new Set()
      
      for (const food of sortedFoods) {
        // Skip foods with incomplete nutrition data
        if (!food.calories || food.calories <= 0) {
          continue
        }
        
        // Ensure we have meaningful macro data - at least one macro should be > 0
        // Some foods might legitimately have 0 for one macro, but not all three
        const hasMeaningfulMacros = (food.protein > 0) || (food.carbs > 0) || (food.fat > 0)
        if (!hasMeaningfulMacros && food.calories > 10) {
          // If calories > 10 but no macros, it's likely incomplete data
          console.log(`Filtering out food with calories but no macros: ${food.description}`)
          continue
        }
        
        const key = food.description.toLowerCase().replace(/[^a-z0-9]/g, '')
        if (!seen.has(key) && uniqueFoods.length < limit) {
          seen.add(key)
          uniqueFoods.push(food)
        }
      }
      
      return uniqueFoods
      
    } catch (error) {
      console.error('All food search APIs failed:', error)
      return []
    }
  }

  private async searchNutritionix(query: string) {
    try {
      const nutritionixKey = process.env.NEXT_PUBLIC_NUTRITIONIX_API_KEY
      const nutritionixAppId = process.env.NEXT_PUBLIC_NUTRITIONIX_APP_ID
      if (!nutritionixKey || !nutritionixAppId) return []

      const response = await fetch('https://trackapi.nutritionix.com/v2/search/instant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': nutritionixAppId,
          'x-app-key': nutritionixKey
        },
        body: JSON.stringify({
          query: query,
          detailed: true
        })
      })
      
      if (!response.ok) return []
      const data = await response.json()
      const foods: any[] = []
      
      // Add branded foods (best portion data)
      if (data.branded && data.branded.length > 0) {
        data.branded.slice(0, 10).forEach((item: any) => {
          const calories = Math.round(item.nf_calories || 0)
          const protein = Math.round((item.nf_protein || 0) * 10) / 10
          const carbs = Math.round((item.nf_total_carbohydrate || 0) * 10) / 10
          const fat = Math.round((item.nf_total_fat || 0) * 10) / 10
          
          // Only add if we have meaningful nutrition data
          if (calories > 0 && (protein > 0 || carbs > 0 || fat > 0)) {
            foods.push({
              fdcId: item.nix_item_id,
              description: `${item.brand_name} ${item.food_name}`,
              brandOwner: item.brand_name,
              calories,
              protein,
              carbs,
              fat,
              servingSize: item.serving_qty || 1,
              servingUnit: item.serving_unit || 'serving',
              naturalPortionWeight: item.serving_weight_grams || null,
              imageUrl: item.photo?.thumb || null,
              source: 'nutritionix'
            })
          }
        })
      }
      
      // Add common foods with proper nutrition data
      if (data.common && data.common.length > 0) {
        const commonFoodsWithNutrition = []
        
        for (const item of data.common.slice(0, 5)) {
          try {
            // Get detailed nutrition for each common food immediately
            const detailedResponse = await fetch('https://trackapi.nutritionix.com/v2/natural/nutrients', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-app-id': nutritionixAppId,
                'x-app-key': nutritionixKey
              },
              body: JSON.stringify({
                query: `1 ${item.food_name}`
              })
            })
            
            if (detailedResponse.ok) {
              const detailedData = await detailedResponse.json()
              if (detailedData.foods && detailedData.foods.length > 0) {
                const detailed = detailedData.foods[0]
                const calories = Math.round(detailed.nf_calories || 0)
                const protein = Math.round((detailed.nf_protein || 0) * 10) / 10
                const carbs = Math.round((detailed.nf_total_carbohydrate || 0) * 10) / 10
                const fat = Math.round((detailed.nf_total_fat || 0) * 10) / 10
                
                // Only add if we have meaningful nutrition data
                if (calories > 0 && (protein > 0 || carbs > 0 || fat > 0)) {
                  commonFoodsWithNutrition.push({
                    fdcId: item.food_name.replace(/\s+/g, '_'),
                    description: item.food_name,
                    brandOwner: 'Common',
                    calories,
                    protein,
                    carbs,
                    fat,
                    servingSize: detailed.serving_qty || item.serving_qty || 1,
                    servingUnit: detailed.serving_unit || item.serving_unit || 'serving',
                    naturalPortionWeight: detailed.serving_weight_grams || null,
                    imageUrl: detailed.photo?.thumb || item.photo?.thumb || null,
                    source: 'nutritionix_common'
                  })
                }
              }
            } else {
              // Fallback to basic data if detailed fetch fails
              commonFoodsWithNutrition.push({
                fdcId: item.food_name.replace(/\s+/g, '_'),
                description: item.food_name,
                brandOwner: 'Common',
                calories: Math.round(item.nf_calories || 0),
                protein: 0,
                carbs: 0,
                fat: 0,
                servingSize: item.serving_qty || 1,
                servingUnit: item.serving_unit || 'serving',
                naturalPortionWeight: null,
                imageUrl: item.photo?.thumb || null,
                source: 'nutritionix_common'
              })
            }
          } catch (error) {
            console.log(`Failed to get detailed nutrition for ${item.food_name}`)
            // Add basic data as fallback
            commonFoodsWithNutrition.push({
              fdcId: item.food_name.replace(/\s+/g, '_'),
              description: item.food_name,
              brandOwner: 'Common',
              calories: Math.round(item.nf_calories || 0),
              protein: 0,
              carbs: 0,
              fat: 0,
              servingSize: item.serving_qty || 1,
              servingUnit: item.serving_unit || 'serving',
              naturalPortionWeight: null,
              imageUrl: item.photo?.thumb || null,
              source: 'nutritionix_common'
            })
          }
        }
        
        foods.push(...commonFoodsWithNutrition)
      }
      
      return foods
    } catch (error) {
      console.log('Nutritionix search failed:', error)
      return []
    }
  }

  private async searchUSDA(query: string) {
    try {
      const usdaKey = process.env.NEXT_PUBLIC_USDA_API_KEY
      if (!usdaKey) return []
      
      const response = await fetch(
        `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&pageSize=10&api_key=${usdaKey}`
      )
        
      if (response.ok) {
        const data = await response.json()
        
        // Transform USDA data to our format, filtering out incomplete entries
        const foods = data.foods?.filter((item: any) => {
          // Only include foods with meaningful nutrition data
          const calories = item.foodNutrients?.find((n: any) => n.nutrientId === 1008)?.value || 0
          const protein = item.foodNutrients?.find((n: any) => n.nutrientId === 1003)?.value || 0
          const carbs = item.foodNutrients?.find((n: any) => n.nutrientId === 1005)?.value || 0
          const fat = item.foodNutrients?.find((n: any) => n.nutrientId === 1004)?.value || 0
          
          // Must have calories and at least one macro
          return calories > 0 && (protein > 0 || carbs > 0 || fat > 0)
        }).map((item: any) => {
          const calories = item.foodNutrients?.find((n: any) => n.nutrientId === 1008)?.value || 0
          const protein = item.foodNutrients?.find((n: any) => n.nutrientId === 1003)?.value || 0
          const carbs = item.foodNutrients?.find((n: any) => n.nutrientId === 1005)?.value || 0
          const fat = item.foodNutrients?.find((n: any) => n.nutrientId === 1004)?.value || 0
          
          // Extract actual serving size from food portions or household serving size
          let servingSize = 100 // Default to 100g
          let servingUnit = 'g'
          let naturalPortionWeight = null
          
          // Check for food portions (like "1 large", "1 medium", etc.)
          if (item.foodPortions && item.foodPortions.length > 0) {
            // For branded foods, find the most natural portion (usually the first one with weight)
            // For Big Mac, this would be "1 item 7.6 oz" = 219g
            const standardPortion = item.foodPortions.find((portion: any) => {
              const modifier = portion.modifier?.toLowerCase() || ''
              const measureUnit = portion.measureUnitName?.toLowerCase() || ''
              
              // Prioritize natural unit portions (item, piece, serving, etc.)
              if (measureUnit === 'item' || measureUnit === 'piece' || measureUnit === 'serving' || 
                  measureUnit === 'sandwich' || measureUnit === 'burger') {
                return true
              }
              
              // Then look for size modifiers
              if (modifier.includes('medium') || modifier.includes('large') || modifier.includes('small')) {
                return true
              }
              
              // Finally, any portion with a gram weight
              return portion.gramWeight > 0
            }) || item.foodPortions[0]
            
            if (standardPortion && standardPortion.gramWeight) {
              naturalPortionWeight = standardPortion.gramWeight
              servingSize = standardPortion.amount || 1
              servingUnit = standardPortion.measureUnitName || 'portion'
            }
          }
          
          // For branded foods, try to get household serving size
          if (item.householdServingFullText) {
            // Examples: "1 cup (240 g)", "1 large (150g)", "1 slice (28g)"
            const match = item.householdServingFullText.match(/(\d+(?:\.\d+)?)\s*(\w+)/)
            if (match) {
              servingSize = parseFloat(match[1])
              servingUnit = match[2]
              
              // Extract weight from parentheses if available
              const weightMatch = item.householdServingFullText.match(/\((\d+(?:\.\d+)?)\s*g\)/)
              if (weightMatch) {
                naturalPortionWeight = parseFloat(weightMatch[1])
              }
            }
          }
          
          return {
            fdcId: item.fdcId,
            description: item.description,
            brandOwner: item.brandOwner || 'USDA',
            calories: Math.round(calories),
            protein: Math.round(protein * 10) / 10,
            carbs: Math.round(carbs * 10) / 10,
            fat: Math.round(fat * 10) / 10,
            servingSize,
            servingUnit,
            naturalPortionWeight, // Weight in grams for one natural portion
            imageUrl: null,
            source: 'usda'
          }
        }) || []
        
        return foods.slice(0, 10)
      }
      
      return []
    } catch (error) {
      console.log('USDA search failed:', error)
      return []
    }
  }

  private async searchSpoonacular(query: string) {
    try {
      const spoonacularKey = process.env.NEXT_PUBLIC_SPOONACULAR_API_KEY
      if (!spoonacularKey) return []
      
      const response = await fetch(
        `https://api.spoonacular.com/food/ingredients/search?query=${encodeURIComponent(query)}&number=10&addChildren=true&apiKey=${spoonacularKey}`
      )
      
      if (!response.ok) return []
      const data = await response.json()
      
      // Get detailed nutrition for each ingredient
      const foodsWithNutrition = []
      
      for (const item of data.results.slice(0, 5)) {
        try {
          // Get detailed nutrition info
          const nutritionResponse = await fetch(
            `https://api.spoonacular.com/food/ingredients/${item.id}/information?amount=100&unit=grams&apiKey=${spoonacularKey}`
          )
          
          if (nutritionResponse.ok) {
            const nutritionData = await nutritionResponse.json()
            const nutrients = nutritionData.nutrition?.nutrients || []
            
            const calories = nutrients.find((n: any) => n.name === 'Calories')?.amount || 0
            const protein = nutrients.find((n: any) => n.name === 'Protein')?.amount || 0
            const carbs = nutrients.find((n: any) => n.name === 'Carbohydrates')?.amount || 0
            const fat = nutrients.find((n: any) => n.name === 'Fat')?.amount || 0
            
            // Only add if we have meaningful nutrition data
            if (calories > 0) {
              foodsWithNutrition.push({
                fdcId: item.id,
                description: item.name,
                brandOwner: 'Spoonacular',
                calories: Math.round(calories),
                protein: Math.round(protein * 10) / 10,
                carbs: Math.round(carbs * 10) / 10,
                fat: Math.round(fat * 10) / 10,
                servingSize: 100,
                servingUnit: 'g',
                naturalPortionWeight: null,
                imageUrl: item.image ? `https://spoonacular.com/cdn/ingredients_100x100/${item.image}` : null,
                source: 'spoonacular'
              })
            }
          }
        } catch (error) {
          console.log(`Failed to get Spoonacular nutrition for ${item.name}`)
        }
      }
      
      return foodsWithNutrition
    } catch (error) {
      console.log('Spoonacular search failed:', error)
      return []
    }
  }

  // Get detailed nutrition info for a food item (useful for Nutritionix common foods)
  async getFoodDetails(food: any) {
    if (food.source === 'nutritionix_common') {
      try {
        const nutritionixKey = process.env.NEXT_PUBLIC_NUTRITIONIX_API_KEY
        const nutritionixAppId = process.env.NEXT_PUBLIC_NUTRITIONIX_APP_ID
        if (nutritionixKey && nutritionixAppId) {
          const response = await fetch('https://trackapi.nutritionix.com/v2/natural/nutrients', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-app-id': nutritionixAppId,
              'x-app-key': nutritionixKey
            },
            body: JSON.stringify({
              query: food.description
            })
          })
          
          if (response.ok) {
            const data = await response.json()
            if (data.foods && data.foods.length > 0) {
              const item = data.foods[0]
              return {
                ...food,
                calories: Math.round(item.nf_calories || 0),
                protein: Math.round((item.nf_protein || 0) * 10) / 10,
                carbs: Math.round((item.nf_total_carbohydrate || 0) * 10) / 10,
                fat: Math.round((item.nf_total_fat || 0) * 10) / 10,
                servingSize: item.serving_qty || 1,
                servingUnit: item.serving_unit || 'serving',
                naturalPortionWeight: item.serving_weight_grams || null,
                imageUrl: item.photo?.thumb || food.imageUrl
              }
            }
          }
        }
      } catch (error) {
        console.log('Error getting detailed nutrition:', error)
      }
    }
    
    return food // Return original if not Nutritionix common or error
  }

  async getFoodNutrition(foodName: string) {
    // Use the new multi-API search for better results
    try {
      const searchResults = await this.searchFoods(foodName, 5)
      
      // Return the first result with the best portion data (our priority system already sorted them)
      if (searchResults && searchResults.length > 0) {
        const bestMatch = searchResults[0]
        
        // If it's a Nutritionix common food, get detailed data
        if (bestMatch.source === 'nutritionix_common' && (bestMatch.calories === 0 || !bestMatch.protein)) {
          return await this.getFoodDetails(bestMatch)
        }
        
        return bestMatch
      }
      
      // Fallback to old system if search fails
      return await this.getFoodNutritionFallback(foodName)
    } catch (error) {
      console.log('Multi-API search failed, using fallback:', error)
      return await this.getFoodNutritionFallback(foodName)
    }
  }

  private async getFoodNutritionFallback(foodName: string) {
    // Enhanced smart food mapping with better search terms and complex dishes
    const smartFoodMappings = {
      // Egg dishes
      'omelette': 'egg omelet with cheese',
      'omelet': 'egg omelet with cheese', 
      'large omelette': 'egg omelet with cheese',
      'scrambled eggs': 'egg scrambled',
      'boiled eggs': 'egg boiled',
      'fried eggs': 'egg fried',
      
      // Protein
      'chicken breast': 'chicken breast grilled skinless',
      'chicken': 'chicken breast grilled skinless',
      'grilled chicken': 'chicken breast grilled skinless',
      'salmon': 'salmon baked',
      'tuna': 'tuna canned in water',
      
      // Grains and starches
      'rice': 'rice white cooked',
      'brown rice': 'rice brown cooked',
      'pasta': 'pasta cooked enriched',
      'spaghetti': 'spaghetti cooked enriched',
      
      // Vegetables
      'broccoli': 'broccoli raw',
      'spinach': 'spinach raw',
      
      // Fruits
      'banana': 'banana raw',
      'apple': 'apple raw with skin',
      
      // Dairy
      'yogurt': 'yogurt plain low fat',
      'milk': 'milk reduced fat 2%',
      
      // Complex dishes and bowls
      'mexican bowl': 'burrito bowl with rice beans chicken',
      'burrito bowl': 'burrito bowl with rice beans chicken',
      'bowl': 'rice bowl with vegetables',
      'sushi': 'sushi with fish',
      'pizza': 'pizza cheese regular crust',
      'sandwich': 'sandwich turkey and cheese',
      'salad': 'mixed green salad with vegetables',
      
      // Common meal patterns
      'pasta dish': 'pasta with meat sauce',
      'rice dish': 'rice with chicken and vegetables',
      'noodles': 'noodles cooked enriched'
    }
    
    // Use smart mapping if available
    const searchTerm = smartFoodMappings[foodName.toLowerCase() as keyof typeof smartFoodMappings] || foodName
    
    // Try USDA API first
    try {
      const usdaKey = process.env.NEXT_PUBLIC_USDA_API_KEY
      if (usdaKey) {
        const response = await fetch(
          `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(searchTerm)}&pageSize=5&api_key=${usdaKey}`
        )
        
        if (response.ok) {
          const data = await response.json()
          if (data.foods && data.foods.length > 0) {
            // Find the best match - prefer "Foundation" or "SR Legacy" data types for accuracy
            const bestFood = data.foods.find((f: any) => 
              f.dataType === 'Foundation' || f.dataType === 'SR Legacy'
            ) || data.foods[0]
            
            const calories = bestFood.foodNutrients?.find((n: any) => n.nutrientId === 1008)?.value || 0
            const protein = bestFood.foodNutrients?.find((n: any) => n.nutrientId === 1003)?.value || 0
            const carbs = bestFood.foodNutrients?.find((n: any) => n.nutrientId === 1005)?.value || 0
            const fat = bestFood.foodNutrients?.find((n: any) => n.nutrientId === 1004)?.value || 0
            
            return {
              name: bestFood.description,
              calories: Math.round(calories),
              protein: Math.round(protein * 10) / 10,
              carbs: Math.round(carbs * 10) / 10,
              fat: Math.round(fat * 10) / 10,
              servingSize: 100,
              servingUnit: 'g'
            }
          }
        }
      }
    } catch (error) {
      console.log('USDA nutrition lookup failed, trying Spoonacular')
    }

    // Fallback to Spoonacular
    const spoonacularKey = process.env.NEXT_PUBLIC_SPOONACULAR_API_KEY
    if (!spoonacularKey) {
      throw new Error('No nutrition API available')
    }
    
    const response = await fetch(
      `https://api.spoonacular.com/food/ingredients/search?query=${encodeURIComponent(foodName)}&number=1&apiKey=${spoonacularKey}`
    )
    
    if (!response.ok) {
      throw new Error('Nutrition lookup failed')
    }
    
    const data = await response.json()
    if (data.results.length === 0) {
      throw new Error('Food not found')
    }
    
    const ingredient = data.results[0]
    
    // Get detailed nutrition info
    const nutritionResponse = await fetch(
      `https://api.spoonacular.com/food/ingredients/${ingredient.id}/information?amount=100&unit=grams&apiKey=${spoonacularKey}`
    )
    
    if (!nutritionResponse.ok) {
      throw new Error('Detailed nutrition lookup failed')
    }
    
    const nutritionData = await nutritionResponse.json()
    
    return {
      name: ingredient.name,
      calories: Math.round(nutritionData.nutrition.nutrients.find((n: any) => n.name === 'Calories')?.amount || 100),
      protein: Math.round(nutritionData.nutrition.nutrients.find((n: any) => n.name === 'Protein')?.amount || 5),
      carbs: Math.round(nutritionData.nutrition.nutrients.find((n: any) => n.name === 'Carbohydrates')?.amount || 15),
      fat: Math.round(nutritionData.nutrition.nutrients.find((n: any) => n.name === 'Fat')?.amount || 3),
      servingSize: 100,
      servingUnit: 'g'
    }
  }

  async scanBarcode(barcode: string) {
    return this.request(`${FOOD_SERVICE_URL}/api/barcode`, {
      method: 'POST',
      body: JSON.stringify({ barcode }),
    })
  }

  // ML endpoints
  async recognizeFood(imageBase64: string) {
    return this.request(`${ML_SERVICE_URL}/api/recognize`, {
      method: 'POST',
      body: JSON.stringify({ 
        image: imageBase64,
        multi_item: true,
        include_portions: true 
      }),
    })
  }

  async processVoice(transcript: string, mealType?: string) {
    return this.request(`${ML_SERVICE_URL}/api/voice`, {
      method: 'POST',
      body: JSON.stringify({ transcript, meal_type: mealType }),
    })
  }

  // Workout endpoints with API Ninjas fallback
  async generateWorkout(data: {
    goal: string
    level: string
    days_per_week: number
    equipment: string[]
    focus_areas?: string[]
  }) {
    try {
      return await this.request(`${WORKOUT_SERVICE_URL}/api/generate`, {
        method: 'POST',
        body: JSON.stringify(data),
      })
    } catch (error) {
      console.log('Local workout service failed, generating fallback workout')
      // Generate a simple workout using API Ninjas exercises
      const muscles = data.focus_areas || ['chest', 'legs', 'back', 'shoulders']
      return await this.generateWorkoutFromApiNinjas(muscles, data.level)
    }
  }

  async getExercises(muscle_group?: string) {
    try {
      const url = muscle_group 
        ? `${WORKOUT_SERVICE_URL}/api/exercises?muscle_group=${muscle_group}`
        : `${WORKOUT_SERVICE_URL}/api/exercises`
      return await this.request(url)
    } catch (error) {
      console.log('Local workout service failed, using API Ninjas exercises')
      return await this.getExercisesFromApiNinjas(muscle_group)
    }
  }

  // API Ninjas fallback methods
  private async getExercisesFromApiNinjas(muscle?: string) {
    const apiKey = process.env.NEXT_PUBLIC_API_NINJAS_KEY
    if (!apiKey) {
      throw new Error('API Ninjas key not configured')
    }

    const url = muscle 
      ? `https://api.api-ninjas.com/v1/exercises?muscle=${encodeURIComponent(muscle)}`
      : `https://api.api-ninjas.com/v1/exercises`
      
    const response = await fetch(url, {
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`API Ninjas error: ${response.status}`)
    }

    const exercises = await response.json()
    return exercises.map((ex: any) => ({
      id: ex.name.replace(/\s+/g, '_').toLowerCase(),
      name: ex.name,
      muscle_group: ex.muscle,
      equipment: ex.equipment || 'bodyweight',
      difficulty: ex.difficulty,
      instructions: ex.instructions,
      type: ex.type
    }))
  }

  private async generateWorkoutFromApiNinjas(muscles: string[], difficulty = 'intermediate') {
    const exercises = []
    
    for (const muscle of muscles.slice(0, 4)) { // Limit to 4 muscle groups
      try {
        const muscleExercises = await this.getExercisesFromApiNinjas(muscle)
        const filtered = muscleExercises.filter((ex: any) => 
          ex.difficulty === difficulty || ex.difficulty === 'beginner'
        )
        
        if (filtered.length > 0) {
          // Pick 1-2 random exercises per muscle group
          const shuffled = filtered.sort(() => 0.5 - Math.random())
          exercises.push(...shuffled.slice(0, 2))
        }
      } catch (error) {
        console.error(`Failed to get exercises for ${muscle}:`, error)
      }
    }

    return {
      workout_plan: {
        name: `${difficulty} Full Body Workout`,
        description: 'Generated workout using API Ninjas',
        exercises: exercises.map((ex: any) => ({
          ...ex,
          sets: difficulty === 'beginner' ? 2 : difficulty === 'intermediate' ? 3 : 4,
          reps: '8-12',
          rest: '60-90 seconds'
        }))
      }
    }
  }

  // Health checks
  async checkServiceHealth(url: string) {
    try {
      const response = await fetch(`${url}/health`)
      const data = await response.json()
      return { status: 'success', data }
    } catch (error) {
      return { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  async checkAllServices() {
    const services = [
      { name: 'Main API', url: API_BASE_URL },
      { name: 'Food Service', url: FOOD_SERVICE_URL },
      { name: 'ML Service', url: ML_SERVICE_URL },
      { name: 'Workout Service', url: WORKOUT_SERVICE_URL },
    ]

    const results = await Promise.allSettled(
      services.map(async (service) => {
        const result = await this.checkServiceHealth(service.url)
        return {
          ...service,
          ...result
        }
      })
    )

    // Also check external APIs
    const usdaResult = await this.checkUSDAAPI()
    const spoonacularResult = await this.checkSpoonacularAPI()
    
    const serviceResults = results.map(result => 
      result.status === 'fulfilled' ? result.value : {
        name: 'Unknown',
        url: '',
        status: 'error',
        error: 'Request failed'
      }
    )

    return [...serviceResults, usdaResult, spoonacularResult]
  }

  async checkSpoonacularAPI() {
    const spoonacularKey = process.env.NEXT_PUBLIC_SPOONACULAR_API_KEY
    if (!spoonacularKey || spoonacularKey === 'your_spoonacular_api_key_here' || spoonacularKey === 'your_actual_spoonacular_key_here') {
      return {
        name: 'Spoonacular API (Backup)',
        url: 'api.spoonacular.com',
        status: 'error',
        error: 'API key not configured'
      }
    }

    try {
      const response = await fetch(
        `https://api.spoonacular.com/food/ingredients/search?query=apple&number=1&apiKey=${spoonacularKey}`
      )
      
      if (response.ok) {
        return {
          name: 'Spoonacular API (Backup)',
          url: 'api.spoonacular.com',
          status: 'success',
          data: { message: 'API key valid' }
        }
      } else {
        return {
          name: 'Spoonacular API (Backup)',
          url: 'api.spoonacular.com',
          status: 'error',
          error: `HTTP ${response.status}: ${response.statusText}`
        }
      }
    } catch (error) {
      return {
        name: 'Spoonacular API (Backup)',
        url: 'api.spoonacular.com',
        status: 'error',
        error: error instanceof Error ? error.message : 'Network error'
      }
    }
  }

  async checkUSDAAPI() {
    const usdaKey = process.env.NEXT_PUBLIC_USDA_API_KEY
    if (!usdaKey || usdaKey === 'your_usda_api_key_here') {
      return {
        name: 'USDA API (Primary)',
        url: 'api.nal.usda.gov',
        status: 'error',
        error: 'API key not configured'
      }
    }

    try {
      const response = await fetch(
        `https://api.nal.usda.gov/fdc/v1/foods/search?query=apple&pageSize=1&api_key=${usdaKey}`
      )
      
      if (response.ok) {
        const data = await response.json()
        return {
          name: 'USDA API (Primary)',
          url: 'api.nal.usda.gov',
          status: 'success',
          data: { message: `Found ${data.totalHits || 0} foods` }
        }
      } else {
        return {
          name: 'USDA API (Primary)',
          url: 'api.nal.usda.gov',
          status: 'error',
          error: `HTTP ${response.status}: ${response.statusText}`
        }
      }
    } catch (error) {
      return {
        name: 'USDA API (Primary)',
        url: 'api.nal.usda.gov',
        status: 'error',
        error: error instanceof Error ? error.message : 'Network error'
      }
    }
  }

  // AI-Powered Nutrition Analysis
  async analyzeMenu(mealDescription: string, mealType: string = 'meal') {
    try {
      const response = await this.request(`${API_BASE_URL}/api/v1/nutrition/analyze`, {
        method: 'POST',
        body: JSON.stringify({ 
          meal_description: mealDescription,
          meal_type: mealType
        }),
      })
      
      return response
    } catch (error) {
      console.error('AI nutrition analysis failed:', error)
      throw error
    }
  }

  // Enhanced voice mode that uses AI for better parsing and nutrition
  async analyzeVoiceInput(transcript: string, mealType: string = 'meal') {
    try {
      // Use AI nutrition analysis instead of the old voice endpoint
      const result = await this.analyzeMenu(transcript, mealType)
      
      // Transform the AI result to match the expected voice format
      return result.items.map((item: any) => ({
        food: {
          name: item.name,
          description: item.name,
          source: item.api_source,
          calories: item.nutrition.calories / item.quantity, // per unit
          protein: item.nutrition.protein / item.quantity,
          carbs: item.nutrition.carbs / item.quantity,
          fat: item.nutrition.fat / item.quantity,
          servingSize: item.quantity,
          servingUnit: item.unit,
          naturalPortionWeight: item.estimated_weight_g / item.quantity
        },
        quantity: item.quantity,
        totalNutrition: item.nutrition,
        confidence: item.confidence,
        aiParsed: true
      }))
    } catch (error) {
      console.error('AI voice analysis failed:', error)
      
      // Fallback to old voice system if AI fails
      try {
        return await this.voiceLog(transcript, mealType)
      } catch (fallbackError) {
        console.error('Voice fallback also failed:', fallbackError)
        throw error
      }
    }
  }
}

export const apiClient = new ApiClient()