#!/bin/bash

echo "🚀 Starting Job Tracker Services..."
echo

echo "📋 Prerequisites:"
echo "- Make sure you have Node.js installed"
echo "- Make sure you have Python installed"
echo "- Make sure you have MySQL running"
echo "- Make sure you have run: npm install"
echo "- Make sure you have run: pip install -r requirements.txt"
echo

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 is not installed. Please install Python first."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "🔧 Starting Python Parser Service..."
python3 parser_service.py &
PYTHON_PID=$!

echo "⏳ Waiting 3 seconds for Python service to start..."
sleep 3

echo "🚀 Starting Node.js Application..."
npm start &
NODE_PID=$!

echo
echo "✅ Services started!"
echo
echo "📱 Access your application at: http://localhost:3000"
echo "🔧 Python parser service at: http://localhost:5000"
echo
echo "💡 To stop services, press Ctrl+C"

# Function to cleanup on exit
cleanup() {
    echo "🛑 Stopping services..."
    kill $PYTHON_PID 2>/dev/null
    kill $NODE_PID 2>/dev/null
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Wait for both processes
wait 