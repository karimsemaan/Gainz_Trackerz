from pydantic import BaseModel
from typing import List, Optional, Dict

class FoodSearch(BaseModel):
    query: str
    limit: int = 20
    offset: int = 0

class FoodResponse(BaseModel):
    id: str
    name: str
    brand: Optional[str] = None
    barcode: Optional[str] = None
    image_url: Optional[str] = None
    serving_size: float
    serving_unit: str
    calories: float
    protein: float
    carbs: float
    fat: float
    fiber: Optional[float] = None
    is_verified: bool

class FoodCreate(BaseModel):
    name: str
    brand: Optional[str] = None
    serving_size: float
    serving_unit: str
    calories: float
    protein: float
    carbs: float
    fat: float
    fiber: Optional[float] = None

class BarcodeSearch(BaseModel):
    barcode: str

class PhotoRecognition(BaseModel):
    image: str  # base64
    multi_item: bool = True
    include_portions: bool = True

class VoiceLog(BaseModel):
    transcript: str
    meal_type: Optional[str] = None

class RecognizedFood(BaseModel):
    name: str
    confidence: float
    portion: Dict
    bounding_box: Optional[Dict] = None
    nutrition: Optional[Dict] = None

class RecognitionResult(BaseModel):
    items: List[RecognizedFood]
    confidence: float
    processed_at: str