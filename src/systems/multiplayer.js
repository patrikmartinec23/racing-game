export class MultiplayerClient {
    constructor(game) {
        this.game = game;
        this.ws = null;
        this.playerId = null;
        this.roomId = 'default';
        this.connected = false;
        this.otherPlayers = new Map();
        this.gameState = 'waiting';
        this.countdown = null;
        this.raceStartTime = null;

        // Connection status
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;

        // UI elements for multiplayer
        this.createMultiplayerUI();
    }

    createMultiplayerUI() {
        // Add multiplayer UI to the existing game
        const gameContainer =
            document.querySelector('.game-container') || document.body;

        // Multiplayer panel
        const mpPanel = document.createElement('div');
        mpPanel.className = 'multiplayer-panel';
        mpPanel.innerHTML = `
            <div class="mp-header">
                <h3>Multiplayer</h3>
                <div class="connection-status" id="connection-status">Disconnected</div>
            </div>
            <div class="mp-content">
                <div class="room-controls">
                    <input type="text" id="room-id" placeholder="Room ID" value="default">
                    <button id="join-room">Join Room</button>
                    <button id="ready-btn" disabled>Ready</button>
                </div>
                <div class="players-list" id="players-list"></div>
                <div class="countdown" id="countdown" style="display: none;"></div>
                <div class="race-info" id="race-info" style="display: none;"></div>
            </div>
        `;

        gameContainer.appendChild(mpPanel);

        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .multiplayer-panel {
                position: fixed;
                top: 10px;
                right: 10px;
                width: 250px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                border-radius: 8px;
                padding: 10px;
                font-family: 'Courier New', monospace;
                font-size: 12px;
                z-index: 1000;
            }
            
            .mp-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 10px;
                border-bottom: 1px solid #444;
                padding-bottom: 5px;
            }
            
            .mp-header h3 {
                margin: 0;
                font-size: 14px;
            }
            
            .connection-status {
                font-size: 10px;
                padding: 2px 6px;
                border-radius: 3px;
                background: #d32f2f;
            }
            
            .connection-status.connected {
                background: #388e3c;
            }
            
            .room-controls {
                margin-bottom: 10px;
            }
            
            .room-controls input {
                width: 100%;
                padding: 5px;
                margin-bottom: 5px;
                border: 1px solid #444;
                background: #222;
                color: white;
                border-radius: 3px;
            }
            
            .room-controls button {
                width: 48%;
                padding: 5px;
                margin: 1%;
                border: none;
                background: #1976d2;
                color: white;
                border-radius: 3px;
                cursor: pointer;
            }
            
            .room-controls button:disabled {
                background: #444;
                cursor: not-allowed;
            }
            
            .room-controls button:hover:not(:disabled) {
                background: #1565c0;
            }
            
            .players-list {
                max-height: 150px;
                overflow-y: auto;
                margin-bottom: 10px;
            }
            
            .player-item {
                padding: 3px 5px;
                margin: 2px 0;
                background: #333;
                border-radius: 3px;
                display: flex;
                justify-content: space-between;
            }
            
            .player-item.ready {
                background: #2e7d32;
            }
            
            .player-item.current {
                background: #1976d2;
            }
            
            .countdown {
                text-align: center;
                font-size: 24px;
                font-weight: bold;
                color: #ff9800;
                margin: 10px 0;
            }
            
            .race-info {
                text-align: center;
                font-size: 14px;
                color: #4caf50;
            }
        `;
        document.head.appendChild(style);

        // Bind events
        document.getElementById('join-room').addEventListener('click', () => {
            this.roomId = document.getElementById('room-id').value || 'default';
            this.connect();
        });

        document.getElementById('ready-btn').addEventListener('click', () => {
            this.ready();
        });
    }

    connect() {
        if (this.ws) {
            this.ws.close();
        }

        // Use current location to determine WebSocket URL
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host || 'localhost:3000';
        const wsUrl = `${protocol}//${host}`;

        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
            console.log('Connected to multiplayer server');
            this.connected = true;
            this.reconnectAttempts = 0;
            this.updateConnectionStatus();

            // Join room
            this.ws.send(
                JSON.stringify({
                    type: 'join_room',
                    roomId: this.roomId,
                    playerId: this.playerId,
                })
            );
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleMessage(data);
            } catch (error) {
                console.error('Error parsing message:', error);
            }
        };

        this.ws.onclose = () => {
            console.log('Disconnected from multiplayer server');
            this.connected = false;
            this.updateConnectionStatus();

            // Attempt reconnection
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                this.reconnectAttempts++;
                setTimeout(() => {
                    console.log(
                        `Reconnection attempt ${this.reconnectAttempts}`
                    );
                    this.connect();
                }, 2000 * this.reconnectAttempts);
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    handleMessage(data) {
        switch (data.type) {
            case 'joined':
                this.playerId = data.playerId;
                console.log(
                    'Joined room:',
                    data.roomId,
                    'as player:',
                    data.playerId
                );
                document.getElementById('ready-btn').disabled = false;
                break;

            case 'game_state':
                this.updateGameState(data);
                break;

            case 'player_update':
                this.updateOtherPlayer(data);
                break;

            case 'countdown_start':
                this.startCountdown();
                break;

            case 'race_start':
                this.startRace();
                break;

            case 'player_finished':
                console.log(
                    `Player ${data.playerId} finished in position ${data.position}`
                );
                break;

            case 'error':
                console.error('Server error:', data.message);
                alert('Error: ' + data.message);
                break;
        }
    }

    updateGameState(data) {
        this.gameState = data.gameState;

        // Update HUD with current player count
        this.game.hud.updateMultiplayerStatus('connected', data.players.length);

        // Update players list
        const playersList = document.getElementById('players-list');
        playersList.innerHTML = '';

        data.players.forEach((player) => {
            const div = document.createElement('div');
            div.className = 'player-item';
            if (player.ready) div.classList.add('ready');
            if (player.id === this.playerId) div.classList.add('current');

            div.innerHTML = `
                <span>${player.name}</span>
                <span>Lap ${player.lap}/3 ${player.ready ? '✓' : '○'}</span>
            `;
            playersList.appendChild(div);

            // Update other players' cars for rendering
            if (player.id !== this.playerId) {
                this.otherPlayers.set(player.id, {
                    id: player.id,
                    name: player.name,
                    car: player.car,
                    lap: player.lap,
                });
            }
        });

        // Update countdown
        if (data.countdown !== null) {
            const countdownEl = document.getElementById('countdown');
            countdownEl.style.display = 'block';
            countdownEl.textContent = Math.ceil(data.countdown / 1000);
        } else {
            document.getElementById('countdown').style.display = 'none';
        }

        // Update race info
        if (data.raceTime !== null) {
            const raceInfoEl = document.getElementById('race-info');
            raceInfoEl.style.display = 'block';
            raceInfoEl.textContent = `Race Time: ${(
                data.raceTime / 1000
            ).toFixed(1)}s`;
        } else {
            document.getElementById('race-info').style.display = 'none';
        }
    }

    updateOtherPlayer(data) {
        const player = this.otherPlayers.get(data.playerId);
        if (player) {
            player.car = data.car;
            player.lap = data.lap;
        }
    }

    startCountdown() {
        this.gameState = 'countdown';
        // Reset the game for race start
        this.game.reset();
    }

    startRace() {
        this.gameState = 'racing';
        this.raceStartTime = Date.now();
    }

    ready() {
        if (this.connected && this.ws) {
            this.ws.send(
                JSON.stringify({
                    type: 'player_ready',
                })
            );
            document.getElementById('ready-btn').disabled = true;
        }
    }

    sendCarUpdate(car) {
        if (this.connected && this.ws && this.gameState === 'racing') {
            this.ws.send(
                JSON.stringify({
                    type: 'car_update',
                    car: {
                        x: car.pos.x,
                        y: car.pos.y,
                        angle: car.angle,
                        vx: car.vel.x,
                        vy: car.vel.y,
                        speed: car.speed,
                    },
                })
            );
        }
    }

    sendLapUpdate(lap) {
        if (this.connected && this.ws) {
            this.ws.send(
                JSON.stringify({
                    type: 'lap_update',
                    lap: lap,
                })
            );
        }
    }

    updateConnectionStatus() {
        const statusEl = document.getElementById('connection-status');
        if (this.connected) {
            statusEl.textContent = 'Connected';
            statusEl.className = 'connection-status connected';
            // Update HUD status
            this.game.hud.updateMultiplayerStatus(
                'connected',
                this.otherPlayers.size + 1
            );
        } else {
            statusEl.textContent = 'Disconnected';
            statusEl.className = 'connection-status';
            // Update HUD status
            this.game.hud.updateMultiplayerStatus('disconnected', 0);
        }
    }

    renderOtherPlayers(ctx, camera) {
        // Render other players' cars
        const colors = [
            '#ff4444',
            '#44ff44',
            '#4444ff',
            '#ffff44',
            '#ff44ff',
            '#44ffff',
        ];
        let colorIndex = 0;

        this.otherPlayers.forEach((player) => {
            if (player.car) {
                ctx.save();

                // Apply camera transform - but don't double-apply
                // The transform is already applied in the main render function

                // Draw other player's car with different color
                ctx.translate(player.car.x, player.car.y);
                ctx.rotate(player.car.angle);

                // Different color for each player
                const playerColor = colors[colorIndex % colors.length];
                ctx.fillStyle = playerColor;
                ctx.fillRect(-10, -6, 20, 12);

                // Add a border to make it more visible
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1;
                ctx.strokeRect(-10, -6, 20, 12);

                ctx.restore();

                // Player name above car
                ctx.save();
                ctx.fillStyle = 'white';
                ctx.strokeStyle = 'black';
                ctx.lineWidth = 2;
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.strokeText(player.name, player.car.x, player.car.y - 20);
                ctx.fillText(player.name, player.car.x, player.car.y - 20);

                // Show lap count
                ctx.font = '10px Arial';
                ctx.strokeText(
                    `Lap ${player.lap}/3`,
                    player.car.x,
                    player.car.y - 8
                );
                ctx.fillText(
                    `Lap ${player.lap}/3`,
                    player.car.x,
                    player.car.y - 8
                );

                ctx.restore();
                colorIndex++;
            }
        });
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.connected = false;
        this.otherPlayers.clear();
    }
}
