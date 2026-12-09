// Cookie Policy analytics control. Stores "off" under rampart-analytics; clears it to switch back on.
(function () {
  var KEY = "rampart-analytics";
  var btn = document.getElementById("analytics-toggle");
  var status = document.getElementById("analytics-status");
  if (!btn || !status) return;
  var gpc = navigator.globalPrivacyControl === true;
  function read() { try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; } }
  function render(on) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    status.textContent = gpc
      ? "Analytics is off: your browser sends a Global Privacy Control signal."
      : on ? "Analytics is on for this browser." : "Analytics is off for this browser.";
  }
  if (gpc) { btn.disabled = true; btn.setAttribute("aria-disabled", "true"); render(false); return; }
  render(read());
  btn.addEventListener("click", function () {
    var on = !read();
    try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch (e) {}
    render(read());
  });
})();
