@echo off
echo 🚀 Starting Job Tracker Services...
echo.

echo 📋 Prerequisites:
echo - Make sure you have Node.js installed
echo - Make sure you have Python installed
echo - Make sure you have MySQL running
echo - Make sure you have run: npm install
echo - Make sure you have run: pip install -r requirements.txt
echo.

echo 🔧 Starting Python Parser Service...
start "Python Parser Service" cmd /k "python parser_service.py"

echo ⏳ Waiting 3 seconds for Python service to start...
timeout /t 3 /nobreak >nul

echo 🚀 Starting Node.js Application...
start "Node.js App" cmd /k "npm start"

echo.
echo ✅ Services started!
echo.
echo 📱 Access your application at: http://localhost:3000
echo 🔧 Python parser service at: http://localhost:5000
echo.
echo 💡 To stop services, close the command windows or press Ctrl+C
pause 