const START_BALLS = 30;
const FALLING_BUTTONS = new Set(['1', '2', '3', '4', '5', '6', '16', '17']);
const FIXED_OBSTACLES = new Set(['11', '12', '13', '20']);
const POWER_UPS = new Set(['7', '8', '9', '21', '24']);
const EFFECTS = new Set(['stage_horlineAni', 'stage_verlineAni', 'stage_bomblineAni']);
const FALLING_EFFECTS = new Set(['stage_horlineAni', 'stage_bomblineAni']);

function isFallingButton(name) { return FALLING_BUTTONS.has(name); }
function isFixedObstacle(name) { return FIXED_OBSTACLES.has(name); }
function isPowerUp(name) { return POWER_UPS.has(name); }
function isEffect(name) { return EFFECTS.has(name); }
function fallsAfterShot(name) {
    return isFallingButton(name) || isPowerUp(name) || FALLING_EFFECTS.has(name);
}
function isBoardObject(name) {
    return isFallingButton(name) || isFixedObstacle(name) || isPowerUp(name) || isEffect(name);
}

module.exports = { START_BALLS, isFallingButton, isFixedObstacle, isPowerUp, fallsAfterShot, isBoardObject };
