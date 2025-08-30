from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import httpx
import os

app = FastAPI(title="Food Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

USDA_API_KEY = os.getenv("USDA_API_KEY", "")
USDA_API_URL = "https://api.nal.usda.gov/fdc/v1"

class FoodItem(BaseModel):
    fdcId: str
    description: str
    brandOwner: Optional[str] = None
    ingredients: Optional[str] = None
    servingSize: Optional[float] = None
    servingUnit: Optional[str] = None
    calories: Optional[float] = None
    protein: Optional[float] = None
    carbs: Optional[float] = None
    fat: Optional[float] = None

class BarcodeRequest(BaseModel):
    barcode: str

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "food-service"}

@app.get("/api/search")
async def search_foods(
    query: str = Query(..., min_length=2),
    limit: int = Query(20, ge=1, le=100)
):
    if not USDA_API_KEY:
        # Return mock data if no API key
        return [
            {
                "fdcId": "1234567",
                "description": "Chicken breast, grilled",
                "brandOwner": None,
                "servingSize": 100,
                "servingUnit": "g",
                "calories": 165,
                "protein": 31,
                "carbs": 0,
                "fat": 3.6
            },
            {
                "fdcId": "1234568",
                "description": "Brown rice, cooked",
                "brandOwner": None,
                "servingSize": 100,
                "servingUnit": "g",
                "calories": 112,
                "protein": 2.6,
                "carbs": 23.5,
                "fat": 0.9
            }
        ]
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{USDA_API_URL}/foods/search",
                params={
                    "query": query,
                    "pageSize": limit,
                    "api_key": USDA_API_KEY
                }
            )
            if response.status_code == 200:
                data = response.json()
                foods = []
                for food in data.get("foods", []):
                    nutrients = {}
                    for nutrient in food.get("foodNutrients", []):
                        name = nutrient.get("nutrientName", "").lower()
                        if "energy" in name or "calorie" in name:
                            nutrients["calories"] = nutrient.get("value", 0)
                        elif "protein" in name:
                            nutrients["protein"] = nutrient.get("value", 0)
                        elif "carbohydrate" in name:
                            nutrients["carbs"] = nutrient.get("value", 0)
                        elif "fat" in name and "total" in name:
                            nutrients["fat"] = nutrient.get("value", 0)
                    
                    foods.append({
                        "fdcId": str(food.get("fdcId", "")),
                        "description": food.get("description", ""),
                        "brandOwner": food.get("brandOwner"),
                        "servingSize": 100,
                        "servingUnit": "g",
                        **nutrients
                    })
                return foods
            else:
                raise HTTPException(status_code=response.status_code, detail="USDA API error")
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/barcode")
async def lookup_barcode(request: BarcodeRequest):
    # Mock barcode lookup - integrate with actual barcode API
    return {
        "fdcId": "barcode-" + request.barcode,
        "description": "Product from barcode",
        "brandOwner": "Brand Name",
        "servingSize": 100,
        "servingUnit": "g",
        "calories": 250,
        "protein": 10,
        "carbs": 30,
        "fat": 12
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5001)