@echo off
REM SoundTouch Controller Backend Startup Script for Windows
REM This script runs the backend on Windows where it can access the local network

echo Starting SoundTouch Controller Backend on Windows...

cd /d "%~dp0backend"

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
echo Backend starting on http://localhost:8000
echo Press Ctrl+C to stop
echo.
python main.py

Pause