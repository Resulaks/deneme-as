// Ücretsiz teslimat, sepette öneri, eski fiyat, gel-al, ileri tarihli ve toplu sipariş
process.env.TZ = "Europe/Istanbul";
const test = require("node:test");
const assert = require("node:assert/strict");
const { make, open24, fakeDB } = require("./harness");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// Saati sabitler: new Date() ve Date.now() verilen anı döndürür (sayfanın saati)
function saat(w, y, ay, g, s, d) {
  const RealDate = w.Date, T = new RealDate(y, ay - 1, g, s, d || 0, 0).getTime();
  w.Date = class extends RealDate { constructor(...a) { if (a.length === 0) super(T); else super(...a); } static now() { return T; } };
  return T;
}
const SAAT_ACIK = (w, o, c) => w.INFO.hours.map((h) => [h[0], o, c]);
const adres = (w, ek) => { w.ADDR = Object.assign({}, w.BLANK, { nm: "Ali Veli", ph: "05321234567", il: "Giresun", ilce: "Merkez", mah: "Atatürk", sok: "Gül Sk", bina: "5" }, ek || {}); };
function sepet(w, fiyat, adet) {
  w.cart = []; w.openItem(0, 0); w.addCur();
  assert.ok(w.cart.length, "ürün sepete eklenemedi: " + w.al.join("|"));
  w.cart[0].u = fiyat; w.cart[0].q = adet || 1; w.save && w.save(); w.upd && w.upd();
}
function hazir(shop, db) {
  const w = make(); w.applyShop(Object.assign({ hours: SAAT_ACIK(w, "00:00", "23:59") }, shop || {}));
  if (db !== undefined) { w.DB = db || fakeDB(); w.AU = {}; w.console.warn = () => {}; }
  return w;
}
const siparisler = (db) => Object.entries(db.docs).filter(([k]) => k.startsWith("orders/")).map(([, v]) => v);

