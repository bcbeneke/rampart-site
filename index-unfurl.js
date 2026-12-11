/* Page index, option C (owner's pick, 2026-12-10). At 1100px and wider the index
   unfurls in the left margin. Each entry appears only once the opening screen has
   scrolled up past it, so it never sits over the hero. Past and later sections fold
   to their number; the current section and the next two show their names. Below
   961px the existing pill index in woven.js is used instead. */
(() => {
  const source = document.getElementById("page-index");
  if (!source) return;
  const header = document.querySelector(".top");
  const opening = document.querySelector(".home-opening") || document.getElementById("top");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const roomy = window.matchMedia("(min-width: 961px)");

  const items = Array.from(source.querySelectorAll("a")).map((a) => ({
    id: a.hash.slice(1),
    n: a.querySelector(".rail-n").textContent.trim(),
    label: a.querySelector(".rail-l").textContent.trim(),
    el: document.getElementById(a.hash.slice(1)),
  })).filter((item) => item.el);
  if (!items.length) return;

  const nav = document.createElement("nav");
  nav.className = "ix-unfurl";
  nav.setAttribute("aria-label", "On this page");
  const ol = document.createElement("ol");
  ol.innerHTML = items.map((item) =>
    `<li><a href="#${item.id}"><span class="ix-n" aria-hidden="true">${item.n}</span><span class="ix-l">${item.label}</span></a></li>`
  ).join("");
  nav.append(ol);
  document.body.append(nav);
  const lis = Array.from(ol.children);
  const bands = Array.from(document.querySelectorAll(".band--violet"));
  const links = lis.map((li) => li.firstElementChild);

  let tops = [];
  let frame = 0;

  function measure() {
    nav.style.setProperty("--ix-top", `${header.offsetHeight + 28}px`);
    const y = window.scrollY;
    tops = items.map((item) => item.el.getBoundingClientRect().top + y);
    schedule();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function paint() {
    frame = 0;
    if (!roomy.matches) return;
    const y = window.scrollY;
    const line = y + Math.min(240, window.innerHeight * 0.3);
    let current = 0;
    tops.forEach((top, k) => { if (top <= line) current = k; });

    // Every position is read before anything is written, so a scroll frame costs one
    // layout rather than one per entry.
    // Unfurl: an entry shows once the opening screen's bottom edge has passed above it.
    const clearFrom = opening.getBoundingClientRect().bottom;
    const listTop = ol.getBoundingClientRect().top;
    // Over the violet band, an entry drops its light ground and turns light itself.
    const bandRects = bands.map((band) => band.getBoundingClientRect());
    const geo = lis.map((li) => {
      const r = li.getBoundingClientRect(), mid = (r.top + r.bottom) / 2;
      return { band: bandRects.some((b) => b.top <= mid && b.bottom >= mid), on: clearFrom <= listTop + li.offsetTop + 4 };
    });
    let shown = 0;
    lis.forEach((li, k) => {
      const { band, on } = geo[k];
      li.classList.toggle("is-band", band);
      li.classList.toggle("is-on", on);
      li.inert = !on;
      if (on) shown++;
      li.dataset.pos = k < current ? "past" : k === current ? "now" : k <= current + 2 ? "next" : "later";
      if (k === current) links[k].setAttribute("aria-current", "location");
      else links[k].removeAttribute("aria-current");
    });
    nav.classList.toggle("is-on", shown > 0);
  }

  ol.addEventListener("click", (event) => {
    const a = event.target.closest("a");
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const item = items.find((entry) => entry.id === a.hash.slice(1));
    if (!item) return;
    event.preventDefault();
    item.el.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#" + item.id);
    const heading = item.el.querySelector("h1, h2, h3") || item.el;
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("load", measure);
  roomy.addEventListener("change", measure);
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.querySelector("main"));
  measure();
})();
