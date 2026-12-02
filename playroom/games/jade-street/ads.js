window.JadeAds=(()=>{
  let instance=null,loaded=false,pending=null,placement="",timeoutId=0;
  const unitId=()=>window.JADE_AD_CONFIG?.rewardedUnitId||window.TAP_REWARDED_AD_UNIT_ID||"";
  const config=()=>window.JADE_AD_CONFIG||{};

  function clearPendingTimer(){
    clearTimeout(timeoutId);
    timeoutId=0;
  }

  function finish(watched){
    const resolve=pending;
    pending=null;
    loaded=false;
    clearPendingTimer();
    console.info(`[rewarded-ad] ${placement}: ${watched?"completed":"not-completed"}`);
    placement="";
    resolve?.(watched===true);
    // 播放完成后准备下一条；失败不影响游戏主流程。
    setTimeout(preload,400);
  }

  function getInstance(){
    if(instance)return instance;
    if(!window.tap?.createRewardedVideoAd||!unitId())return null;
    instance=window.tap.createRewardedVideoAd({adUnitId:unitId()});
    instance.onLoad(()=>{loaded=true});
    instance.onError(err=>{console.error("激励视频广告错误",err);if(pending)finish(false)});
    instance.onClose(res=>{if(pending)finish(res?.isEnded===true)});
    return instance;
  }

  function withTimeout(promise,ms,label){
    let timer;
    return Promise.race([
      promise,
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label)),ms)})
    ]).finally(()=>clearTimeout(timer));
  }

  async function preload(){
    const ad=getInstance();
    if(!ad)return false;
    if(loaded)return true;
    try{
      await withTimeout(ad.load(),config().loadTimeoutMs||12000,"rewarded-ad-load-timeout");
      loaded=true;
      return true;
    }catch(err){
      loaded=false;
      console.warn("激励视频预加载失败",err);
      return false;
    }
  }

  async function showRewarded(name){
    if(pending)return false;
    const ad=getInstance();
    if(!ad)return false;
    placement=name;
    return new Promise(async resolve=>{
      pending=resolve;
      timeoutId=setTimeout(()=>{
        console.warn("激励视频等待关闭超时",{placement});
        if(pending)finish(false);
      },config().showTimeoutMs||90000);
      try{
        if(!loaded)await withTimeout(ad.load(),config().loadTimeoutMs||12000,"rewarded-ad-load-timeout");
        loaded=true;
        await ad.show();
      }catch(err){
        console.error("激励视频展示失败",err);
        finish(false);
      }
    });
  }

  setTimeout(preload,800);
  return{
    preload,
    showRewarded,
    isConfigured:()=>Boolean(unitId()),
    isReady:()=>loaded,
    getStatus:()=>({configured:Boolean(unitId()),loaded,busy:Boolean(pending),placement})
  };
})();
