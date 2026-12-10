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

  function setBusy(busy) {
    btn.disabled = busy;
    if (busy) btn.textContent = "Sending…";
    else btn.innerHTML = btnHTML;
    form.setAttribute("aria-busy", String(busy));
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
        if (ok && d && d.ok) {
          form.hidden = true;
          panel.hidden = false;
          const h = panel.querySelector("h3");
          h.setAttribute("tabindex", "-1");
          h.focus({ preventScroll: false });
          return;
        }
        setBusy(false);
        fail((d && d.error) ? String(d.error) : "Something went wrong.");
      })
      .catch(() => {
        setBusy(false);
        fail("That didn't go through. Check your connection and try again.");
      });
  });
})();
