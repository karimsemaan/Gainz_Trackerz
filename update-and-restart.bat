@echo off
setlocal enabledelayedexpansion

echo ================================
echo    Gainz Trackerz - Full Update
echo ================================
echo.

REM Check if Docker is running
echo [INFO] Checking Docker status...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running! Please start Docker Desktop first.
    echo.
    pause
    exit /b 1
)
echo [SUCCESS] Docker is running.
echo.

REM Check if we're in the right directory
if not exist "docker-compose.yml" (
    echo [ERROR] docker-compose.yml not found! Make sure you're in the Gainz_Trackerz directory.
    echo Current directory: %cd%
    echo.
    pause
    exit /b 1
)

REM Stop all services
echo [INFO] Stopping all Gainz Trackerz services...
docker-compose down -v
if %errorlevel% neq 0 (
    echo [WARNING] Some containers may have already been stopped.
)
echo.

REM Clean up old containers and images
echo [INFO] Cleaning up old containers and images...
docker system prune -f
echo.

REM Pull latest images
echo [INFO] Pulling latest base images...
docker-compose pull
echo.

REM Rebuild all services
echo [INFO] Rebuilding all services with updated environment variables and dependencies...
echo [INFO] This includes new API Ninjas integration in the workout service...
echo [INFO] ML service has been simplified - no more heavy PyTorch dependencies!
docker-compose build --no-cache
if %errorlevel% neq 0 (
    echo [ERROR] Build failed! Check the error messages above.
    echo [TIP] ML service build issues have been fixed by removing heavy dependencies.
    echo [TIP] If workout-service build fails, check that httpx dependency was added correctly.
    pause
    exit /b 1
)
echo.

REM Start services
echo [INFO] Starting all services...
docker-compose up -d
if %errorlevel% neq 0 (
    echo [ERROR] Failed to start services! Check the error messages above.
    pause
    exit /b 1
)
echo.

REM Wait for services to initialize
echo [INFO] Waiting for services to initialize...
echo This may take 30-60 seconds...
timeout /t 30 /nobreak > nul
echo.

REM Check service status
echo [INFO] Checking service status...
docker-compose ps
echo.

REM Test API endpoints
echo [INFO] Testing API endpoints...
curl -s -o nul -w "Main API (port 8000): %%{http_code}\n" http://localhost:8000/health 2>nul || echo "Main API (port 8000): Not responding"
curl -s -o nul -w "Food Service (port 5001): %%{http_code}\n" http://localhost:5001/health 2>nul || echo "Food Service (port 5001): Not responding"  
curl -s -o nul -w "ML Service (port 5000): %%{http_code}\n" http://localhost:5000/health 2>nul || echo "ML Service (port 5000): Not responding"
curl -s -o nul -w "Workout Service (port 5002): %%{http_code}\n" http://localhost:5002/health 2>nul || echo "Workout Service (port 5002): Not responding"
echo.

REM Show logs for debugging
echo [INFO] Recent logs from all services:
echo ================================
docker-compose logs --tail=10
echo ================================
echo.

echo [SUCCESS] Update and restart complete!
echo.
echo Available services:
echo - Web App: http://localhost:3000
echo - Main API: http://localhost:8000
echo - Food Service: http://localhost:5001
echo - ML Service: http://localhost:5000  
echo - Workout Service: http://localhost:5002
echo - Database: localhost:5432
echo - Redis: localhost:6379
echo.
echo If any services show as "Not responding", wait a few more minutes
echo as they may still be starting up, then check docker-compose logs.
echo.

pause