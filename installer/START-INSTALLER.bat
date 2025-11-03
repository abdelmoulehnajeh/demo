@echo off
REM ========================================
REM POINTEUSE WINDOWS INSTALLER
REM Run this as Administrator
REM ========================================

cls
setlocal enabledelayedexpansion

REM Check for administrator privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    cls
    echo.
    echo ========================================
    echo     ADMINISTRATOR RIGHTS REQUIRED
    echo ========================================
    echo.
    echo This installer must be run as Administrator.
    echo.
    echo Please:
    echo   1. Find this file in File Explorer
    echo   2. Right-click on it
    echo   3. Select "Run as administrator"
    echo.
    pause
    exit /b 1
)

cls
echo.
echo ========================================
echo  POINTEUSE INSTALLATION WIZARD v1.0
echo ========================================
echo.

REM Get the directory where this script is located
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

REM Verify all required files exist
echo Checking installation files...

if not exist "%SCRIPT_DIR%\install.ps1" (
    echo ERROR: install.ps1 not found in %SCRIPT_DIR%
    echo Please ensure all installer files are in the same directory.
    pause
    exit /b 1
)

REM Run PowerShell script with proper path
echo.
echo Starting installation process...
echo.

REM Removed special Unicode characters and simplified PowerShell invocation
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%SCRIPT_DIR%\install.ps1'"

if %errorlevel% neq 0 (
    echo.
    echo Installation encountered an error. Please check the messages above.
    pause
    exit /b 1
)

echo.
echo Installation completed successfully!
pause
exit /b 0
