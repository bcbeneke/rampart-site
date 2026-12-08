(() => {
  /* Header menus: click to open, Escape or an outside click closes, one open at a time. */
  const btns = [...document.querySelectorAll(".menu-btn")];
  const close = (except) => btns.forEach((b) => {
    if (b === except) return;
    b.setAttribute("aria-expanded", "false");
    document.getElementById(b.getAttribute("aria-controls")).hidden = true;
  });
  btns.forEach((b) => {
    const panel = document.getElementById(b.getAttribute("aria-controls"));
    b.addEventListener("click", () => {
      const open = b.getAttribute("aria-expanded") === "true";
      close(b);
      b.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
    });
    panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); b.focus(); } });
    b.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".menu > li")) close(); });
  document.addEventListener("focusin", (e) => { if (!e.target.closest(".menu > li")) close(); });

  /* Small screens: one drawer. */
  const burger = document.querySelector(".burger"), drawer = document.getElementById("drawer");
  if (burger && drawer) {
    burger.addEventListener("click", () => {
      const open = burger.getAttribute("aria-expanded") === "true";
      burger.setAttribute("aria-expanded", String(!open));
      burger.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      drawer.hidden = open;
    });
    drawer.addEventListener("click", (e) => { if (e.target.closest("a")) { drawer.hidden = true; burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Open menu"); } });
  }

  /* The chain draws its hand-offs, then the one Rampart line, once it is on screen. */
  const chain = document.querySelector(".chain");
  if (chain) {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { chain.classList.add("in"); io.disconnect(); } }), { threshold: 0.3 });
      io.observe(chain);
    } else chain.classList.add("in");
  }

  /* Contact form: checks the fields; sends nothing until an endpoint is set. */
  const form = document.getElementById("talk-form");
  if (form) {
    const status = document.getElementById("talk-status");
    const msgs = { "f-email": "Write a work email, like name@company.com.", "f-co": "Add your company name.", "f-type": "Choose the one that fits best." };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let first = null;
      for (const id of Object.keys(msgs)) {
        const el = document.getElementById(id), ok = el.checkValidity();
        el.setAttribute("aria-invalid", ok ? "false" : "true");
        document.getElementById(id + "-help").textContent = ok ? "" : msgs[id];
        if (!ok && !first) first = el;
      }
      if (first) { first.focus(); status.textContent = ""; return; }
      if (!form.dataset.endpoint) { status.textContent = "Nothing was sent: this form isn't connected yet. Write to contact@rampartpay.com instead."; return; }
      const btn = form.querySelector("button"); btn.disabled = true; status.textContent = "Sending…";
      fetch(form.dataset.endpoint, { method: "POST", body: new FormData(form) })
        .then((r) => { status.textContent = r.ok ? "Thanks. We'll reply to " + document.getElementById("f-email").value.trim() + "." : "That didn't go through. Try again in a minute."; })
        .catch(() => { status.textContent = "That didn't go through. Check your connection and try again."; })
        .finally(() => { btn.disabled = false; });
    });
  }
})();

(() => {
  const rail = document.querySelector(".rail");
  if (!rail) return;
  const hero = document.getElementById("top");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrowLayout = window.matchMedia("(max-width: 1199px)");
  const list = rail.querySelector("ol");
  const indexToggle = rail.querySelector("button.rail-h");
  indexToggle?.addEventListener("click", () => {
    const open = indexToggle.getAttribute("aria-expanded") === "true";
    indexToggle.setAttribute("aria-expanded", String(!open));
  });
  const links = [...list.querySelectorAll("a")];
  const sections = new Map(links.map((link) => [link.hash.slice(1), link]));
  let current;
  let revealAt = 0;

  const alignCurrentLink = (animate) => {
    const link = sections.get(current);
    if (!rail.classList.contains("is-visible") || !narrowLayout.matches || !link || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: link.offsetLeft - 12, behavior: animate && !reducedMotion.matches ? "smooth" : "instant" });
  };

  const updateVisibility = () => {
    const visible = window.scrollY >= revealAt;
    if (visible === rail.classList.contains("is-visible")) return;
    if (!visible && rail.contains(document.activeElement)) {
      document.querySelector(".brand")?.focus({ preventScroll: true });
    }
    rail.classList.toggle("is-visible", visible);
    if (visible) alignCurrentLink(false);
  };

  const measureFold = () => {
    const endOfHero = hero ? hero.getBoundingClientRect().bottom + window.scrollY : 0;
    revealAt = Math.max(window.innerHeight, endOfHero);
    updateVisibility();
  };

  window.addEventListener("scroll", updateVisibility, { passive: true });
  window.addEventListener("resize", measureFold, { passive: true });
  window.addEventListener("pageshow", measureFold);
  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(measureFold);
    for (const element of [hero, document.querySelector(".notice"), document.querySelector(".top")]) {
      if (element) resizeObserver.observe(element);
    }
  }
  measureFold();

  const setCurrent = (id) => {
    if (id === current) return;
    sections.get(current)?.removeAttribute("aria-current");
    current = id;
    sections.get(id)?.setAttribute("aria-current", "location");
    alignCurrentLink(true);
  };
  setCurrent(hero?.id);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const firstVisible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (firstVisible) setCurrent(firstVisible.target.id);
    }, { rootMargin: "-35% 0px -60% 0px" });
    for (const id of sections.keys()) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
  }
})();
