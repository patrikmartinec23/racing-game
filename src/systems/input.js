export class Input {
    constructor() {
        this.keys = new Set();
        window.addEventListener(
            'keydown',
            (e) => {
                const k = e.key.toLowerCase();
                if (
                    [
                        'arrowup',
                        'w',
                        'arrowdown',
                        's',
                        'arrowleft',
                        'a',
                        'arrowright',
                        'd',
                    ].includes(k)
                ) {
                    e.preventDefault();
                }
                this.keys.add(k);
            },
            { passive: false }
        );
        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.key.toLowerCase());
        });

        // touch flags
        this.touch = { up: false, down: false, left: false, right: false };
    }

    setTouch(dir, pressed) {
        this.touch[dir] = pressed;
    }

    get up() {
        return this.touch.up || this.keys.has('arrowup') || this.keys.has('w');
    }
    get down() {
        return (
            this.touch.down || this.keys.has('arrowdown') || this.keys.has('s')
        );
    }
    get left() {
        return (
            this.touch.left || this.keys.has('arrowleft') || this.keys.has('a')
        );
    }
    get right() {
        return (
            this.touch.right ||
            this.keys.has('arrowright') ||
            this.keys.has('d')
        );
    }
}
