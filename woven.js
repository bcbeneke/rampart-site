(() => {
  const header = document.querySelector(".top");
  const drawer = document.getElementById("drawer");
  const burger = header.querySelector(".burger");
  const mobile = window.matchMedia("(max-width: 960px)");

  function closeDrawer() {
    drawer.hidden = true;
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
  }

  function linkedSection(link) {
    const url = new URL(link.href);
    const path = (value) => value.replace(/index\.html$/, "");
    if (url.origin !== location.origin || path(url.pathname) !== path(location.pathname)) return null;
    return document.getElementById(url.hash.slice(1));
  }

  function focusSection(section) {
    const heading = section.querySelector("h1, h2, h3") || section;
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }

  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || drawer.hidden) return;
    closeDrawer();
    burger.focus();
  });
  mobile.addEventListener("change", () => {
    if (!mobile.matches && !drawer.hidden) closeDrawer();
  });

  header.addEventListener("click", (event) => {
    const link = event.target.closest(".panel a, #drawer a, .menu-link");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = linkedSection(link);
    if (!target) return;
    const panel = link.closest(".panel");
    if (panel) {
      panel.hidden = true;
      panel.previousElementSibling.setAttribute("aria-expanded", "false");
    }
    if (!drawer.hidden) closeDrawer();
    requestAnimationFrame(() => focusSection(target));
  });

  // Tap outside closes the drawer on every page, including those without the index.
  document.addEventListener("pointerdown", (event) => {
    if (!drawer.hidden && !header.contains(event.target)) closeDrawer();
  });

  // Dropdowns open under their own button; nudge one back inside the viewport if it would overflow.
  header.addEventListener("click", (event) => {
    if (!event.target.closest(".menu-btn")) return;
    requestAnimationFrame(() => {
      header.querySelectorAll(".panel").forEach((panel) => {
        panel.style.left = "";
        if (panel.hidden) return;
        const over = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 16);
        if (over > 0) panel.style.left = (-8 - over) + "px";
      });
    });
  });

  const index = document.querySelector(".woven-index");
  if (!index) return;

  // Phones: the same page index, inside the menu drawer.
  const drawerWrap = drawer.querySelector(".wrap");
  if (drawerWrap && !drawer.querySelector(".drawer-index")) {
    const copy = document.createElement("details");
    copy.className = "drawer-index";
    copy.innerHTML = "<summary>On this page</summary>";
    const ol = index.querySelector("ol").cloneNode(true);
    ol.removeAttribute("id");
    ol.hidden = false;
    copy.append(ol);
    drawerWrap.prepend(copy);
  }
  const trigger = index.querySelector("button");
  const list = index.querySelector("ol");
  const wide = window.matchMedia("(min-width: 1620px)");
  const links = Array.from(list.querySelectorAll("a")).map((link) => ({
    link,
    section: linkedSection(link),
  })).filter(({ section }) => section);
  const hero = document.getElementById("top");
  const opening = document.querySelector(".home-opening");
  const notice = document.querySelector(".notice");
  const darkBand = document.querySelector(".band--violet");
  let sections = [];
  let revealAt = 0;
  let frame = 0;
  let currentLink = null;
  let openingHeaderSize;

  function openIndex(open) {
    trigger.setAttribute("aria-expanded", String(open));
    list.hidden = !open;
    schedule();
  }

  function paint() {
    frame = 0;
    const y = window.scrollY;
    const visible = y >= revealAt;
    if (!visible && index.contains(document.activeElement)) {
      header.querySelector(".brand").focus({ preventScroll: true });
    }
    if (index.hidden === visible) index.hidden = !visible;
    if (!visible) return;

    const line = y + Math.min(240, window.innerHeight * 0.3);
    const active = sections.findLast(({ top }) => top <= line)?.link;

    // Read every position first, then write, so a scroll frame costs one layout.
    const band = darkBand ? darkBand.getBoundingClientRect() : null;
    const elements = band && !list.hidden ? links.map(({ link }) => link) : [];
    if (band && window.innerWidth > 960) elements.unshift(trigger);
    const colors = elements.map((element) => {
      const rect = element.getBoundingClientRect();
      const midpoint = rect.top + rect.height / 2;
      return midpoint >= band.top && midpoint <= band.bottom;
    });

    if (active && active !== currentLink) {
      currentLink?.removeAttribute("aria-current");
      active.setAttribute("aria-current", "location");
      currentLink = active;
    }
    if (!band) return;
    if (window.innerWidth <= 960) trigger.classList.remove("index-light");
    elements.forEach((element, i) => element.classList.toggle("index-light", colors[i]));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    if (opening) {
      const headerSize = header.offsetHeight + (notice?.offsetHeight ?? 0);
      if (headerSize !== openingHeaderSize) {
        openingHeaderSize = headerSize;
        opening.style.setProperty("--opening-header-size", `${headerSize}px`);
      }
    }
    const y = window.scrollY;
    revealAt = Math.max(window.innerHeight, hero.getBoundingClientRect().bottom + y);
    sections = links.map(({ section, link }) => ({ link, top: section.getBoundingClientRect().top + y }));
    schedule();
  }

  trigger.addEventListener("click", () => {
    if (!drawer.hidden) closeDrawer();
    openIndex(list.hidden);
  });
  index.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || list.hidden) return;
    openIndex(false);
    trigger.focus();
  });
  list.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = linkedSection(link);
    if (!target) return;
    requestAnimationFrame(() => {
      focusSection(target);
      if (!wide.matches) openIndex(false);
    });
  });
  document.addEventListener("pointerdown", (event) => {
    if (!wide.matches && !list.hidden && !index.contains(event.target)) openIndex(false);
  });
  wide.addEventListener("change", () => openIndex(wide.matches));
  list.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("pageshow", measure);
  if ("ResizeObserver" in window) {
    const layoutObserver = new ResizeObserver(measure);
    layoutObserver.observe(document.querySelector("main"));
    if (opening) {
      layoutObserver.observe(header);
      if (notice) layoutObserver.observe(notice);
    }
  }
  openIndex(wide.matches);
  measure();
})();
