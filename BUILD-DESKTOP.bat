@echo off
setlocal enabledelayedexpansion

echo ============================================
echo   POINTEUSE DESKTOP APPLICATION BUILDER
echo ============================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js found
echo.

REM Install dependencies
echo [STEP 1/4] Installing dependencies...
call npm install >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Build Next.js app
echo [STEP 2/4] Building Next.js application...
call npm run build >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Failed to build Next.js app
    pause
    exit /b 1
)
echo [OK] Next.js app built
echo.

REM Build Electron app
echo [STEP 3/4] Building Electron desktop application...
call npm run electron-build >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Failed to build Electron app
    pause
    exit /b 1
)
echo [OK] Electron app built
echo.

REM Success
echo [STEP 4/4] Build complete!
echo.
echo ============================================
echo   BUILD SUCCESSFUL
echo ============================================
echo.
echo Your desktop application is ready:
echo   Location: dist\
echo.
echo Files created:
echo   - Pointeuse Setup.exe (Installer)
echo   - Pointeuse.exe (Portable)
echo.
echo Run the installer or portable exe to launch the application.
pause
