#!/bin/bash

echo "Stopping existing server..."
fuser -k 3000/tcp 2>/dev/null || true
sleep 1

echo "Building app..."
npm run build

if [ $? -eq 0 ]; then
    echo "Build successful. Starting server..."
    npm run start &
    sleep 2
    echo "App restarted successfully at http://localhost:3000"
else
    echo "Build failed. Server not restarted."
    exit 1
fi
