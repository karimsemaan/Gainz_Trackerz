from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    users,
    nutrition,
    foods,
    workouts,
    exercises,
    progress,
)

api_router = APIRouter()

api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["authentication"]
)

api_router.include_router(
    users.router,
    prefix="/users",
    tags=["users"]
)

api_router.include_router(
    nutrition.router,
    prefix="/nutrition",
    tags=["nutrition"]
)

api_router.include_router(
    foods.router,
    prefix="/foods",
    tags=["foods"]
)

api_router.include_router(
    workouts.router,
    prefix="/workouts",
    tags=["workouts"]
)

api_router.include_router(
    exercises.router,
    prefix="/exercises",
    tags=["exercises"]
)

api_router.include_router(
    progress.router,
    prefix="/progress",
    tags=["progress"]
)