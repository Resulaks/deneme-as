// Yönetici ekranı /admin adresinden açılır; sayfada yönetici düğmesi yoktur
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { make } = require("./harness");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const acik = (w) => w.document.getElementById("adm").style.display === "block";

test("ana sayfada yönetici düğmesi görünmez ve yönetici ekranı kapalıdır", () => {
  const w = make(null, "https://x.test/");
  const dugmeler = [...w.document.querySelectorAll('[onclick*="openAdmin("]')];
  assert.ok(dugmeler.every((b) => b.style.display === "none"), "görünür yönetici düğmesi var");
  assert.equal(acik(w), false);
});
test("/admin adresi yönetici ekranını açar ve giriş formunu gösterir", () => {
  const w = make(null, "https://x.test/admin");
  assert.equal(acik(w), true); assert.ok(w.document.getElementById("au") && w.document.getElementById("ap"), "giriş formu yok");
});
test("sondaki eğik çizgi ve büyük/küçük harf fark etmez", () => {
  for (const yol of ["/admin/", "/Admin", "/ADMIN/"]) assert.equal(acik(make(null, "https://x.test" + yol)), true, yol);
});
test("benzer adresler yönetici ekranını AÇMAZ", () => {
  for (const yol of ["/administrator", "/admin/x", "/adminx", "/yonetim", "/", "/?admin"]) assert.equal(acik(make(null, "https://x.test" + yol)), false, yol);
});
test("/admin adresinde 'Siteye dön' ana sayfaya götürür", () => {
  const w = make(null, "https://x.test/admin"); w.closeAdmin();
  assert.equal(w.location.pathname, "/"); assert.equal(acik(w), false);
});
test("tarayıcının geri/ileri tuşları ekranı adresle senkron tutar", async () => {
  const w = make(null, "https://x.test/admin"); w.closeAdmin();
  w.history.back(); await bekle(80);
  assert.equal(w.location.pathname, "/admin"); assert.equal(acik(w), true);
  w.history.forward(); await bekle(80);
  assert.equal(w.location.pathname, "/"); assert.equal(acik(w), false);
});
test("arama motorları /admin sayfasını dizine almasın (noindex), ana sayfada yok", () => {
  const a = make(null, "https://x.test/admin"), b = make(null, "https://x.test/");
  assert.ok(a.document.querySelector('meta[name="robots"][content*="noindex"]'));
  assert.equal(b.document.querySelector('meta[name="robots"][content*="noindex"]'), null);
});
test("firebase-config.js mutlak yoldan yüklenir (/admin/ altında bulunabilsin)", () => {
  const src = fs.readFileSync(process.env.INDEX || path.join(__dirname, "..", "public", "index.html"), "utf8");
  assert.match(src, /<script src="\/firebase-config\.js"><\/script>/);
  assert.doesNotMatch(src, /<script src="firebase-config\.js"><\/script>/);
});
test("yönetici ekranı normal siteyi bozmaz: müşteri ana sayfası menüyü gösterir", () => {
  const w = make(null, "https://x.test/"); assert.ok(w.document.getElementById("menu").innerHTML.length > 500);
});
