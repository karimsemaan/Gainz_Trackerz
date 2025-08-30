// Debug script to test actual API nutrition responses
const USDA_KEY = 'x08AM2QRaYdhGvnCjjLXTopOzsodHdGTq1BBpiDN';

// Enhanced smart food mapping (matching the updated API code)
const smartFoodMappings = {
  'omelette': 'egg omelet with cheese',
  'omelet': 'egg omelet with cheese', 
  'large omelette': 'egg omelet with cheese',
  'mexican bowl': 'burrito bowl with rice beans chicken',
  'sushi': 'sushi with fish',
  'chicken breast': 'chicken breast grilled skinless',
};

async function testFoodNutrition(foodName) {
  console.log(`\n=== Testing: ${foodName} ===`);
  
  // Apply smart mapping
  const searchTerm = smartFoodMappings[foodName.toLowerCase()] || foodName;
  console.log(`Search term: "${foodName}" → "${searchTerm}"`);
  
  try {
    // Test USDA API first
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
        
        const nutrition = {
          name: bestFood.description,
          calories: Math.round(calories),
          protein: Math.round(protein * 10) / 10,
          carbs: Math.round(carbs * 10) / 10,
          fat: Math.round(fat * 10) / 10,
          dataType: bestFood.dataType,
          servingSize: '100g (USDA standard)'
        };
        
        console.log('USDA Result:', nutrition);
        
        // Test portion calculations
        testPortionCalculations(nutrition, foodName);
        return nutrition;
      }
    }
  } catch (error) {
    console.log('USDA API Error:', error.message);
  }
  
  return null;
}

function testPortionCalculations(baseNutrition, foodName) {
  console.log('\n--- Portion Tests ---');
  
  const testCases = [
    '1 large omelette',
    '6 pieces sushi', 
    '100g mexican bowl',
    '4oz chicken breast',
    '2 cups pasta'
  ];
  
  testCases.forEach(testCase => {
    if (testCase.toLowerCase().includes(foodName.split(' ')[0].toLowerCase())) {
      const result = parsePortionFromClarification(testCase);
      const finalCalories = Math.round(baseNutrition.calories * result.quantity);
      const finalProtein = Math.round(baseNutrition.protein * result.quantity * 10) / 10;
      
      console.log(`${testCase}:`);
      console.log(`  Quantity: ${result.quantity}`);
      console.log(`  Base Food: ${result.baseFoodName}`);
      console.log(`  Final Calories: ${finalCalories} (base: ${baseNutrition.calories})`);
      console.log(`  Final Protein: ${finalProtein}g (base: ${baseNutrition.protein}g)`);
      
      // Flag unrealistic results
      if (finalCalories > 10000) {
        console.log('  ⚠️  UNREALISTIC CALORIES! Likely weight conversion error');
      }
      if (finalCalories < 20 && testCase.includes('large')) {
        console.log('  ⚠️  CALORIES TOO LOW for large portion');
      }
    }
  });
}

function parsePortionFromClarification(clarifiedName) {
  const lower = clarifiedName.toLowerCase();
  
  // Extract quantity from strings like "6 pieces sushi", "2 cups pasta", "8oz chicken breast"
  const quantityMatches = [
    lower.match(/^(\d+(?:\.\d+)?)\s*(pieces?|slices?|cups?|oz|g|kg|lbs?)\s+(.+)$/),
    lower.match(/^(\d+(?:\.\d+)?)\s+(.+)$/), // "6 sushi"
    lower.match(/^(half|quarter|1\/2|1\/4)\s+(.+)$/), // "half pizza"
  ];
  
  for (const match of quantityMatches) {
    if (match) {
      const quantityStr = match[1];
      let quantity = parseFloat(quantityStr);
      
      // Handle text quantities
      if (quantityStr === 'half' || quantityStr === '1/2') quantity = 0.5;
      if (quantityStr === 'quarter' || quantityStr === '1/4') quantity = 0.25;
      
      const foodPart = match[3] || match[2]; // Get the food name part
      return { quantity, baseFoodName: foodPart };
    }
  }
  
  // Handle special cases like "1 large apple", "2 medium chicken breast"
  const sizeMatch = lower.match(/^(\d+)\s+(small|medium|large|personal)\s+(.+)$/);
  if (sizeMatch) {
    const quantity = parseInt(sizeMatch[1]);
    const size = sizeMatch[2];
    const foodName = sizeMatch[3];
    
    // Size multipliers
    const sizeMultipliers = {
      'small': 0.7,
      'medium': 1.0,
      'large': 1.4,
      'personal': 0.8
    };
    
    const sizeMultiplier = sizeMultipliers[size] || 1;
    return { quantity: quantity * sizeMultiplier, baseFoodName: foodName };
  }
  
  // Handle weight-based portions like "4oz chicken breast", "100g pasta"
  const weightMatch = lower.match(/^(\d+(?:\.\d+)?)(oz|g|kg|lbs?)\s+(.+)$/);
  if (weightMatch) {
    const amount = parseFloat(weightMatch[1]);
    const unit = weightMatch[2];
    const foodName = weightMatch[3];
    
    // Convert to grams for standardization (USDA uses per 100g)
    let gramsAmount = amount;
    if (unit === 'oz') gramsAmount = amount * 28.35;
    if (unit === 'kg') gramsAmount = amount * 1000;
    if (unit === 'lbs' || unit === 'lb') gramsAmount = amount * 453.592;
    
    const per100gMultiplier = gramsAmount / 100;
    console.log(`Weight conversion: ${amount}${unit} = ${gramsAmount}g = ${per100gMultiplier}x multiplier`);
    return { quantity: per100gMultiplier, baseFoodName: foodName };
  }
  
  // Default: assume 1 serving
  return { quantity: 1, baseFoodName: clarifiedName };
}

// Test the problematic foods
async function main() {
  console.log('🔍 Debugging Nutrition Issues...\n');
  
  const problemFoods = [
    'large omelette',
    'mexican bowl', 
    'sushi',
    'chicken breast'
  ];
  
  for (const food of problemFoods) {
    await testFoodNutrition(food);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limit
  }
  
  console.log('\n=== Summary of Issues ===');
  console.log('1. 55 calorie omelette: Check if API returns per-egg vs per-100g data');
  console.log('2. 384k calorie bowl: Weight conversion treating 100g as 100x multiplier');
  console.log('3. Need to distinguish between count-based vs weight-based portions');
}

if (typeof window === 'undefined') {
  // Running in Node.js
  main().catch(console.error);
} else {
  // Running in browser
  console.log('Run this in Node.js to test API calls');
}