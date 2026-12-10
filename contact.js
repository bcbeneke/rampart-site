// Contact form. Sends the way rampartpay.com does: a JSON POST of
// { email, company, role, message } to the site's own /api/contact Worker.
// The thank-you panel appears only when the Worker answers { ok: true };
// anything else shows the Worker's error (or a network message) with the email address.
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const TO = "hello@rampartpay.com";
  const ENDPOINT = form.dataset.endpoint || "/api/contact";
  const status = document.getElementById("contact-status");
  const panel = document.getElementById("contact-done");
  const btn = form.querySelector('button[type="submit"]');
  const btnHTML = btn.innerHTML;
  const msgs = {
    "f-email": "Write a work email, like name@company.com.",
    "f-co": "Add your company name.",
    "f-type": "Choose the one that fits best.",
  };
  const val = (id) => document.getElementById(id).value.trim();

  // The message hint follows "You Are", so each visitor knows what is worth telling us.
  const type = document.getElementById("f-type");
  const hint = document.getElementById("f-msg-hint");
  const HINTS = {
    "An HCM or HRIS platform": "Your product, and the countries your customers ask for first.",
    "A payroll provider or EOR": "The countries you run today, and roughly how many clients.",
    "Interested in the Development Partner Program": "The countries you'd like to go live in first, and when.",
    "Something else": "Tell us what you're working on.",
  };
  if (type && hint) {
    const baseHint = hint.textContent;
    const syncHint = (fade) => {
      const next = HINTS[type.value] || baseHint;
      if (hint.textContent === next) return;
      hint.textContent = next;
      if (fade && hint.animate) hint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
    };
    type.addEventListener("change", () => syncHint(true));
    syncHint(false);
  }

  function check() {
    let first = null;
    for (const id of Object.keys(msgs)) {
      const el = document.getElementById(id);
      const ok = el.checkValidity();
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      document.getElementById(id + "-help").textContent = ok ? "" : msgs[id];
      if (!ok && !first) first = el;
    }
    return first;
  }

  // Status line: a sentence plus a working email link, built as nodes (no HTML strings).
  function fail(sentence) {
    status.replaceChildren(document.createTextNode(sentence + " Or email "));
    const a = document.createElement("a");
    a.href = "mailto:" + TO;
    a.textContent = TO;
    status.append(a, document.createTextNode("."));
    status.classList.add("is-error");
  }

  // The button is as wide as its wider label from the start, so "Sending…" never resizes it.
  const BUSY = "Sending…";
  btn.textContent = BUSY;
  const busyWidth = btn.getBoundingClientRect().width;
  btn.innerHTML = btnHTML;
  btn.style.minInlineSize = Math.ceil(Math.max(busyWidth, btn.getBoundingClientRect().width)) + "px";

  // The label swaps at once; the busy colours ease in (CSS), so the press reads as a state change.
  function setBusy(busy) {
    btn.disabled = busy;
    if (busy) btn.textContent = BUSY;
    else btn.innerHTML = btnHTML;
    form.setAttribute("aria-busy", String(busy));
  }

  // The form and the thank-you share one grid cell. CSS fades the form out (120 ms, then
  // visibility: hidden) while the panel fades in from 100 ms, so nothing below moves.
  // The spare height closes on the same timeline, after the panel has settled (240 ms from
  // 380 ms), then the form leaves the layout. Only the height that moves the page closes:
  // down to the panel, or to the intro column when it shares the row (wide screens).
  // Reduced motion: no height animation; the space closes only if it is off screen.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  function closeSpare() {
    const done = () => { form.hidden = true; form.removeAttribute("style"); form.classList.remove("is-leaving", "is-closing"); };
    const intro = form.parentElement.firstElementChild;
    const sameRow = Math.abs(intro.getBoundingClientRect().top - form.getBoundingClientRect().top) < 2;
    const target = Math.max(panel.offsetHeight, sameRow ? intro.offsetHeight : 0);
    const from = form.offsetHeight;
    if (from - target <= 1) { setTimeout(done, 380); return; }
    if (calm.matches) {
      if (form.getBoundingClientRect().bottom > window.innerHeight) setTimeout(done, 380);
      return;
    }
    form.style.blockSize = from + "px";
    form.classList.add("is-closing");
    void form.offsetHeight;
    form.style.blockSize = target + "px";
    form.addEventListener("transitionend", (e) => { if (e.propertyName === "block-size") done(); });
  }

  function showDone() {
    // The thank-you ends with a record of what arrived, in the product's own event style.
    const record = document.createElement("p");
    record.className = "record";
    const code = document.createElement("code");
    code.textContent = "contact.received";
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    // Each separator travels with the value after it, so a wrapped line starts with "·"
    // rather than ending on one.
    record.append(code, ...[time, val("f-co"), val("f-type")].flatMap((v) => {
      const seg = document.createElement("span");
      seg.className = "record-seg";
      seg.textContent = `· ${v}`;
      return [" ", seg];
    }));
    panel.append(record);

    form.inert = true;
    form.setAttribute("aria-hidden", "true");
    form.classList.add("is-leaving");
    panel.hidden = false;
    closeSpare();
    const h = panel.querySelector("h3");
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: false });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    status.replaceChildren();
    status.classList.remove("is-error");
    const first = check();
    if (first) { first.focus(); return; }

    setBusy(true);
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: val("f-email"), company: val("f-co"), role: val("f-type"), message: val("f-msg") }),
    })
      .then((r) => r.json().catch(() => ({})).then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d && d.ok) { showDone(); return; }
        setBusy(false);
        fail((d && d.error) ? String(d.error) : "Something went wrong.");
      })
      .catch(() => {
        setBusy(false);
        fail("That didn't go through. Check your connection and try again.");
      });
  });
})();
