@echo off
REM Startup script for YouTube Video Query Assistant backend (Windows)

echo Starting YouTube Video Query Assistant Backend...
echo.

REM Check if .env file exists
if not exist .env (
    echo Error: .env file not found!
    echo Please copy .env.example to .env and add your Gemini API key:
    echo    copy .env.example .env
    echo Then edit .env and add your GOOGLE_API_KEY
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist backend\venv (
    echo Virtual environment not found. Creating one...
    cd backend
    python -m venv venv
    cd ..
    echo Virtual environment created
    echo.
)

REM Activate virtual environment
echo Activating virtual environment...
call backend\venv\Scripts\activate.bat

REM Install/update dependencies
echo Installing dependencies...
pip install -q -r backend\requirements.txt
echo Dependencies installed
echo.

REM Start FastAPI server
echo Starting FastAPI server at http://127.0.0.1:8000
echo Press Ctrl+C to stop
echo.
cd backend
python main.py
