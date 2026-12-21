// Sokak adı çözümleme: Google bulamazsa OpenStreetMap yol verisi, çok kaynaklı yedek ve "yakındaki sokaklar" seçimi
process.env.TZ = "Europe/Istanbul";
const test = require("node:test");
const assert = require("node:assert/strict");
const { make, open24 } = require("./harness");
const $ = (w, id) => w.document.getElementById(id);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const LAT = 40.9123, LNG = 38.7011, M = 111320;
// Noktanın m metre kuzeyinden geçen doğu-batı yönlü bir yol (noktaya uzaklığı tam m metre)
const yol = (ad, hw, m) => ({ type: "way", tags: { highway: hw, name: ad }, geometry: [{ lat: LAT + m / M, lon: LNG - 0.0006 }, { lat: LAT + m / M, lon: LNG + 0.0006 }] });
const bina = (sokak, m) => ({ type: "node", lat: LAT + m / M, lon: LNG, tags: { "addr:street": sokak } });

// fetch yönlendirici: Overpass (2 sunucu), Nominatim (zoom'a göre), Photon
function ag(w, o) {
  o = o || {}; w.calls = [];
  w.fetch = async (u, opts) => {
    u = String(u); w.calls.push({ u, body: opts && opts.body ? decodeURIComponent(String(opts.body)) : "" });
    if (u.includes("overpass-api.de")) { if (o.ovp === "hata") throw new Error("ağ"); return { ok: true, json: async () => ({ elements: o.ovp || [] }) }; }
    if (u.includes("overpass.kumi")) { if (o.mirror) return { ok: true, json: async () => ({ elements: o.mirror }) }; throw new Error("ağ"); }
    if (u.includes("nominatim") && u.includes("/reverse")) { const z = /zoom=(\d+)/.exec(u)[1], a = o["nom" + z]; return { ok: true, json: async () => (a ? { address: a, category: "highway" } : {}) }; }
    if (u.includes("photon")) return { ok: true, json: async () => ({ features: o.photon || [] }) };
    return { ok: true, json: async () => [] };
  };
}
const resolverSorgusu = (w) => w.calls.filter((c) => c.body.includes('["highway"]["name"]')).length;
// sahte Google (ters geocode sonuçlarını biz veririz)
function sahteGoogle(w, sonuclar) {
  w.google = { maps: { Map: function () {}, Marker: function () {}, Circle: function () {}, SymbolPath: { CIRCLE: 0 },
    Geocoder: function () { this.geocode = function (req, cb) { cb(sonuclar, "OK"); }; } } };
  w.GKEY = "AIzaTEST";
}
const gsonuc = (bilesen) => [{ address_components: bilesen, formatted_address: "x", geometry: { location: { lat: () => LAT, lng: () => LNG } }, types: ["street_address"] }];
const bil = (ad, ...tipler) => ({ long_name: ad, short_name: ad, types: tipler });
const GOOGLE_ILCE_MAH = [bil("Yağlıdere", "administrative_area_level_2", "political"), bil("Yağlıdere", "locality", "political"), bil("Yeni Mahallesi", "administrative_area_level_4", "political"), bil("Yeni Mahallesi", "neighborhood", "political"), bil("Giresun", "administrative_area_level_1", "political")];
function adim2(w) {
  open24(w); w.cart = []; w.openItem(0, 0); w.addCur(); w.cart[0].u = 300; w.save && w.save(); w.upd && w.upd();
  w.ADDR = Object.assign({}, w.BLANK, { nm: "Ali Veli", ph: "05321234567" }); w.openCart(); w.goPay();
}

