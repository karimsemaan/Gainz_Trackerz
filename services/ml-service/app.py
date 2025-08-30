from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import base64
import io
from PIL import Image
import numpy as np

app = FastAPI(title="ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RecognitionRequest(BaseModel):
    image: str  # base64 encoded
    multi_item: bool = True
    include_portions: bool = True

class RecognizedItem(BaseModel):
    name: str
    confidence: float
    portion: dict
    bounding_box: Optional[dict] = None

class RecognitionResponse(BaseModel):
    items: List[RecognizedItem]
    confidence: float
    processed_at: str

class VoiceRequest(BaseModel):
    transcript: str
    meal_type: Optional[str] = None

class VoiceResponse(BaseModel):
    items: List[dict]

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ml-service"}

@app.post("/api/recognize", response_model=RecognitionResponse)
async def recognize_food(request: RecognitionRequest):
    try:
        # Decode base64 image
        image_data = base64.b64decode(request.image)
        image = Image.open(io.BytesIO(image_data))
        
        # Mock recognition for now - replace with actual ML model
        items = [
            RecognizedItem(
                name="grilled chicken breast",
                confidence=0.92,
                portion={"amount": 150, "unit": "g"},
                bounding_box={"x": 100, "y": 100, "width": 200, "height": 150}
            ),
            RecognizedItem(
                name="steamed broccoli",
                confidence=0.88,
                portion={"amount": 100, "unit": "g"},
                bounding_box={"x": 320, "y": 120, "width": 150, "height": 100}
            ),
            RecognizedItem(
                name="brown rice",
                confidence=0.85,
                portion={"amount": 150, "unit": "g"},
                bounding_box={"x": 250, "y": 250, "width": 180, "height": 120}
            )
        ]
        
        from datetime import datetime
        return RecognitionResponse(
            items=items,
            confidence=0.88,
            processed_at=datetime.utcnow().isoformat()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/voice", response_model=VoiceResponse)
async def process_voice(request: VoiceRequest):
    # Mock NLU processing - replace with actual NLP model
    # Example: "2 eggs and toast with butter"
    items = []
    
    # Simple parsing for demo
    transcript = request.transcript.lower()
    if "egg" in transcript:
        items.append({
            "food_name": "eggs",
            "quantity": 2,
            "unit": "pieces"
        })
    if "toast" in transcript:
        items.append({
            "food_name": "whole wheat toast",
            "quantity": 2,
            "unit": "slices"
        })
    if "butter" in transcript:
        items.append({
            "food_name": "butter",
            "quantity": 1,
            "unit": "tbsp"
        })
    
    return VoiceResponse(items=items)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)