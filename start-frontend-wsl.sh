#!/bin/bash
# SoundTouch Controller Frontend Startup Script for WSL2
# Use this when running the backend on Windows

echo "Starting SoundTouch Controller Frontend..."
echo ""

# Change to script directory
cd "$(dirname "$0")"

# Start frontend
echo "Starting frontend on port 3000..."
cd frontend
npm start
