#!/bin/bash

# Setup script for VisionMate Backend
# This script sets up the backend API with Prisma and PostgreSQL

set -e

echo "🚀 VisionMate Backend Setup"
echo "============================"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from env.example.txt..."
    cp env.example.txt .env
    echo "✅ Created .env file"
    echo "⚠️  Please edit .env file with your database credentials"
    echo ""
fi

# Check if DATABASE_URL is set
if ! grep -q "DATABASE_URL" .env || grep -q "DATABASE_URL=\"\"" .env; then
    echo "❌ ERROR: DATABASE_URL is not set in .env file"
    echo "Please set DATABASE_URL in .env file"
    echo "Example: DATABASE_URL=\"postgresql://visionmate:visionmate123@localhost:5432/visionmate_db?schema=public\""
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
npm run prisma:generate

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
max_attempts=30
attempt=0

while [ $attempt -lt $max_attempts ]; do
    if npm run test:connection 2>/dev/null; then
        echo "✅ PostgreSQL is ready!"
        break
    fi
    attempt=$((attempt + 1))
    echo "   Attempt $attempt/$max_attempts..."
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo "❌ PostgreSQL is not ready. Please make sure Docker container is running:"
    echo "   docker-compose up -d"
    exit 1
fi

# Run migrations
echo "🗄️  Running database migrations..."
npm run prisma:migrate

# Seed database (optional)
read -p "Do you want to seed the database with sample data? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🌱 Seeding database..."
    npm run prisma:seed
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the server:"
echo "  npm run dev"
echo ""

