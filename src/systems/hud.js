export class HUD {
    constructor() {
        this.speedEl = document.getElementById('speed');
        this.lapEl = document.getElementById('lap');
        this.timeEl = document.getElementById('time');

        // Add multiplayer status element
        this.createMultiplayerStatus();
    }

    createMultiplayerStatus() {
        // Check if multiplayer status element already exists
        if (document.getElementById('mp-status')) return;

        const mpStatus = document.createElement('div');
        mpStatus.id = 'mp-status';
        mpStatus.style.cssText = `
            position: fixed;
            top: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 5px 10px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            z-index: 999;
        `;
        mpStatus.textContent = 'Multiplayer: Connecting...';
        document.body.appendChild(mpStatus);
    }

    updateMultiplayerStatus(status, playerCount = 0) {
        const mpStatusEl = document.getElementById('mp-status');
        if (mpStatusEl) {
            if (status === 'connected') {
                mpStatusEl.textContent = `Multiplayer: ${playerCount} player(s) online`;
                mpStatusEl.style.background = 'rgba(0, 100, 0, 0.7)';
            } else if (status === 'disconnected') {
                mpStatusEl.textContent = 'Multiplayer: Disconnected';
                mpStatusEl.style.background = 'rgba(100, 0, 0, 0.7)';
            } else {
                mpStatusEl.textContent = 'Multiplayer: Connecting...';
                mpStatusEl.style.background = 'rgba(100, 100, 0, 0.7)';
            }
        }
    }

    update({ speed, lap, lapsToWin, time, state }) {
        this.speedEl.textContent = `Speed: ${speed.toFixed(0)} / 400`;
        this.lapEl.textContent = `Lap: ${lap}/${lapsToWin}`;
        this.timeEl.textContent = `Time: ${time.toFixed(2)}`;
        if (state === 'won') {
            this.timeEl.textContent += ' (WIN)';
        } else if (state === 'lost') {
            this.timeEl.textContent += ' (LOSE)';
        }
    }
}
