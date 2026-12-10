// Analytics consent gate. Any analytics tag must be added as
//   <script type="text/plain" data-analytics src="..."></script>
// and only loads here when the visitor allows it: no Global Privacy Control
// signal, and analytics not switched off on the Cookie Policy page
// (localStorage "rampart-analytics" = "off").
(() => {
  function analyticsAllowed() {
    if (navigator.globalPrivacyControl === true) return false;
    try { return localStorage.getItem("rampart-analytics") !== "off"; } catch (e) { return true; }
  }
  window.rampartAnalyticsAllowed = analyticsAllowed;
  if (!analyticsAllowed()) return;
  document.querySelectorAll('script[type="text/plain"][data-analytics]').forEach((tag) => {
    const s = document.createElement("script");
    for (const a of tag.attributes) if (a.name !== "type" && a.name !== "data-analytics") s.setAttribute(a.name, a.value);
    if (!tag.src) s.textContent = tag.textContent;
    tag.replaceWith(s);
  });
})();