// ===================== 2) SEPETİ BÜYÜTMEK =====================
test("ücretsiz teslimat: eşik altında ücret alınır, eşikte ve üstünde alınmaz", () => {
  const w = hazir({ fee: 30, freeFrom: 500 });
  assert.equal(w.pricing(499).fee, 30); assert.equal(w.pricing(500).fee, 0); assert.equal(w.pricing(900).fee, 0);
});
test("ücretsiz teslimat çubuğu: kalan tutarı gösterir, eşikte kutlar", () => {
  const w = hazir({ fee: 30, freeFrom: 500 });
  sepet(w, 200); assert.match(w.freeBarHtml(), /₺300<\/b> kaldı/); assert.match(w.freeBarHtml(), /width:40%/);
  sepet(w, 600); assert.match(w.freeBarHtml(), /Teslimat ücretsiz/);
});
test("ücretsiz teslimat çubuğu: ücret zaten 0 ise, gel-alda ve kapalıyken gösterilmez", () => {
  let w = hazir({ fee: 0, freeFrom: 500 }); sepet(w, 200); assert.equal(w.freeBarHtml(), "");
  w = hazir({ fee: 30, freeFrom: 0 }); sepet(w, 200); assert.equal(w.freeBarHtml(), "");
  w = hazir({ fee: 30, freeFrom: 500, pickup: true }); sepet(w, 200); w.ORDM.t = "pickup"; assert.equal(w.freeBarHtml(), "");
});
test("ücretsiz teslimat: mesafe kademeli ücretle birlikte çalışır", () => {
  const w = hazir({ lat: 40.91, lng: 38.70, km: 25, fee: 0, zones: [{ km: 10, min: 0, fee: 40 }, { km: 20, min: 0, fee: 70 }], freeFrom: 600 });
  adres(w, { lat: 40.91 + 15 / 111.19, lng: 38.70, src: "pin" });
  assert.equal(w.pricing(300).fee, 70); assert.equal(w.pricing(600).fee, 0);
  sepet(w, 200); assert.match(w.freeBarHtml(), /kaldı/);      // adres belli değilken de ücretli sayılır
});
test("sepette öneri: içecek/yan ürünler önerilir, en fazla 3, sepettekiler önerilmez", () => {
  const w = hazir(); sepet(w, 100);
  const a = w.suggItems(); assert.ok(a.length >= 1 && a.length <= 3);
  assert.ok(a.every((o) => /içecek|ayran|cacık|patates|salata|tatlı|yan lezzet/i.test(o.x.c + " " + o.x.n)));
  assert.ok(a.every((o) => o.x.id !== w.cart[0].pid));
});
test("sepette öneri: 'yanına ekle' işaretli ürünler önceliklidir; tükenenler önerilmez", () => {
  const w = hazir(); sepet(w, 100);
  const hedef = w.MENU[0].i[1], bas = w.MENU[0].i[2];
  w.PRODS.forEach((p) => { if (p.id === hedef.id) p.up = true; if (p.id === bas.id) { p.up = true; p.soldout = true; } }); w.build();
  const ids = w.suggItems().map((o) => o.x.id);
  assert.deepEqual(Array.from(ids), [hedef.id]);
});
test("hızlı ekle: seçeneksiz ürün tek dokunuşla sepete girer ve öneriden kalkar", () => {
  const w = hazir(); sepet(w, 100); w.openCart();
  const o = w.suggItems().find((s) => !(s.x.opts && s.x.opts.length)); assert.ok(o, "seçeneksiz öneri yok");
  const once = w.cart.length; w.quickAdd(o.gi, o.xi);
  assert.equal(w.cart.length, once + 1); assert.ok(!w.suggItems().some((s) => s.x.id === o.x.id));
  assert.equal(w.document.getElementById("ov1").style.display, "none");
});
test("hızlı ekle: seçenek grubu olan ürün için ürün sayfası açılır, sepet değişmez", () => {
  const w = hazir(); sepet(w, 100);
  const gi = 0, xi = w.MENU[0].i.findIndex((x) => x.opts && x.opts.length);
  if (xi < 0) return;                                      // menüde seçenekli ürün yoksa atla
  const once = w.cart.length; w.quickAdd(gi, xi);
  assert.equal(w.cart.length, once); assert.equal(w.document.getElementById("ov1").style.display, "flex");
});
test("eski fiyat: üstü çizili fiyat ve yüzde avantaj rozeti gösterilir", () => {
  const w = make(); w.PRODS = [{ id: "m1", c: "Menüler", n: "Döner Menü", d: "", p: 220, old: 280, e: "🍔", img: "", rm: [], exs: "", o: 1 }]; w.build();
  const h = w.document.getElementById("menu").innerHTML;
  assert.match(h, /<s class="old">₺280<\/s>/); assert.match(h, /%21 avantaj/);
});
test("eski fiyat: yoksa ya da fiyattan düşükse hiçbir şey gösterilmez", () => {
  for (const old of [0, 150, 220]) {
    const w = make(); w.PRODS = [{ id: "m1", c: "K", n: "X", d: "", p: 220, old, e: "🍔", img: "", rm: [], exs: "", o: 1 }]; w.build();
    const h = w.document.getElementById("menu").innerHTML; assert.doesNotMatch(h, /class="old"/); assert.doesNotMatch(h, /avantaj/);
  }
});