// ---------------- birim testleri ----------------
test("nokta-doğru parçası uzaklığı: yan mesafe, uç noktaya uzaklık ve tek noktalı yol", () => {
  const w = make(); const g = yol("x", "residential", 30).geometry;
  assert.ok(Math.abs(w.wayDist(LAT, LNG, g) - 30) < 0.5, "yan mesafe 30 m olmalı");
  const uzak = [{ lat: LAT + 30 / M, lon: LNG + 0.001 }, { lat: LAT + 30 / M, lon: LNG + 0.002 }];     // nokta segmentin dışında
  assert.ok(w.wayDist(LAT, LNG, uzak) > 85, "uç noktaya uzaklık hesaplanmalı");
  assert.ok(w.wayDist(LAT, LNG, [{ lat: LAT + 10 / M, lon: LNG }]) > 9 && w.wayDist(LAT, LNG, [{ lat: LAT + 10 / M, lon: LNG }]) < 11);
  assert.equal(w.wayDist(LAT, LNG, []), 1e9);
});
test("anlamsız yol adları elenir, gerçek sokak adları (numaralı olanlar dahil) korunur", () => {
  const w = make();
  for (const n of ["", "  ", "Adsız Yol", "Unnamed Road", "D010", "E80", "D 100", "O-4", "100", "Yol", "Cadde"]) assert.equal(w.junkRoute(n), true, JSON.stringify(n));
  for (const n of ["Gül Sokak", "Gül Sk.", "1. Sokak", "2005. Sokak", "Atatürk Caddesi", "Cumhuriyet Cd.", "Şehit Er Ali Sokağı"]) assert.equal(w.junkRoute(n), false, n);
});
test("Google sonuçlarından anlamsız olanı atlayıp anlamlı 'route' seçilir", () => {
  const w = make();
  const rs = [{ address_components: [bil("Adsız Yol", "route")] }, { address_components: [bil("D010", "route")] }, { address_components: [bil("Gül Sokak", "route")] }];
  assert.equal(w.groute(rs), "Gül Sokak");
  assert.equal(w.groute([{ address_components: [bil("Adsız Yol", "route")] }]), "");
  assert.equal(w.groute([]), "");
});

// ---------------- çözümleyici ----------------
test("en yakın adlandırılmış sokak seçilir; sonuç yakınlığa göre sıralanır", async () => {
  const w = make(); ag(w, { ovp: [yol("Lale Sokak", "residential", 35), yol("Gül Sokak", "residential", 12), yol("Menekşe Sokak", "residential", 60)] });
  const r = await w.streetResolve(LAT, LNG);
  assert.equal(r.sok, "Gül Sokak"); assert.deepEqual(Array.from(r.list).map((c) => c.n), ["Gül Sokak", "Lale Sokak", "Menekşe Sokak"]);
  assert.ok(Math.abs(r.list[0].d - 12) < 0.6 && Math.abs(r.d - 12) < 0.6);
});
test("birkaç metre fark varsa küçük sokak büyük caddeye tercih edilir", async () => {
  const w = make(); ag(w, { ovp: [yol("Ankara Caddesi", "secondary", 8), yol("Gül Sokak", "residential", 14)] });
  assert.equal((await w.streetResolve(LAT, LNG)).sok, "Gül Sokak");
  ag(w, { ovp: [yol("Ankara Caddesi", "secondary", 8), yol("Gül Sokak", "residential", 40)] });
  assert.equal((await w.streetResolve(LAT, LNG)).sok, "Ankara Caddesi");                          // fark büyükse en yakını
});
test("yakında adlandırılmış yol yoksa çevredeki binaların adres kaydından sokak bulunur", async () => {
  const w = make(); ag(w, { ovp: [bina("Menekşe Sokak", 20), yol("Servis Yolu", "motorway", 5)] });
  const r = await w.streetResolve(LAT, LNG); assert.equal(r.sok, "Menekşe Sokak"); assert.equal(r.list[0].src, "bina");
});
test("otoyol/ana yol kodları ve adsız yollar sokak olarak seçilmez", async () => {
  const w = make(); ag(w, { ovp: [yol("D010", "primary", 5), yol("Adsız Yol", "residential", 6), yol("Otoyol", "motorway", 3)] });
  const r = await w.streetResolve(LAT, LNG); assert.equal(r.sok, ""); assert.equal(r.list.length, 0);
});
test("birinci Overpass sunucusu çökerse ikinci sunucu denenir", async () => {
  const w = make(); ag(w, { ovp: "hata", mirror: [yol("Papatya Sokak", "residential", 15)] });
  const r = await w.streetResolve(LAT, LNG); assert.equal(r.sok, "Papatya Sokak"); assert.ok(w.calls.some((c) => c.u.includes("kumi")));
});
test("Overpass tamamen çökerse Nominatim sokak düzeyine düşülür (zoom 17, sonra 16)", async () => {
  let w = make(); ag(w, { ovp: "hata", nom17: { road: "Papatya Sokak" } });
  assert.equal((await w.streetResolve(LAT, LNG)).sok, "Papatya Sokak");
  w = make(); ag(w, { ovp: "hata", nom16: { road: "Çınar Sokak" } });
  assert.equal((await w.streetResolve(LAT, LNG)).sok, "Çınar Sokak");
});
test("Nominatim da bulamazsa Photon denenir", async () => {
  const w = make(); ag(w, { ovp: "hata", photon: [{ properties: { street: "Ihlamur Sokak" } }] });
  assert.equal((await w.streetResolve(LAT, LNG)).sok, "Ihlamur Sokak");
});
test("hiçbir kaynak bulamazsa hata vermez, boş döner", async () => {
  const w = make(); ag(w, { ovp: "hata" });
  const r = await w.streetResolve(LAT, LNG); assert.equal(r.sok, ""); assert.equal(r.list.length, 0);
});
test("çok uzaktaki (120 m üstü) sokak otomatik yazılmaz ama seçenek olarak sunulur", async () => {
  const w = make(); ag(w, { ovp: [yol("Uzak Sokak", "residential", 140)] });
  const r = await w.streetResolve(LAT, LNG); assert.equal(r.sok, ""); assert.equal(r.list[0].n, "Uzak Sokak");
});
test("aynı sokak birden fazla kayıtta geçse tek satır olur", async () => {
  const w = make(); ag(w, { ovp: [yol("Gül Sokak", "residential", 12), yol("Gül Sokak", "residential", 30), bina("Gül Sokak", 25)] });
  assert.equal((await w.streetResolve(LAT, LNG)).list.length, 1);
});

