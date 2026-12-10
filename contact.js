// Contact form. With data-endpoint set, posts there. Without one, opens the
// visitor's email app with the message filled in, then shows a confirmation
// panel with copy buttons for visitors who have no email app set up.
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const TO = "hello@rampartpay.com";
  const status = document.getElementById("contact-status");
  const panel = document.getElementById("contact-done");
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

  function messageText() {
    const lines = [
      "Work email: " + val("f-email"),
      "Company: " + val("f-co"),
      "We are: " + val("f-type"),
    ];
    const where = val("f-msg");
    if (where) lines.push("", "How you can help:", where);
    return lines.join("\n");
  }

  function showDone(viaEmailApp) {
    panel.querySelector("[data-done-text]").textContent = messageText();
    panel.querySelector("[data-done-mailapp]").hidden = !viaEmailApp;
    form.hidden = true;
    panel.hidden = false;
    const h = panel.querySelector("h3");
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: false });
  }

  async function copy(text, btn) {
    const label = btn.querySelector("span");
    const was = label.textContent;
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = "Copied";
    } catch (e) {
      label.textContent = "Select and copy it above";
    }
    setTimeout(() => { label.textContent = was; }, 2200);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const first = check();
    if (first) { first.focus(); status.textContent = ""; return; }

    if (!form.dataset.endpoint) {
      const subject = "Rampart: " + val("f-co");
      location.href = "mailto:" + TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(messageText());
      showDone(true);
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = "Sending…";
    fetch(form.dataset.endpoint, { method: "POST", body: new FormData(form) })
      .then((r) => {
        if (r.ok) { status.textContent = ""; showDone(false); }
        else status.textContent = "That didn't go through. Try again in a minute, or write to " + TO + ".";
      })
      .catch(() => { status.textContent = "That didn't go through. Check your connection and try again, or write to " + TO + "."; })
      .finally(() => { btn.disabled = false; });
  });

  panel.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    if (btn.dataset.copy === "email") copy(TO, btn);
    else copy(messageText(), btn);
  });

  panel.querySelector("[data-done-edit]").addEventListener("click", () => {
    panel.hidden = true;
    form.hidden = false;
    document.getElementById("f-email").focus();
  });
})();
