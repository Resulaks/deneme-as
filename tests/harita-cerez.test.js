// Yedek harita (Google çalışmazsa OpenStreetMap), konumdan alan doldurma ve çerez onayı
process.env.TZ = "Europe/Istanbul";
const test = require("node:test");
const assert = require("node:assert/strict");
const { make, open24 } = require("./harness");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (w, id) => w.document.getElementById(id);

// ---- sahte Leaflet (OpenStreetMap)
function sahteLeaflet(w) {
  w.L = {
    map: () => { const m = { z: 6, c: null, h: {}, setView(c, z) { m.c = c; m.z = z; return m; }, getZoom: () => m.z, setZoom(z) { m.z = z; }, on(ev, fn) { m.h[ev] = fn; }, remove() { m.removed = true; }, invalidateSize() {} }; w.__lfMap = m; return m; },
    tileLayer: () => ({ addTo() {} }), circle: () => ({ addTo() {} }), circleMarker: () => ({ addTo() {} }),
    marker: (ll) => { let cur = { lat: ll[0], lng: ll[1] }; const mk = { h: {}, addTo() { return mk; }, on(ev, fn) { mk.h[ev] = fn; }, getLatLng: () => cur, setLatLng(a) { cur = { lat: a[0], lng: a[1] }; } }; w.__lfMk = mk; return mk; },
  };
}
// ---- sahte Google Haritalar
function sahteGoogle(w, geocodeDurum) {
  w.google = { maps: {
    Map: function () { this.setCenter = function (c) { this.center = c; }; this.setZoom = function () {}; this.addListener = function () {}; },
    Marker: function (o) { this.pos = o.position; this.setPosition = function (p) { this.pos = { lat: typeof p.lat === "function" ? p.lat() : p.lat, lng: typeof p.lng === "function" ? p.lng() : p.lng }; }; this.getPosition = function () { const p = this.pos; return { lat: () => p.lat, lng: () => p.lng }; }; this.addListener = function () {}; },
    Circle: function () {}, SymbolPath: { CIRCLE: 0 },
    Geocoder: function () { this.geocode = function (req, cb) { cb([], geocodeDurum || "ZERO_RESULTS"); }; },
  } };
}
// ---- OSM ters geocode cevabı (Nominatim)
function osmCevap(w) {
  w.fetch = async (u) => ({ json: async () => String(u).includes("/reverse") ? { address: { road: "Cumhuriyet Caddesi", suburb: "Yeni Mahallesi", town: "Yağlıdere", house_number: "12", state: "Giresun" } } : (String(u).includes("overpass") ? { elements: [] } : []) });
}
function sepetVeAdim2(w) {
  open24(w); w.cart = []; w.openItem(0, 0); w.addCur(); w.cart[0].u = 300; w.save && w.save(); w.upd && w.upd();
  w.ADDR = Object.assign({}, w.BLANK, { nm: "Ali Veli", ph: "05321234567" }); w.openCart(); w.goPay();
}
const onayli = (w) => w.localStorage.setItem("cck", JSON.stringify({ a: 1, t: Date.now() }));

