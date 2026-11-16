// Mesafe kademeleri, minimum sepet ve teslimat ücreti
const test = require("node:test");
const assert = require("node:assert/strict");
const { make } = require("./harness");

const D = 6371 * Math.PI / 180;   // 1 derece enlem = D km
const DUKKAN = { lat: 40.91, lng: 38.70, km: 25, min: 0, fee: 0, zones: [{ km: 10, min: 250, fee: 30 }, { km: 20, min: 500, fee: 60 }], minMode: "block" };
function kur(extra) { const w = make(); w.applyShop({ ...DUKKAN, ...extra }); return w; }
const konum = (w, km) => { w.ADDR.lat = 40.91 + km / D; w.ADDR.lng = 38.70; w.ADDR.src = "pin"; w.ADDR.nf = false; };

test("kademe sınırları: 9,999 / 10 / 10,001 / 20 / 20,001 km", () => {
  const w = kur();
  const hesap = (km) => { konum(w, km); const p = w.pricing(0); return [p.min, p.fee]; };
  assert.deepEqual(hesap(9.999), [250, 30]);
  assert.deepEqual(hesap(10), [250, 30]);       // sınır dahil
  assert.deepEqual(hesap(10.001), [500, 60]);
  assert.deepEqual(hesap(20), [500, 60]);
  assert.deepEqual(hesap(20.001), [500, 60]);   // son kademe ötesi: son kademe
});
test("block modu: kademe altındaki sepet engellenir, eşit olan geçer", () => {
  const w = kur(); konum(w, 5);
  assert.equal(w.pricing(200).block, true); assert.equal(w.pricing(200).short, 50);
  assert.equal(w.pricing(250).block, false);
});
test("fill modu: eksik tutar toplama eklenir, engellenmez", () => {
  const w = kur({ minMode: "fill" }); konum(w, 5);
  assert.equal(w.pricing(200).fill, 50); assert.equal(w.pricing(200).block, false);
});
test("adres haritada bulunamazsa (nf) en uzak kademenin minimum ve ücreti uygulanır", () => {
  const w = kur(); w.ADDR.lat = null; w.ADDR.lng = null; w.ADDR.src = ""; w.ADDR.nf = true;
  const p = w.pricing(100);
  assert.equal(p.min, 500); assert.equal(p.fee, 60);
});
test("kapsama yarıçapı: 24 km içeride, 30 km dışarıda", () => {
  const w = kur(); konum(w, 24); assert.equal(w.covInfo().state, "ok"); konum(w, 30); assert.equal(w.covInfo().state, "out");
});
test("kademe yoksa genel minimum ve ücret kullanılır", () => {
  const w = make(); w.applyShop({ lat: 40.91, lng: 38.70, km: 0, min: 150, fee: 20, zones: [] }); konum(w, 5);
  const p = w.pricing(0); assert.equal(p.min, 150); assert.equal(p.fee, 20);
});
