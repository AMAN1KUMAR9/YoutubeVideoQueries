#!/bin/bash

# Startup script for YouTube Video Query Assistant backend

echo "🚀 Starting YouTube Video Query Assistant Backend..."
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "   Please copy .env.example to .env and add your Gemini API key:"
    echo "   cp .env.example .env"
    echo "   Then edit .env and add your GOOGLE_API_KEY"
    exit 1
fi

# Check if virtual environment exists
if [ ! -d "backend/venv" ] && [ ! -d ".venv" ]; then
    echo "📦 Virtual environment not found. Creating one..."
    cd backend
    python3 -m venv venv
    cd ..
    echo "✓ Virtual environment created"
    echo ""
fi

# Activate virtual environment
if [ -d "backend/venv" ]; then
    echo "🔧 Activating virtual environment..."
    source backend/venv/bin/activate
elif [ -d ".venv" ]; then
    echo "🔧 Activating virtual environment..."
    source .venv/bin/activate
fi

# Install/update dependencies
echo "📥 Installing dependencies..."
pip install -q -r backend/requirements.txt
echo "✓ Dependencies installed"
echo ""

# Start FastAPI server
echo "🌐 Starting FastAPI server at http://127.0.0.1:8000"
echo "   Press Ctrl+C to stop"
echo ""
cd backend
python main.py
