// Funnel events go to the Odapt control plane (text/plain JSON: no CORS preflight).
// session_id is an anonymous per-browser id, so uniques can be counted; nothing else identifies anyone.
(function () {
  const EVENTS = "https://api.odapt.ai/events";
  let vid = null;
  try { vid = localStorage.getItem("mb-vid"); if (!vid) localStorage.setItem("mb-vid", vid = crypto.randomUUID()); } catch {}
  const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) || location.protocol === "file:";
  // Also counted on our own analytics: /t.js (no cookies, honours Do Not Track) sends views, clicks and scrolls itself.
  // Named clicks and copies are marked for it here; other events below are passed to it once it has loaded.
  const waiting = [];
  const count = (name) => { if (window.tally) window.tally(name); else waiting.push(name); };
  if (!local) {
    document.querySelectorAll("[data-track]").forEach((el) => { el.dataset.ev = el.dataset.track; });
    const cli = document.querySelector(".cli-box");
    if (cli) cli.dataset.evCopy = "install";
    const s = document.createElement("script");
    s.src = "/t.js";
    s.dataset.site = "music-bench";
    s.onload = () => { if (window.tally) waiting.splice(0).forEach((name) => window.tally(name)); };
    document.head.appendChild(s);
  }
  window.track = function (type, props) {
    if (local) return console.debug("[track]", type, props || {});
    if (type === "section_view") count("section:" + props.id);
    if (type === "audio_play" || type === "theme_toggle") count(type);
    try {
      const body = JSON.stringify({ app: "music-bench", type, session_id: vid, props: props || {} });
      if (!(navigator.sendBeacon && navigator.sendBeacon(EVENTS, new Blob([body], { type: "text/plain" })))) {
        fetch(EVENTS, { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => {});
      }
    } catch {}
  };
  track("view", { referrer: document.referrer || null, path: location.pathname });
  let deep = false;
  addEventListener("scroll", () => {
    if (deep) return;
    const h = document.documentElement;
    if ((h.scrollTop + innerHeight) / h.scrollHeight > 0.75) { deep = true; track("scroll_deep"); }
  }, { passive: true });
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href^='http']");
    if (a && a.host !== location.host) track("outbound", { href: a.href });
  });
  const seen = new Set();
  const io = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting && !seen.has(x.target.id)) { seen.add(x.target.id); track("section_view", { id: x.target.id }); }
  }), { threshold: 0.4 });
  if (io) document.querySelectorAll("section[id]").forEach((s) => io.observe(s));
})();
