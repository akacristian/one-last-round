/* One Last Round — invitation page logic */
(function () {
  const cfg = window.INVITE;
  const api = window.FarewellAPI;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const setText = (sel, text) => $$(sel).forEach((el) => (el.textContent = text));

  const params = new URLSearchParams(location.search);
  const state = {
    code: (params.get("g") || "").trim().toUpperCase(),
    name: (params.get("n") || "").trim(),
    personal: false,
  };

  /* ---------- Dates ---------- */
  const start = new Date(cfg.start);
  const end = new Date(cfg.end || cfg.start);
  const tz = cfg.timezone || undefined;
  const part = (d, opts) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, ...opts }).format(d);
  const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
  const niceDate = (d, withDay = true, zone = tz) => {
    const o = { timeZone: zone };
    const day = Number(new Intl.DateTimeFormat("en-AU", { ...o, day: "numeric" }).format(d));
    const month = new Intl.DateTimeFormat("en-AU", { ...o, month: "long" }).format(d);
    const wd = new Intl.DateTimeFormat("en-AU", { ...o, weekday: "long" }).format(d);
    return (withDay ? wd + " " : "") + ordinal(day) + " " + month;
  };
  const niceTime = (d) => part(d, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();
  const firstName = (n) => (n || "").trim().split(/\s|&/)[0];
  const rsvpBy = cfg.rsvpBy ? new Date(cfg.rsvpBy + "T12:00:00") : null;

  if (api.demo) $("[data-demo]").hidden = false;

  /* ---------- Fill in the details ---------- */
  setText("[data-title]", cfg.title);
  const sub = $("[data-subtitle]");
  const m = cfg.subtitle.match(/^(.*?'s)\s+(.*)$/);
  if (m) { sub.textContent = m[1]; sub.append(document.createElement("br"), m[2]); } else sub.textContent = cfg.subtitle;
  setText("[data-venue-name]", cfg.venue.name);
  setText("[data-venue-address]", cfg.venue.address);
  setText("[data-date-line]", niceDate(start, false));
  setText("[data-time-line]", niceTime(start));
  setText("[data-rsvp-line]", rsvpBy ? "RSVP by " + niceDate(rsvpBy, false, undefined) : "");
  setText("[data-message]", cfg.message);
  setText("[data-long-date]", niceDate(start, true));
  setText("[data-from-time]", "from " + niceTime(start));
  setText("[data-getting-there]", cfg.venue.gettingThere || "");
  setText("[data-rsvp-by]", rsvpBy ? niceDate(rsvpBy, true, undefined) : "");
  setText("[data-signoff]", "With love, " + cfg.signoff);
  if (cfg.dressCode) { setText("[data-dress]", cfg.dressCode); $("[data-dress-wrap]").hidden = false; }
  $("[data-maps]").href = cfg.venue.mapsUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(cfg.venue.name + ", " + cfg.venue.address);
  $("[data-reply-intro]").textContent = rsvpBy ? "We'd love to know by " + niceDate(rsvpBy, false, undefined) + "." : "We'd love to know if you can make it.";

  const fillList = (sel, items) => {
    const ul = $(sel);
    (items || []).forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.append(li); });
  };
  fillList("[data-drinks]", cfg.menu && cfg.menu.drinks);
  fillList("[data-snacks]", cfg.menu && cfg.menu.snacks);

  /* ---------- Countdown ---------- */
  function tick() {
    const el = $("[data-countdown]");
    const ms = start - Date.now();
    if (ms <= 0) {
      el.textContent = Date.now() < end ? "The party is on right now. Come say goodbye!" : "Thank you for an unforgettable send-off.";
      return;
    }
    const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), mi = Math.floor((ms % 36e5) / 6e4);
    const prev = tick.prev || {};
    const unit = (k, n, w) => `<b class="${prev[k] !== undefined && prev[k] !== n ? "roll" : ""}">${n}</b> ${w}${n === 1 ? "" : "s"}`;
    el.innerHTML = d > 0
      ? `${unit("d", d, "day")}, ${unit("h", h, "hour")} &amp; ${unit("m", mi, "minute")} until the last round`
      : `${unit("h", h, "hour")} &amp; ${unit("m", mi, "minute")} until the last round`;
    tick.prev = { d, h, m: mi };
  }
  tick();
  setInterval(tick, 15000);

  /* ---------- Scroll reveals ---------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    const mark = (els, step = 0, base = 0) =>
      els.forEach((e, i) => { e.dataset.reveal = ""; e.style.setProperty("--d", base + i * step + "s"); });
    mark($$(".section"));
    mark($$(".section-title"), 0, 0.15);
    mark($$(".ill"), 0, 0.5);
    mark($$(".detail"), 0.12, 0.6);
    mark($$(".menu-col h3"), 0.15, 0.6);
    $$(".menu-list").forEach((ul) => mark([...ul.children], 0.09, 0.75));
    mark($$(".menu-note, .reply-intro"), 0, 1.1);
    mark($$(".rsvp > *"), 0.08, 0.9);
    mark($$(".foot-love"), 0, 0.2);
    document.documentElement.classList.add("motion");
    // Watch whole cards (a clipped title can't be detected on its own); when a card
    // comes into view, everything inside it reveals with its own stagger delay.
    const reveal = (block) => [block, ...block.querySelectorAll("[data-reveal]")].forEach((e) => e.classList.add("in"));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        reveal(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    $$(".section, .foot").forEach((e) => io.observe(e));
    // Jumping straight to a section from the nav shouldn't leave it waiting
    addEventListener("hashchange", () => {
      const t = document.querySelector(location.hash);
      if (t) reveal(t);
    });
  }

  function bubbles(container) {
    if (reduceMotion) return;
    container.querySelector(".bubbles")?.remove();
    const box = document.createElement("div");
    box.className = "bubbles";
    box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 22; i++) {
      const b = document.createElement("span");
      b.className = "bubble";
      const size = 4 + Math.random() * 12;
      b.style.cssText =
        `left:${8 + Math.random() * 84}%;width:${size}px;height:${size}px;` +
        `--t:${2.4 + Math.random() * 2}s;--delay:${Math.random() * 1.4}s;` +
        `--drift:${(Math.random() - 0.5) * 60}px;--h:${260 + Math.random() * 260}px`;
      box.append(b);
    }
    container.prepend(box);
    setTimeout(() => box.remove(), 5200);
  }

  /* ---------- Sticky nav hairline ---------- */
  const nav = $(".topnav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Personalisation ---------- */
  function applyGuest() {
    const g = $("[data-greeting]");
    if (state.name) { g.textContent = "Dear " + state.name + ","; g.hidden = false; }
    const nameInput = $("#name");
    if (state.name && !nameInput.value) nameInput.value = state.name;
  }

  /* ---------- Form ---------- */
  const form = $("#rsvp-form");
  form.addEventListener("change", (e) => {
    if (e.target.name === "attending") {
      $("[data-if-yes]").hidden = e.target.value !== "yes";
      showError("attending", false);
    }
  });
  $("#name").addEventListener("input", () => showError("name", false));

  function showError(field, on) {
    const el = $(`[data-error-for="${field}"]`);
    if (el) el.hidden = !on;
    if (field === "name") $("#name").setAttribute("aria-invalid", on ? "true" : "false");
  }

  const submitBtn = $("[data-submit]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#name").value.trim();
    const attending = (form.querySelector('input[name="attending"]:checked') || {}).value;
    showError("name", !name);
    showError("attending", !attending);
    if (!name) return $("#name").focus();
    if (!attending) return form.querySelector('input[name="attending"]').focus();

    const payload = {
      code: state.personal ? state.code : "",
      name,
      attending,
      partySize: attending === "yes" ? 1 : 0,
      dietary: attending === "yes" ? $("#dietary").value.trim() : "",
    };
    const errBox = $("[data-form-error]");
    errBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Sending</span>';
    try {
      await api.submitRsvp(payload);
      remember(payload);
      showDone(payload, true);
    } catch (err) {
      errBox.textContent = "Sorry, your reply didn't send. Please check your connection and try again. (" + err.message + ")";
      errBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send my reply";
    }
  });

  const memoryKey = () => "one-last-round:" + (state.code || "shared");
  function remember(p) { try { localStorage.setItem(memoryKey(), JSON.stringify(p)); } catch (e) {} }
  function recall() { try { return JSON.parse(localStorage.getItem(memoryKey()) || "null"); } catch (e) { return null; } }

  function showDone(p, animate) {
    const yes = p.attending === "yes";
    const who = firstName(p.name);
    const title = $("[data-done-title]");
    title.textContent = yes ? "Cheers, " + who + "!" : "We'll miss you";
    title.classList.toggle("is-new", !!animate);
    $("[data-done-text]").textContent = yes
      ? `See you at ${cfg.venue.name} on ${niceDate(start, true)} from ${niceTime(start)}. ` +
        "If plans change, just come back to this page and update your reply."
      : `Thank you for letting us know, ${who}. If plans change, come back to this page any time.`;
    $("[data-cal-actions]").hidden = !yes;
    form.hidden = true;
    $("[data-done]").hidden = false;
    $("[data-reply-intro]").textContent = yes ? "Your reply is in." : "Your reply is saved.";
    if (animate) {
      $("[data-done]").focus({ preventScroll: true });
      if (yes) bubbles($("[data-done]"));
    }
  }

  $("[data-change]").addEventListener("click", () => {
    const prev = recall();
    if (prev) {
      const radio = form.querySelector(`input[name="attending"][value="${prev.attending}"]`);
      if (radio) radio.checked = true;
      $("[data-if-yes]").hidden = prev.attending !== "yes";
      $("#dietary").value = prev.dietary || "";
      if (prev.name) $("#name").value = prev.name;
    }
    $("[data-done]").hidden = true;
    form.hidden = false;
    $("[data-reply-intro]").textContent = "Update your reply below. We'll keep the latest one.";
    form.querySelector('input[name="attending"]:checked, input[name="attending"]').focus();
  });

  /* ---------- Calendar ---------- */
  const icsDate = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const calTitle = `${cfg.title}: ${cfg.subtitle}`;
  const details = `${cfg.message}\n\n${location.href.split("#")[0]}`;
  const where = `${cfg.venue.name}, ${cfg.venue.address}`;
  const gcal =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(calTitle) +
    "&dates=" + icsDate(start) + "/" + icsDate(end) +
    "&details=" + encodeURIComponent(details) +
    "&location=" + encodeURIComponent(where);
  $$("[data-gcal]").forEach((a) => (a.href = gcal));
  $$("[data-ics]").forEach((b) => b.addEventListener("click", () => {
    const esc = (s) => s.replace(/[\\;,]/g, (x) => "\\" + x).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//One Last Round//EN", "BEGIN:VEVENT",
      "UID:" + icsDate(start) + "@one-last-round", "DTSTAMP:" + icsDate(new Date()),
      "DTSTART:" + icsDate(start), "DTEND:" + icsDate(end),
      "SUMMARY:" + esc(calTitle), "DESCRIPTION:" + esc(details), "LOCATION:" + esc(where),
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "one-last-round.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }));

  /* ---------- Boot ---------- */
  applyGuest();
  const local = recall();
  if (local) showDone(local, false);

  if (state.code) {
    api.getGuest(state.code).then((res) => {
      if (!res.guest) return;
      state.personal = true;
      state.name = res.guest.name;
      $("#name").value = res.guest.name;
      applyGuest();
      if (res.rsvp && !local) { remember(res.rsvp); showDone(res.rsvp, false); }
    }).catch(() => {});
  }
})();
