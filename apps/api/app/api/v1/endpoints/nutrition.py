from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
from pydantic import BaseModel

from app.core.database import get_db
from app.services.food_service import FoodService
from app.services.ai_nutrition_service import AINutritionService
from app.middleware.auth import get_current_user

router = APIRouter()


class MealAnalysisRequest(BaseModel):
    meal_description: str
    meal_type: str = "meal"  # breakfast, lunch, dinner, snack, meal


class NutritionItem(BaseModel):
    name: str
    quantity: float
    unit: str
    estimated_weight_g: int
    api_source: str
    nutrition: Dict[str, float]
    serving_info: str
    confidence: str


class MealAnalysisResponse(BaseModel):
    items: List[NutritionItem]
    total_nutrition: Dict[str, float]
    analysis_summary: str


@router.post("/analyze", response_model=MealAnalysisResponse)
async def analyze_meal(
    request: MealAnalysisRequest,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """
    Analyze a meal description using AI and return comprehensive nutrition data.
    This uses API data for baseline and web search for validation.
    """
    try:
        food_service = FoodService(db)
        ai_service = AINutritionService(food_service)
        
        # Analyze the meal
        analyzed_items = await ai_service.analyze_meal(request.meal_description)
        
        # Calculate totals
        total_nutrition = {
            "calories": sum(item["nutrition"]["calories"] for item in analyzed_items),
            "protein": round(sum(item["nutrition"]["protein"] for item in analyzed_items), 1),
            "carbs": round(sum(item["nutrition"]["carbs"] for item in analyzed_items), 1),
            "fat": round(sum(item["nutrition"]["fat"] for item in analyzed_items), 1)
        }
        
        # Generate analysis summary
        item_count = len(analyzed_items)
        high_confidence_count = len([i for i in analyzed_items if i["confidence"] in ["high", "web_validated"]])
        
        summary = f"Analyzed {item_count} food items. "
        if high_confidence_count == item_count:
            summary += "All items have high-confidence nutrition data."
        elif high_confidence_count > item_count / 2:
            summary += f"{high_confidence_count}/{item_count} items have high-confidence data."
        else:
            summary += f"Only {high_confidence_count}/{item_count} items have high-confidence data. Consider logging individual items for better accuracy."
        
        return MealAnalysisResponse(
            items=[NutritionItem(**item) for item in analyzed_items],
            total_nutrition=total_nutrition,
            analysis_summary=summary
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Meal analysis failed: {str(e)}"
        )


@router.get("/")
async def get_nutrition():
    return {
        "message": "AI-powered nutrition analysis service",
        "endpoints": {
            "POST /analyze": "Analyze meal description and return comprehensive nutrition data"
        }
    }