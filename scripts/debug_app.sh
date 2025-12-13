#!/bin/bash

# Kill any existing processes on ports 8000 and 9090
echo "Cleaning up ports..."
lsof -ti:8000 | xargs kill -9 2>/dev/null
lsof -ti:9090 | xargs kill -9 2>/dev/null

# Start Backend
echo "Starting Backend (WhisperLiveKit)..."
python3 -m whisperlivekit.basic_server --port 9090 --model small --backend faster-whisper &
BACKEND_PID=$!

# Start Frontend
echo "Starting Frontend Server..."
python3 -m http.server 8000 &
FRONTEND_PID=$!

# Wait for servers to spin up
sleep 3

echo "-----------------------------------------------------"
echo "SpeechCoach Debug Environment Started!"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "App URL: http://localhost:8000/speechcoach/index.html"
echo "Tests URL: http://localhost:8000/tests/unit_tests.html"
echo "-----------------------------------------------------"
echo "Press Ctrl+C to stop both servers."

# Open Browser (macOS)
open http://localhost:8000/speechcoach/index.html

# Wait for user to kill
wait $BACKEND_PID $FRONTEND_PID
