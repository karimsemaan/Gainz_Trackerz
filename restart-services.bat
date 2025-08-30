@echo off
echo ================================
echo    Gainz Trackerz - Restart Services
echo ================================
echo.

echo [INFO] Stopping all Gainz Trackerz containers...
docker-compose down

echo.
echo [INFO] Pulling latest images (if any)...
docker-compose pull

echo.
echo [INFO] Rebuilding containers with updated environment...
docker-compose build --no-cache

echo.
echo [INFO] Starting all services...
docker-compose up -d

echo.
echo [INFO] Waiting for services to start...
timeout /t 10 /nobreak > nul

echo.
echo [SUCCESS] Services restarted! Checking status...
docker-compose ps

echo.
echo ================================
echo Services should now be running with updated configurations.
echo Web App: http://localhost:3000
echo API: http://localhost:8000
echo ================================
echo.

pause