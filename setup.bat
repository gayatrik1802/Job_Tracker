@echo off
echo 🚀 Job Tracker - JavaScript Edition Setup
echo ==========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed. Please install Python first.
    echo    Download from: https://python.org/
    pause
    exit /b 1
)

echo ✅ Prerequisites check completed
echo.

REM Install Node.js dependencies
echo 📦 Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install Node.js dependencies
    pause
    exit /b 1
)
echo ✅ Node.js dependencies installed
echo.

REM Install Python dependencies
echo 🐍 Installing Python dependencies...
call pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ❌ Failed to install Python dependencies
    pause
    exit /b 1
)
echo ✅ Python dependencies installed
echo.

REM Create .env file if it doesn't exist
if not exist .env (
    echo 📝 Creating .env file...
    copy env.example .env
    echo ✅ .env file created
    echo    Please edit .env file with your database credentials
) else (
    echo ✅ .env file already exists
)

echo.
echo 🗄️  Setting up database...
call node setup-db.js
if %errorlevel% neq 0 (
    echo ❌ Database setup failed
    echo    Please check your MySQL connection and credentials
    pause
    exit /b 1
)

echo.
echo 🎉 Setup completed successfully!
echo.
echo 📝 To start the application:
echo    1. Start both services: npm run start-all
echo    2. Or start individually:
echo       - Python parser: python parser_service.py
echo       - Node.js app: npm start
echo.
echo 🌐 Application will be available at: http://localhost:3000
echo.
pause 