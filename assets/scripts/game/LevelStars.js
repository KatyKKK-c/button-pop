// Add per-level three-star targets only after playtesting. An untuned level
// awards one completion star and keeps the best clean round count for later.
const THREE_STAR_ROUNDS = Object.freeze({
    1: 1, // Three clean WeChat simulator samples: 1, 1, 1 rounds.
});
const STORAGE_KEY = 'niukou_level_results_v1';
const NO_RESULT = Object.freeze({ stars: 0, bestRounds: null });

function roundTargets(level) {
    const three = THREE_STAR_ROUNDS[level];
    return Number.isSafeInteger(three) && three > 0 ? { three, two: Math.ceil(three * 1.5) } : null;
}

function starsForClear(rounds, targets, assisted = false) {
    if (!Number.isSafeInteger(rounds) || rounds <= 0) return 0;
    if (assisted || !targets) return 1;
    return rounds <= targets.three ? 3 : rounds <= targets.two ? 2 : 1;
}

function readResults(storage) {
    try {
        const data = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (_) {
        return {};
    }
}

function getBest(data, level) {
    const value = data[level];
    if (!value || !Number.isSafeInteger(value.stars) || value.stars < 1 || value.stars > 3) return NO_RESULT;
    const bestRounds = Number.isSafeInteger(value.bestRounds) && value.bestRounds > 0 ? value.bestRounds : null;
    return { stars: Math.max(value.stars, starsForClear(bestRounds, roundTargets(level))), bestRounds };
}

function recordClear(storage, level, rounds, assisted = false) {
    const stars = starsForClear(rounds, roundTargets(level), assisted);
    if (!stars || !Number.isSafeInteger(level) || level <= 0) return { stars: 0, saved: false };
    const data = readResults(storage);
    const best = getBest(data, level);
    data[level] = {
        stars: Math.max(best.stars, stars),
        bestRounds: assisted ? best.bestRounds : Math.min(best.bestRounds || rounds, rounds),
    };
    try {
        storage.setItem(STORAGE_KEY, JSON.stringify(data));
        return { stars, saved: true };
    } catch (_) {
        return { stars, saved: false };
    }
}

module.exports = { roundTargets, starsForClear, readResults, getBest, recordClear };