// ===================== YEDEK HARİTA =====================
test("Google anahtarı yoksa OpenStreetMap haritası açılır", async () => {
  const w = make(); sahteLeaflet(w); sepetVeAdim2(w); w.GKEY = "";
  await w.openMap("addr", "c_");
  assert.equal(w.MAP.__leaf, true); assert.ok(w.MK); assert.equal($(w, "ov5").style.display, "flex");
  assert.doesNotMatch($(w, "mapbox").innerHTML, /yüklenemedi|hata/i);
});
test("Google betiği yüklenemezse (zaman aşımı) OpenStreetMap'e düşer", async () => {
  const w = make(); sahteLeaflet(w); sepetVeAdim2(w); w.GKEY = "AIzaTEST"; w.__gmTimeout = 30;
  await w.openMap("addr", "c_"); assert.equal(w.MAP.__leaf, true);
});
test("Google yetki/kota hatası verdiyse (GAUTH) OpenStreetMap açılır", async () => {
  const w = make(); sahteLeaflet(w); sepetVeAdim2(w); w.GKEY = "AIzaTEST"; w.GAUTH = true;
  await w.openMap("addr", "c_"); assert.equal(w.MAP.__leaf, true);
});
test("Google çalışıyorsa Google haritası kullanılır (yedeğe geçilmez)", async () => {
  const w = make(); sahteLeaflet(w); sahteGoogle(w); sepetVeAdim2(w); w.GKEY = "AIzaTEST";
  await w.openMap("addr", "c_"); assert.ok(w.MAP && !w.MAP.__leaf); assert.equal(w.__lfMap, undefined);
});
test("harita açıkken Google yetki hatası gelirse aynı konumda OpenStreetMap'e geçilir", async () => {
  const w = make(); sahteLeaflet(w); sahteGoogle(w); osmCevap(w); sepetVeAdim2(w); w.GKEY = "AIzaTEST";
  await w.openMap("addr", "c_"); w.MK.setPosition({ lat: 40.9123, lng: 38.7011 });
  w.gm_authFailure(); await bekle(60);
  assert.equal(w.MAP.__leaf, true); const p = w.mkLL();
  assert.ok(Math.abs(p.lat - 40.9123) < 1e-9 && Math.abs(p.lng - 38.7011) < 1e-9, "konum korunmadı");
  assert.equal(w.GAUTH, true);
});
test("OpenStreetMap haritasında dokunma/sürükleme işaretçiyi taşır", async () => {
  const w = make(); sahteLeaflet(w); sepetVeAdim2(w); w.GKEY = "";
  await w.openMap("addr", "c_"); w.__lfMap.h.click({ latlng: { lat: 40.95, lng: 38.75 } });
  assert.ok(Math.abs(w.mkLL().lat - 40.95) < 1e-9);
  w.__lfMk.setLatLng([40.96, 38.76]); w.__lfMk.h.dragend(); assert.ok(Math.abs(w.mkLL().lat - 40.96) < 1e-9);
});
test("seçilen konumdan ilçe, mahalle, sokak ve bina otomatik dolar (OpenStreetMap)", async () => {
  const w = make(); sahteLeaflet(w); osmCevap(w); sepetVeAdim2(w); w.GKEY = "";
  await w.openMap("addr", "c_"); w.__lfMap.h.click({ latlng: { lat: 40.9123, lng: 38.7011 } });
  w.mapUse(); await bekle(150);
  assert.equal(w.ADDR.src, "pin"); assert.ok(Math.abs(w.ADDR.lat - 40.9123) < 1e-9);
  assert.equal($(w, "c_ilce").value, "Yağlıdere"); assert.equal($(w, "c_mah").value, "Yeni");
  assert.equal($(w, "c_sok").value, "Cumhuriyet Caddesi"); assert.equal($(w, "c_bina").value, "12");
  assert.equal($(w, "c_nm").value, "Ali Veli");                              // yazılan ad korunur
});
test("Google yüklenemese bile konumdan adres doldurma çalışır (OpenStreetMap ters geocode)", async () => {
  const w = make(); osmCevap(w); w.GKEY = "AIzaTEST"; w.__gmTimeout = 30;
  const o = await w.revGeo(40.9, 38.7); assert.equal(o.ilce, "Yağlıdere"); assert.equal(o.mah, "Yeni"); assert.equal(o.sok, "Cumhuriyet Caddesi");
});
test("Google 'yetki yok / kota doldu' derse oturum boyunca Google kapatılır", async () => {
  const w = make(); sahteGoogle(w, "REQUEST_DENIED"); w.GKEY = "AIzaTEST";
  await w.gRev(40.9, 38.7); assert.equal(w.GAUTH, true);
});
test("'Konumumu kullan': Google olmasa da harita açılır ve işaretçi cihaz konumuna gider", async () => {
  const w = make(); sahteLeaflet(w); osmCevap(w); sepetVeAdim2(w); w.GKEY = "";
  w.useGps("c_"); await bekle(150);
  assert.equal(w.MAP.__leaf, true); assert.ok(Math.abs(w.mkLL().lat - 40.9) < 1e-6, "işaretçi cihaz konumunda değil");
});
test("yönetici dükkan konumunu OpenStreetMap haritasından seçebilir", async () => {
  const w = make(); sahteLeaflet(w); w.GKEY = ""; w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.setTab("s");
  await w.openMap("shop"); assert.equal(w.MAP.__leaf, true);
  w.__lfMap.h.click({ latlng: { lat: 40.9111, lng: 38.7222 } }); w.mapUse();
  assert.equal($(w, "slat").value, "40.911100"); assert.equal($(w, "slng").value, "38.722200");
});
test("hem Google hem OpenStreetMap yüklenemezse harita kapanır, düz konum izni yoluna geçilir", async () => {
  const w = make(); sepetVeAdim2(w); w.GKEY = ""; w.__lfTimeout = 30; delete w.L;
  w.useGps("c_"); await bekle(200);
  assert.equal(w.__noMap, true); assert.equal($(w, "ov5").style.display, "none");
});
test("harita kapatılınca OpenStreetMap haritası temizlenir", async () => {
  const w = make(); sahteLeaflet(w); sepetVeAdim2(w); w.GKEY = "";
  await w.openMap("addr", "c_"); const m = w.__lfMap; w.closeMap(); assert.equal(m.removed, true); assert.equal(w.MAP, null);
});