// ===================== 3) GEL-AL =====================
test("gel-al: teslimat ücreti yok, indirim ve minimum gel-ala göre hesaplanır", () => {
  const w = hazir({ fee: 30, pickup: true, pickDisc: 10, pickMin: 100, minMode: "block" });
  sepet(w, 300); w.ORDM.t = "pickup";
  const c = w.calc(); assert.equal(c.fee, 0); assert.equal(c.pk, 30); assert.equal(c.total, 270);
  assert.equal(w.pricing(50).block, true); assert.equal(w.pricing(100).block, false);
  w.ORDM.t = "delivery"; const d = w.calc(); assert.equal(d.fee, 30); assert.equal(d.pk, 0); assert.equal(d.total, 330);
});
test("gel-al: kapalıysa seçenek görünmez ve seçili olsa bile uygulanmaz", () => {
  const w = hazir({ fee: 30, pickup: false }); w.ORDM.t = "pickup"; sepet(w, 300);
  assert.equal(w.isPick(), false); assert.equal(w.calc().fee, 30); assert.doesNotMatch(w.ordModeHtml(), /Gel-al/);
});
test("gel-al: ödeme adımında seçici çıkar, sadece ad ve telefon istenir, özet indirimi gösterir", () => {
  const w = hazir({ fee: 30, pickup: true, pickDisc: 10 }); sepet(w, 300); w.openCart(); w.goPay();
  assert.match(w.document.getElementById("cform").innerHTML, /Gel-al/);
  w.setOrdType("pickup");
  assert.ok(w.document.getElementById("c_nm") && w.document.getElementById("c_ph"));
  assert.equal(w.document.getElementById("c_mah"), null); assert.equal(w.document.getElementById("c_sok"), null);
  assert.match(w.document.getElementById("sum2").innerHTML, /Gel-al indirimi/);
  w.setOrdType("delivery"); assert.ok(w.document.getElementById("c_mah"));
});
test("gel-al: ad ve telefon korunarak teslimat ↔ gel-al geçişi yapılır", () => {
  const w = hazir({ pickup: true }); sepet(w, 300); w.openCart(); w.goPay();
  w.document.getElementById("c_nm").value = "Ayşe"; w.document.getElementById("c_ph").value = "05301112233";
  w.setOrdType("pickup"); assert.equal(w.document.getElementById("c_nm").value, "Ayşe"); assert.equal(w.document.getElementById("c_ph").value, "05301112233");
});
test("gel-al siparişi (Firebase): adres istemez, kayıt doğru alanlarla yazılır, WhatsApp açılmaz", async () => {
  const db = fakeDB(), w = hazir({ fee: 30, pickup: true, pickDisc: 10 }, db);
  sepet(w, 300); adres(w, { ilce: "", mah: "", sok: "", bina: "" }); w.openCart(); w.goPay(); w.setOrdType("pickup");
  w.document.getElementById("c_nm").value = "Ali Veli"; w.document.getElementById("c_ph").value = "05321234567";
  w.opened = []; w.al.length = 0; w.send(); await bekle(60);
  const [o] = siparisler(db); assert.ok(o, "sipariş yazılmadı: " + w.al.join("|"));
  assert.equal(o.typ, "pickup"); assert.match(o.addr, /Gel-al/); assert.equal(o.km, null); assert.equal(o.lat, null);
  assert.equal(o.pkd, 30); assert.equal(o.fee, 0); assert.equal(o.total, 270); assert.equal(o.at, 0);
  assert.equal(w.opened.length, 0);
});
test("gel-al siparişi: ad/telefon eksikse engellenir; teslimatta adres zorunluluğu sürer", async () => {
  const db = fakeDB(), w = hazir({ pickup: true }, db);
  sepet(w, 300); adres(w, { nm: "", ph: "" }); w.openCart(); w.goPay(); w.setOrdType("pickup"); w.send(); await bekle(30);
  assert.equal(siparisler(db).length, 0); assert.match(w.al[w.al.length - 1], /ad ve telefon/i);
  adres(w, { ilce: "", mah: "", sok: "", bina: "" }); w.setOrdType("delivery"); w.document.getElementById("c_nm").value = "Ali"; w.document.getElementById("c_ph").value = "05321234567"; w.al.length = 0; w.send(); await bekle(30);
  assert.equal(siparisler(db).length, 0); assert.match(w.al[w.al.length - 1], /ilçe, mahalle, sokak/);
});
test("gel-al siparişi (yerel mod): WhatsApp mesajında GEL-AL yazar, adres satırı yoktur", async () => {
  const w = hazir({ pickup: true }); sepet(w, 300); adres(w, { ilce: "", mah: "", sok: "", bina: "" }); w.openCart(); w.goPay(); w.setOrdType("pickup");
  w.document.getElementById("c_nm").value = "Ali"; w.document.getElementById("c_ph").value = "05321234567"; w.opened = []; w.send(); await bekle(60);
  const m = decodeURIComponent(w.opened[0] || ""); assert.match(m, /GEL-AL/); assert.doesNotMatch(m, /\*Adres:\*/); assert.match(m, /Gel-al: teslimat yok/);
});
test("gel-al: yönetici kartında rozet, 'Hazır' düğmesi var; kurye seçimi ve paylaşımı yok", () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin();
  const o = { id: "o1x1", ts: Date.now(), name: "A", phone: "5321234567", addr: "Gel-al", pay: "Nakit", status: "Hazırlanıyor", total: 100, sub: 100, items: [{ n: "i", q: 1, u: 100, d: [] }], typ: "pickup" };
  w.localStorage.setItem("orders", JSON.stringify([o])); w.setTab("o"); w.loadOrd();
  const h = w.ordHtml(); assert.match(h, /GEL-AL/); assert.match(h, /🏪 Hazır/); assert.doesNotMatch(h, /Kuryeye gönder/);
  assert.equal(w.stLabel(o), "Hazrılanıyor".length ? "Hazırlanıyor" : ""); assert.equal(w.stLabel({ typ: "pickup", status: "Yolda" }), "Hazır"); assert.equal(w.stLabel({ typ: "delivery", status: "Yolda" }), "Yolda");
});
test("gel-al: müşteri mesajı, takip metni ve fiş", () => {
  const w = make(); w.applyShop({ addr: "Atatürk Cd. 5" });
  const o = { id: "o1x1", ts: Date.now(), name: "Ali", phone: "5321234567", no: 12, total: 270, pay: "Nakit", status: "Yolda", typ: "pickup", pkd: 30, sub: 300, fee: 0, addr: "Gel-al", items: [] };
  assert.match(w.notMsg(o, "Yolda"), /hazır.*Gelip alabilirsiniz/s); assert.match(w.notMsg(o, "Yolda"), /Atatürk Cd\. 5/);
  assert.match(w.notMsg({ ...o, typ: "delivery" }, "Yolda"), /yola çıktı/);
  assert.match(w.trkText("Yolda", o), /gelip alabilirsiniz/); assert.match(w.stepHtml(o), /Hazır/);
  const r = w.rcBody(o); assert.match(r, /GEL-AL/); assert.match(r, /Gel-al indirimi/); assert.doesNotMatch(r, />Teslimat</);
});