// ---------------- revGeo (Google ve OpenStreetMap) ----------------
test("Google ilçe ve mahalleyi bulup sokağı bulamazsa sokak OpenStreetMap'ten tamamlanır (asıl hata)", async () => {
  const w = make(); ag(w, { ovp: [yol("Gül Sokak", "residential", 12)] }); sahteGoogle(w, gsonuc(GOOGLE_ILCE_MAH));
  const o = await w.revGeo(LAT, LNG, true);
  assert.equal(o.sok, "Gül Sokak"); assert.equal(o.ilce, "Yağlıdere"); assert.match(o.mah, /Yeni/);
});
test("Google'ın 'Adsız Yol' ya da yol kodu gibi sokak adı OpenStreetMap'teki gerçek adla değişir", async () => {
  for (const kotu of ["Adsız Yol", "D010", "Unnamed Road"]) {
    const w = make(); ag(w, { ovp: [yol("Gül Sokak", "residential", 12)] }); sahteGoogle(w, gsonuc([bil(kotu, "route"), ...GOOGLE_ILCE_MAH]));
    assert.equal((await w.revGeo(LAT, LNG, true)).sok, "Gül Sokak", kotu);
  }
});
test("Google geçerli bir sokak adı verdiyse ek sorgu yapılmaz", async () => {
  const w = make(); ag(w, { ovp: [yol("Başka Sokak", "residential", 5)] }); sahteGoogle(w, gsonuc([bil("Gül Sokağı", "route"), ...GOOGLE_ILCE_MAH]));
  const o = await w.revGeo(LAT, LNG, true); assert.equal(o.sok, "Gül Sokağı"); assert.equal(resolverSorgusu(w), 0);
});
test("harita önizlemesi (derin olmayan sorgu) çözümleyiciyi çalıştırmaz", async () => {
  const w = make(); ag(w, { ovp: [yol("Gül Sokak", "residential", 12)] }); sahteGoogle(w, gsonuc(GOOGLE_ILCE_MAH));
  await w.revGeo(LAT, LNG, false); assert.equal(resolverSorgusu(w), 0);
});
test("Google hiç yokken (anahtarsız) Nominatim yolsuz dönerse sokak Overpass'ten tamamlanır", async () => {
  const w = make(); w.GKEY = ""; ag(w, { nom19: { suburb: "Yeni Mahallesi", town: "Yağlıdere", state: "Giresun" }, ovp: [yol("Gül Sokak", "residential", 12)] });
  const o = await w.revGeo(LAT, LNG, true); assert.equal(o.sok, "Gül Sokak"); assert.equal(o.ilce, "Yağlıdere");
});
test("Nominatim sokağı verdiyse (anahtarsız) çözümleyici çalışmaz", async () => {
  const w = make(); w.GKEY = ""; ag(w, { nom19: { road: "Cumhuriyet Caddesi", suburb: "Yeni Mahallesi", town: "Yağlıdere" } });
  const o = await w.revGeo(LAT, LNG, true); assert.equal(o.sok, "Cumhuriyet Caddesi"); assert.equal(resolverSorgusu(w), 0);
});

