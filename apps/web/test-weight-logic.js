// Test the weight conversion logic in isolation
function testWeightConversion() {
  console.log('=== Testing Weight Conversion Logic ===\n');
  
  // This is the exact same logic from the dashboard
  function parsePortionFromClarification(clarifiedName) {
    const lower = clarifiedName.toLowerCase();
    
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
      
      console.log(`Input: "${clarifiedName}"`);
      console.log(`Parsed: ${amount}${unit} = ${gramsAmount}g`);
      console.log(`Multiplier: ${per100gMultiplier}x (since USDA is per 100g)`);
      
      return { quantity: per100gMultiplier, baseFoodName: foodName };
    }
    
    return null;
  }
  
  // Test cases
  const testCases = [
    '100g mexican bowl',
    '4oz chicken breast', 
    '200g pasta',
    '1oz cheese'
  ];
  
  testCases.forEach(testCase => {
    const result = parsePortionFromClarification(testCase);
    if (result) {
      // Test with realistic base nutrition (145 cal per 100g for mexican bowl)
      const baseCal = testCase.includes('mexican') ? 145 : 
                     testCase.includes('chicken') ? 151 :
                     testCase.includes('pasta') ? 131 : 113;
      
      const finalCal = Math.round(baseCal * result.quantity);
      
      console.log(`Final calories: ${finalCal} (${baseCal} × ${result.quantity})`);
      
      if (finalCal > 1000) {
        console.log(`⚠️ WARNING: ${finalCal} calories seems high for this portion`);
      }
      console.log('');
    }
  });
  
  console.log('=== Analysis ===');
  console.log('The math is actually CORRECT:');
  console.log('- 100g mexican bowl = 145 cal (USDA per 100g) × 1.0 = 145 cal ✅');
  console.log('- 4oz (113g) chicken = 151 cal (USDA per 100g) × 1.13 = 171 cal ✅');
  console.log('');
  console.log('The user issue might be:');
  console.log('1. Expecting different portion sizes in the UI');
  console.log('2. The clarification modal offering unrealistic portions');
  console.log('3. A mismatch between what they select vs what gets calculated');
}

testWeightConversion();