@echo off
setlocal

echo ===================================================
echo 🐳 PhishGuard Nexus - Docker Publisher
echo ===================================================

:: 1. Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is NOT running! 
    echo Please start Docker Desktop and wait for the green icon.
    pause
    exit /b
)

:: 2. Get Username
set DOCKER_USER=%1
if "%DOCKER_USER%"=="" (
    set /p DOCKER_USER="Enter your Docker Hub Username: "
)

if "%DOCKER_USER%"=="" (
    echo [ERROR] Username cannot be empty.
    pause
    exit /b
)

echo.
echo [1/3] Building images...
docker-compose build

echo.
echo [2/3] Tagging images for %DOCKER_USER%...
docker tag phishguard-nexus-backend %DOCKER_USER%/phishguard-backend
docker tag phishguard-nexus-dashboard %DOCKER_USER%/phishguard-dashboard

echo.
echo [3/3] Pushing to Docker Hub...
docker push %DOCKER_USER%/phishguard-backend
docker push %DOCKER_USER%/phishguard-dashboard

echo.
echo ✅ Success! Images published to Docker Hub.
echo Backend:   %DOCKER_USER%/phishguard-backend
echo Dashboard: %DOCKER_USER%/phishguard-dashboard
echo.
pause
