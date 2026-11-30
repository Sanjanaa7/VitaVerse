@echo off
REM VitaVerse - React Frontend Vite Dev Server Launcher
cd /d "%~dp0frontend"

echo ===================================================
echo  VitaVerse - React Clinician Console (Vite Dev Server)
echo ===================================================
echo.
echo Starting Vite dev server on http://localhost:5173 ...
echo Proxying API calls to FastAPI backend on http://127.0.0.1:8000
echo.
npm run dev
pause
