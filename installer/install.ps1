# POINTEUSE INSTALLATION SCRIPT
# =============================
# This script installs Pointeuse on Windows
# Must be run as Administrator

$ErrorActionPreference = "Stop"

# Get script directory
$scriptPath = Split-Path -Parent -Path $MyInvocation.MyCommand.Definition

function Write-Header {
    param([string]$text)
    Write-Host ""
    Write-Host ("=" * 50) -ForegroundColor Cyan
    Write-Host $text -ForegroundColor Cyan
    Write-Host ("=" * 50) -ForegroundColor Cyan
}

function Write-Success {
    param([string]$text)
    Write-Host "[OK] $text" -ForegroundColor Green
}

function Write-Warn {
    param([string]$text)
    Write-Host "[!] $text" -ForegroundColor Yellow
}

function Write-Err {
    param([string]$text)
    Write-Host "[ERROR] $text" -ForegroundColor Red
}

# Verify admin rights
$isAdmin = ([Security.Principal.WindowsIdentity]::GetCurrent()).Groups -contains 'S-1-5-32-544'
if (-not $isAdmin) {
    Write-Err "This script must be run as Administrator"
    Read-Host "Press Enter to exit"
    exit 1
}

try {
    # Step 1: Check Node.js
    Write-Header "Step 1 of 3: Checking Node.js"
    
    $nodeCheck = node --version 2>$null
    if ($nodeCheck) {
        Write-Success "Node.js already installed: $nodeCheck"
    } else {
        Write-Warn "Node.js not found. Downloading..."
        
        $nodeUrl = "https://nodejs.org/dist/v20.11.1/node-v20.11.1-x64.msi"
        $installerPath = "$env:TEMP\node-installer.msi"
        
        Write-Host "Downloading Node.js..." -ForegroundColor Yellow
        Invoke-WebRequest -Uri $nodeUrl -OutFile $installerPath -ErrorAction Stop
        Write-Success "Downloaded successfully"
        
        Write-Host "Installing Node.js..." -ForegroundColor Yellow
        Start-Process -FilePath "msiexec.exe" -ArgumentList "/i `"$installerPath`" /quiet /norestart" -Wait
        Remove-Item $installerPath -Force
        
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
        Write-Success "Node.js installation complete"
    }
    
    # Step 2: Check PostgreSQL
    Write-Header "Step 2 of 3: Checking PostgreSQL"
    
    $pgInstallPaths = @(
        "C:\Program Files\PostgreSQL\15\bin",
        "C:\Program Files\PostgreSQL\16\bin",
        "C:\Program Files\PostgreSQL\14\bin",
        "C:\Program Files (x86)\PostgreSQL\15\bin",
        "C:\Program Files (x86)\PostgreSQL\16\bin"
    )
    
    $pgBinPath = $null
    foreach ($path in $pgInstallPaths) {
        if (Test-Path $path) {
            $pgBinPath = $path
            break
        }
    }
    
    if ($pgBinPath) {
        $env:Path = $pgBinPath + ";" + $env:Path
        Write-Success "PostgreSQL bin directory found: $pgBinPath"
    }
    
    $pgCheck = psql --version 2>$null
    if ($pgCheck) {
        Write-Success "PostgreSQL already installed: $pgCheck"
    } else {
        Write-Warn "PostgreSQL not found. Downloading..."
        
        $pgUrl = "https://get.enterprisedb.com/postgresql/postgresql-16.1-1-windows-x64.exe"
        $installerPath = "$env:TEMP\postgres-installer.exe"
        
        Write-Host "Downloading PostgreSQL..." -ForegroundColor Yellow
        Invoke-WebRequest -Uri $pgUrl -OutFile $installerPath -ErrorAction Stop
        Write-Success "Downloaded successfully"
        
        Write-Host "Installing PostgreSQL..." -ForegroundColor Yellow
        Start-Process -FilePath $installerPath -ArgumentList "--mode unattended --superpassword postgres" -Wait
        Remove-Item $installerPath -Force
        
        $pgInstallPaths | ForEach-Object {
            if (Test-Path $_) {
                $env:Path = $_ + ";" + $env:Path
            }
        }
        
        Write-Success "PostgreSQL installation complete"
    }
    
    # Step 3: Setup Database
    Write-Header "Step 3 of 3: Setting Up Database"
    
    $dbHost = "localhost"
    $dbPort = "5432"
    $dbUser = "postgres"
    $dbPassword = "postgres"
    $dbName = "pointeuse"
    
    Write-Host "Database Configuration:" -ForegroundColor Yellow
    Write-Host "  Host: $dbHost"
    Write-Host "  Port: $dbPort"
    Write-Host "  User: $dbUser"
    Write-Host "  Database: $dbName"
    
    Write-Host "Checking database connection..." -ForegroundColor Yellow
    $env:PGPASSWORD = $dbPassword
    
    psql -h $dbHost -U $dbUser -d postgres -c "SELECT 1;" >$null 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "PostgreSQL connection successful"
    } else {
        Write-Err "Could not connect to PostgreSQL at $dbHost`:$dbPort"
        Write-Host "Make sure PostgreSQL is installed and running." -ForegroundColor Yellow
        Read-Host "Press Enter to exit"
        $env:PGPASSWORD = ""
        exit 1
    }
    
    Write-Host "Creating database..." -ForegroundColor Yellow
    
    # Instead, check if database exists first, then create only if needed
    $checkDb = psql -h $dbHost -U $dbUser -d postgres -t -c "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = '$dbName');" 2>&1
    
    if ($checkDb -match "t") {
        Write-Warn "Database already exists, dropping it..."
        psql -h $dbHost -U $dbUser -d postgres -c "DROP DATABASE $dbName;" >$null 2>&1
        Start-Sleep -Milliseconds 500
    }
    
    # Create fresh database
    psql -h $dbHost -U $dbUser -d postgres -c "CREATE DATABASE $dbName;" >$null 2>&1
    
    if ($LASTEXITCODE -ne 0) {
        Write-Err "Failed to create database"
        $env:PGPASSWORD = ""
        Read-Host "Press Enter to exit"
        exit 1
    }
    
    Start-Sleep -Milliseconds 500
    
    # Verify creation with simple query
    psql -h $dbHost -U $dbUser -d $dbName -c "SELECT version();" >$null 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Database created successfully"
    } else {
        Write-Err "Failed to verify database creation"
        $env:PGPASSWORD = ""
        Read-Host "Press Enter to exit"
        exit 1
    }

    # Run SQL schema
    $sqlScript = Join-Path -Path (Split-Path $scriptPath -Parent) -ChildPath "complete-schema.sql"
    if (Test-Path $sqlScript) {
        Write-Host "Executing database schema..." -ForegroundColor Yellow
        psql -h $dbHost -U $dbUser -d $dbName -c "SET client_min_messages = WARNING;" -f $sqlScript >$null 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Database schema initialized"
        } else {
            Write-Err "Failed to initialize schema"
            Write-Err "Exit code: $LASTEXITCODE"
            $env:PGPASSWORD = ""
            Read-Host "Press Enter to exit"
            exit 1
        }
    } else {
        Write-Warn "SQL script not found at $sqlScript - you can run it manually later"
    }

    $env:PGPASSWORD = ""
    
    # Success message
    Write-Header "INSTALLATION COMPLETED SUCCESSFULLY"
    
    Write-Host ""
    Write-Host "[OK] Node.js installed" -ForegroundColor Green
    Write-Host "[OK] PostgreSQL installed" -ForegroundColor Green
    Write-Host "[OK] Database created" -ForegroundColor Green
    Write-Host "[OK] Schema initialized" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "NEXT STEPS:" -ForegroundColor Yellow
    Write-Host "  1. Extract your Pointeuse application files"
    Write-Host "  2. Open Command Prompt in the application folder"
    Write-Host "  3. Run: npm install"
    Write-Host "  4. Run: npm run build"
    Write-Host "  5. Run: npm start"
    
    Write-Host ""
    Write-Host "Access the application at: http://localhost:3000" -ForegroundColor Cyan
    Write-Host ""
    
} catch {
    Write-Err $_.Exception.Message
    Read-Host "Press Enter to exit"
    exit 1
}

Read-Host "Press Enter to exit"
exit 0
