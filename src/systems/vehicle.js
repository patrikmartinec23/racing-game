export class Car {
    constructor(x, y, angle = 0) {
        this.pos = { x, y };
        this.angle = angle; // right
        this.vel = 0;
        this.lastValid = { x: x, y: y };
        this.isLocalPlayer = true; // Default to true, can be set to false for other players
        // tuning (all px/s or px/s^2) - F1-style performance!
        this.maxSpeed = 300; // px/s (F1 top speed)
        this.accel = 200; // px/s^2 (rocket acceleration!)
        this.brake = 500; // px/s^2 (F1-level braking power!)
        this.friction = 0.04;
        this.turnRate = 0.05; // radians per frame at speed
    }

    reset(x, y, angle = 0) {
        this.pos.x = x;
        this.pos.y = y;
        this.angle = angle;
        this.vel = 0;
        this.lastValid = { x: x, y: y };
    }

    update(input, track, dt) {
        // dt in seconds, all units px/s
        let accel = this.accel * dt;
        let brake = this.brake * dt;
        let friction = this.friction * dt * 60;
        let turnRate = this.turnRate * dt * 60;

        if (input.up) this.vel += accel;
        if (input.down) this.vel -= brake;

        // friction
        if (this.vel > 0) this.vel = Math.max(0, this.vel - friction);
        else if (this.vel < 0) this.vel = Math.min(0, this.vel + friction);

        // clamp speed
        this.vel = Math.max(
            -this.maxSpeed / 2,
            Math.min(this.vel, this.maxSpeed)
        );

        // steering more effective at higher speeds
        // Fix reverse steering: when going backwards, invert steering direction
        const speedFactor = Math.min(1, Math.abs(this.vel) / this.maxSpeed);
        const steeringDirection = this.vel >= 0 ? 1 : -1; // Reverse steering when going backwards
        if (input.left)
            this.angle -= turnRate * speedFactor * steeringDirection;
        if (input.right)
            this.angle += turnRate * speedFactor * steeringDirection;

        // integrate (dt in seconds, vel in px/s)
        const nx = this.pos.x + Math.cos(this.angle) * this.vel * dt;
        const ny = this.pos.y + Math.sin(this.angle) * this.vel * dt;

        // surface type and wall collision
        const surface = track.getSurface(nx, ny);
        let slow = 1;
        if (surface === 'grass') slow = 0.35;
        if (surface === 'kerb') slow = 0.85;

        // WALL COLLISION - Check if we hit the dark red walls!
        const isWall = track.isWall(nx, ny);
        if (isWall) {
            // CRASH! Bounce back and lose speed dramatically
            this.pos.x = this.lastValid.x;
            this.pos.y = this.lastValid.y;
            this.vel *= 0.1; // Lose 90% of speed when hitting wall
            return; // Don't update position
        }

        // Store valid position before moving
        this.lastValid.x = this.pos.x;
        this.lastValid.y = this.pos.y;

        this.pos.x = nx;
        this.pos.y = ny;
        this.vel *= slow;
    }

    render(ctx) {
        // BIGGER pixel car 20x12 with orientation (2x bigger!)
        ctx.save();
        ctx.translate(this.pos.x, this.pos.y);
        ctx.rotate(this.angle);

        // body - 2x bigger
        ctx.fillStyle = '#ff4444';
        ctx.fillRect(-10, -6, 20, 12);
        // cockpit - 2x bigger
        ctx.fillStyle = '#222';
        ctx.fillRect(-4, -4, 8, 8);
        // wheels - 2x bigger
        ctx.fillStyle = '#111';
        ctx.fillRect(-10, -6, 4, 12);
        ctx.fillRect(6, -6, 4, 12);

        // Add a subtle glow effect for the player's car in multiplayer
        ctx.restore();
    }
}