// ---------------- form ve müşteri arayüzü ----------------
test("konumdan alanlar dolar, yakın sokaklar düğme olarak görünür ve seçilebilir", async () => {
  const w = make(); w.GKEY = ""; adim2(w);
  ag(w, { nom19: { suburb: "Yeni Mahallesi", town: "Yağlıdere" }, ovp: [yol("Gül Sokak", "residential", 12), yol("Lale Sokak", "residential", 35)] });
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; w.ADDR.src = "pin"; await w.reverseFill("c_"); await bekle(20);
  assert.equal($(w, "c_sok").value, "Gül Sokak");
  const dugmeler = [...$(w, "c_sk").querySelectorAll("button")]; assert.equal(dugmeler.length, 2);
  assert.equal(dugmeler[0].getAttribute("onclick"), "skPick(this)"); assert.match(dugmeler[0].textContent, /Gül Sokak · 12 m/); assert.match(dugmeler[1].textContent, /Lale Sokak · 35 m/);
  w.skPick(dugmeler[1]); assert.equal($(w, "c_sok").value, "Lale Sokak"); assert.equal(w.ADDR.sok, "Lale Sokak");
  assert.ok($(w, "c_sk").querySelector("button.on").textContent.includes("Lale"));                // seçili olan işaretlenir
});
test("form yeniden çizilse bile yakın sokak düğmeleri kaybolmaz", async () => {
  const w = make(); w.GKEY = ""; adim2(w); ag(w, { ovp: [yol("Gül Sokak", "residential", 12)] });
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; w.ADDR.src = "pin"; await w.reverseFill("c_");
  w.renderCform(); assert.equal($(w, "c_sk").querySelectorAll("button").length, 1);
});
test("sokak hiç bulunamazsa müşteri açıkça bilgilendirilir ve düğme/elle yazma yolu sunulur", async () => {
  const w = make(); w.GKEY = ""; adim2(w);
  ag(w, { nom19: { suburb: "Yeni Mahallesi", town: "Yağlıdere" }, ovp: "hata" });
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; w.ADDR.src = "pin"; await w.reverseFill("c_");
  assert.equal($(w, "c_sok").value, ""); assert.match($(w, "c_pin").innerHTML, /Sokak adı bulunamadı/);
  assert.match($(w, "c_sok").parentNode.innerHTML, /Yakındaki sokakları göster/);
});
test("hiç adres bilgisi alınamazsa sessiz kalınmaz", async () => {
  const w = make(); w.GKEY = ""; adim2(w); ag(w, { ovp: "hata" });
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; w.ADDR.src = "pin"; await w.reverseFill("c_");
  assert.match($(w, "c_pin").innerHTML, /adres bilgisi alınamadı/);
});
test("sokak ~45 m'den uzaktaysa 'en yakın kayıtlı sokak' uyarısı çıkar", async () => {
  const w = make(); w.GKEY = ""; adim2(w); ag(w, { nom19: { suburb: "Yeni Mahallesi", town: "Yağlıdere" }, ovp: [yol("Uzak Sokak", "residential", 90)] });
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; w.ADDR.src = "pin"; await w.reverseFill("c_");
  assert.equal($(w, "c_sok").value, "Uzak Sokak"); assert.match($(w, "c_pin").innerHTML, /en yakın kayıtlı sokaktır/);
});
test("'Yakındaki sokakları göster': konum yoksa yönlendirir, varsa listeyi getirir", async () => {
  const w = make(); w.GKEY = ""; adim2(w); ag(w, { ovp: [yol("Gül Sokak", "residential", 12), yol("Lale Sokak", "residential", 35)] });
  await w.skShow("c_"); assert.match($(w, "c_sk").textContent, /Önce haritadan konumunuzu seçin/);
  w.ADDR.lat = LAT; w.ADDR.lng = LNG; await w.skShow("c_"); assert.equal($(w, "c_sk").querySelectorAll("button").length, 2);
});
test("'Yakındaki sokakları göster': kayıt yoksa elle yazma önerilir", async () => {
  const w = make(); w.GKEY = ""; adim2(w); ag(w, { ovp: "hata" }); w.ADDR.lat = LAT; w.ADDR.lng = LNG;
  await w.skShow("c_"); assert.match($(w, "c_sk").textContent, /elle yazın/);
});
test("sokak adındaki zararlı kod düğmede çalışmaz ve değer olduğu gibi yazılır", async () => {
  const w = make(); w.GKEY = ""; adim2(w); const kotu = '"><img src=x data-pwn="1">\'';
  ag(w, { ovp: [yol(kotu, "residential", 12)] }); w.ADDR.lat = LAT; w.ADDR.lng = LNG; await w.skShow("c_");
  assert.equal(w.document.querySelector("[data-pwn]"), null); const b = $(w, "c_sk").querySelector("button"); assert.ok(b);
  w.skPick(b); assert.equal($(w, "c_sok").value, kotu);
});
test("adres düzenleme ekranında (a_) da yakın sokaklar alanı vardır", () => {
  const w = make(); w.openAddr(); assert.ok($(w, "a_sk")); assert.match($(w, "a_sok").parentNode.innerHTML, /Yakındaki sokakları göster/);
});
