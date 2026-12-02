(() => {
  const config = () => window.LOTUS_AD_CONFIG || {};
  const mockEnabled = () => false;
  let instance = null;
  let loaded = false;
  let showing = false;

  const timeout = (promise, ms, message) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
  ]);

  function create() {
    if (instance) return instance;
    const unitId = config().rewardedUnitId;
    if (!unitId || typeof window.tap?.createRewardedVideoAd !== "function") return null;
    instance = window.tap.createRewardedVideoAd({adUnitId: unitId});
    instance.onLoad?.(() => { loaded = true; });
    instance.onError?.(error => {
      loaded = false;
      console.warn("[lotus rewarded ad]", error?.errCode, error?.errMsg || error);
    });
    return instance;
  }

  async function preload() {
    try {
      const ad = create();
      if (!ad || loaded || showing) return Boolean(ad && loaded);
      await timeout(Promise.resolve(ad.load()), config().loadTimeoutMs || 12000, "rewarded-ad-load-timeout");
      loaded = true;
      return true;
    } catch (_) {
      loaded = false;
      return false;
    }
  }

  function mockShow() {
    return new Promise(resolve => {
      const complete = window.confirm("广告流程测试：\n确定＝模拟完整观看\n取消＝模拟中途关闭");
      setTimeout(() => resolve(complete), 250);
    });
  }

  async function showRewarded(placement = "tool-trial") {
    if (showing) return false;
    if (mockEnabled()) return mockShow();
    const ad = create();
    if (!ad) throw new Error("rewarded-ad-not-configured");
    showing = true;
    try {
      if (!loaded) {
        await timeout(Promise.resolve(ad.load()), config().loadTimeoutMs || 12000, "rewarded-ad-load-timeout");
        loaded = true;
      }
      let onClose;
      let watched;
      try {
        watched = await timeout(new Promise((resolve, reject) => {
          onClose = result => resolve(result?.isEnded === true);
          ad.onClose?.(onClose);
          loaded = false;
          Promise.resolve(ad.show()).catch(reject);
        }), config().closeTimeoutMs || 90000, "rewarded-ad-close-timeout");
      } finally {
        ad.offClose?.(onClose);
      }
      console.info(`[lotus rewarded ad] ${placement}: ${watched ? "completed" : "not-completed"}`);
      return watched;
    } finally {
      showing = false;
    }
  }

  window.LotusAds = {preload, showRewarded, isConfigured: () => Boolean(config().rewardedUnitId)};
  window.requestRewardedToolUnlock = async ({placement} = {}) => ({
    isEnded: await showRewarded(placement)
  });
  addEventListener("load", () => { void preload(); }, {once: true});
})();
