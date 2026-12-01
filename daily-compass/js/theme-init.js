/* Applies saved theme and text size before first paint. Reads only this device's localStorage. */
(function () {
  try {
    var s = (JSON.parse(localStorage.getItem("dailyCompass.v1") || "{}") || {}).settings || {};
    var r = document.documentElement;
    if (s.theme === "light" || s.theme === "dark") r.setAttribute("data-theme", s.theme);
    if (s.textSize === "large" || s.textSize === "larger") r.setAttribute("data-text", s.textSize);
  } catch (e) { /* storage unavailable: system defaults */ }
})();
