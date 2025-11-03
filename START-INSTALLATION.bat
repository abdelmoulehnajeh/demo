@echo off
REM Pointeuse Windows Desktop Application - Installation Launcher
REM This batch file launches the PowerShell installer with proper permissions

cd /d "%~dp0"

echo.
echo ========================================
echo POINTEUSE DESKTOP INSTALLER v1.0
echo ========================================
echo.

REM Check if running as Administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This installer must be run as Administrator!
    echo Please right-click and select "Run as administrator"
    echo.
    pause
    exit /b 1
)

REM Run PowerShell script
powershell -NoProfile -ExecutionPolicy Bypass -File "installer\01-complete-setup.ps1"

pause
