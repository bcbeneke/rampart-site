// Contact form. Sends the way rampartpay.com does: a JSON POST of
// { email, company, role, message } to the site's own /api/contact Worker.
// The thank-you panel appears only when the Worker answers { ok: true };
// anything else shows the Worker's error (or a network message) with the email address.
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const TO = "hello@rampartpay.com";
  // The email line beside the form shows only when the form can't do its job: this script
  // hides it on load (so it stays if the script never runs), and fail() puts the address
  // under the Send button when a send doesn't go through.
  const mail = document.querySelector(".talk .mail");
  if (mail) mail.hidden = true;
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
  // Each rule matches what the /api/contact Worker accepts, checked on the trimmed value,
  // so nothing the form lets through comes back as a server error.
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const rules = {
    "f-email": (v) => EMAIL.test(v),
    "f-co": (v) => v !== "",
    "f-type": (v) => v !== "",
  };
  // A send that hangs gives up after this long, so "Sending…" never stays forever.
  const WAIT = 20000;

  // The message hint follows "You Are", so each visitor knows what is worth telling us.
  const type = document.getElementById("f-type");
  const hint = document.getElementById("f-msg-hint");
  const HINTS = {
    "An HCM or HRIS platform": "Your product, and the countries your customers ask for first.",
    "A payroll provider or EOR": "The countries you run today, and roughly how many clients.",
    "Interested in the Development Partner Program": "The countries you’d like to go live in first, and when.",
    "Something else": "Tell us what you’re working on.",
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

  function mark(id, ok) {
    document.getElementById(id).setAttribute("aria-invalid", ok ? "false" : "true");
    document.getElementById(id + "-help").textContent = ok ? "" : msgs[id];
  }

  function check() {
    let first = null;
    for (const id of Object.keys(msgs)) {
      const ok = rules[id](val(id));
      mark(id, ok);
      if (!ok && !first) first = document.getElementById(id);
    }
    return first;
  }

  // A field marked wrong clears the moment it is fixed. Nothing is marked wrong while typing.
  for (const id of Object.keys(msgs)) {
    const el = document.getElementById(id);
    const recheck = () => { if (el.getAttribute("aria-invalid") === "true" && rules[id](val(id))) mark(id, true); };
    el.addEventListener("input", recheck);
    el.addEventListener("change", recheck);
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

  // What a failed send tells the visitor. Only a 400 carries the Worker's own wording (it is
  // about what they typed); server-side failures get one plain sentence, so setup details
  // such as "not configured" never reach the page.
  function reason(code, d) {
    if (code === 400 && d && d.error) return String(d.error);
    if (code === 429) return "Too many tries in a short time. Wait a minute, then send again.";
    if (code >= 500) return "We couldn’t send your message just now. Try again in a moment.";
    return "Something went wrong.";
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
    let closed = false;
    const done = () => { if (closed) return; closed = true; form.hidden = true; form.removeAttribute("style"); form.classList.remove("is-leaving", "is-closing"); };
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
    // transitionend can be skipped (a background tab, an interrupted transition): finish anyway.
    setTimeout(done, 1000);
  }

  function showDone() {
    // The thank-you ends with a record of what arrived, in the product's own event style.
    const record = document.createElement("p");
    record.className = "record";
    const code = document.createElement("code");
    code.textContent = "contact.received";
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    // Each separator is held to the value after it by a no-break space, so a line never
    // ends on "·", and a long value (a long company name) still wraps inside the panel.
    record.append(code, ...[time, val("f-co"), val("f-type")].flatMap((v) => {
      const seg = document.createElement("span");
      seg.className = "record-seg";
      seg.textContent = `· ${v}`;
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
    if (form.getAttribute("aria-busy") === "true") return;
    status.replaceChildren();
    status.classList.remove("is-error");
    const first = check();
    if (first) { first.focus(); return; }

    setBusy(true);
    const ctl = "AbortController" in window ? new AbortController() : null;
    const timer = ctl && setTimeout(() => ctl.abort(), WAIT);
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: val("f-email"), company: val("f-co"), role: val("f-type"), message: val("f-msg") }),
      signal: ctl ? ctl.signal : undefined,
    })
      .then((r) => r.json().catch((err) => { if (err && err.name === "AbortError") throw err; return {}; }).then((d) => ({ ok: r.ok, code: r.status, d })))
      .then(({ ok, code, d }) => {
        if (ok && d && d.ok) { showDone(); return; }
        setBusy(false);
        fail(reason(code, d));
      })
      .catch((err) => {
        setBusy(false);
        fail(err && err.name === "AbortError"
          ? "That took too long to go through. Try again in a moment."
          : "That didn’t go through. Check your connection and try again.");
      })
      .finally(() => clearTimeout(timer));
  });
})();
