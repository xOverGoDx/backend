# Continue Setup Script - Run after Docker Desktop is started
# This script continues the setup process

$ErrorActionPreference = "Stop"

Write-Host "🚀 Continuing VisionMate Backend Setup" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
Write-Host "1️⃣ Checking Docker..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "   ✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Docker is not running!" -ForegroundColor Red
    Write-Host "   Please start Docker Desktop first" -ForegroundColor Red
    exit 1
}

# Check if we're in the backend directory
if (-not (Test-Path "package.json")) {
    Write-Host "⚠️  Please run this script from the backend directory" -ForegroundColor Yellow
    Write-Host "   cd backend" -ForegroundColor Yellow
    Write-Host "   .\scripts\continue-setup.ps1" -ForegroundColor Yellow
    exit 1
}

# Start PostgreSQL
Write-Host ""
Write-Host "2️⃣ Starting PostgreSQL Docker container..." -ForegroundColor Yellow
Set-Location ..
docker-compose up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Failed to start PostgreSQL" -ForegroundColor Red
    exit 1
}

# Wait for PostgreSQL to be ready
Write-Host ""
Write-Host "3️⃣ Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
$maxAttempts = 30
$attempt = 0
$ready = $false

while ($attempt -lt $maxAttempts) {
    $attempt++
    Write-Host "   Attempt $attempt/$maxAttempts..." -ForegroundColor Gray
    
    try {
        docker-compose exec -T postgres pg_isready -U visionmate | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ PostgreSQL is ready!" -ForegroundColor Green
            $ready = $true
            break
        }
    } catch {
        # Continue
    }
    
    Start-Sleep -Seconds 2
}

if (-not $ready) {
    Write-Host "   ❌ PostgreSQL is not ready after $maxAttempts attempts" -ForegroundColor Red
    exit 1
}

# Return to backend directory
Set-Location backend

# Run migrations
Write-Host ""
Write-Host "4️⃣ Running database migrations..." -ForegroundColor Yellow
npm run prisma:migrate
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Failed to run migrations" -ForegroundColor Red
    exit 1
}

# Test connection
Write-Host ""
Write-Host "5️⃣ Testing database connection..." -ForegroundColor Yellow
npm run test:connection
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Connection test failed" -ForegroundColor Red
    exit 1
}

# Ask about seeding
Write-Host ""
$seed = Read-Host "6️⃣ Do you want to seed the database with sample data? (y/n)"
if ($seed -eq "y" -or $seed -eq "Y") {
    Write-Host "   🌱 Seeding database..." -ForegroundColor Yellow
    npm run prisma:seed
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 To start the server:" -ForegroundColor Cyan
Write-Host "   npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "📊 To open Prisma Studio:" -ForegroundColor Cyan
Write-Host "   npm run prisma:studio" -ForegroundColor White
Write-Host ""

