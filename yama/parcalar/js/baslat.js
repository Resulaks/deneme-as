/* Başlangıç: verileri yükler, Firebase'i başlatır, ekranı çizer, zamanlayıcıları kurar (en son yüklenir) */
PRODS=defProds();
loadLocal();
loadShopLocal();
loadAdsLocal();
loadLoyLocal();
if(FBON()){PRODS=prodCacheLoad()||[];loadFbCaches()}
myLoad();
build();
initStore();
if(FBON()){if(!DB)pFallback();else setTimeout(pFallback,8000)}
HRSOK=!FBON();
trkWatch();
trkRender();
orbtn();
modeIcon();
applyClosed();
setInterval(alarmTick,ALARM_MS);
$("minc").textContent=mincTxt();
/* ===== Çerez onayı: kabul / kabul etmiyorum; kabul etmeyenler (ayarlıysa) siteyi kullanamaz ===== */
var ckAdm=/^\/admin\/?$/i.test(location.pathname);
ckInit();
ckUI();
setInterval(ckUI,2000);
$("q").addEventListener("input",function(){clearTimeout(window._qt);window._qt=setTimeout(render,160)});
render();
upd();
updateChip();
window.addEventListener("popstate",admRoute);
admHideBtns();
if(admPath()){
  var rbm=document.createElement("meta");rbm.name="robots";rbm.content="noindex,nofollow";document.head.appendChild(rbm);
  openAdmin();
}
