@echo off
setlocal enabledelayedexpansion

echo ============================================
echo   POINTEUSE DESKTOP INSTALLER
echo ============================================
echo.

REM Get the directory where the batch file is located
for %%I in ("%~dp0.") do set "PROJECT_DIR=%%~fI"
cd /d "%PROJECT_DIR%" || (
    echo [ERROR] Failed to change to project directory
    echo Expected location: %PROJECT_DIR%
    pause
    exit /b 1
)

echo [OK] Project directory: %PROJECT_DIR%
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js is installed
echo.

REM Install dependencies
echo [STEP 1/3] Installing dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Build Next.js
echo [STEP 2/3] Building application...
call npm run build
if errorlevel 1 (
    echo [ERROR] Failed to build application
    pause
    exit /b 1
)
echo [OK] Application built
echo.

REM Build Electron
echo [STEP 3/3] Building desktop application...
call npm run desktop-build
if errorlevel 1 (
    echo [ERROR] Failed to build desktop application
    pause
    exit /b 1
)
echo [OK] Desktop application built
echo.

echo ============================================
echo   INSTALLATION COMPLETE!
echo ============================================
echo.
echo Your application files are in: dist\
echo.
echo Run one of these:
echo   - dist\Pointeuse Setup.exe (Install as Windows app)
echo   - dist\Pointeuse.exe (Run portable version)
echo.
pause
