// TapTap/Dirichlet 正式激励视频推广位。平台启动前注入的值优先，便于换环境。
window.LOTUS_AD_CONFIG = Object.freeze({
  rewardedUnitId: window.TAP_REWARDED_AD_UNIT_ID || "1078070",
  loadTimeoutMs: 12000,
  closeTimeoutMs: 90000
});
