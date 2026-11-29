'use strict';
// Keyboard controller: a press moves immediately, holding repeats smoothly.
// Unlike native key-repeat, this has predictable timing across browsers.
const ChuckControls = (() => {
    const DIRECTIONS = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0]
    };
    const held = [];
    const INITIAL_REPEAT_MS = 145;
    const REPEAT_MS = 115;
    let nextMove = 0;
    function reset() {
        held.length = 0;
        nextMove = 0;
    }
    function onKeyDown(event) {
        if (event.target instanceof HTMLInputElement ||
            event.target instanceof HTMLTextAreaElement)
            return;
        const direction = DIRECTIONS[event.code];
        if (direction) {
            event.preventDefault();
            if (lockedByModal || held.includes(event.code))
                return;
            held.push(event.code);
            tryMove(...direction); // Zero initial movement delay.
            nextMove = performance.now() + INITIAL_REPEAT_MS;
        }
        if (event.code === 'Escape' && !overlay.hidden && challenge && !submitting) {
            reset();
            hide();
            challenge = null;
        }
    }
    function onKeyUp(event) {
        const index = held.indexOf(event.code);
        if (index !== -1)
            held.splice(index, 1);
        if (!held.length)
            nextMove = 0;
    }
    function update(time) {
        if (lockedByModal || !held.length || time < nextMove)
            return;
        const direction = DIRECTIONS[held[held.length - 1]];
        if (direction)
            tryMove(...direction);
        nextMove = time + REPEAT_MS;
    }
    function init() {
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', reset);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden)
                reset();
        });
    }
    return { init, update, reset };
})();
