import { Game } from './systems/game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);

function loop(ts) {
    game.update(ts);
    game.render();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'r') game.reset();
    if (e.key.toLowerCase() === 'c') game.toggleCamera();
});

// Touch controls
function bindHold(btn, onDown, onUp) {
    const start = (e) => {
        e.preventDefault();
        onDown();
    };
    const end = (e) => {
        e.preventDefault();
        onUp();
    };
    btn.addEventListener('touchstart', start, { passive: false });
    btn.addEventListener('touchend', end, { passive: false });
    btn.addEventListener('touchcancel', end, { passive: false });
    btn.addEventListener('mousedown', start);
    btn.addEventListener('mouseup', end);
    btn.addEventListener('mouseleave', end);
}

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnAccel = document.getElementById('btn-accel');
const btnBrake = document.getElementById('btn-brake');

if (btnLeft && btnRight && btnAccel && btnBrake) {
    bindHold(
        btnLeft,
        () => game.input.setTouch('left', true),
        () => game.input.setTouch('left', false)
    );
    bindHold(
        btnRight,
        () => game.input.setTouch('right', true),
        () => game.input.setTouch('right', false)
    );
    bindHold(
        btnAccel,
        () => game.input.setTouch('up', true),
        () => game.input.setTouch('up', false)
    );
    bindHold(
        btnBrake,
        () => game.input.setTouch('down', true),
        () => game.input.setTouch('down', false)
    );
}
