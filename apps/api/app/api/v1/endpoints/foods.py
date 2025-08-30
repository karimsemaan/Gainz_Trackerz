from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
import httpx
import base64

from app.core.database import get_db
from app.core.config import settings
from app.schemas.food import (
    FoodSearch,
    FoodResponse,
    FoodCreate,
    BarcodeSearch,
    PhotoRecognition,
    VoiceLog,
    RecognitionResult,
)
from app.services.food_service import FoodService
from app.middleware.auth import get_current_user

router = APIRouter()

@router.get("/search", response_model=List[FoodResponse])
async def search_foods(
    query: str,
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    food_service = FoodService(db)
    
    # Search local database first
    local_foods = await food_service.search(query, limit, offset)
    
    if len(local_foods) < limit:
        # Search USDA API for additional results
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    f"{settings.FOOD_SERVICE_URL}/api/search",
                    params={
                        "query": query,
                        "limit": limit - len(local_foods),
                    },
                    headers={"X-API-Key": settings.USDA_API_KEY},
                )
                if response.status_code == 200:
                    usda_foods = response.json()
                    # Cache USDA foods in local database
                    for food in usda_foods:
                        await food_service.create_from_usda(food)
                    local_foods.extend(usda_foods)
            except Exception as e:
                # Log error but don't fail the request
                print(f"USDA API error: {e}")
    
    return local_foods

@router.post("/barcode", response_model=Optional[FoodResponse])
async def search_by_barcode(
    barcode_data: BarcodeSearch,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    food_service = FoodService(db)
    
    # Check local database
    food = await food_service.get_by_barcode(barcode_data.barcode)
    
    if not food:
        # Query external barcode API
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{settings.FOOD_SERVICE_URL}/api/barcode",
                    json={"barcode": barcode_data.barcode},
                )
                if response.status_code == 200:
                    food_data = response.json()
                    food = await food_service.create_from_barcode(food_data)
            except Exception as e:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Barcode not found: {e}"
                )
    
    return food

@router.post("/recognize", response_model=RecognitionResult)
async def recognize_food(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # Validate file type
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image"
        )
    
    # Read and encode image
    contents = await file.read()
    encoded_image = base64.b64encode(contents).decode()
    
    # Send to ML service
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.ML_SERVICE_URL}/api/recognize",
                json={
                    "image": encoded_image,
                    "multi_item": True,
                    "include_portions": True,
                },
                timeout=30.0,
            )
            if response.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Food recognition failed"
                )
            
            result = response.json()
            
            # Match recognized items with database
            food_service = FoodService(db)
            for item in result["items"]:
                matched_food = await food_service.search(item["name"], limit=1)
                if matched_food:
                    item["food_id"] = matched_food[0].id
                    item["nutrition"] = {
                        "calories": matched_food[0].calories,
                        "protein": matched_food[0].protein,
                        "carbs": matched_food[0].carbs,
                        "fat": matched_food[0].fat,
                    }
            
            return RecognitionResult(**result)
            
        except httpx.TimeoutException:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Recognition service timeout"
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Recognition failed: {e}"
            )

@router.post("/voice", response_model=List[FoodResponse])
async def voice_log(
    voice_data: VoiceLog,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # Send to ML service for NLU processing
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.ML_SERVICE_URL}/api/voice",
                json={
                    "transcript": voice_data.transcript,
                    "meal_type": voice_data.meal_type,
                },
            )
            if response.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Voice processing failed"
                )
            
            parsed_items = response.json()["items"]
            
            # Match items with database
            food_service = FoodService(db)
            matched_foods = []
            
            for item in parsed_items:
                foods = await food_service.search(item["food_name"], limit=3)
                if foods:
                    matched_foods.append({
                        "food": foods[0],
                        "quantity": item.get("quantity", 1),
                        "unit": item.get("unit", "serving"),
                    })
            
            return matched_foods
            
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Voice processing failed: {e}"
            )

@router.post("/", response_model=FoodResponse)
async def create_custom_food(
    food_data: FoodCreate,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    food_service = FoodService(db)
    food = await food_service.create_custom(
        user_id=current_user.id,
        **food_data.dict()
    )
    return food

@router.get("/{food_id}", response_model=FoodResponse)
async def get_food(
    food_id: str,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user),
):
    food_service = FoodService(db)
    food = await food_service.get(food_id)
    
    if not food:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food not found"
        )
    
    return food