@echo off
REM SoundTouch Controller Backend Startup Script for Windows

echo Starting SoundTouch Controller Backend on Windows...

REM Change to backend directory
cd /d C:\soundtouch-controller\backend

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist "venv\" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install -q -r requirements.txt

REM Start the backend
echo.
echo ===================================
echo Backend running on http://localhost:8000
echo Press Ctrl+C to stop
echo ===================================
echo.
python main.py

pause