// ===================== 7) İLERİ TARİHLİ VE TOPLU SİPARİŞ =====================
// Sabit an: Çarşamba 18 Kasım 2026, 09:00 (işletme 10:00'da açılır → şu an kapalı)
test("planlı sipariş kapalıyken de açık: sepete eklenir, banner bilgi verir; kapalıysa engellenir", () => {
  let w = make(); saat(w, 2026, 11, 18, 9, 0); w.applyShop({ sched: false });
  assert.equal(w.isClosed(), true);
  w = make(); saat(w, 2026, 11, 18, 9, 0); w.applyShop({ sched: true });
  assert.equal(w.isClosed(), false); assert.equal(w.mustSched(), true);
  assert.match(w.document.getElementById("clsn").textContent, /kapalı/); assert.match(w.document.getElementById("clsn").textContent, /İleri tarihli/);
  w.openItem(0, 0); w.addCur(); assert.equal(w.cart.length, 1);
});
test("planlı sipariş: manuel 'siparişleri kapat' her zaman önceliklidir", () => {
  const w = make(); saat(w, 2026, 11, 18, 12, 0); w.applyShop({ sched: true, closed: true });
  assert.equal(w.isClosed(), true); w.openItem(0, 0); w.addCur(); assert.equal(w.cart.length, 0);
});
test("saat aralıkları: açılıştan başlar, en erken süreye uyar, kapanıştan önce biter, adım hizalıdır", () => {
  const w = make(); saat(w, 2026, 11, 18, 9, 0); w.applyShop({ sched: true, schedLead: 45, schedStep: 15, schedLast: 30 });
  const s = w.slotsFor(0), d = (t) => new w.Date(t);
  assert.equal(d(s[0]).getHours() * 60 + d(s[0]).getMinutes(), 600);            // 10:00 (açılış, 09:45'ten sonra)
  const kapanis = w.INFO.hours[2][2].split(":"), kapDk = +kapanis[0] * 60 + +kapanis[1];   // çarşamba kapanışı
  const son = d(s[s.length - 1]); assert.equal(son.getHours() * 60 + son.getMinutes(), kapDk - 30);
  assert.ok(s.every((t) => d(t).getMinutes() % 15 === 0));
});
test("saat aralıkları: açıkken en erken süre kadar sonrası başlar", () => {
  const w = make(); saat(w, 2026, 11, 18, 12, 10); w.applyShop({ sched: true, schedLead: 45, schedStep: 15 });
  const t0 = new w.Date(w.slotsFor(0)[0]); assert.equal(t0.getHours() * 60 + t0.getMinutes(), 13 * 60);   // 12:55 → 13:00
});
test("saat aralıkları: kapalı gün atlanır, gece yarısını geçen saatler desteklenir", () => {
  const w = make(); saat(w, 2026, 11, 20, 12, 0);            // Cuma
  const H = w.INFO.hours.map((h) => h.slice()); H[4] = [H[4][0], "18:00", "02:00"]; H[5] = [H[5][0], "", ""];
  w.applyShop({ sched: true, schedLead: 0, schedLast: 0, schedStep: 30, hours: H });
  const cuma = w.slotsFor(0), son = new w.Date(cuma[cuma.length - 1]);
  assert.equal(son.getDate(), 21); assert.equal(son.getHours(), 2); assert.equal(son.getMinutes(), 0);   // ertesi gün 02:00
  assert.equal(w.slotsFor(1).length, 0);                      // Cumartesi kapalı
});
test("saat tanımı yoksa varsayılan 10:00–22:00 penceresi kullanılır", () => {
  const w = make(); saat(w, 2026, 11, 18, 8, 0); w.applyShop({ sched: true, schedLead: 0, schedLast: 0, schedStep: 60, hours: w.INFO.hours.map((h) => [h[0], "", ""]) });
  const s = w.slotsFor(0).map((t) => new w.Date(t).getHours()); assert.equal(s[0], 10); assert.equal(s[s.length - 1], 22);
});
test("toplu sipariş: adet eşiğini aşınca 'Hemen' kapanır ve en erken süre uzar", () => {
  const w = make(); saat(w, 2026, 11, 18, 12, 0); w.applyShop({ sched: true, schedLead: 30, bulkQty: 10, bulkLead: 120, schedStep: 15 });
  w.openItem(0, 0); w.addCur(); w.cart[0].u = 100; w.cart[0].q = 3;
  assert.equal(w.bulkOn(), false); assert.equal(w.mustSched(), false);
  assert.equal(new w.Date(w.slotsFor(0)[0]).getHours(), 12);            // 12:30
  w.cart[0].q = 10;
  assert.equal(w.bulkOn(), true); assert.equal(w.mustSched(), true); assert.equal(w.leadMin(), 120);
  assert.equal(new w.Date(w.slotsFor(0)[0]).getHours(), 14);            // 14:00
  w.openCart(); w.goPay(); assert.equal(w.ORDM.when, "later");
  assert.match(w.document.getElementById("cform").innerHTML, /toplu/i); assert.match(w.document.getElementById("cform").innerHTML, /disabled/);
});
test("zaman seçici: gün ve saat seçilir, özet teslim zamanını gösterir", () => {
  const w = make(); saat(w, 2026, 11, 18, 12, 0); w.applyShop({ sched: true, schedLead: 30, schedDays: 2, schedStep: 30 });
  sepet(w, 300); w.openCart(); w.goPay(); w.setWhen("later");
  const dd = w.document.getElementById("sdd"); assert.ok(dd); assert.equal(dd.options.length, 3); assert.equal(dd.options[0].textContent, "Bugün"); assert.equal(dd.options[1].textContent, "Yarın");
  w.setDay(1); const t = w.document.getElementById("sdt"); assert.ok(t.options.length > 10);
  t.value = String(w.slotsFor(1)[4]); t.onchange && t.onchange(); w.ORDM.at = +t.value; w.renderSum2();
  assert.match(w.document.getElementById("sum2").innerHTML, /Teslim zamanı/); assert.match(w.document.getElementById("sum2").innerHTML, /Yarın/);
});
test("planlı sipariş (Firebase): kayıt at/atTxt ile yazılır; geçersiz ya da bayat saat reddedilir", async () => {
  const db = fakeDB(), w = make(); saat(w, 2026, 11, 18, 12, 0); w.applyShop({ sched: true, schedLead: 30, schedStep: 30, hours: SAAT_ACIK(w, "00:00", "23:59") });
  w.DB = db; w.AU = {}; w.console.warn = () => {};
  sepet(w, 300); adres(w); w.openCart(); w.goPay(); w.setWhen("later"); w.setDay(1);
  const secilen = w.slotsFor(1)[6]; w.ORDM.at = secilen; w.renderSum2();
  w.al.length = 0; w.send(); await bekle(60);
  const [o] = siparisler(db); assert.ok(o, "sipariş yazılmadı: " + w.al.join("|"));
  assert.equal(o.at, secilen); assert.match(o.atTxt, /^Yarın \d\d:\d\d$/); assert.equal(o.typ, "delivery");
  assert.equal(w.ORDM.when, "now");                                       // sipariş sonrası sıfırlanır
  // bayat/uygunsuz saat
  const db2 = fakeDB(), w2 = make(); saat(w2, 2026, 11, 18, 12, 0); w2.applyShop({ sched: true, schedLead: 30, hours: SAAT_ACIK(w2, "00:00", "23:59") }); w2.DB = db2; w2.AU = {}; w2.console.warn = () => {};
  sepet(w2, 300); adres(w2); w2.openCart(); w2.goPay(); w2.setWhen("later"); w2.ORDM.at = new w2.Date().getTime() + 5 * 60000;   // 5 dk sonrası (en erken 30 dk)
  w2.al.length = 0; w2.send(); await bekle(40);
  assert.equal(siparisler(db2).length, 0); assert.match(w2.al[w2.al.length - 1], /teslim günü ve saatini seçin/);
});
test("planlı sipariş: kapalıyken 'Hemen' ile gönderilemez, otomatik 'İleri tarihli'ye döner", async () => {
  const db = fakeDB(), w = make(); saat(w, 2026, 11, 18, 9, 0); w.applyShop({ sched: true, schedLead: 30 });
  w.DB = db; w.AU = {}; w.console.warn = () => {};
  sepet(w, 300); adres(w); w.openCart(); w.goPay();
  assert.equal(w.ORDM.when, "later"); w.setWhen("now"); assert.equal(w.ORDM.when, "later");
  w.send(); await bekle(60); const [o] = siparisler(db); assert.ok(o); assert.ok(o.at > new w.Date().getTime());
});
test("planlı sipariş: yönetici onayı alarmı susturur, saati yaklaşınca yeniden çalar", () => {
  const w = make(); saat(w, 2026, 11, 18, 12, 0); const now = new w.Date().getTime();
  const base = { id: "o1x1", ts: now, name: "A", phone: "5321234567", addr: "x", pay: "y", status: "Yeni", total: 1, sub: 1, items: [] };
  const yarin = { ...base, at: now + 24 * 36e5 };
  assert.equal(w.ordLive(base), true); assert.equal(w.ordLive(yarin), true);                       // onaysız: çalar
  assert.equal(w.ordLive({ ...yarin, ack: true }), false);                                         // onaylı, uzak: susar
  assert.equal(w.ordLive({ ...base, at: now + 30 * 60000, ack: true }), true);                     // onaylı, 30 dk kaldı: çalar
  assert.equal(w.ordLive({ ...yarin, status: "Hazırlanıyor" }), false);
});
test("planlı sipariş: yönetici düğmeleri Onayla → Hazırlamaya başla, onay yerelde kaydolur", () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.CFG && (w.CFG.notAcc = false);
  const now = Date.now(), o = { id: "o1x1", ts: now, name: "Ali", phone: "5321234567", addr: "x", pay: "Nakit", status: "Yeni", total: 100, sub: 100, items: [{ n: "i", q: 1, u: 100, d: [] }], at: now + 864e5, atTxt: "Yarın 12:30" };
  w.localStorage.setItem("orders", JSON.stringify([o])); w.setTab("o"); w.loadOrd();
  let h = w.ordHtml(); assert.match(h, /Onayla · Yarın 12:30/); assert.match(h, /⏰ Yarın 12:30/); assert.doesNotMatch(h, /class="ab go"[^>]*>✅ Kabul et/);
  w.ordAck(0); w.loadOrd(); assert.equal(w.ORD[0].ack, true);
  h = w.ordHtml(); assert.match(h, /Onaylandı/); assert.match(h, /Hazırlamaya başla/); assert.match(h, /onaylandı/);
  assert.match(w.notMsg(w.ORD[0], "Onay"), /onaylandı ✅ Yarın 12:30 için hazırlanacak/);
});
test("planlı sipariş: müşteri takibi ve fiş teslim zamanını gösterir", () => {
  const w = make(); const m = { id: "o1x1", status: "Yeni", at: Date.now() + 864e5, atTxt: "Yarın 12:30", ack: 0 };
  assert.match(w.trkText("Yeni", m), /Yarın 12:30/); assert.match(w.trkText("Yeni", { ...m, ack: 1 }), /onaylandı/);
  assert.match(w.rcBody({ id: "o1x1", ts: Date.now(), name: "A", phone: "1", addr: "x", status: "Yeni", total: 1, sub: 1, items: [], at: m.at, atTxt: "Yarın 12:30" }), /TESLİM: Yarın 12:30/);
});
test("normal (hemen) sipariş etkilenmez: tür teslimat, planlı alan yok", async () => {
  const db = fakeDB(), w = hazir({ fee: 20 }, db); sepet(w, 300); adres(w); w.openCart(); w.goPay(); w.send(); await bekle(60);
  const [o] = siparisler(db); assert.ok(o); assert.equal(o.typ, "delivery"); assert.equal(o.at, 0); assert.equal(o.atTxt, ""); assert.equal(o.fee, 20);
});

