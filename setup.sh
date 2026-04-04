#!/bin/bash

echo "🚀 Job Tracker - JavaScript Edition Setup"
echo "=========================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

# Check if Python is installed
if ! command -v python &> /dev/null; then
    echo "❌ Python is not installed. Please install Python first."
    echo "   Download from: https://python.org/"
    exit 1
fi

# Check if MySQL is running
if ! command -v mysql &> /dev/null; then
    echo "⚠️  MySQL client not found. Please make sure MySQL server is installed and running."
fi

echo "✅ Prerequisites check completed"
echo ""

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install Node.js dependencies"
    exit 1
fi

echo "✅ Node.js dependencies installed"
echo ""

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
pip install -r requirements.txt

if [ $? -ne 0 ]; then
    echo "❌ Failed to install Python dependencies"
    exit 1
fi

echo "✅ Python dependencies installed"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    echo "✅ .env file created"
    echo "   Please edit .env file with your database credentials"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🗄️  Setting up database..."
node setup-db.js

if [ $? -ne 0 ]; then
    echo "❌ Database setup failed"
    echo "   Please check your MySQL connection and credentials"
    exit 1
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📝 To start the application:"
echo "   1. Start both services: npm run start-all"
echo "   2. Or start individually:"
echo "      - Python parser: python parser_service.py"
echo "      - Node.js app: npm start"
echo ""
echo "🌐 Application will be available at: http://localhost:3000"
echo "" 