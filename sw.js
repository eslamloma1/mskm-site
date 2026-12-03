/* MSKM — Service Worker
   وجود ملف خدمة فيه fetch handler هو شرط كروم الأساسي عشان يعرض
   تثبيت التطبيق (beforeinstallprompt) أصلًا — من غيره الزر مستحيل
   يثبّت مهما اتضغط. الكاش هنا خفيف: الصفحة من الشبكة الأول، والصور
   والأصول الثابتة من الكاش عشان التطبيق يفتح بسرعة. */
var CACHE = "mskm-v5-10";
var CORE = ["./", "./index.html"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).catch(function () {})
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* الصفحة نفسها: شبكة الأول عشان المحتوى دايمًا حديث، والكاش بديل أوفلاين */
  if (req.mode === "navigate" || (req.headers.get("accept") || "").indexOf("text/html") > -1) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match("./index.html");
      })
    );
    return;
  }

  /* باقي الأصول (صور/خطوط/ملفات ثابتة): كاش الأول مع تحديث في الخلفية */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
