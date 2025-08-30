from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(
    title="Gainz Trackerz API",
    description="Premium fitness and nutrition tracking API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0", "service": "gainz-api"}

# Root redirect
@app.get("/")
async def root():
    return {"message": "Gainz Trackerz API", "docs": "/api/docs"}

# Basic auth endpoints (mock for testing)
@app.post("/api/v1/auth/register")
async def register():
    return {"message": "Registration endpoint - database integration coming soon"}

@app.post("/api/v1/auth/login")
async def login():
    return {"message": "Login endpoint - database integration coming soon"}

# Basic nutrition endpoints (mock for testing)
@app.get("/api/v1/nutrition")
async def get_nutrition():
    return {"message": "Nutrition endpoint - database integration coming soon"}

@app.get("/api/v1/foods")
async def get_foods():
    return {"message": "Foods endpoint - database integration coming soon"}

@app.get("/api/v1/workouts")
async def get_workouts():
    return {"message": "Workouts endpoint - database integration coming soon"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)