#!/bin/bash
echo "Starting Multiplayer Racing Game Server..."
echo ""

cd "$(dirname "$0")/server"

if [ ! -d "node_modules" ]; then
    echo "Installing server dependencies..."
    npm install
    echo ""
fi

echo "Starting server at http://localhost:3000"
echo "Press Ctrl+C to stop the server"
echo ""

npm start
