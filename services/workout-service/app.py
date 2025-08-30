from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
from enum import Enum
import httpx
import os
import asyncio

app = FastAPI(title="Workout Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Goal(str, Enum):
    cut = "cut"
    bulk = "bulk"
    maintain = "maintain"
    recomp = "recomp"

class Level(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"

class WorkoutRequest(BaseModel):
    goal: Goal
    level: Level
    days_per_week: int
    equipment: List[str]
    focus_areas: Optional[List[str]] = None
    duration_weeks: int = 12

class Exercise(BaseModel):
    id: str
    name: str
    muscle_groups: List[str]
    equipment: str
    sets: int
    reps_range: str
    rest_seconds: int

class WorkoutPlan(BaseModel):
    id: str
    name: str
    goal: Goal
    level: Level
    duration_weeks: int
    days_per_week: int
    exercises: List[Exercise]

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "workout-service"}

# API Ninjas integration for enhanced exercises
async def fetch_api_ninjas_exercises(muscle: str, difficulty: str = "intermediate") -> List[Dict]:
    """Fetch exercises from API Ninjas as fallback/enhancement"""
    api_key = os.getenv("API_NINJAS_KEY")
    if not api_key:
        return []
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://api.api-ninjas.com/v1/exercises?muscle={muscle}&difficulty={difficulty}",
                headers={"X-API-Key": api_key},
                timeout=5.0
            )
            
            if response.status_code == 200:
                return response.json()[:3]  # Limit to 3 exercises per muscle
    except Exception as e:
        print(f"API Ninjas request failed: {e}")
    
    return []

@app.post("/api/generate", response_model=Dict)
async def generate_workout(request: WorkoutRequest):
    """Generate workout plan using local data + API Ninjas enhancement"""
    
    # Convert frontend goal format to backend format
    goal_mapping = {
        'lose_weight': Goal.cut,
        'gain_weight': Goal.bulk, 
        'maintain_weight': Goal.maintain,
        'gain_muscle': Goal.bulk
    }
    
    # Convert level format
    level_mapping = {
        'beginner': Level.beginner,
        'intermediate': Level.intermediate,
        'expert': Level.advanced
    }
    
    try:
        goal = goal_mapping.get(request.goal, Goal.maintain)
        level = level_mapping.get(request.level, Level.intermediate)
    except:
        goal = Goal.maintain
        level = Level.intermediate
    
    exercises = []
    
    # Determine sets/reps based on level
    if level == Level.beginner:
        base_sets, base_reps, base_rest = 2, "8-12", 90
    elif level == Level.advanced:
        base_sets, base_reps, base_rest = 4, "6-10", 180
    else:
        base_sets, base_reps, base_rest = 3, "8-12", 120
    
    # Local exercise database with API Ninjas enhancement
    if request.focus_areas:
        for muscle_group in request.focus_areas[:4]:  # Limit muscle groups
            # Try to get exercises from API Ninjas first
            api_exercises = await fetch_api_ninjas_exercises(muscle_group, request.level)
            
            if api_exercises:
                for api_ex in api_exercises[:2]:  # Max 2 per muscle group
                    exercises.append(Exercise(
                        id=f"{muscle_group}-{api_ex.get('name', 'exercise').lower().replace(' ', '-')}",
                        name=api_ex.get('name', 'Unknown Exercise'),
                        muscle_groups=[muscle_group],
                        equipment=api_ex.get('equipment', 'bodyweight'),
                        sets=base_sets,
                        reps_range=base_reps,
                        rest_seconds=base_rest
                    ))
            else:
                # Fallback to local exercises
                local_exercises = get_local_exercises_for_muscle(muscle_group)
                for local_ex in local_exercises[:2]:
                    exercises.append(Exercise(
                        id=local_ex["id"],
                        name=local_ex["name"],
                        muscle_groups=[muscle_group],
                        equipment=local_ex["equipment"],
                        sets=base_sets,
                        reps_range=base_reps,
                        rest_seconds=base_rest
                    ))
    
    # If no exercises generated, add default full body workout
    if not exercises:
        exercises = [
            Exercise(id="push-ups", name="Push-ups", muscle_groups=["chest"], equipment="bodyweight", sets=base_sets, reps_range=base_reps, rest_seconds=base_rest),
            Exercise(id="squats", name="Squats", muscle_groups=["legs"], equipment="bodyweight", sets=base_sets, reps_range=base_reps, rest_seconds=base_rest),
            Exercise(id="plank", name="Plank", muscle_groups=["abs"], equipment="bodyweight", sets=3, reps_range="30-60s", rest_seconds=60)
        ]
    
    # Format response to match frontend expectations
    return {
        "workout_plan": {
            "id": f"plan-{goal}-{level}",
            "name": f"{level.title()} {goal.title()} Plan",
            "description": f"Generated workout plan for {goal} goal",
            "exercises": [
                {
                    "id": ex.id,
                    "name": ex.name,
                    "muscle_group": ex.muscle_groups[0] if ex.muscle_groups else "general",
                    "equipment": ex.equipment,
                    "difficulty": request.level,
                    "instructions": f"Perform {ex.name} targeting {ex.muscle_groups[0] if ex.muscle_groups else 'multiple muscle groups'}",
                    "sets": ex.sets,
                    "reps": ex.reps_range,
                    "rest": f"{ex.rest_seconds} seconds"
                }
                for ex in exercises
            ]
        }
    }

