// Debug the exact parsing logic from dashboard
function parsePortionFromClarification(clarifiedName) {
  console.log(`\n🔍 Parsing: "${clarifiedName}"`);
  const lower = clarifiedName.toLowerCase();
  
  // FIXED: Check specific patterns BEFORE general patterns to avoid conflicts
  
  // 1. Handle weight-based portions like "4oz chicken breast", "100g pasta" (FIRST - most specific)
  const weightMatch = lower.match(/^(\d+(?:\.\d+)?)(oz|g|kg|lbs?)\s+(.+)$/);
  console.log(`1. Weight match: ${weightMatch ? 'MATCH' : 'no match'}`);
  if (weightMatch) {
    console.log(`   Groups: [${weightMatch.map((g, j) => `${j}: "${g}"`).join(', ')}]`);
    
    const amount = parseFloat(weightMatch[1]);
    const unit = weightMatch[2];
    const foodName = weightMatch[3];
    
    // Convert to grams for standardization (USDA uses per 100g)
    let gramsAmount = amount;
    if (unit === 'oz') gramsAmount = amount * 28.35;
    if (unit === 'kg') gramsAmount = amount * 1000;
    if (unit === 'lbs' || unit === 'lb') gramsAmount = amount * 453.592;
    
    const per100gMultiplier = gramsAmount / 100;
    console.log(`✅ Weight pattern: ${amount}${unit} = ${gramsAmount}g = ${per100gMultiplier}x`);
    console.log(`   Food: "${foodName}"`);
    return { quantity: per100gMultiplier, baseFoodName: foodName };
  }
  
  // 2. Handle size modifiers like "1 large omelette", "2 medium chicken breast" (SECOND)
  const sizeMatch = lower.match(/^(\d+)\s+(small|medium|large|personal)\s+(.+)$/);
  console.log(`2. Size match: ${sizeMatch ? 'MATCH' : 'no match'}`);
  if (sizeMatch) {
    console.log(`   Groups: [${sizeMatch.map((g, j) => `${j}: "${g}"`).join(', ')}]`);
    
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
    const finalQuantity = quantity * sizeMultiplier;
    console.log(`✅ Size pattern: ${quantity} × ${size}(${sizeMultiplier}x) = ${finalQuantity}x`);
    console.log(`   Food: "${foodName}"`);
    return { quantity: finalQuantity, baseFoodName: foodName };
  }
  
  // 3. Handle count with units like "6 pieces sushi", "2 cups pasta" (THIRD)
  const countMatch = lower.match(/^(\d+(?:\.\d+)?)\s*(pieces?|slices?|cups?)\s+(.+)$/);
  console.log(`3. Count match: ${countMatch ? 'MATCH' : 'no match'}`);
  if (countMatch) {
    console.log(`   Groups: [${countMatch.map((g, j) => `${j}: "${g}"`).join(', ')}]`);
    
    const quantity = parseFloat(countMatch[1]);
    const foodName = countMatch[3];
    console.log(`✅ Count pattern: ${quantity}x`);
    console.log(`   Food: "${foodName}"`);
    return { quantity, baseFoodName: foodName };
  }
  
  // 4. Handle fractional portions like "half pizza", "quarter apple" (FOURTH)
  const fractionMatch = lower.match(/^(half|quarter|1\/2|1\/4)\s+(.+)$/);
  console.log(`4. Fraction match: ${fractionMatch ? 'MATCH' : 'no match'}`);
  if (fractionMatch) {
    console.log(`   Groups: [${fractionMatch.map((g, j) => `${j}: "${g}"`).join(', ')}]`);
    
    let quantity = 0.5;
    if (fractionMatch[1] === 'quarter' || fractionMatch[1] === '1/4') quantity = 0.25;
    const foodName = fractionMatch[2];
    console.log(`✅ Fraction pattern: ${fractionMatch[1]} = ${quantity}x`);
    console.log(`   Food: "${foodName}"`);
    return { quantity, baseFoodName: foodName };
  }
  
  // 5. Handle simple numeric like "6 sushi" (LAST - most general)
  const simpleMatch = lower.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
  console.log(`5. Simple match: ${simpleMatch ? 'MATCH' : 'no match'}`);
  if (simpleMatch) {
    console.log(`   Groups: [${simpleMatch.map((g, j) => `${j}: "${g}"`).join(', ')}]`);
    
    const quantity = parseFloat(simpleMatch[1]);
    const foodName = simpleMatch[2];
    console.log(`✅ Simple pattern: ${quantity}x`);
    console.log(`   Food: "${foodName}"`);
    return { quantity, baseFoodName: foodName };
  }
  
  // Default: assume 1 serving
  console.log(`⚠️  No pattern matched, using default: 1x "${clarifiedName}"`);
  return { quantity: 1, baseFoodName: clarifiedName };
}

// Test the problematic cases
const testCases = [
  '1 small omelette',
  '6 pieces sushi',  
  '4oz chicken breast',
  '200g pasta',
  '1 large pizza'
];

testCases.forEach(testCase => {
  const result = parsePortionFromClarification(testCase);
  console.log(`\n📊 Final result for "${testCase}":`);
  console.log(`   Quantity: ${result.quantity}`);
  console.log(`   Food: "${result.baseFoodName}"`);
  console.log(`   ${'='.repeat(50)}`);
});