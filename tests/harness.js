// public/index.html dosyasını sahte tarayıcıda (jsdom) yükler. Dış betikler (Firebase, Haritalar) yüklenmez:
// site "yerel mod"da açılır; testler ihtiyaç duyduklarında sahte Firestore (w.DB / w.AU) takar.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs");
const path = require("path");
const pencereler = [];
// Sayfanın zamanlayıcıları (alarm vb.) test sürecinin kapanmasını engellemesin
require("node:test").after(() => { pencereler.forEach((x) => { try { x.close(); } catch (e) {} }); });
const FILE = process.env.INDEX || path.join(__dirname, "..", "public", "index.html");

exports.make = function (pre, url) {
  const html = fs.readFileSync(FILE, "utf8").replace(/<script src="[^"]+"><\/script>/g, "");
  const vc = new VirtualConsole();
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: url || "https://x.test/", virtualConsole: vc, beforeParse(w) { if (pre) pre(w); } });
  const w = dom.window;
  pencereler.push(w);
  w.al = []; w.opened = [];
  w.alert = (m) => w.al.push(String(m)); w.confirm = () => true; w.prompt = () => null;
  w.open = (u) => { w.opened.push(u); };
  w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = async () => ({ json: async () => [] });
  Object.defineProperty(w.navigator, "geolocation", { value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 40.9, longitude: 38.7 } }) } });
  [...w.document.querySelectorAll("script")].map((s) => s.textContent).filter(Boolean).forEach((c) => w.eval(c));
  return w;
};
// Çalışma saatlerini 7/24 yapar (testler hangi saatte çalışırsa çalışsın dükkan açık olsun)
exports.open24 = (w) => w.applyShop({ hours: w.INFO.hours.map((h) => [h[0], "00:00", "23:59"]) });
// Firestore'u taklit eder (yalnızca testin kullandığı yüzey)
exports.fakeDB = function (opts) {
  opts = opts || {};
  const docs = {};
  const ref = (p) => ({
    path: p,
    set: async (d) => { if (opts.denyCounters && p.startsWith("counters/")) throw { code: "permission-denied" }; docs[p] = JSON.parse(JSON.stringify(d)); },
    get: async () => ({ exists: !!docs[p], data: () => docs[p] }),
    update: async (u) => { docs[p] = Object.assign({}, docs[p], u); },
    onSnapshot(cb) { setTimeout(() => cb({ exists: !!docs[p], data: () => docs[p] }), 0); return () => {}; },
  });
  return {
    docs,
    doc: ref,
    collection: (n) => ({ doc: (id) => ref(n + "/" + id), onSnapshot() { return () => {}; } }),
    async runTransaction(fn) {
      const wr = []; await fn({ get: async (r) => r.get(), set: (r, d) => wr.push([r, d]) });
      for (const [r] of wr) if (opts.denyCounters && r.path.startsWith("counters/")) throw { code: "permission-denied" };
      for (const [r, d] of wr) docs[r.path] = JSON.parse(JSON.stringify(d));
    },
  };
};
