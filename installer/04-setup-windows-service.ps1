# Setup Windows Service for Auto-Start
# Run as Administrator

Write-Host "Setting up Windows Service for Pointeuse..." -ForegroundColor Cyan

$serviceName = "PointeuseService"
$displayName = "Pointeuse Attendance System"
$appPath = "$env:PROGRAMFILES\Pointeuse"
$exePath = "$appPath\pointeuse.exe"
$batchPath = "$appPath\start-service.bat"

# Check if running as administrator
$currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Error: This script must be run as Administrator" -ForegroundColor Red
    exit 1
}

try {
    # Create application directory if it doesn't exist
    if (-not (Test-Path $appPath)) {
        New-Item -ItemType Directory -Path $appPath -Force | Out-Null
    }

    # Create batch file to start the application
    $batchContent = @"
@echo off
cd /d "$appPath"
npm start
"@
    Set-Content -Path $batchPath -Value $batchContent -Force

    # Remove existing service if it exists
    $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
    if ($service) {
        Write-Host "Removing existing service..." -ForegroundColor Yellow
        Stop-Service -Name $serviceName -Force -ErrorAction SilentlyContinue
        Remove-Item -Path "HKLM:\SYSTEM\CurrentControlSet\Services\$serviceName" -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }

    # Create new service using NSSM (Non-Sucking Service Manager)
    $nssmUrl = "https://nssm.cc/download/nssm-2.24-101-g897c7ad.zip"
    $nssmPath = "$env:TEMP\nssm"
    $nssmExe = "$nssmPath\win64\nssm.exe"

    if (-not (Test-Path $nssmExe)) {
        Write-Host "Downloading NSSM (service manager)..." -ForegroundColor Yellow
        Invoke-WebRequest -Uri $nssmUrl -OutFile "$env:TEMP\nssm.zip" -UseBasicParsing
        Expand-Archive -Path "$env:TEMP\nssm.zip" -DestinationPath $nssmPath -Force
        Remove-Item "$env:TEMP\nssm.zip"
    }

    # Install service
    Write-Host "Installing Windows Service..." -ForegroundColor Yellow
    & $nssmExe install $serviceName $batchPath
    & $nssmExe set $serviceName DisplayName $displayName
    & $nssmExe set $serviceName Description "Pointeuse Attendance Tracking System - Runs on system startup"
    & $nssmExe set $serviceName Start SERVICE_AUTO_START
    & $nssmExe set $serviceName AppDirectory $appPath
    & $nssmExe set $serviceName AppExit Default Restart

    # Start the service
    Write-Host "Starting service..." -ForegroundColor Yellow
    Start-Service -Name $serviceName -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3

    # Verify service is running
    $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
    if ($service -and $service.Status -eq "Running") {
        Write-Host "Service installed and started successfully!" -ForegroundColor Green
    } else {
        Write-Host "Service installed but not running. Check Windows Event Viewer for details." -ForegroundColor Yellow
    }

} catch {
    Write-Host "Error setting up service: $_" -ForegroundColor Red
    exit 1
}

Write-Host "Windows Service setup completed!" -ForegroundColor Green
exit 0
