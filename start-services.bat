@echo off
echo Starting Gainz Trackerz services...

echo.
echo Starting supporting services (PostgreSQL, Redis, MinIO)...
docker compose up -d postgres redis minio

echo.
echo Waiting for services to be ready...
timeout /t 10

echo.
echo Starting application services...
docker compose up -d api ml-service food-service workout-service

echo.
echo Services started! You can access:
echo - API Documentation: http://localhost:8000/api/docs
echo - ML Service: http://localhost:5000/health
echo - Food Service: http://localhost:5001/health  
echo - Workout Service: http://localhost:5002/health
echo - MinIO Console: http://localhost:9001 (admin/admin)
echo - PgAdmin: http://localhost:5050 (admin@gainz.com/admin)

echo.
echo To view logs: docker compose logs -f
echo To stop all services: docker compose down
pause