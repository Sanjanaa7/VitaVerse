@echo off
REM =========================================================================
REM  VitaVerse - Unified Single-Command Launcher
REM  Starts FastAPI Microservice & Built React Clinician Console on port 8000
REM =========================================================================
cd /d "%~dp0"
set "PYTHONPATH=%~dp0;%PYTHONPATH%"

echo =========================================================================
echo   VitaVerse - Hospital Clinician VR Console ^& Biofeedback Engine
echo =========================================================================
echo Working directory: %CD%
echo.

python --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

REM 1. Ensure Trained Machine Learning Model Exists
if not exist "ml\comfort_model.joblib" (
    echo [INFO] Model file ml\comfort_model.joblib not found.
    echo [INFO] Training Random Forest model...
    call train_model.bat
)

REM 2. Ensure React Production Build Exists
if not exist "frontend\dist\index.html" (
    echo [INFO] Frontend production build not found in frontend\dist.
    echo [INFO] Compiling React Clinician Console...
    cd frontend
    call npm run build
    cd ..
)

echo.
echo =========================================================================
echo  [SUCCESS] System ready! Launching unified server...
echo.
echo  - Clinician Console (React) : http://127.0.0.1:8000/demo
echo  - Active Environment API    : http://127.0.0.1:8000/active-environment
echo  - Interactive Swagger Docs  : http://127.0.0.1:8000/docs
echo =========================================================================
echo.

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
pause
