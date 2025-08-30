// Comprehensive test of all nutrition and voice logging functionality
const USDA_KEY = 'x08AM2QRaYdhGvnCjjLXTopOzsodHdGTq1BBpiDN';

// Enhanced smart food mapping from api.ts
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
  
  // Complex dishes
  'mexican bowl': 'burrito bowl with rice beans chicken',
  'burrito bowl': 'burrito bowl with rice beans chicken',
  'bowl': 'rice bowl with vegetables',
  'sushi': 'sushi with fish',
  'pizza': 'pizza cheese regular crust',
  'sandwich': 'sandwich turkey and cheese',
  'salad': 'mixed green salad with vegetables',
  'pasta': 'pasta cooked enriched',
  'rice': 'rice white cooked',
  'yogurt': 'yogurt plain low fat',
};

// Voice clarification simulation - test different food categories
function simulateVoiceClarification(foodName) {
  console.log(`\n🎤 Voice Input: "${foodName}"`);
  
  // This simulates the categorization logic from voice-clarification-modal.tsx
  const lower = foodName.toLowerCase();
  
  if (lower.includes('sushi')) {
    return {
      category: 'Japanese',
      options: [
        '6 pieces sushi',
        '12 pieces sushi', 
        '18 pieces sushi',
        '1 sushi roll'
      ]
    };
  }
  
  if (lower.includes('pizza')) {
    return {
      category: 'Pizza',
      options: [
        '1 slice pizza',
        '2 slices pizza',
        '1 personal pizza',
        '1 medium pizza'
      ]
    };
  }
  
  if (lower.includes('chicken')) {
    return {
      category: 'Chicken',
      options: [
        '4oz chicken breast',
        '6oz chicken breast',
        '8oz chicken breast',
        '2 chicken thighs'
      ]
    };
  }
  
  if (lower.includes('egg') && !lower.includes('eggplant')) {
    return {
      category: 'Eggs',
      options: [
        '1 scrambled egg',
        '2 scrambled eggs',
        '3 scrambled eggs',
        '1 cheese omelette'
      ]
    };
  }
  
  // Generic fallback with improved portions
  if (lower.includes('bowl') || lower.includes('burrito') || lower.includes('salad')) {
    return {
      category: 'Bowl/Dish',
      options: [
        `1 small ${foodName}`,
        `1 medium ${foodName}`,
        `1 large ${foodName}`,
        `1 restaurant ${foodName}`
      ]
    };
  }
  
  return {
    category: 'Generic',
    options: [
      `1 small ${foodName}`,
      `1 medium ${foodName}`,
      `1 large ${foodName}`,
      `200g ${foodName}`
    ]
  };
}

// Portion parsing logic from dashboard
function parsePortionFromClarification(clarifiedName) {
  const lower = clarifiedName.toLowerCase();
  
  // Handle numeric + unit patterns
  const quantityMatches = [
    lower.match(/^(\d+(?:\.\d+)?)\s*(pieces?|slices?|cups?|oz|g|kg|lbs?)\s+(.+)$/),
    lower.match(/^(\d+(?:\.\d+)?)\s+(.+)$/),
    lower.match(/^(half|quarter|1\/2|1\/4)\s+(.+)$/)
  ];
  
  for (const match of quantityMatches) {
    if (match) {
      let quantity = parseFloat(match[1]);
      
      if (match[1] === 'half' || match[1] === '1/2') quantity = 0.5;
      if (match[1] === 'quarter' || match[1] === '1/4') quantity = 0.25;
      
      const foodPart = match[3] || match[2];
      return { quantity, baseFoodName: foodPart };
    }
  }
  
  // Handle size modifiers
  const sizeMatch = lower.match(/^(\d+)\s+(small|medium|large|personal)\s+(.+)$/);
  if (sizeMatch) {
    const quantity = parseInt(sizeMatch[1]);
    const size = sizeMatch[2];
    const foodName = sizeMatch[3];
    
    const sizeMultipliers = {
      'small': 0.7,
      'medium': 1.0, 
      'large': 1.4,
      'personal': 0.8
    };
    
    const sizeMultiplier = sizeMultipliers[size] || 1;
    return { quantity: quantity * sizeMultiplier, baseFoodName: foodName };
  }
  
  // Handle weight-based portions
  const weightMatch = lower.match(/^(\d+(?:\.\d+)?)(oz|g|kg|lbs?)\s+(.+)$/);
  if (weightMatch) {
    const amount = parseFloat(weightMatch[1]);
    const unit = weightMatch[2];
    const foodName = weightMatch[3];
    
    let gramsAmount = amount;
    if (unit === 'oz') gramsAmount = amount * 28.35;
    if (unit === 'kg') gramsAmount = amount * 1000;
    if (unit === 'lbs' || unit === 'lb') gramsAmount = amount * 453.592;
    
    const per100gMultiplier = gramsAmount / 100;
    return { quantity: per100gMultiplier, baseFoodName: foodName };
  }
  
  // Default: 1 serving
  return { quantity: 1, baseFoodName: clarifiedName };
}

