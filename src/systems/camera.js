export class Camera {
    constructor(viewW, viewH) {
        this.view = { x: 0, y: 0, w: viewW, h: viewH };
    }

    setView(x, y, w, h) {
        this.view.x = x;
        this.view.y = y;
        this.view.w = w;
        this.view.h = h;
    }

    follow(x, y, worldW, worldH, smooth = 0) {
        // center camera on target
        const targetX = Math.round(x - this.view.w / 2);
        const targetY = Math.round(y - this.view.h / 2);

        if (smooth > 0) {
            this.view.x += (targetX - this.view.x) * smooth;
            this.view.y += (targetY - this.view.y) * smooth;
        } else {
            this.view.x = targetX;
            this.view.y = targetY;
        }
        // clamp to world bounds
        this.view.x = Math.max(
            0,
            Math.min(this.view.x, Math.max(0, worldW - this.view.w))
        );
        this.view.y = Math.max(
            0,
            Math.min(this.view.y, Math.max(0, worldH - this.view.h))
        );
    }
}