// ===================== YÖNETİCİ AYARLARI =====================
test("yönetici: yeni ayar bölümleri formda var ve kaydedilen değerler geri gelir", async () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.setTab("s");
  const $ = (i) => w.document.getElementById(i);
  for (const id of ["sfr", "spk", "spd", "spm", "ssc", "ssl", "ssd", "sss", "ssb", "sbq", "sbl"]) assert.ok($(id), id + " yok");
  $("sfr").value = "750"; $("spk").checked = true; $("spd").value = "8"; $("spm").value = "120"; $("ssc").checked = true; $("ssl").value = "60"; $("ssd").value = "5"; $("sss").value = "30"; $("ssb").value = "45"; $("sbq").value = "15"; $("sbl").value = "180";
  $("sph").value = "905321234567"; await w.shopSave();
  assert.equal(w.CFG.freeFrom, 750); assert.equal(w.CFG.pickup, true); assert.equal(w.CFG.pickDisc, 8); assert.equal(w.CFG.pickMin, 120);
  assert.equal(w.CFG.sched, true); assert.equal(w.CFG.schedLead, 60); assert.equal(w.CFG.schedDays, 5); assert.equal(w.CFG.schedStep, 30); assert.equal(w.CFG.schedLast, 45); assert.equal(w.CFG.bulkQty, 15); assert.equal(w.CFG.bulkLead, 180);
  w.setTab("s"); assert.equal($("sfr").value, "750"); assert.equal($("spk").checked, true); assert.equal($("sss").value, "30");
});
test("yönetici: yeni ayarlar sınırlandırılır (indirim ≤ %50, gün 1–14, negatif yok)", async () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.setTab("s"); const $ = (i) => w.document.getElementById(i);
  $("spd").value = "90"; $("ssd").value = "99"; $("sfr").value = "-5"; $("ssl").value = "-10"; $("sph").value = "905321234567"; await w.shopSave();
  assert.equal(w.CFG.pickDisc, 50); assert.equal(w.CFG.schedDays, 14); assert.equal(w.CFG.freeFrom, 0); assert.equal(w.CFG.schedLead, 0);
});
test("yönetici: ürün formunda eski fiyat ve 'yanına ekle' alanları kaydolur", async () => {
  const w = make(); w.sessionStorage.setItem("adm", "1"); w.openAdmin(); w.setTab("p");
  const id = w.PRODS[0].id; w.openForm(id); const $ = (i) => w.document.getElementById(i);
  assert.ok($("fold") && $("fup")); $("fold").value = "300"; $("fup").checked = true;
  await w.formSave(); const p = w.PRODS.find((x) => x.id === id); assert.equal(p.old, 300); assert.equal(p.up, true);
  w.openForm(id); assert.equal($("fold").value, "300"); assert.equal($("fup").checked, true);
});

