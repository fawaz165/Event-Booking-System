@echo off
setlocal EnableExtensions

cd /d "%~dp0"

echo ==================================================
echo   EventPass - Event Ticket Booking System
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js v22.5+ from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd backend && call npm install && popd
  if errorlevel 1 (
    echo [ERROR] Failed to install backend dependencies.
    pause
    exit /b 1
  )
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  pushd frontend && call npm install && popd
  if errorlevel 1 (
    echo [ERROR] Failed to install frontend dependencies.
    pause
    exit /b 1
  )
)

echo Starting Backend API on http://localhost:4000 ...
start "EventPass Backend" /D "%~dp0backend" cmd /k "npm run dev"

echo Starting Frontend SPA on http://localhost:5173 ...
start "EventPass Frontend" /D "%~dp0frontend" cmd /k "npm run dev"

echo.
echo Waiting for servers to initialize...
timeout /t 4 /nobreak >nul

echo Opening http://localhost:5173 in your default browser...
start "" "http://localhost:5173"

echo.
echo Both servers are launching in separate windows.
echo Demo Admin:    admin@eventpass.dev / Admin@1234
echo Demo Attendee: alex@eventpass.dev  / User@1234
echo Close the backend and frontend terminal windows to stop the servers.
echo.
pause
