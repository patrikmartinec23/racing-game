export class Track {
    constructor() {
        // Large world for scrolling camera
        this.worldWidth = 2560;
        this.worldHeight = 1440;
        this.tile = 32;

        this.trackCanvas = document.createElement('canvas');
        this.trackCanvas.width = this.worldWidth;
        this.trackCanvas.height = this.worldHeight;
        this.trackCtx = this.trackCanvas.getContext('2d', {
            willReadFrequently: true,
        });
        this.trackCtx.imageSmoothingEnabled = false;

        // F1-inspired layout, scaled up - MONZA STYLE!
        // Start on the centered track, facing right
        this.start = { x: 800, y: 300, angle: 0 };
        this.buildTrack();

        // Build collision mask (road = 1, grass = 0)
        const img = this.trackCtx.getImageData(
            0,
            0,
            this.worldWidth,
            this.worldHeight
        ).data;
        this.roadMask = new Uint8Array(this.worldWidth * this.worldHeight);
        for (let py = 0; py < this.worldHeight; py++) {
            for (let px = 0; px < this.worldWidth; px++) {
                const idx = (py * this.worldWidth + px) * 4;
                const r = img[idx],
                    g = img[idx + 1],
                    b = img[idx + 2];
                const roadish =
                    r > 65 && r < 85 && g > 65 && g < 85 && b > 65 && b < 85;
                this.roadMask[py * this.worldWidth + px] = roadish ? 1 : 0;
            }
        }

        // Lap detection
        this.lap = 0;
        this.prevCross = false;
        // Update checkpoints for challenging track with LONGER chicanes
        this.checkpoints = [
            // start/finish line at main straight
            { x1: 798, y1: 250, x2: 798, y2: 350, type: 'start' },
            // midpoint at the EXTENDED bottom right chicane complex
            { x1: 1700, y1: 1110, x2: 1750, y2: 1210, type: 'mid' },
        ];
        this.lastPassed = new Set();
    }

    resetLaps() {
        this.lap = 0;
        this.prevCross = false;
        this.lastPassed.clear();
        this._lastPos = undefined;
    }

    buildTrack() {
        // Track width in px (for kerb offset etc) - make it wider for better kerb placement
        const trackWidth = 140;
        const ctx = this.trackCtx;
        const w = this.worldWidth;
        const h = this.worldHeight;

        // background grass
        ctx.fillStyle = '#184a2c';
        ctx.fillRect(0, 0, w, h);

        // grid for pixel look
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        for (let x = 0; x < w; x += this.tile) {
            ctx.beginPath();
        }
        // CHALLENGING DRIVER'S TRACK - With LONGER chicanes and narrow sections!
        const pts = [
            { x: 800, y: 300 }, // start straight
            { x: 1000, y: 285 }, // build speed on straight
            { x: 1200, y: 270 }, // approach first long corner
            { x: 1380, y: 280 }, // long sweeping right entry
            { x: 1520, y: 320 }, // continuing the sweep
            { x: 1640, y: 380 }, // still turning right
            { x: 1720, y: 460 }, // long corner continues
            { x: 1780, y: 560 }, // apex of long right
            { x: 1800, y: 680 }, // exit still turning
            { x: 1790, y: 800 }, // straightening out
            { x: 1760, y: 920 }, // approach MASSIVE chicane complex
            { x: 1700, y: 1020 }, // chicane left entry
            { x: 1400, y: 1150 }, // MUCH further left - FORCED to turn!
            { x: 1750, y: 1280 }, // now go WAY right - BIG distance!
            { x: 1500, y: 1360 }, // final left and exit to back section
            { x: 1350, y: 1380 }, // long back straight
            { x: 1200, y: 1370 }, // continue straight
            { x: 1050, y: 1350 }, // approach left complex
            { x: 900, y: 1320 }, // long left entry
            { x: 780, y: 1260 }, // continuing left
            { x: 680, y: 1180 }, // still in long left
            { x: 600, y: 1080 }, // left apex
            { x: 550, y: 960 }, // left continues
            { x: 520, y: 840 }, // NEW MASSIVE CHICANE COMPLEX! Left entry
            { x: 750, y: 720 }, // chicane WAY right - big distance!
            { x: 450, y: 600 }, // chicane WAY left again - huge gap!
            { x: 650, y: 480 }, // final right - can't cut corners!
            { x: 650, y: 380 }, // exit chicane complex
            { x: 720, y: 320 }, // approach start
            { x: 780, y: 290 }, // final turn to start
        ];

        // Draw the main road surface (track) - use stroke method for clean edges
        ctx.save();
        ctx.strokeStyle = '#4a4a4a'; // asphalt gray color
        ctx.lineWidth = trackWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Draw main track path
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // NO COLLISION WALLS - Pure racing with grass as the only obstacle!

        // start/finish checkers (visual only, not used for surface detection)
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < pts.length; i++) {
            const p0 = pts[i];
            const p1 = pts[(i + 1) % pts.length];
            // Tangent vector from p0 to p1
            const tx = p1.x - p0.x;
            const ty = p1.y - p0.y;
            const tlen = Math.hypot(tx, ty) || 1;
            // Perpendicular inward normal (right-hand rule, so -ty, tx)
            const nx = -ty / tlen;
            const ny = tx / tlen;
            // Offset from p0 and p1
            const in0 = {
                x: p0.x + nx * (trackWidth / 2 - 10),
                y: p0.y + ny * (trackWidth / 2 - 10),
            };
            const in1 = {
                x: p1.x + nx * (trackWidth / 2 - 10),
                y: p1.y + ny * (trackWidth / 2 - 10),
            };
            ctx.moveTo(in0.x, in0.y);
            ctx.lineTo(in1.x, in1.y);
        }
        ctx.stroke();
        // Start/finish line checkers at the new track position
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 16; i++) {
            if (i % 2 === 0) ctx.fillRect(796, 250 + i * 8, 12, 8);
        }
    }

    isRoad(x, y) {
        const px = x | 0;
        const py = y | 0;
        if (px < 0 || py < 0 || px >= this.worldWidth || py >= this.worldHeight)
            return false;
        return this.roadMask[py * this.worldWidth + px] === 1;
    }

    isWall(x, y) {
        const px = x | 0;
        const py = y | 0;
        if (px < 0 || py < 0 || px >= this.worldWidth || py >= this.worldHeight)
            return true; // Out of bounds = wall
        const p = this.trackCtx.getImageData(px, py, 1, 1).data;
        // Wall: dark red #8B0000 ~ rgb(139, 0, 0)
        return p[0] > 120 && p[0] < 160 && p[1] < 20 && p[2] < 20;
    }

    getSurface(x, y) {
        const px = x | 0;
        const py = y | 0;
        if (px < 0 || py < 0 || px >= this.worldWidth || py >= this.worldHeight)
            return 'grass';
        // Ignore finish line area for slowdown (return road) - FIXED coordinates!
        if (px >= 796 && px <= 808 && py >= 250 && py <= 350) return 'road';
        const p = this.trackCtx.getImageData(px, py, 1, 1).data;
        // kerb: #b33 ~ rgb(179,51,51)
        if (
            p[0] > 150 &&
            p[0] < 200 &&
            p[1] > 30 &&
            p[1] < 80 &&
            p[2] > 30 &&
            p[2] < 80
        )
            return 'kerb';
        // road: #4a4a4a (asphalt gray)
        if (
            p[0] > 65 &&
            p[0] < 85 &&
            p[1] > 65 &&
            p[1] < 85 &&
            p[2] > 65 &&
            p[2] < 85
        )
            return 'road';
        return 'grass';
    }

    static crosses(ax, ay, bx, by, cx, cy, dx, dy) {
        const det = (x1, y1, x2, y2, x3, y3) =>
            (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
        const d1 = det(ax, ay, bx, by, cx, cy);
        const d2 = det(ax, ay, bx, by, dx, dy);
        const d3 = det(cx, cy, dx, dy, ax, ay);
        const d4 = det(cx, cy, dx, dy, bx, by);
        return (
            ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
            ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
        );
    }

    updateLapLogic(car) {
        if (!this._lastPos) this._lastPos = { x: car.pos.x, y: car.pos.y };
        const ax = this._lastPos.x,
            ay = this._lastPos.y;
        const bx = car.pos.x,
            by = car.pos.y;

        let passedStart = false;
        let passedMid = false;

        for (const cp of this.checkpoints) {
            if (Track.crosses(ax, ay, bx, by, cp.x1, cp.y1, cp.x2, cp.y2)) {
                if (cp.type === 'start') passedStart = true;
                if (cp.type === 'mid') passedMid = true;
            }
        }

        if (passedStart) {
            // Only count lap if mid checkpoint was passed (prevents cheating)
            if (this.lastPassed.has('mid')) {
                this.lap += 1;
                this.lastPassed.clear();
            }
            this._lastPos = { x: bx, y: by };
            return 'lap';
        }

        if (passedMid) this.lastPassed.add('mid');
        this._lastPos = { x: bx, y: by };
        return 'none';
    }

    render(ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.trackCanvas, 0, 0);
    }
}
