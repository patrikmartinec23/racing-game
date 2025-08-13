@echo off
echo Starting Multiplayer Racing Game Server...
echo.

cd /d "%~dp0server"

if not exist node_modules (
    echo Installing server dependencies...
    npm install
    echo.
)

echo Starting server at http://localhost:3000
echo Press Ctrl+C to stop the server
echo.

npm start