// ===================== ÇEREZ ONAYI =====================
test("karar yokken onay penceresi çıkar, site engellenmez", () => {
  const w = make(); assert.equal($(w, "ckb").style.display, "flex"); assert.equal($(w, "ckwall").style.display, "none");
  assert.equal(w.document.body.classList.contains("ckblock"), false); assert.equal(!!w.__ckDecl, false);
  assert.match($(w, "ckb").textContent, /Kabul et/); assert.match($(w, "ckb").textContent, /Kabul etmiyorum/);
});
test("'Kabul et' kararı saklar, pencere kapanır; yeniden açılışta tekrar sorulmaz", () => {
  const w = make(); w.ckAccept();
  assert.equal(JSON.parse(w.localStorage.getItem("cck")).a, 1); assert.equal($(w, "ckb").style.display, "none"); assert.equal($(w, "ckwall").style.display, "none");
  const snap = w.localStorage.getItem("cck"); const w2 = make((win) => win.localStorage.setItem("cck", snap));
  assert.equal($(w2, "ckb").style.display, "none");
});
test("'Kabul etmiyorum': varsayılan olarak siteye girişi engelleyen ekran açılır", () => {
  const w = make(); w.ckDecline();
  assert.equal($(w, "ckwall").style.display, "flex"); assert.equal(w.document.body.classList.contains("ckblock"), true);
  assert.equal($(w, "ckb").style.display, "none"); assert.equal(w.__ckDecl, true);
  assert.match($(w, "ckwall").textContent, /kullanamazsınız/);
  const css = [...w.document.querySelectorAll("style")].map((s) => s.textContent).join("");
  assert.match(css, /body\.ckblock>\*:not\(#ckwall\)\{display:none!important\}/);     // engel ekranı dışında her şey gizlenir
});
test("engel ekranından 'Kabul et ve devam et' ile geri dönülebilir", () => {
  const w = make(); w.ckDecline(); w.ckAccept();
  assert.equal($(w, "ckwall").style.display, "none"); assert.equal(w.document.body.classList.contains("ckblock"), false); assert.equal(w.__ckDecl, false);
});
test("engel ayarı kapalıysa kabul etmeyen siteyi kullanır; yalnızca Google kapatılır", async () => {
  const w = make(); w.applyShop({ ckBlock: false }); w.ckDecline();
  assert.equal($(w, "ckwall").style.display, "none"); assert.equal(w.document.body.classList.contains("ckblock"), false); assert.equal(w.__ckDecl, true);
  w.GKEY = "AIzaTEST"; await assert.rejects(w.loadGMaps());                                  // Google yüklenmez
  sahteLeaflet(w); sepetVeAdim2(w); await w.openMap("addr", "c_"); assert.equal(w.MAP.__leaf, true);   // yedek harita çalışır
});
test("onay penceresi ayardan kapatılırsa hiç çıkmaz, eski red kararı da etkisizdir", () => {
  const w = make(); w.applyShop({ ckOn: false }); w.ckUI(); assert.equal($(w, "ckb").style.display, "none");
  w.localStorage.setItem("cck", JSON.stringify({ a: 0, t: Date.now() })); w.ckUI(); assert.equal($(w, "ckwall").style.display, "none");
});
test("/admin yolunda onay penceresi ve engel ekranı hiç çıkmaz (yönetici kilitlenmez)", () => {
  const w = make((win) => win.localStorage.setItem("cck", JSON.stringify({ a: 0, t: Date.now() })), "https://x.test/admin");
  assert.equal($(w, "ckwall").style.display, "none"); assert.equal($(w, "ckb").style.display, "none"); assert.equal(w.document.body.classList.contains("ckblock"), false);
});
test("1 yıldan eski onay geçersizdir, yeniden sorulur", () => {
  const eski = JSON.stringify({ a: 1, t: Date.now() - 400 * 864e5 });
  const w = make((win) => win.localStorage.setItem("cck", eski)); assert.equal($(w, "ckb").style.display, "flex");
});
test("yönetici ayarları: çerez kartı formda var, değerler kaydedilir ve geri gelir", async () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.setTab("s");
  assert.ok($(w, "sck") && $(w, "scb")); assert.equal($(w, "sck").checked, true); assert.equal($(w, "scb").checked, true);
  assert.match(w.document.body.innerHTML, /çerez duvarı/i);                                  // hukuki uyarı metni
  $(w, "scb").checked = false; $(w, "sph").value = "905321234567"; await w.shopSave();
  assert.equal(w.CFG.ckBlock, false); assert.equal(w.CFG.ckOn, true); w.setTab("s"); assert.equal($(w, "scb").checked, false);
});
test("onay kararı olmadan sepet ve menü verisi bozulmaz (banner yalnızca üstte durur)", () => {
  const w = make(); assert.ok($(w, "menu").innerHTML.length > 500); assert.equal(w.document.body.classList.contains("ckblock"), false);
});
