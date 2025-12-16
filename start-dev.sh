#!/bin/bash
# Development startup script

echo "Starting SoundTouch Controller..."
echo ""

# Start backend in background
echo "Starting backend on port 8000..."
cd /home/phil/soundtouch-controller/backend
source venv/bin/activate
python main.py &
BACKEND_PID=$!
echo "Backend started (PID: $BACKEND_PID)"

# Wait a moment for backend to start
sleep 2

# Start frontend
echo ""
echo "Starting frontend on port 3000..."
cd /home/phil/soundtouch-controller/frontend
npm start

# This will keep running until you press Ctrl+C
# When you do, it will clean up both processes
trap "echo 'Stopping servers...'; kill $BACKEND_PID 2>/dev/null; exit" INT TERM
