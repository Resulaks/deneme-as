// Sipariş oluşturma, numara ve fiyat uyuşmazlığı uyarısı (sahte Firestore ile)
const test = require("node:test");
const assert = require("node:assert/strict");
const { make, open24, fakeDB } = require("./harness");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function sepetHazirla(dbOpts) {
  const w = make(); open24(w);
  const db = fakeDB(dbOpts); w.DB = db; w.AU = {}; w.console.warn = () => {};
  w.cart = []; w.openItem(0, 0); w.addCur();
  w.ADDR = Object.assign({}, w.BLANK, { nm: "Ali Veli", ph: "05321234567", il: "Giresun", ilce: "Merkez", mah: "Atatürk", sok: "Gül Sk", bina: "5" });
  return { w, db };
}
const siparisler = (db) => Object.entries(db.docs).filter(([k]) => k.startsWith("orders/")).map(([, v]) => v);

test("sayaç kuralı çalışırken siparişler ardışık numara alır", async () => {
  const { w, db } = await sepetHazirla();
  for (let i = 0; i < 3; i++) { w.cart = []; w.openItem(0, 0); w.addCur(); w.openCart(); w.goPay(); w.send(); await bekle(40); }
  assert.deepEqual(siparisler(db).map((o) => o.no).sort(), [1, 2, 3]);
});
test("sayaç reddedilse bile sipariş kaydedilir ve görünen numaralar zaman damgasından türemez", async () => {
  const { w, db } = await sepetHazirla({ denyCounters: true });
  w.openCart(); w.goPay(); w.send(); await bekle(40);
  const [o] = siparisler(db);
  assert.ok(o, "sipariş kaydedilmedi"); assert.equal(o.no, undefined);
  // 10 saniye arayla verilen iki siparişin numarası artık aynı olmaz
  const a = w.ordNo({ id: "o1760000000000xabcd1234wxyz" }), b = w.ordNo({ id: "o1760000010000xqrst5678mnop" });
  assert.notEqual(a, b);
  assert.match(a, /^[A-Z0-9]{4}$/);
});
test("çift tıklamada yalnızca bir sipariş oluşur", async () => {
  const { w, db } = await sepetHazirla(); w.openCart(); w.goPay(); w.send(); w.send(); await bekle(80);
  assert.equal(siparisler(db).length, 1);
});
test("çalışma saati dışında sepete ekleme engellenir", () => {
  const w = make(); w.applyShop({ hours: w.INFO.hours.map((h) => [h[0], "00:00", "00:01"]) });   // gün içinde yalnızca 1 dakika açık
  w.openItem(0, 0); w.addCur(); assert.equal(w.cart.length, 0); assert.match(w.al[0] || "", /kapalı/);
});
test("fiyatı değiştirilmiş sipariş yönetici listesinde uyarı gösterir (katalogdan ucuz)", () => {
  const w = make(); w.PRODS = [{ id: "p1", c: "K", n: "Tavuk Döner", d: "", p: 150, e: "x", img: "", rm: [], exs: "", o: 1 }]; w.build();
  const o = { id: "o1x1", ts: Date.now(), name: "A", phone: "5321234567", addr: "x", pay: "y", status: "Yeni", sub: 1, total: 1, items: [{ n: "Tavuk Döner", q: 1, u: 1, d: [] }] };
  assert.match(w.ordWarn(o), /katalog/);
});
test("normal sipariş için fiyat uyarısı çıkmaz", () => {
  const w = make(); w.PRODS = [{ id: "p1", c: "K", n: "Tavuk Döner", d: "", p: 150, e: "x", img: "", rm: [], exs: "", o: 1 }]; w.build();
  const o = { id: "o2x1", ts: Date.now(), name: "A", phone: "5321234567", addr: "x", pay: "y", status: "Yeni", sub: 150, total: 150, items: [{ n: "Tavuk Döner", q: 1, u: 150, d: [] }] };
  assert.equal(w.ordWarn(o), "");
});
test("ara toplam kalemlerle uyuşmazsa uyarı çıkar", () => {
  const w = make(); const o = { id: "o3x1", ts: Date.now(), name: "A", phone: "5321234567", addr: "x", pay: "y", status: "Yeni", sub: 100, total: 100, items: [{ n: "Bilinmeyen", q: 2, u: 150, d: [] }] };
  assert.match(w.ordWarn(o), /ara toplam/);
});