// ===================== ÇAKIŞMA KORUMASI =====================
test("gel-al/zaman seçimi sitenin açık-koyu tema ayarını bozmaz", () => {
  const w = hazir({ pickup: true, sched: true }); const once = w.MODE;
  sepet(w, 300); w.openCart(); w.goPay(); w.setOrdType("pickup"); w.setWhen("later"); w.setOrdType("delivery");
  assert.equal(w.MODE, once);
  w.setMode("dark"); assert.equal(w.MODE, "dark");              // tema fonksiyonu hâlâ kendi işini yapar
});
test("yeni yardımcı fonksiyon adları sitedeki mevcut adlarla çakışmaz (her biri tek tanım)", () => {
  const fs = require("fs"), path = require("path");
  const src = fs.readFileSync(process.env.INDEX || path.join(__dirname, "..", "public", "index.html"), "utf8");
  for (const n of ["zp2", "setOrdType", "setWhen", "setDay", "slotsFor", "dayWin", "dayLbl", "atTxt", "slotHtml", "ordModeHtml", "pickForm", "baseFee", "freeBarHtml", "suggItems", "suggHtml", "quickAdd", "stLabel", "modeBar", "ordLive", "ordAck", "swRow", "ordCfgHtml", "readOrdCfg", "isPick", "pickOn", "schedOn", "bulkOn", "leadMin", "mustSched"])
    assert.equal((src.match(new RegExp("function " + n + "\\(", "g")) || []).length, 1, n + " birden fazla tanımlı");
});
