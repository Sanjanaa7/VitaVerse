@echo off
setlocal enabledelayedexpansion
REM =========================================================================
REM  VitaVerse - All-in-One Unified System Launcher
REM  Handles ML Training, Test Execution, Frontend Building & Server Startup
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

REM Direct argument routing (e.g. "run.bat test", "run.bat train")
if /i "%~1"=="test" goto run_tests
if /i "%~1"=="tests" goto run_tests
if /i "%~1"=="train" goto train_model
if /i "%~1"=="build" goto build_frontend
if /i "%~1"=="all" goto full_pipeline
if /i "%~1"=="server" goto start_server
if not "%~1"=="" goto start_server

echo Select execution option:
echo   [1] Launch VitaVerse Console ^& Server (Default)
echo   [2] Run Automated Test Suite (24 Comprehensive Tests)
echo   [3] Re-Train ML Model ^& Generate Synthetic Dataset
echo   [4] Full End-to-End Pipeline (Train -^> Test -^> Build -^> Launch)
echo.
set "CHOICE=1"
set /p "CHOICE=Enter choice [1-4] (Press ENTER for 1): "

if "%CHOICE%"=="2" goto run_tests
if "%CHOICE%"=="3" goto train_model
if "%CHOICE%"=="4" goto full_pipeline
goto start_server

:train_model
echo.
echo =========================================================================
echo  [1/2] Generating Reproducible Synthetic Dataset (2,400 records)...
echo =========================================================================
python ml\generate_demo_data.py --samples 2400
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to generate demonstration data.
    if "%~1"=="" pause
    exit /b 1
)

echo.
echo =========================================================================
echo  [2/2] Training Random Forest Comfort Classification Model...
echo =========================================================================
python ml\train_model.py
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to train comfort model.
    if "%~1"=="" pause
    exit /b 1
)
echo.
echo [SUCCESS] Model training complete! Artifacts saved in ml\
if "%CHOICE%"=="3" (
    pause
    exit /b 0
)
if /i "%~1"=="train" exit /b 0
goto :eof

:run_tests
echo.
echo =========================================================================
echo  Running 24 Automated System Tests...
echo =========================================================================
python -m pytest resources/tests/ -v
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Tests failed.
    if "%~1"=="" pause
    exit /b 1
)
echo.
echo [SUCCESS] All automated tests passed cleanly!
if "%CHOICE%"=="2" (
    pause
    exit /b 0
)
if /i "%~1"=="test" exit /b 0
if /i "%~1"=="tests" exit /b 0
goto :eof

:build_frontend
echo.
echo =========================================================================
echo  Compiling React Clinician Console (Vite Production Build)...
echo =========================================================================
cd frontend
call npm run build
cd ..
if not exist "frontend\dist\index.html" (
    echo [ERROR] Frontend build failed.
    if "%~1"=="" pause
    exit /b 1
)
echo.
echo [SUCCESS] Frontend bundle built successfully into frontend\dist\
if /i "%~1"=="build" exit /b 0
goto :eof

:full_pipeline
call :train_model
call :run_tests
call :build_frontend
goto start_server

:start_server
REM 1. Ensure Trained Machine Learning Model Exists
if not exist "ml\comfort_model.joblib" (
    echo [INFO] Model file ml\comfort_model.joblib not found.
    echo [INFO] Triggering automatic model training...
    call :train_model
)

REM 2. Ensure React Production Build Exists
if not exist "frontend\dist\index.html" (
    echo [INFO] Frontend production build not found in frontend\dist.
    echo [INFO] Triggering automatic React build...
    call :build_frontend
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