// API nutrition lookup
async function getFoodNutrition(foodName) {
  const searchTerm = smartFoodMappings[foodName.toLowerCase()] || foodName;
  
  try {
    const response = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(searchTerm)}&pageSize=5&api_key=${USDA_KEY}`
    );
    
    if (response.ok) {
      const data = await response.json();
      if (data.foods && data.foods.length > 0) {
        const bestFood = data.foods.find(f => 
          f.dataType === 'Foundation' || f.dataType === 'SR Legacy'
        ) || data.foods[0];
        
        const calories = bestFood.foodNutrients?.find(n => n.nutrientId === 1008)?.value || 0;
        const protein = bestFood.foodNutrients?.find(n => n.nutrientId === 1003)?.value || 0;
        const carbs = bestFood.foodNutrients?.find(n => n.nutrientId === 1005)?.value || 0;
        const fat = bestFood.foodNutrients?.find(n => n.nutrientId === 1004)?.value || 0;
        
        return {
          name: bestFood.description,
          calories: Math.round(calories),
          protein: Math.round(protein * 10) / 10,
          carbs: Math.round(carbs * 10) / 10,
          fat: Math.round(fat * 10) / 10
        };
      }
    }
  } catch (error) {
    console.log(`❌ API Error for ${foodName}:`, error.message);
  }
  
  return null;
}

// Complete flow test
async function testCompleteFlow(voiceInput) {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`🧪 TESTING: "${voiceInput}"`);
  console.log(`${'='.repeat(50)}`);
  
  // Step 1: Voice recognition (simulated)
  const clarification = simulateVoiceClarification(voiceInput);
  console.log(`📋 Clarification Category: ${clarification.category}`);
  console.log(`🔢 Portion Options:`, clarification.options);
  
  // Step 2: Test each portion option
  for (const option of clarification.options.slice(0, 2)) { // Test first 2 options
    console.log(`\n  🎯 Testing Option: "${option}"`);
    
    // Step 3: Parse portion
    const parsed = parsePortionFromClarification(option);
    console.log(`  ⚖️  Parsed: ${parsed.quantity}x "${parsed.baseFoodName}"`);
    
    // Step 4: Get nutrition data
    const nutrition = await getFoodNutrition(parsed.baseFoodName);
    if (nutrition) {
      // Step 5: Calculate final nutrition
      const finalCals = Math.round(nutrition.calories * parsed.quantity);
      const finalProtein = Math.round(nutrition.protein * parsed.quantity * 10) / 10;
      const finalCarbs = Math.round(nutrition.carbs * parsed.quantity * 10) / 10;
      const finalFat = Math.round(nutrition.fat * parsed.quantity * 10) / 10;
      
      console.log(`  🥘 Base Food: ${nutrition.name}`);
      console.log(`  📊 Base Nutrition (per 100g): ${nutrition.calories} cal, ${nutrition.protein}g protein`);
      console.log(`  ✅ Final Result: ${finalCals} cal, ${finalProtein}g protein, ${finalCarbs}g carbs, ${finalFat}g fat`);
      
      // Validation checks
      if (finalCals < 10) console.log(`  ⚠️  WARNING: Very low calories (${finalCals})`);
      if (finalCals > 2000) console.log(`  ⚠️  WARNING: Very high calories (${finalCals})`);
      if (finalProtein > 100) console.log(`  ⚠️  WARNING: Very high protein (${finalProtein}g)`);
    } else {
      console.log(`  ❌ No nutrition data found`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 500)); // Rate limit
  }
}

async function runAllTests() {
  console.log('🚀 COMPREHENSIVE VOICE LOGGING TEST\n');
  
  const testFoods = [
    'omelette',
    'large omelette', 
    'mexican bowl',
    'sushi',
    'chicken breast',
    'pizza',
    'scrambled eggs',
    'pasta',
    'salad',
    'sandwich'
  ];
  
  for (const food of testFoods) {
    await testCompleteFlow(food);
  }
  
  console.log(`\n${'='.repeat(50)}`);
  console.log('🏁 TEST COMPLETE');
  console.log(`${'='.repeat(50)}`);
}

runAllTests().catch(console.error);