const WebSocket = require('ws');
const express = require('express');
const path = require('path');
const http = require('http');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Serve static files from the game directory
app.use(express.static(path.join(__dirname, '../')));

// Game state
const gameRooms = new Map();
const playerConnections = new Map();

class GameRoom {
    constructor(id, maxPlayers = 4) {
        this.id = id;
        this.maxPlayers = maxPlayers;
        this.players = new Map();
        this.gameState = 'waiting'; // 'waiting', 'countdown', 'racing', 'finished'
        this.countdownStart = null;
        this.raceStart = null;
        this.lastUpdate = Date.now();
    }

    addPlayer(playerId, ws) {
        if (this.players.size >= this.maxPlayers) {
            return false;
        }

        const player = {
            id: playerId,
            ws: ws,
            ready: false,
            name: `Player ${this.players.size + 1}`,
            car: {
                x: 800 + this.players.size * 30, // Spread start positions
                y: 300,
                angle: 0,
                vx: 0,
                vy: 0,
                speed: 0,
            },
            lap: 0,
            lastUpdate: Date.now(),
            finishTime: null,
            position: 0,
        };

        this.players.set(playerId, player);
        return true;
    }

    removePlayer(playerId) {
        this.players.delete(playerId);
        if (this.players.size === 0) {
            // Clean up empty room
            gameRooms.delete(this.id);
        }
    }

    broadcast(message, excludeId = null) {
        const data = JSON.stringify(message);
        this.players.forEach((player, id) => {
            if (id !== excludeId && player.ws.readyState === WebSocket.OPEN) {
                player.ws.send(data);
            }
        });
    }

    startCountdown() {
        if (this.gameState !== 'waiting') return;

        this.gameState = 'countdown';
        this.countdownStart = Date.now();

        this.broadcast({
            type: 'countdown_start',
            timestamp: this.countdownStart,
        });

        // Start race after 3 seconds
        setTimeout(() => {
            this.startRace();
        }, 3000);
    }

    startRace() {
        this.gameState = 'racing';
        this.raceStart = Date.now();

        this.broadcast({
            type: 'race_start',
            timestamp: this.raceStart,
        });
    }

    updatePlayer(playerId, carData) {
        const player = this.players.get(playerId);
        if (!player) return;

        player.car = { ...player.car, ...carData };
        player.lastUpdate = Date.now();

        // Broadcast player position to others
        this.broadcast(
            {
                type: 'player_update',
                playerId: playerId,
                car: player.car,
                lap: player.lap,
            },
            playerId
        );
    }

    setPlayerLap(playerId, lap) {
        const player = this.players.get(playerId);
        if (!player) return;

        player.lap = lap;

        // Check if player finished race (3 laps)
        if (lap >= 3 && !player.finishTime) {
            player.finishTime = Date.now() - this.raceStart;
            this.updatePositions();

            this.broadcast({
                type: 'player_finished',
                playerId: playerId,
                finishTime: player.finishTime,
                position: player.position,
            });
        }
    }

    updatePositions() {
        // Sort players by laps completed and then by finish time
        const sortedPlayers = Array.from(this.players.values()).sort((a, b) => {
            if (a.lap !== b.lap) return b.lap - a.lap;
            if (a.finishTime && b.finishTime)
                return a.finishTime - b.finishTime;
            if (a.finishTime) return -1;
            if (b.finishTime) return 1;
            return 0;
        });

        sortedPlayers.forEach((player, index) => {
            player.position = index + 1;
        });
    }

    getGameState() {
        return {
            type: 'game_state',
            roomId: this.id,
            gameState: this.gameState,
            players: Array.from(this.players.entries()).map(([id, player]) => ({
                id: id,
                name: player.name,
                ready: player.ready,
                car: player.car,
                lap: player.lap,
                position: player.position,
                finishTime: player.finishTime,
            })),
            countdown:
                this.gameState === 'countdown'
                    ? Math.max(0, 3000 - (Date.now() - this.countdownStart))
                    : null,
            raceTime:
                this.gameState === 'racing'
                    ? Date.now() - this.raceStart
                    : null,
        };
    }
}

// WebSocket connection handling
wss.on('connection', (ws) => {
    let playerId = null;
    let roomId = null;

    console.log('New client connected');

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            switch (data.type) {
                case 'join_room':
                    roomId = data.roomId || 'default';
                    playerId = data.playerId || generatePlayerId();

                    // Create room if it doesn't exist
                    if (!gameRooms.has(roomId)) {
                        gameRooms.set(roomId, new GameRoom(roomId));
                    }

                    const room = gameRooms.get(roomId);
                    if (room.addPlayer(playerId, ws)) {
                        playerConnections.set(ws, { playerId, roomId });

                        ws.send(
                            JSON.stringify({
                                type: 'joined',
                                playerId: playerId,
                                roomId: roomId,
                            })
                        );

                        // Send game state to all players
                        room.broadcast(room.getGameState());
                    } else {
                        ws.send(
                            JSON.stringify({
                                type: 'error',
                                message: 'Room is full',
                            })
                        );
                    }
                    break;

                case 'player_ready':
                    if (roomId && playerId) {
                        const room = gameRooms.get(roomId);
                        const player = room.players.get(playerId);
                        if (player) {
                            player.ready = true;
                            room.broadcast(room.getGameState());

                            // Start countdown if all players are ready
                            const allReady = Array.from(
                                room.players.values()
                            ).every((p) => p.ready);
                            if (allReady && room.players.size >= 1) {
                                room.startCountdown();
                            }
                        }
                    }
                    break;

                case 'car_update':
                    if (roomId && playerId) {
                        const room = gameRooms.get(roomId);
                        room.updatePlayer(playerId, data.car);
                    }
                    break;

                case 'lap_update':
                    if (roomId && playerId) {
                        const room = gameRooms.get(roomId);
                        room.setPlayerLap(playerId, data.lap);
                    }
                    break;
            }
        } catch (error) {
            console.error('Error processing message:', error);
        }
    });

    ws.on('close', () => {
        if (playerId && roomId) {
            const room = gameRooms.get(roomId);
            if (room) {
                room.removePlayer(playerId);
                room.broadcast(room.getGameState());
            }
        }
        playerConnections.delete(ws);
        console.log('Client disconnected');
    });
});

function generatePlayerId() {
    return Math.random().toString(36).substr(2, 9);
}

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Multiplayer racing server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} to play`);
});
