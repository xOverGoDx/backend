# Setup script for VisionMate Backend (PowerShell)
# This script sets up the backend API with Prisma and PostgreSQL

$ErrorActionPreference = "Stop"

Write-Host "🚀 VisionMate Backend Setup" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path .env)) {
    Write-Host "📝 Creating .env file from env.example.txt..." -ForegroundColor Yellow
    Copy-Item env.example.txt .env
    Write-Host "✅ Created .env file" -ForegroundColor Green
    Write-Host "⚠️  Please edit .env file with your database credentials" -ForegroundColor Yellow
    Write-Host ""
}

# Check if DATABASE_URL is set
$envContent = Get-Content .env -Raw
if (-not $envContent -or -not $envContent.Contains("DATABASE_URL=") -or $envContent -match "DATABASE_URL=`"`"") {
    Write-Host "❌ ERROR: DATABASE_URL is not set in .env file" -ForegroundColor Red
    Write-Host "Please set DATABASE_URL in .env file" -ForegroundColor Red
    Write-Host "Example: DATABASE_URL=`"postgresql://visionmate:visionmate123@localhost:5432/visionmate_db?schema=public`"" -ForegroundColor Red
    exit 1
}

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

# Generate Prisma Client
Write-Host "🔧 Generating Prisma Client..." -ForegroundColor Yellow
npm run prisma:generate
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to generate Prisma Client" -ForegroundColor Red
    exit 1
}

# Wait for PostgreSQL to be ready
Write-Host "⏳ Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
$maxAttempts = 30
$attempt = 0
$connected = $false

while ($attempt -lt $maxAttempts) {
    $attempt++
    Write-Host "   Attempt $attempt/$maxAttempts..." -ForegroundColor Gray
    
    try {
        npm run test:connection 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ PostgreSQL is ready!" -ForegroundColor Green
            $connected = $true
            break
        }
    } catch {
        # Continue
    }
    
    Start-Sleep -Seconds 2
}

if (-not $connected) {
    Write-Host "❌ PostgreSQL is not ready. Please make sure Docker container is running:" -ForegroundColor Red
    Write-Host "   docker-compose up -d" -ForegroundColor Red
    exit 1
}

# Run migrations
Write-Host "🗄️  Running database migrations..." -ForegroundColor Yellow
npm run prisma:migrate
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to run migrations" -ForegroundColor Red
    exit 1
}

# Seed database (optional)
$seed = Read-Host "Do you want to seed the database with sample data? (y/n)"
if ($seed -eq "y" -or $seed -eq "Y") {
    Write-Host "🌱 Seeding database..." -ForegroundColor Yellow
    npm run prisma:seed
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "To start the server:" -ForegroundColor Cyan
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""

