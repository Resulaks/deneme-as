// Zararlı kod enjeksiyonu testleri: her alan ayrı bir sayfa örneğinde denenir (sızıntı birbirini kirletmesin).
const test = require("node:test");
const assert = require("node:assert/strict");
const { make } = require("./harness");

const P1 = '"><i id="PWN"></i><img src=x data-pwn="1">\'';   // HTML bağlamını kırmaya çalışır
const P2 = "');window.__pwn=1;//";                          // onclick="fn('…')" bağlamını kırmaya çalışır
const sizdi = (w) => !!(w.document.querySelector("#PWN") || w.document.querySelector("[data-pwn]"));
const yonetici = () => { const w = make(); w.sessionStorage.setItem("adm", "1"); return w; };
const urun = { id: "p1", c: "Kat", n: "Urun", d: "Aciklama", p: 10, e: "🍔", img: "", rm: ["a"], exs: "Ekstra:10", o: 1 };

// ---- yönetici verisi → müşteri ekranı
for (const f of ["c", "n", "d", "e"])
  test(`müşteri ekranı: ürün.${f} kaçışlanır`, () => { const w = make(); w.PRODS = [{ ...urun, [f]: P1 }]; w.build(); w.openItem(0, 0); assert.equal(sizdi(w), false); });
test("müşteri ekranı: çıkarılabilir malzeme adı kaçışlanır", () => { const w = make(); w.PRODS = [{ ...urun, rm: [P1] }]; w.build(); w.openItem(0, 0); assert.equal(sizdi(w), false); });
test("müşteri ekranı: ekstra adı kaçışlanır", () => { const w = make(); w.PRODS = [{ ...urun, exs: P1.replace(/:/g, "") + ":10" }]; w.build(); w.openItem(0, 0); assert.equal(sizdi(w), false); });
test('ürün görseli: data:image/png;base64,x" data-pwn="1 reddedilir (menü + ürün sayfası)', () => {
  const w = make(); w.PRODS = [{ ...urun, img: 'data:image/png;base64,x" data-pwn="1' }]; w.build(); w.openItem(0, 0); assert.equal(sizdi(w), false);
});
test("ürün görseli: geçerli base64 görsel korunur", () => {
  const w = make(); const img = "data:image/png;base64,iVBORw0KGgo="; w.PRODS = [{ ...urun, img }]; w.build(); assert.equal(w.PRODS[0].img, img);
});
for (const f of ["shop", "about", "addr", "tel", "area", "pay", "msg"])
  test(`müşteri ekranı: dükkan.${f} kaçışlanır`, () => { const w = make(); w.applyShop({ [f]: P1, closed: f === "msg" }); w.openInfo(); assert.equal(sizdi(w), false); });
for (const f of ["t", "x", "b", "l", "img"])
  test(`müşteri ekranı: reklam.${f} kaçışlanır`, () => {
    const w = make(); w.ADS = { on: true, sec: 5, slides: [{ id: "a1", t: "T", x: "X", b: "B", l: "https://a.b", img: "", on: true, [f]: f === "img" ? 'data:image/png;base64,x" data-pwn="1' : P1 }] }; w.adsRender(); assert.equal(sizdi(w), false);
  });

// ---- müşteri verisi → yönetici ekranı ve fiş
const siparis = (extra) => ({ id: "o1x1", ts: Date.now(), no: 1, name: "A", phone: "5321234567", addr: "x", pay: "y", note: "", status: "Yeni", total: 1, sub: 1, fee: 0, items: [{ n: "i", q: 1, u: 1, d: [] }], ...extra });
for (const f of ["name", "phone", "addr", "pay", "note", "coupon", "cid", "cov", "km", "lat", "lng"])
  test(`yönetici sipariş listesi: müşteri alanı ${f} kaçışlanır`, () => {
    const w = yonetici(); w.localStorage.setItem("orders", JSON.stringify([siparis({ [f]: P1 })])); w.openAdmin(); w.setTab("o"); w.loadOrd(); w.admDraw(); assert.equal(sizdi(w), false);
  });
test("yönetici sipariş listesi: kalem adı/detayı kaçışlanır", () => {
  const w = yonetici(); w.localStorage.setItem("orders", JSON.stringify([siparis({ items: [{ n: P1, q: 1, u: 1, d: [P1] }] })])); w.openAdmin(); w.setTab("o"); w.loadOrd(); w.admDraw(); assert.equal(sizdi(w), false);
});
test("fiş gövdesi (yazdırma): müşteri alanları kaçışlanır", () => {
  const w = yonetici(); const d = w.document.createElement("div"); d.innerHTML = w.rcBody(siparis({ name: P1, addr: P1, note: P1, items: [{ n: P1, q: 1, u: 1, d: [P1] }] })); w.document.body.appendChild(d); assert.equal(sizdi(w), false);
});

// ---- onclick="fn('…')" bağlamı: işleyici kodunu GERÇEKTEN çalıştırıp saldırı kodunun yürütülüp yürütülmediğine bakar
function calistir(w) {
  w.confirm = () => false; w.alert = () => {}; let ran = false;
  w.document.querySelectorAll("*").forEach((el) => { for (const a of el.attributes) if (/^on/i.test(a.name) && a.value.includes("__pwn")) { w.__pwn = undefined; try { w.eval("(function(event){" + a.value + "\n}).call(null,{})"); } catch (e) {} if (w.__pwn === 1) ran = true; } });
  return ran;
}
const ls = (w, k, v) => w.localStorage.setItem(k, JSON.stringify(v));
const onclickler = [
  ["kupon kodu", (w) => { ls(w, "coupons", [{ code: P2, type: "pct", val: 10, on: true }]); w.setTab("c"); }],
  ["kurye kimliği", (w) => { ls(w, "couriers", [{ id: P2, name: "K", phone: "1", on: true }]); w.setTab("u"); }],
  ["sadakat anahtarı", (w) => { ls(w, "loyalty", [{ ph: P2, name: "M", pts: 5, tot: 5 }]); w.setTab("y"); }],
  ["ürün kimliği", (w) => { w.PRODS = [{ id: P2, c: "K", n: "x", d: "", p: 1, e: "x", img: "", rm: [], exs: "", o: 1 }]; w.build(); w.setTab("p"); }],
  ["reklam kimliği", (w) => { w.ADS = { on: true, sec: 5, slides: [{ id: P2, t: "t", x: "x", b: "b", l: "", on: true }] }; w.setTab("k"); }],
];
for (const [ad, kur] of onclickler)
  test(`yönetici paneli: ${ad} onclick içinde kod çalıştıramaz`, () => { const w = yonetici(); kur(w); w.openAdmin(); w.admDraw(); assert.equal(calistir(w), false); });

// ---- yerel yönetici girişi
test("Firebase yapılandırılmışken admin/admin123 ile yerel giriş reddedilir", () => {
  const w = make((win) => { win.FIREBASE_CONFIG = { apiKey: "x", projectId: "y" }; });
  w.openAdmin(); w.document.getElementById("au").value = "admin"; w.document.getElementById("ap").value = "admin123"; w.login(); assert.equal(w.ADMIN, false);
});
test("yanlış şifre her zaman reddedilir", () => {
  const w = make(); w.openAdmin(); w.document.getElementById("au").value = "admin"; w.document.getElementById("ap").value = "yanlis"; w.login(); assert.equal(w.ADMIN, false);
});
