# Setup PostgreSQL Database from SQL Script
param(
    [string]$DbHost = "localhost",
    [string]$DbPort = "5432",
    [string]$DbUser = "postgres",
    [string]$DbPassword = "postgres",
    [string]$DbName = "pointeuse",
    [string]$SqlScriptPath = "..\scripts\05-complete-schema.sql"
)

Write-Host "Setting up Pointeuse Database..." -ForegroundColor Cyan

$env:PGPASSWORD = $DbPassword

try {
    # Check if database exists
    Write-Host "Checking if database exists..." -ForegroundColor Yellow
    $result = & psql -h $DbHost -U $DbUser -d postgres -c "SELECT 1 FROM pg_database WHERE datname='$DbName';" 2>&1

    if ($LASTEXITCODE -eq 0 -and $result -match "1") {
        Write-Host "Database already exists. Dropping and recreating..." -ForegroundColor Yellow
        & psql -h $DbHost -U $DbUser -d postgres -c "DROP DATABASE IF EXISTS $DbName;" | Out-Null
    }

    # Create database
    Write-Host "Creating database '$DbName'..." -ForegroundColor Yellow
    & psql -h $DbHost -U $DbUser -d postgres -c "CREATE DATABASE $DbName;" 2>&1 | Out-Null

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to create database" -ForegroundColor Red
        exit 1
    }

    # Execute SQL script
    Write-Host "Executing schema script..." -ForegroundColor Yellow
    
    if (-not (Test-Path $SqlScriptPath)) {
        Write-Host "SQL script not found at: $SqlScriptPath" -ForegroundColor Red
        exit 1
    }

    & psql -h $DbHost -U $DbUser -d $DbName -f $SqlScriptPath 2>&1 | Out-Null

    if ($LASTEXITCODE -eq 0) {
        Write-Host "Database setup completed successfully!" -ForegroundColor Green
    } else {
        Write-Host "Database setup completed with warnings (check above)" -ForegroundColor Yellow
    }

} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
} finally {
    $env:PGPASSWORD = ""
}

Write-Host "Database setup finished!" -ForegroundColor Green
exit 0
