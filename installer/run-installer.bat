@echo off
REM Pointeuse Windows Installer Launcher
REM This script checks for admin rights and launches the PowerShell installer

setlocal enabledelayedexpansion

:: Check for administrator privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo ERROR: This installer must be run as Administrator
    echo.
    echo Please right-click this file and select "Run as administrator"
    echo.
    pause
    exit /b 1
)

:: Launch PowerShell installer
powershell -NoProfile -ExecutionPolicy Bypass -File ".\install.ps1"

pause
