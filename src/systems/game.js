import { Input } from './input.js';
import { Track } from './track.js';
import { Car } from './vehicle.js';
import { Camera } from './camera.js';
import { HUD } from './hud.js';
import { MultiplayerClient } from './multiplayer.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.input = new Input();
        this.track = new Track();
        this.car = new Car(
            this.track.start.x,
            this.track.start.y,
            this.track.start.angle
        );
        this.hud = new HUD();
        this.camera = new Camera(canvas.width, canvas.height);
        this.multiplayer = new MultiplayerClient(this);

        this.state = 'playing'; // 'playing' | 'won' | 'lost'
        this.lapsToWin = 3;
        this.timeStart = performance.now();
        this.lastTs = performance.now();
        this.accum = 0;
        this.fixedDt = 1000 / 60; // ms
        this.useScrollingCamera = false; // start single-screen
        this.lastCarUpdate = 0;

        this.reset(false);
    }

    reset(hard = true) {
        this.car.reset(
            this.track.start.x,
            this.track.start.y,
            this.track.start.angle
        );
        this.track.resetLaps();
        this.state = 'playing';
        if (hard) this.timeStart = performance.now();
    }

    toggleCamera() {
        this.useScrollingCamera = !this.useScrollingCamera;
    }

    update(ts) {
        let dt = ts - this.lastTs; // ms
        this.lastTs = ts;
        this.accum += dt;

        while (this.accum >= this.fixedDt) {
            const dtSec = this.fixedDt / 1000;
            if (this.state === 'playing') {
                this.car.update(this.input, this.track, dtSec);
                const lapResult = this.track.updateLapLogic(this.car);
                if (lapResult === 'wrong-way') this.state = 'lost';
                else if (lapResult === 'lap') {
                    // Send lap update to multiplayer
                    this.multiplayer.sendLapUpdate(this.track.lap);
                    if (this.track.lap >= this.lapsToWin) this.state = 'won';
                }
            }
            this.accum -= this.fixedDt;
        }

        // Send car position updates to other players (throttled to 20fps)
        if (ts - this.lastCarUpdate > 50) {
            this.multiplayer.sendCarUpdate(this.car);
            this.lastCarUpdate = ts;
        }

        // camera
        if (this.useScrollingCamera) {
            this.camera.follow(
                this.car.pos.x,
                this.car.pos.y,
                this.track.worldWidth,
                this.track.worldHeight,
                0.15
            );
        } else {
            this.camera.setView(0, 0, this.canvas.width, this.canvas.height);
        }

        // HUD
        const elapsed = (ts - this.timeStart) / 1000;
        this.hud.update({
            speed: Math.abs(this.car.vel) * 60, // pixels/s
            lap: this.track.lap,
            lapsToWin: this.lapsToWin,
            time: elapsed,
            state: this.state,
        });
    }

    render() {
        const ctx = this.ctx;
        ctx.imageSmoothingEnabled = false;

        // clear
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.save();
        // apply camera transform
        ctx.translate(-this.camera.view.x, -this.camera.view.y);

        // draw track
        this.track.render(ctx);

        // draw other players
        this.multiplayer.renderOtherPlayers(ctx, this.camera.view);

        // draw car
        this.car.render(ctx);

        ctx.restore();

        // overlay HUD messages
        if (this.state === 'won' || this.state === 'lost') {
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.fillStyle = '#fff';
            ctx.font = '20px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
                this.state === 'won' ? 'You Win!' : 'You Lose!',
                this.canvas.width / 2,
                this.canvas.height / 2
            );
            ctx.restore();
        }
    }
}
