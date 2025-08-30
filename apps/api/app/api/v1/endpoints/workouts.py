from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def get_workouts():
    return {"message": "Workouts endpoint placeholder"}