def get_local_exercises_for_muscle(muscle_group: str) -> List[Dict]:
    """Get local fallback exercises for a muscle group"""
    exercises = {
        "chest": [
            {"id": "push-ups", "name": "Push-ups", "equipment": "bodyweight"},
            {"id": "bench-press", "name": "Bench Press", "equipment": "barbell"},
        ],
        "back": [
            {"id": "pull-ups", "name": "Pull-ups", "equipment": "bodyweight"},
            {"id": "bent-row", "name": "Bent-over Row", "equipment": "barbell"},
        ],
        "legs": [
            {"id": "squats", "name": "Squats", "equipment": "bodyweight"},
            {"id": "lunges", "name": "Lunges", "equipment": "bodyweight"},
        ],
        "shoulders": [
            {"id": "shoulder-press", "name": "Shoulder Press", "equipment": "dumbbell"},
            {"id": "lateral-raises", "name": "Lateral Raises", "equipment": "dumbbell"},
        ],
        "triceps": [
            {"id": "tricep-dips", "name": "Tricep Dips", "equipment": "bodyweight"},
            {"id": "overhead-press", "name": "Overhead Press", "equipment": "dumbbell"},
        ],
        "biceps": [
            {"id": "bicep-curls", "name": "Bicep Curls", "equipment": "dumbbell"},
            {"id": "hammer-curls", "name": "Hammer Curls", "equipment": "dumbbell"},
        ],
        "quadriceps": [
            {"id": "squats", "name": "Squats", "equipment": "bodyweight"},
            {"id": "leg-press", "name": "Leg Press", "equipment": "machine"},
        ],
        "glutes": [
            {"id": "hip-thrusts", "name": "Hip Thrusts", "equipment": "bodyweight"},
            {"id": "glute-bridges", "name": "Glute Bridges", "equipment": "bodyweight"},
        ],
        "calves": [
            {"id": "calf-raises", "name": "Calf Raises", "equipment": "bodyweight"},
            {"id": "jump-rope", "name": "Jump Rope", "equipment": "bodyweight"},
        ]
    }
    
    return exercises.get(muscle_group, [
        {"id": "general-exercise", "name": "Full Body Exercise", "equipment": "bodyweight"}
    ])

@app.get("/api/exercises")
async def get_exercises(muscle_group: Optional[str] = None):
    # Mock exercise database
    exercises = {
        "chest": [
            {"id": "bench-press", "name": "Bench Press", "equipment": "barbell"},
            {"id": "push-ups", "name": "Push-ups", "equipment": "bodyweight"},
            {"id": "dumbbell-press", "name": "Dumbbell Press", "equipment": "dumbbell"},
        ],
        "back": [
            {"id": "deadlift", "name": "Deadlift", "equipment": "barbell"},
            {"id": "pull-ups", "name": "Pull-ups", "equipment": "bodyweight"},
            {"id": "bent-row", "name": "Bent-over Row", "equipment": "barbell"},
        ],
        "legs": [
            {"id": "squat", "name": "Back Squat", "equipment": "barbell"},
            {"id": "leg-press", "name": "Leg Press", "equipment": "machine"},
            {"id": "lunges", "name": "Lunges", "equipment": "bodyweight"},
        ]
    }
    
    if muscle_group:
        return exercises.get(muscle_group, [])
    
    all_exercises = []
    for group_exercises in exercises.values():
        all_exercises.extend(group_exercises)
    return all_exercises

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5002)