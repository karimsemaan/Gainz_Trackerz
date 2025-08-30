from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def get_exercises():
    return {"message": "Exercises endpoint placeholder"}