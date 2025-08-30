@echo off
echo 🔄 Restarting MinIO with new credentials...

docker compose stop minio
docker compose rm -f minio
docker compose up -d minio

echo.
echo ✅ MinIO restarted with new credentials:
echo - Console: http://localhost:9001
echo - Username: gainz_admin
echo - Password: GainzTracker2025!

pause