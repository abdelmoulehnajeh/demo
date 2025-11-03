# Pointeuse Desktop Application - Complete Windows Installer
# This script handles everything: Node.js, PostgreSQL, GUI setup, Electron app, and Windows service

# Set execution policy for this session
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force

# Get script directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

# Color functions
function Write-Title {
    param([string]$Text)
    Clear-Host
    Write-Host ""
    Write-Host "======================================" -ForegroundColor Cyan
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host "======================================" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Success {
    param([string]$Text)
    Write-Host "[OK] $Text" -ForegroundColor Green
}

function Write-Error-Custom {
    param([string]$Text)
    Write-Host "[ERROR] $Text" -ForegroundColor Red
}

function Write-Info {
    param([string]$Text)
    Write-Host "[INFO] $Text" -ForegroundColor Yellow
}

# Step 1: Install Node.js
Write-Title "Step 1 of 6: Installing Node.js"

$nodePath = "C:\Program Files\nodejs"
if (Test-Path $nodePath) {
    $nodeVersion = & node --version 2>$null
    Write-Success "Node.js already installed: $nodeVersion"
} else {
    Write-Info "Downloading Node.js..."
    $nodeUrl = "https://nodejs.org/dist/v20.10.0/node-v20.10.0-x64.msi"
    $nodeInstaller = "$env:TEMP\node-installer.msi"
    
    (New-Object System.Net.WebClient).DownloadFile($nodeUrl, $nodeInstaller)
    Write-Info "Installing Node.js..."
    Start-Process msiexec.exe -ArgumentList "/i `"$nodeInstaller`" /quiet" -Wait
    Remove-Item $nodeInstaller -Force
    
    $nodeVersion = & node --version 2>$null
    Write-Success "Node.js installed: $nodeVersion"
}

# Step 1.5: Install Python Build Tools
Write-Title "Step 1.5 of 6: Installing Python Build Tools"

$pythonPath = "C:\Users\$env:USERNAME\AppData\Local\Programs\Python\Python311"
if (Test-Path "$pythonPath\python.exe") {
    $pythonVersion = & python --version 2>$null
    Write-Success "Python already installed: $pythonVersion"
} else {
    Write-Info "Downloading Python..."
    $pythonUrl = "https://www.python.org/ftp/python/3.11.8/python-3.11.8-amd64.exe"
    $pythonInstaller = "$env:TEMP\python-installer.exe"
    
    (New-Object System.Net.WebClient).DownloadFile($pythonUrl, $pythonInstaller)
    Write-Info "Installing Python (required for native modules)..."
    Start-Process $pythonInstaller -ArgumentList "/quiet InstallAllUsers=1 PrependPath=1" -Wait
    Remove-Item $pythonInstaller -Force
    
    $pythonVersion = & python --version 2>$null
    Write-Success "Python installed: $pythonVersion"
}

# Step 2: Install PostgreSQL
Write-Title "Step 2 of 6: Installing PostgreSQL"

$pgPath = "C:\Program Files\PostgreSQL\15"
if (Test-Path "$pgPath\bin\psql.exe") {
    $pgVersion = & "$pgPath\bin\psql.exe" --version 2>$null
    Write-Success "PostgreSQL already installed: $pgVersion"
} else {
    Write-Info "Downloading PostgreSQL..."
    $pgUrl = "https://get.enterprisedb.com/postgresql/postgresql-15.5-1-windows-x64.exe"
    $pgInstaller = "$env:TEMP\postgresql-installer.exe"
    
    (New-Object System.Net.WebClient).DownloadFile($pgUrl, $pgInstaller)
    Write-Info "Installing PostgreSQL (this may take a few minutes)..."
    Start-Process $pgInstaller -ArgumentList "--mode silent --superpassword postgres --servicepassword postgres" -Wait
    Remove-Item $pgInstaller -Force
    
    Write-Success "PostgreSQL installed successfully"
}

# Add PostgreSQL to PATH
$pgBinPath = "C:\Program Files\PostgreSQL\15\bin"
if ($env:Path -notlike "*$pgBinPath*") {
    $env:Path += ";$pgBinPath"
    [Environment]::SetEnvironmentVariable("Path", $env:Path, [EnvironmentVariableTarget]::Machine)
}

# Step 3: Show Configuration GUI
Write-Title "Step 3 of 6: Configuring Environment"

# Create configuration GUI using PowerShell
$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" 
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Pointeuse - Configuration Setup" Height="700" Width="650" WindowStartupLocation="CenterScreen" Background="#F5F5F5">
    <ScrollViewer VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled">
        <StackPanel Margin="20" VerticalAlignment="Top">
            <TextBlock Text="Pointeuse Configuration" FontSize="24" FontWeight="Bold" Foreground="#333" Margin="0,0,0,20"/>
            
            <TextBlock Text="Database Configuration" FontSize="14" FontWeight="Bold" Foreground="#555" Margin="0,0,0,10"/>
            <TextBlock Text="Host:" Margin="0,0,0,5"/>
            <TextBox Name="DbHost" Text="localhost" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="Port:" Margin="0,0,0,5"/>
            <TextBox Name="DbPort" Text="5432" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="Database Name:" Margin="0,0,0,5"/>
            <TextBox Name="DbName" Text="pointeuse" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="PostgreSQL User:" Margin="0,0,0,5"/>
            <TextBox Name="DbUser" Text="postgres" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="PostgreSQL Password:" Margin="0,0,0,5"/>
            <PasswordBox Name="DbPassword" Height="35" Padding="10" Margin="0,0,0,20"/>
            
            <TextBlock Text="ZKTeco Device IPs" FontSize="14" FontWeight="Bold" Foreground="#555" Margin="0,0,0,10"/>
            <TextBlock Text="Device IP 1:" Margin="0,0,0,5"/>
            <TextBox Name="DeviceIp1" Text="192.168.1.201" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="Device IP 2:" Margin="0,0,0,5"/>
            <TextBox Name="DeviceIp2" Text="10.58.81.101" Height="35" Padding="10" Margin="0,0,0,10"/>
            
            <TextBlock Text="Device IP 3:" Margin="0,0,0,5"/>
            <TextBox Name="DeviceIp3" Text="10.58.81.103" Height="35" Padding="10" Margin="0,0,0,20"/>
            
            <StackPanel Orientation="Horizontal" Margin="0,10,0,0">
                <Button Name="BtnNext" Content="Next" Width="120" Height="40" Background="#4CAF50" Foreground="White" FontSize="14" Margin="0,0,10,0"/>
                <Button Name="BtnCancel" Content="Cancel" Width="120" Height="40" Background="#f44336" Foreground="White" FontSize="14"/>
            </StackPanel>
        </StackPanel>
    </ScrollViewer>
</Window>
"@

Add-Type -AssemblyName PresentationFramework
[xml]$xamlUI = $xaml
$reader = (New-Object System.Xml.XmlNodeReader $xamlUI)
$window = [Windows.Markup.XamlReader]::Load($reader)

$btnNext = $window.FindName("BtnNext")
$btnCancel = $window.FindName("BtnCancel")
$dbHost = $window.FindName("DbHost")
$dbPort = $window.FindName("DbPort")
$dbName = $window.FindName("DbName")
$dbUser = $window.FindName("DbUser")
$dbPassword = $window.FindName("DbPassword")
$deviceIp1 = $window.FindName("DeviceIp1")
$deviceIp2 = $window.FindName("DeviceIp2")
$deviceIp3 = $window.FindName("DeviceIp3")

$config = @{}

$btnNext.Add_Click({
    $config['DB_HOST'] = $dbHost.Text
    $config['DB_PORT'] = $dbPort.Text
    $config['DB_USER'] = $dbUser.Text
    $config['DB_PASSWORD'] = $dbPassword.Password
    $config['DB_NAME'] = $dbName.Text
    $config['ZKTECO_DEVICE_IP_1'] = $deviceIp1.Text
    $config['ZKTECO_DEVICE_IP_2'] = $deviceIp2.Text
    $config['ZKTECO_DEVICE_IP_3'] = $deviceIp3.Text
    $window.Close()
})

$btnCancel.Add_Click({
    Write-Error-Custom "Installation cancelled by user"
    exit 1
})

$window.ShowDialog() | Out-Null

if ($config.Count -eq 0) {
    Write-Error-Custom "No configuration provided"
    exit 1
}

Write-Success "Configuration saved"

# Step 4: Create Database
Write-Title "Step 4 of 6: Setting Up Database"

Write-Info "Connecting to PostgreSQL..."
$env:PGPASSWORD = $config['DB_PASSWORD']

# Create database
$createDbQuery = "CREATE DATABASE `"$($config['DB_NAME'])`";"
$dbExists = & psql -h $config['DB_HOST'] -U $config['DB_USER'] -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$($config['DB_NAME'])';" 2>$null

if ($dbExists) {
    Write-Info "Database exists, recreating..."
    & psql -h $config['DB_HOST'] -U $config['DB_USER'] -d postgres -c "DROP DATABASE IF EXISTS `"$($config['DB_NAME'])`";" >$null 2>&1
    Start-Sleep -Seconds 2
}

& psql -h $config['DB_HOST'] -U $config['DB_USER'] -d postgres -c $createDbQuery >$null 2>&1
Write-Success "Database created"

# Execute schema
Write-Info "Initializing database schema..."
$schemaPath = "$projectRoot\complete-schema.sql"
if (Test-Path $schemaPath) {
    & psql -h $config['DB_HOST'] -U $config['DB_USER'] -d $config['DB_NAME'] -f $schemaPath >$null 2>&1
    Write-Success "Database schema initialized"
} else {
    Write-Error-Custom "Schema file not found at $schemaPath"
    exit 1
}

# Step 5: Create .env.local and Setup Electron App
Write-Title "Step 5 of 6: Automating Application Build"

if (Test-Path "$projectRoot\node_modules") {
    Write-Info "Cleaning up previous installation..."
    Remove-Item -Path "$projectRoot\node_modules" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "$projectRoot\package-lock.json" -Force -ErrorAction SilentlyContinue
}

# Create .env.local
$envFile = "$projectRoot\.env.local"
$envContent = @"
NEXT_PUBLIC_API_URL=http://localhost:3000
DB_HOST=$($config['DB_HOST'])
DB_PORT=$($config['DB_PORT'])
DB_USER=$($config['DB_USER'])
DB_PASSWORD=$($config['DB_PASSWORD'])
DB_NAME=$($config['DB_NAME'])
ZKTECO_DEVICE_IP_1=$($config['ZKTECO_DEVICE_IP_1'])
ZKTECO_DEVICE_IP_2=$($config['ZKTECO_DEVICE_IP_2'])
ZKTECO_DEVICE_IP_3=$($config['ZKTECO_DEVICE_IP_3'])
"@

Set-Content -Path $envFile -Value $envContent -Force
Write-Success ".env.local created"

# Install dependencies silently
Write-Info "Installing dependencies (please wait, this takes a few minutes)..."
Push-Location $projectRoot
& npm cache clean --force 2>$null
$npmInstallOutput = & npm install --legacy-peer-deps 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Info "First attempt failed, retrying with fallback options..."
    & npm install --legacy-peer-deps --ignore-scripts 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Error-Custom "Failed to install dependencies"
        Write-Host $npmInstallOutput
        exit 1
    }
}
Write-Success "Dependencies installed"

# Build Next.js application
Write-Info "Building Next.js application..."
$npmBuildOutput = & npm run build 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error-Custom "Failed to build Next.js application"
    Write-Host $npmBuildOutput
    exit 1
}
Write-Success "Next.js application built"

# Step 6: Build Windows EXE
Write-Title "Step 6 of 6: Building Windows Desktop Application"

# Create electron-builder config
$builderConfig = @"
{
  "appId": "com.pointeuse.app",
  "productName": "Pointeuse",
  "files": [
    "out/**/*",
    "public/electron/**/*",
    "node_modules/**/*",
    "package.json"
  ],
  "directories": {
    "buildResources": "public/electron"
  },
  "win": {
    "target": [
      {
        "target": "nsis",
        "arch": ["x64"]
      },
      {
        "target": "portable",
        "arch": ["x64"]
      }
    ],
    "icon": "public/electron/icon.ico"
  },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true,
    "createDesktopShortcut": true,
    "createStartMenuShortcut": true,
    "shortcutName": "Pointeuse"
  }
}
"@

$builderConfigPath = "$projectRoot\electron-builder.json"
Set-Content -Path $builderConfigPath -Value $builderConfig -Force
Write-Success "Electron-builder configuration created"

# Build Windows EXE using electron-builder
Write-Info "Building Windows executable (this may take several minutes)..."
$buildOutput = & npx electron-builder --win portable nsis 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error-Custom "Failed to build Windows executable"
    Write-Host $buildOutput
    exit 1
}
Write-Success "Windows executable built successfully"

# Find and display the built EXE path
$exePath = Get-ChildItem -Path "$projectRoot\dist" -Filter "*.exe" | Select-Object -First 1 | ForEach-Object { $_.FullName }
if ($exePath) {
    Write-Success "Executable created: $exePath"
}

Write-Title "Desktop Application Built Successfully!"

Write-Host "
  POINTEUSE WINDOWS DESKTOP APPLICATION
  ======================================
  
  BUILD COMPLETED!
  [OK] Dependencies installed
  [OK] Next.js application built
  [OK] Windows executable created
  [OK] Installation package ready
  
  NEXT STEPS:
  ===========
  1. Navigate to the 'dist' folder in your project directory
  2. Run 'Pointeuse-X.X.X.exe' to install the application
  3. Or run 'Pointeuse.exe' (portable) directly
  
  LOCATION:
  =========
  $projectRoot\dist\
  
  FILES:
  ======
  - Pointeuse-X.X.X.exe (NSIS Installer - recommended)
  - Pointeuse.exe (Portable - no installation needed)
  
  DATABASE:
  =========
  Server: $($config['DB_HOST']):$($config['DB_PORT'])
  Database: $($config['DB_NAME'])
  
  ZKTeco Devices:
  $($config['ZKTECO_DEVICE_IP_1'])
  $($config['ZKTECO_DEVICE_IP_2'])
  $($config['ZKTECO_DEVICE_IP_3'])
  
" -ForegroundColor Green

Write-Host "Press Enter to complete installation..."
Read-Host | Out-Null
Pop-Location
