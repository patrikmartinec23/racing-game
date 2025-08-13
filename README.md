# Multiplayer Racing Game

A browser-based multiplayer racing game with F1-inspired tracks, built with HTML5 Canvas and WebSockets.

## Features

-   **Multiplayer Racing**: Up to 4 players per room
-   **Real-time Sync**: WebSocket-based real-time player synchronization
-   **F1-Inspired Track**: Challenging chicanes and racing lines
-   **Mobile Controls**: Touch controls for mobile devices
-   **Lap Detection**: Precise lap counting and race completion
-   **Room System**: Join custom rooms or play in default room

## Quick Start

### 1. Install Dependencies

```bash
npm run server
```

### 2. Start the Server

The server will automatically start and serve the game at:

```
http://localhost:3000
```

### 3. Play Multiplayer

1. Open `http://localhost:3000` in multiple browser tabs/windows
2. All players will join the default room automatically
3. Click "Ready" when you're prepared to race
4. Once all players are ready, a 3-second countdown begins
5. Race for 3 laps to win!

## Game Controls

### Desktop

-   **Arrow Keys** or **WASD**: Steering and acceleration
-   **R**: Reset race
-   **C**: Toggle camera mode (single-screen vs following)

### Mobile

-   Use the on-screen touch controls for steering and acceleration

## Multiplayer Features

### Room System

-   Enter a custom room ID or use "default"
-   Up to 4 players per room
-   Automatic room cleanup when empty

### Race Mechanics

-   **Lap Detection**: Complete checkpoints to validate laps
-   **Position Tracking**: Real-time leaderboard
-   **Finish Detection**: First to 3 laps wins
-   **Surface Physics**: Grass slows you down, stay on track!

### Real-time Sync

-   Car positions updated 20 times per second
-   Lag compensation and smooth interpolation
-   Automatic reconnection on connection loss

## Technical Details

### Client-Side

-   **HTML5 Canvas**: High-performance 2D rendering
-   **ES6 Modules**: Clean, modular code architecture
-   **WebSocket Client**: Real-time communication
-   **Responsive Design**: Works on desktop and mobile

### Server-Side

-   **Node.js + Express**: Web server for static files
-   **WebSocket Server**: Real-time multiplayer communication
-   **Room Management**: Game state synchronization
-   **Player Tracking**: Position, laps, and race status

## Development

### File Structure

```
racing-game/
├── index.html              # Main game page
├── src/
│   ├── main.js             # Game initialization
│   └── systems/
│       ├── game.js         # Core game loop
│       ├── vehicle.js      # Car physics
│       ├── track.js        # Track rendering & collision
│       ├── camera.js       # Camera system
│       ├── input.js        # Input handling
│       ├── hud.js          # UI elements
│       └── multiplayer.js  # WebSocket client
├── server/
│   ├── server.js           # WebSocket server
│   └── package.json        # Server dependencies
└── styles/
    └── style.css           # Game styling
```

### Customization

#### Add More Players

In `server/server.js`, change the `maxPlayers` parameter:

```javascript
new GameRoom(id, 8); // Allow 8 players instead of 4
```

#### Modify Track Layout

Edit the `pts` array in `src/systems/track.js` to change the track shape.

#### Adjust Car Physics

Modify values in `src/systems/vehicle.js`:

-   `maxSpeed`: Maximum car speed
-   `acceleration`: How fast the car accelerates
-   `braking`: Braking force

## Deployment

### Local Network

To play with friends on your local network:

1. Find your local IP address
2. Start the server with: `npm start`
3. Share `http://YOUR_IP:3000` with friends

### Cloud Deployment

Deploy to services like Heroku, Railway, or DigitalOcean:

1. Set `PORT` environment variable
2. Ensure WebSocket support is enabled
3. Update client to use production WebSocket URL

## Troubleshooting

### Connection Issues

-   Check that port 3000 is not blocked by firewall
-   Ensure WebSocket connections are allowed
-   Try refreshing the page if disconnected

### Performance Issues

-   Reduce update frequency in `sendCarUpdate()` calls
-   Lower canvas resolution for better performance
-   Close other browser tabs using resources

### Mobile Issues

-   Ensure touch events are properly bound
-   Test in mobile browser, not just desktop dev tools
-   Check that viewport meta tag is set correctly

## Credits

Built with modern web technologies for smooth multiplayer racing experience!
