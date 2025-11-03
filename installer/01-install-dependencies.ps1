# Pointeuse Windows Installer - Step 1: Install Node.js and PostgreSQL
# Run as Administrator

param(
    [string]$NodeVersion = "20.10.0",
    [string]$PostgresVersion = "15"
)

# Function to check if running as administrator
function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-Administrator)) {
    Write-Host "Error: This script must be run as Administrator" -ForegroundColor Red
    exit 1
}

Write-Host "Starting Pointeuse Installation..." -ForegroundColor Cyan

# Step 1: Install Node.js
Write-Host "`n[1/4] Installing Node.js..." -ForegroundColor Yellow
$nodeInstallerUrl = "https://nodejs.org/dist/v$NodeVersion/node-v$NodeVersion-x64.msi"
$nodeInstallerPath = "$env:TEMP\node-installer.msi"

try {
    Write-Host "Downloading Node.js v$NodeVersion..."
    Invoke-WebRequest -Uri $nodeInstallerUrl -OutFile $nodeInstallerPath -UseBasicParsing
    
    Write-Host "Installing Node.js..."
    Start-Process -FilePath "msiexec.exe" -ArgumentList "/i `"$nodeInstallerPath`" /quiet /norestart" -Wait -NoNewWindow
    
    # Add Node to PATH for current session
    $env:Path += ";C:\Program Files\nodejs"
    
    Write-Host "Node.js installed successfully" -ForegroundColor Green
} catch {
    Write-Host "Failed to install Node.js: $_" -ForegroundColor Red
    exit 1
}

# Step 2: Verify Node.js installation
Write-Host "`n[2/4] Verifying Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = & node --version
    $npmVersion = & npm --version
    Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
    Write-Host "npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "Failed to verify Node.js installation: $_" -ForegroundColor Red
    exit 1
}

# Step 3: Install PostgreSQL
Write-Host "`n[3/4] Installing PostgreSQL $PostgresVersion..." -ForegroundColor Yellow
$postgresInstallerUrl = "https://get.enterprisedb.com/postgresql/postgresql-$PostgresVersion-1-windows-x64.exe"
$postgresInstallerPath = "$env:TEMP\postgres-installer.exe"

try {
    Write-Host "Downloading PostgreSQL $PostgresVersion..."
    Invoke-WebRequest -Uri $postgresInstallerUrl -OutFile $postgresInstallerPath -UseBasicParsing
    
    Write-Host "Installing PostgreSQL (this may take several minutes)..."
    Start-Process -FilePath $postgresInstallerPath -ArgumentList `
        "--mode unattended --unattendedmodeui minimal --superpassword postgres --servicename postgresql" `
        -Wait -NoNewWindow
    
    Write-Host "PostgreSQL installed successfully" -ForegroundColor Green
} catch {
    Write-Host "Failed to install PostgreSQL: $_" -ForegroundColor Red
    exit 1
}

# Step 4: Verify PostgreSQL installation
Write-Host "`n[4/4] Verifying PostgreSQL installation..." -ForegroundColor Yellow
$env:Path += ";C:\Program Files\PostgreSQL\$PostgresVersion\bin"

try {
    $psqlVersion = & psql --version
    Write-Host "PostgreSQL version: $psqlVersion" -ForegroundColor Green
    
    # Test PostgreSQL connection
    Write-Host "Testing PostgreSQL connection..."
    $env:PGPASSWORD = "postgres"
    $result = & psql -h localhost -U postgres -d postgres -c "SELECT version();" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "PostgreSQL connection successful!" -ForegroundColor Green
    } else {
        Write-Host "Warning: PostgreSQL connection test failed" -ForegroundColor Yellow
        Write-Host "Please ensure PostgreSQL service is running" -ForegroundColor Yellow
    }
    
    $env:PGPASSWORD = ""
} catch {
    Write-Host "Failed to verify PostgreSQL: $_" -ForegroundColor Yellow
}

Write-Host "`nDependencies installation completed!" -ForegroundColor Green
exit 0
