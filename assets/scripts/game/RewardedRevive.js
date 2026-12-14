// Leave empty until this game's approved WeChat rewarded-video ad unit exists.
const REVIVE_AD_UNIT_ID = '';

function createProvider(runtime, adUnitId) {
    let instance;
    let pending;
    const canOffer = () => Boolean(adUnitId && runtime && typeof runtime.createRewardedVideoAd === 'function');

    function finish(play, result) {
        if (!play || pending !== play) return;
        pending = null;
        play.resolve(result);
    }

    function getInstance() {
        if (instance) return instance;
        const ad = runtime.createRewardedVideoAd({ adUnitId });
        ad.onClose(result => {
            if (pending && pending.acceptClose) {
                finish(pending, result && result.isEnded === true ? 'complete' : 'skipped');
            }
        });
        ad.onError(() => finish(pending, 'unavailable'));
        instance = ad;
        return ad;
    }

    function request() {
        if (!canOffer()) return Promise.resolve('unavailable');
        if (pending) return Promise.resolve('busy');
        return new Promise(resolve => {
            const play = pending = { resolve, acceptClose: false };
            // An old callback or a network failure must never count as completed viewing.
            Promise.resolve().then(() => getInstance().load()).then(() => {
                if (pending !== play) return;
                play.acceptClose = true;
                return instance.show();
            }).catch(() => finish(play, 'unavailable'));
        });
    }
    return { canOffer, request };
}

const provider = createProvider(typeof wx === 'undefined' ? null : wx, REVIVE_AD_UNIT_ID);
module.exports = { canOffer: provider.canOffer, request: provider.request, createProvider };
