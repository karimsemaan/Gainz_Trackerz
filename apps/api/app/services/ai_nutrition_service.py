import asyncio
import json
import re
from typing import Dict, List, Optional, Any
import httpx
import openai
from bs4 import BeautifulSoup
from googlesearch import search

from app.core.config import settings
from app.services.food_service import FoodService


class AINutritionService:
    def __init__(self, food_service: FoodService):
        self.food_service = food_service
        self.openai_client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        
        # Common food patterns for better accuracy
        self.common_portions = {
            'egg': {'weight': 50, 'unit': 'g', 'per_item': True},
            'apple': {'weight': 182, 'unit': 'g', 'per_item': True},
            'banana': {'weight': 118, 'unit': 'g', 'per_item': True},
            'orange': {'weight': 154, 'unit': 'g', 'per_item': True},
            'slice of bread': {'weight': 25, 'unit': 'g', 'per_item': True},
            'cup of rice': {'weight': 195, 'unit': 'g', 'per_item': False},
            'tablespoon': {'weight': 15, 'unit': 'ml', 'per_item': False},
            'teaspoon': {'weight': 5, 'unit': 'ml', 'per_item': False},
        }

    async def analyze_meal(self, meal_description: str) -> List[Dict[str, Any]]:
        """
        Main method to analyze a meal description and return comprehensive nutrition data.
        Uses AI to parse, API data for baseline, and web search for validation.
        """
        
        # Step 1: Parse meal description using AI
        parsed_items = await self._parse_meal_with_ai(meal_description)
        
        # Step 2: Get nutrition data from APIs for each item
        enriched_items = []
        for item in parsed_items:
            nutrition_data = await self._get_nutrition_data(item)
            enriched_items.append(nutrition_data)
        
        # Step 3: Validate and enhance with web search if needed
        validated_items = await self._validate_with_web_search(enriched_items)
        
        return validated_items

    async def _parse_meal_with_ai(self, meal_description: str) -> List[Dict[str, Any]]:
        """Use OpenAI to parse meal description into structured data."""
        
        system_prompt = """
        You are a nutrition expert that parses meal descriptions into structured food items.
        
        Parse the meal description and return a JSON array of food items with:
        - name: standardized food name (e.g., "chicken breast", "white rice", "olive oil")
        - quantity: numeric quantity (e.g., 2, 1.5, 0.25)
        - unit: standardized unit (e.g., "pieces", "cups", "tbsp", "oz", "g")
        - estimated_weight_g: estimated weight in grams for the entire portion
        
        Examples:
        - "2 eggs" -> [{"name": "egg", "quantity": 2, "unit": "pieces", "estimated_weight_g": 100}]
        - "1 Big Mac" -> [{"name": "Big Mac", "quantity": 1, "unit": "pieces", "estimated_weight_g": 215}]
        - "1 cup cooked white rice" -> [{"name": "white rice cooked", "quantity": 1, "unit": "cup", "estimated_weight_g": 195}]
        - "grilled chicken breast with vegetables" -> [{"name": "chicken breast grilled", "quantity": 1, "unit": "pieces", "estimated_weight_g": 150}, {"name": "mixed vegetables", "quantity": 0.5, "unit": "cup", "estimated_weight_g": 60}]
        
        Return only valid JSON array, no explanation.
        """
        
        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Parse this meal: {meal_description}"}
                ],
                temperature=0.1,
                max_tokens=1000
            )
            
            content = response.choices[0].message.content.strip()
            
            # Clean up the response to ensure valid JSON
            if content.startswith('```json'):
                content = content[7:-3].strip()
            elif content.startswith('```'):
                content = content[3:-3].strip()
            
            parsed_items = json.loads(content)
            
            # Ensure it's a list
            if not isinstance(parsed_items, list):
                parsed_items = [parsed_items]
                
            return parsed_items
            
        except Exception as e:
            print(f"AI parsing error: {e}")
            # Fallback: simple parsing
            return await self._fallback_parse(meal_description)

    async def _fallback_parse(self, meal_description: str) -> List[Dict[str, Any]]:
        """Simple fallback parsing when AI fails."""
        
        # Basic pattern matching for common formats
        items = []
        
        # Look for patterns like "2 eggs", "1 Big Mac", etc.
        patterns = [
            r'(\d+(?:\.\d+)?)\s+([^,\n]+)',  # "2 eggs", "1.5 cups rice"
            r'([^,\n]+)',  # fallback: split by commas
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, meal_description, re.IGNORECASE)
            for match in matches:
                if len(match) == 2:  # quantity + name
                    quantity, name = match
                    items.append({
                        "name": name.strip(),
                        "quantity": float(quantity),
                        "unit": "pieces",
                        "estimated_weight_g": 100  # default estimate
                    })
                elif len(match) == 1:  # just name
                    items.append({
                        "name": match.strip(),
                        "quantity": 1,
                        "unit": "pieces", 
                        "estimated_weight_g": 100
                    })
            
            if items:  # If we found matches with first pattern, use those
                break
        
        return items if items else [{"name": meal_description, "quantity": 1, "unit": "pieces", "estimated_weight_g": 100}]

    async def _get_nutrition_data(self, item: Dict[str, Any]) -> Dict[str, Any]:
        """Get nutrition data from our existing API sources."""
        
        # Search through our existing APIs (Nutritionix, USDA, Spoonacular)
        food_name = item["name"]
        
        try:
            # Use existing search functionality
            search_results = await self._search_multiple_apis(food_name)
            
            if search_results:
                # Take the best result (first one after our existing prioritization)
                best_result = search_results[0]
                
                # Calculate nutrition for the specified quantity
                quantity = item.get("quantity", 1)
                estimated_weight = item.get("estimated_weight_g", 100)
                
                # Use API's natural portion data if available
                nutrition_per_100g = {
                    "calories": best_result.get("calories", 0),
                    "protein": best_result.get("protein", 0),
                    "carbs": best_result.get("carbs", 0),
                    "fat": best_result.get("fat", 0),
                }
                
                # Calculate for actual portion
                if best_result.get("naturalPortionWeight"):
                    # API has natural portion data
                    multiplier = (estimated_weight / best_result["naturalPortionWeight"]) * quantity
                else:
                    # Use 100g base
                    multiplier = (estimated_weight / 100) * quantity
                
                calculated_nutrition = {
                    "calories": round(nutrition_per_100g["calories"] * multiplier),
                    "protein": round(nutrition_per_100g["protein"] * multiplier, 1),
                    "carbs": round(nutrition_per_100g["carbs"] * multiplier, 1),
                    "fat": round(nutrition_per_100g["fat"] * multiplier, 1),
                }
                
                return {
                    **item,
                    "api_source": best_result.get("source", "unknown"),
                    "nutrition": calculated_nutrition,
                    "serving_info": f'{quantity} {item.get("unit", "pieces")} ({estimated_weight}g total)',
                    "confidence": "high" if best_result.get("source") == "nutritionix" else "medium"
                }
        
        except Exception as e:
            print(f"API search error for {food_name}: {e}")
        
        # If API search fails, return item with estimated nutrition
        return await self._estimate_nutrition_with_ai(item)

    async def _search_multiple_apis(self, query: str) -> List[Dict[str, Any]]:
        """Search through existing APIs (mirrors the frontend searchFoods logic)."""
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            search_tasks = []
            
            # Nutritionix search
            if hasattr(settings, 'NUTRITIONIX_API_KEY'):
                search_tasks.append(self._search_nutritionix(client, query))
            
            # USDA search  
            if hasattr(settings, 'USDA_API_KEY'):
                search_tasks.append(self._search_usda(client, query))
                
            # Spoonacular search
            if hasattr(settings, 'SPOONACULAR_API_KEY'):
                search_tasks.append(self._search_spoonacular(client, query))
            
            # Execute searches concurrently
            results = await asyncio.gather(*search_tasks, return_exceptions=True)
            
            all_foods = []
            for result in results:
                if isinstance(result, list):
                    all_foods.extend(result)
            
            # Sort by priority (same logic as frontend)
            def get_priority(food):
                if food.get("source") == "nutritionix" and food.get("naturalPortionWeight"):
                    return 10
                if food.get("source") == "nutritionix":
                    return 9
                if food.get("source") == "usda" and food.get("naturalPortionWeight"):
                    return 8
                return 5
            
            return sorted(all_foods, key=get_priority, reverse=True)[:5]

    async def _search_nutritionix(self, client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
        """Search Nutritionix API."""
        try:
            headers = {
                'x-app-id': settings.NUTRITIONIX_APP_ID,
                'x-app-key': settings.NUTRITIONIX_API_KEY,
                'Content-Type': 'application/json'
            }
            
            response = await client.post(
                'https://trackapi.nutritionix.com/v2/search/instant',
                json={'query': query},
                headers=headers
            )
            
            if response.status_code == 200:
                data = response.json()
                foods = []
                
                # Process branded foods
                for item in data.get('branded', [])[:3]:
                    foods.append({
                        'source': 'nutritionix',
                        'name': item.get('food_name', ''),
                        'description': item.get('food_name', ''),
                        'brandOwner': item.get('brand_name', ''),
                        'calories': item.get('nf_calories', 0),
                        'protein': item.get('nf_protein', 0),
                        'carbs': item.get('nf_total_carbohydrate', 0),
                        'fat': item.get('nf_total_fat', 0),
                        'servingSize': item.get('serving_qty', 1),
                        'servingUnit': item.get('serving_unit', 'serving'),
                        'naturalPortionWeight': item.get('serving_weight_grams')
                    })
                
                # Process common foods
                for item in data.get('common', [])[:3]:
                    foods.append({
                        'source': 'nutritionix_common',
                        'name': item.get('food_name', ''),
                        'description': item.get('food_name', ''),
                        'calories': 0,  # Need detailed call for nutrition
                        'protein': 0,
                        'carbs': 0,
                        'fat': 0,
                        'servingSize': item.get('serving_qty', 1),
                        'servingUnit': item.get('serving_unit', 'serving'),
                        'naturalPortionWeight': item.get('serving_weight_grams')
                    })
                
                return foods
                
        except Exception as e:
            print(f"Nutritionix search error: {e}")
        
        return []

    async def _search_usda(self, client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
        """Search USDA API."""
        try:
            response = await client.get(
                'https://api.nal.usda.gov/fdc/v1/foods/search',
                params={
                    'query': query,
                    'pageSize': 5,
                    'api_key': settings.USDA_API_KEY,
                    'dataType': 'Foundation,SR Legacy'
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                foods = []
                
                for item in data.get('foods', []):
                    nutrition = {nutrient['nutrientName']: nutrient['value'] 
                               for nutrient in item.get('foodNutrients', [])}
                    
                    foods.append({
                        'source': 'usda',
                        'fdcId': item.get('fdcId'),
                        'name': item.get('description', ''),
                        'description': item.get('description', ''),
                        'brandOwner': item.get('brandOwner', 'USDA'),
                        'calories': nutrition.get('Energy', 0),
                        'protein': nutrition.get('Protein', 0),
                        'carbs': nutrition.get('Carbohydrate, by difference', 0),
                        'fat': nutrition.get('Total lipid (fat)', 0),
                        'servingSize': 100,
                        'servingUnit': 'g'
                    })
                
                return foods
                
        except Exception as e:
            print(f"USDA search error: {e}")
            
        return []

    async def _search_spoonacular(self, client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
        """Search Spoonacular API."""
        try:
            response = await client.get(
                'https://api.spoonacular.com/food/ingredients/search',
                params={
                    'query': query,
                    'number': 5,
                    'apiKey': settings.SPOONACULAR_API_KEY
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                foods = []
                
                for item in data.get('results', []):
                    # Get detailed nutrition info
                    detail_response = await client.get(
                        f'https://api.spoonacular.com/food/ingredients/{item["id"]}/information',
                        params={
                            'apiKey': settings.SPOONACULAR_API_KEY,
                            'amount': 100,
                            'unit': 'grams'
                        }
                    )
                    
                    if detail_response.status_code == 200:
                        detail_data = detail_response.json()
                        nutrition = detail_data.get('nutrition', {})
                        
                        foods.append({
                            'source': 'spoonacular',
                            'name': item.get('name', ''),
                            'description': item.get('name', ''),
                            'calories': next((n['amount'] for n in nutrition.get('nutrients', []) if n['name'] == 'Calories'), 0),
                            'protein': next((n['amount'] for n in nutrition.get('nutrients', []) if n['name'] == 'Protein'), 0),
                            'carbs': next((n['amount'] for n in nutrition.get('nutrients', []) if n['name'] == 'Carbohydrates'), 0),
                            'fat': next((n['amount'] for n in nutrition.get('nutrients', []) if n['name'] == 'Fat'), 0),
                            'servingSize': 100,
                            'servingUnit': 'g'
                        })
                
                return foods
                
        except Exception as e:
            print(f"Spoonacular search error: {e}")
            
        return []

    async def _estimate_nutrition_with_ai(self, item: Dict[str, Any]) -> Dict[str, Any]:
        """Use AI to estimate nutrition when APIs fail."""
        
        food_name = item["name"]
        quantity = item.get("quantity", 1)
        estimated_weight = item.get("estimated_weight_g", 100)
        
        system_prompt = f"""
        You are a nutrition expert. Estimate the nutrition content for the given food item.
        
        Provide realistic nutrition estimates based on standard food composition data.
        Return only a JSON object with calories, protein (g), carbs (g), and fat (g) for the TOTAL amount specified.
        
        Food: {food_name}
        Quantity: {quantity} {item.get('unit', 'pieces')}
        Estimated total weight: {estimated_weight}g
        
        Return format: {{"calories": 250, "protein": 20.5, "carbs": 30.2, "fat": 8.1}}
        """
        
        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Estimate nutrition for: {food_name}"}
                ],
                temperature=0.1,
                max_tokens=200
            )
            
            content = response.choices[0].message.content.strip()
            
            # Clean up JSON
            if content.startswith('```json'):
                content = content[7:-3].strip()
            elif content.startswith('```'):
                content = content[3:-3].strip()
            
            nutrition = json.loads(content)
            
            return {
                **item,
                "api_source": "ai_estimated",
                "nutrition": nutrition,
                "serving_info": f'{quantity} {item.get("unit", "pieces")} ({estimated_weight}g total)',
                "confidence": "low"
            }
            
        except Exception as e:
            print(f"AI estimation error: {e}")
            
            # Final fallback: very basic estimates
            calories_per_gram = 2.5  # rough average
            return {
                **item,
                "api_source": "fallback",
                "nutrition": {
                    "calories": round(estimated_weight * calories_per_gram),
                    "protein": round(estimated_weight * 0.15, 1),  # 15% protein estimate
                    "carbs": round(estimated_weight * 0.4, 1),    # 40% carbs estimate  
                    "fat": round(estimated_weight * 0.1, 1)       # 10% fat estimate
                },
                "serving_info": f'{quantity} {item.get("unit", "pieces")} ({estimated_weight}g total)',
                "confidence": "very_low"
            }

    async def _validate_with_web_search(self, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Validate nutrition data using web search for items with low confidence."""
        
        validated_items = []
        
        for item in items:
            # Only web-validate items with low confidence or unusual values
            should_validate = (
                item.get("confidence") == "low" or
                item["nutrition"]["calories"] > 1000 or  # Very high calories
                item["nutrition"]["calories"] < 10 or    # Very low calories  
                item["nutrition"]["protein"] > 100       # Unrealistic protein
            )
            
            if should_validate:
                web_validation = await self._web_search_nutrition(item)
                if web_validation:
                    item.update(web_validation)
                    item["confidence"] = "web_validated"
            
            validated_items.append(item)
        
        return validated_items

    async def _web_search_nutrition(self, item: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Search web for nutrition validation."""
        
        food_name = item["name"]
        query = f"{food_name} nutrition facts calories protein carbs fat"
        
        try:
            # Search for relevant pages
            search_results = []
            for url in search(query, num=3, stop=3):
                if any(domain in url for domain in ['healthline.com', 'nutritiondata.self.com', 'fatsecret.com', 'myfitnesspal.com']):
                    search_results.append(url)
            
            if not search_results:
                return None
            
            # Scrape first reliable result
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(search_results[0], headers={
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                })
                
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, 'html.parser')
                    
                    # Extract nutrition info using common patterns
                    nutrition_text = ' '.join([
                        tag.get_text() for tag in soup.find_all(['div', 'td', 'span'], 
                        string=re.compile(r'\d+\s*(cal|kcal|protein|carb|fat)', re.I))
                    ])
                    
                    if nutrition_text:
                        # Use AI to extract structured data from scraped text
                        extracted = await self._extract_nutrition_from_text(nutrition_text, item)
                        return extracted
                        
        except Exception as e:
            print(f"Web search error for {food_name}: {e}")
        
        return None

    async def _extract_nutrition_from_text(self, nutrition_text: str, original_item: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Use AI to extract nutrition from scraped web text."""
        
        system_prompt = f"""
        Extract nutrition information from the following text for {original_item['name']}.
        
        The original estimate was:
        Calories: {original_item['nutrition']['calories']}
        Protein: {original_item['nutrition']['protein']}g
        Carbs: {original_item['nutrition']['carbs']}g  
        Fat: {original_item['nutrition']['fat']}g
        
        Based on the web text, provide corrected nutrition values for the same portion size.
        Return only JSON: {{"nutrition": {{"calories": X, "protein": X, "carbs": X, "fat": X}}, "web_source": "validated"}}
        """
        
        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Nutrition text: {nutrition_text[:1000]}"}
                ],
                temperature=0.1,
                max_tokens=300
            )
            
            content = response.choices[0].message.content.strip()
            
            # Clean and parse JSON
            if content.startswith('```json'):
                content = content[7:-3].strip()
            elif content.startswith('```'):
                content = content[3:-3].strip()
                
            return json.loads(content)
            
        except Exception as e:
            print(f"Text extraction error: {e}")
            return None