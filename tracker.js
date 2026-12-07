/* Passenger manifest — the hosts' RSVP tracker */
(function () {
  const cfg = window.INVITE;
  const api = window.FarewellAPI;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const KEY_STORE = "farewell-tracker-key";

  let key = "";
  try { key = localStorage.getItem(KEY_STORE) || ""; } catch (e) {}
  let data = { guests: [], rsvps: [] };
  let filter = "all";
  let query = "";

  $("[data-hosts]").textContent = cfg.subtitle;
  if (api.demo) $("[data-demo]").hidden = false;
  if (cfg.sheetUrl) { const a = $("[data-sheet]"); a.href = cfg.sheetUrl; a.hidden = false; }

  const base = (cfg.siteUrl || new URL("./", location.href).href).replace(/index\.html$/, "");
  const linkFor = (g) => base + "?g=" + encodeURIComponent(g.code) + "&n=" + encodeURIComponent(g.name);
  $("[data-shared-link]").textContent = base;
  // The personal message sent with each link (edit the wording in config.js → inviteMessage)
  const firstName = (name) => String(name || "").trim().split(/\s+|&/)[0] || "there";
  const messageFor = (g) =>
    (cfg.inviteMessage || "Hi {name}! You're invited to our leaving party. All the details and RSVP here: {link}")
      .replace(/\{name\}/g, firstName(g.name))
      .replace(/\{link\}/g, linkFor(g));

  /* ---------- helpers ---------- */
  function toast(msg, ms) {
    const t = $("[data-toast]");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), ms || 2400);
  }
  async function copy(text, msg, ms) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    toast(msg || "Copied", ms);
  }
  function ago(iso) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    const d = Math.floor(s / 86400);
    return d === 1 ? "yesterday" : d + " days ago";
  }
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = {
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    insta: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  };

  /* ---------- merge guests + RSVPs into one manifest ---------- */
  function manifest() {
    const byCode = new Map();
    const byName = new Map();
    data.rsvps.forEach((r) => {
      if (r.code) byCode.set(String(r.code).toUpperCase(), r);
      else byName.set(String(r.name).trim().toLowerCase(), r);
    });
    const used = new Set();
    const rows = data.guests.map((g) => {
      let r = byCode.get(String(g.code).toUpperCase());
      if (!r) {
        const n = String(g.name).trim().toLowerCase();
        if (byName.has(n)) { r = byName.get(n); used.add(n); }
      }
      return { guest: g, rsvp: r || null, name: g.name };
    });
    byName.forEach((r, n) => { if (!used.has(n)) rows.push({ guest: null, rsvp: r, name: r.name }); });
    rows.forEach((x) => (x.status = !x.rsvp ? "wait" : x.rsvp.attending === "yes" ? "yes" : "no"));
    const order = { yes: 0, wait: 1, no: 2 };
    rows.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
    return rows;
  }

  /* ---------- render ---------- */
  function render() {
    const rows = manifest();
    const count = { all: rows.length, yes: 0, no: 0, wait: 0, unsent: 0 };
    rows.forEach((r) => { count[r.status]++; if (isUnsent(r)) count.unsent++; });
    $('[data-sum="yes"]').textContent = count.yes;
    $('[data-sum="invited"]').textContent = rows.length;
    $('[data-sum="no"]').textContent = count.no;
    $('[data-sum="wait"]').textContent = count.wait;
    Object.entries(count).forEach(([k, v]) => ($(`[data-count="${k}"]`).textContent = v));

    const list = $("[data-manifest]");
    list.innerHTML = "";
    const shown = rows.filter((r) => (filter === "all" || r.status === filter || (filter === "unsent" && isUnsent(r))) && (!query || r.name.toLowerCase().includes(query)));
    shown.forEach((r) => list.append(renderRow(r)));

    const empty = $("[data-empty]");
    empty.hidden = shown.length > 0;
    if (!rows.length) empty.textContent = "No guests yet. Add your guests on the right to get their personal links.";
    else if (!shown.length) empty.textContent = query ? `No one matching "${query}".` : "Nobody in this group yet.";

    const diet = $("[data-diet]");
    diet.innerHTML = "";
    const notes = rows.filter((r) => r.status === "yes" && r.rsvp.dietary);
    if (!notes.length) diet.append(el("li", "hint", "No dietary needs so far."));
    notes.forEach((r) => {
      const li = el("li");
      li.append(el("b", null, r.name), document.createTextNode(r.rsvp.dietary));
      diet.append(li);
    });
  }

  function renderRow(r) {
    const li = el("li", "row");
    const name = el("div");
    name.append(el("span", "row-name", r.name));
    const meta = !r.guest ? "via shared link · " + ago(r.rsvp.updatedAt)
      : r.rsvp ? "replied " + ago(r.rsvp.updatedAt)
      : r.guest.sentAt ? "invite sent " + ago(r.guest.sentAt)
      : "invite not sent yet";
    name.append(el("span", "row-meta", meta));
    li.append(name);

    if (isUnsent(r) && r.status === "wait") li.append(el("span", "pill unsent", "Not sent"));
    else li.append(el("span", "pill " + r.status, { yes: "Coming", no: "Not coming", wait: "Awaiting" }[r.status]));


    li.append(el("span", "row-diet", r.rsvp && r.rsvp.dietary ? r.rsvp.dietary : ""));

    const actions = el("div", "row-actions");
    if (r.guest) {
      const msg = messageFor(r.guest);
      const c = el("button", "mini"); c.type = "button"; c.innerHTML = ICON.copy + "Message";
      c.title = "Copy the invite message with " + r.name + "'s personal link";
      c.setAttribute("aria-label", "Copy invite message and link for " + r.name);
      c.onclick = () => {
        const first = !r.guest.sentAt && !r.rsvp;
        copy(msg, first ? "Message copied and " + r.name + " marked as sent" : "Message for " + r.name + " copied");
        if (first) setSent(r.guest, true, true);
      };
      const w = el("a", "mini"); w.innerHTML = ICON.send + "WhatsApp";
      w.href = "https://wa.me/?text=" + encodeURIComponent(msg);
      w.target = "_blank"; w.rel = "noopener";
      w.setAttribute("aria-label", "Send invite to " + r.name + " on WhatsApp");
      w.addEventListener("click", () => { if (!r.guest.sentAt && !r.rsvp) setSent(r.guest, true, true); });
      const sent = !!r.guest.sentAt;
      const t = el("button", "mini" + (sent ? " sent" : "")); t.type = "button";
      t.innerHTML = ICON.check + (sent ? "Sent" : "Mark sent");
      t.setAttribute("aria-pressed", String(sent));
      t.title = sent ? "Invite sent. Click to mark as not sent" : "Mark the invite as sent";
      t.setAttribute("aria-label", (sent ? "Invite sent to " : "Mark invite sent to ") + r.name);
      t.onclick = () => setSent(r.guest, !r.guest.sentAt);
      // Instagram can't pre-fill a message, so copy it and open Instagram's new-message screen to paste it
      const ig = el("a", "mini"); ig.innerHTML = ICON.insta + "Instagram";
      ig.href = "https://www.instagram.com/direct/new/";
      ig.target = "_blank"; ig.rel = "noopener";
      ig.setAttribute("aria-label", "Copy invite for " + r.name + " and open Instagram");
      ig.addEventListener("click", () => {
        copy(msg, "Message copied. Paste it in your Instagram chat with " + firstName(r.name), 6000);
        if (!r.guest.sentAt && !r.rsvp) setSent(r.guest, true, true);
      });
      // For guests who reply to you directly: record their answer for them
      const yes = el("button", "mini confirm"); yes.type = "button"; yes.innerHTML = ICON.check + "Confirm";
      yes.title = "They told you they're coming: mark " + r.name + " as coming";
      yes.setAttribute("aria-label", "Mark " + r.name + " as coming");
      yes.onclick = () => setReply(r, "yes", yes);
      const no = el("button", "mini"); no.type = "button"; no.innerHTML = ICON.x + "Can't come";
      no.title = "They told you they can't make it: mark " + r.name + " as not coming";
      no.setAttribute("aria-label", "Mark " + r.name + " as not coming");
      no.onclick = () => setReply(r, "no", no);
      const answer = r.status === "wait" ? [yes, no] : r.status === "yes" ? [no] : [yes];
      if (r.rsvp) actions.append(...answer, c, w, ig); else actions.append(...answer, t, c, w, ig);
    }
    const d = el("button", "mini danger"); d.type = "button"; d.innerHTML = ICON.trash + "Delete";
    d.setAttribute("aria-label", "Delete " + r.name + " and their reply");
    d.onclick = () => removePerson(r, d);
    actions.append(d);
    li.append(actions);
    return li;
  }

  // Guests on your list whose invitation hasn't been sent yet
  // (anyone who has replied obviously got it)
  function isUnsent(r) { return !!r.guest && !r.guest.sentAt && !r.rsvp; }

  // Marks a guest's invite as sent (or not). Updates the list straight away, then saves to the sheet.
  async function setSent(g, sent, quiet) {
    const before = g.sentAt || "";
    g.sentAt = sent ? new Date().toISOString() : "";
    render();
    try {
      const res = await api.markSent(key, g.code, sent);
      if (res && "sentAt" in res) g.sentAt = res.sentAt;
      if (!quiet) toast(sent ? g.name + " marked as sent" : g.name + " marked as not sent");
    } catch (err) {
      g.sentAt = before;
      render();
      toast((/unknown action/i.test(err.message)
        ? "Couldn't mark " + g.name + " as sent: the Apps Script needs updating"
        : "Couldn't mark " + g.name + " as sent: " + err.message), 6000);
    }
  }

  // Saves a reply on a guest's behalf (same as if they had answered on their invite page)
  async function setReply(r, attending, btn) {
    const g = r.guest;
    const prev = r.rsvp;
    const entry = {
      code: g.code, name: g.name, attending,
      partySize: attending === "yes" ? (prev && Number(prev.partySize)) || 1 : 0,
      dietary: attending === "yes" && prev ? prev.dietary || "" : "",
    };
    btn.disabled = true;
    try {
      await api.submitRsvp(entry);
      data.rsvps = data.rsvps.filter((x) => String(x.code).toUpperCase() !== String(g.code).toUpperCase());
      data.rsvps.push({ ...entry, updatedAt: new Date().toISOString() });
      render();
      toast(g.name + (attending === "yes" ? " confirmed as coming" : " marked as not coming"));
    } catch (err) {
      btn.disabled = false;
      toast("Couldn't save " + g.name + "'s reply: " + err.message, 6000);
    }
  }

  function renderLoading() {
    const list = $("[data-manifest]");
    list.innerHTML = "";
    for (let i = 0; i < 4; i++) {
      const li = el("li", "row");
      li.append(el("div", "skeleton"));
      list.append(li);
    }
  }

  /* ---------- data ---------- */
  async function load() {
    renderLoading();
    try {
      const res = await api.list(key);
      data = { guests: res.guests || [], rsvps: res.rsvps || [] };
      $("[data-gate]").hidden = true;
      $("[data-app]").hidden = false;
      $("[data-lock]").hidden = api.demo;
      render();
    } catch (err) {
      if (/key/i.test(err.message)) return showGate("That key didn't work. Check ADMIN_KEY in your Apps Script.");
      $("[data-manifest]").innerHTML = "";
      const empty = $("[data-empty]");
      empty.hidden = false;
      empty.textContent = "Couldn't load the guest list: " + err.message + " Try Refresh.";
    }
  }

  async function removePerson(r, btn) {
    const what = r.rsvp ? "and their reply " : "";
    const extra = r.guest ? " Their personal link will stop working." : "";
    if (!confirm(`Delete ${r.name} ${what}from the guest list and the Google Sheet?${extra} This can't be undone.`)) return;
    const code = r.guest ? r.guest.code : "";
    const name = r.name;
    btn.disabled = true;
    btn.textContent = "Deleting…";
    try {
      await api.remove(key, code ? { code } : { name });
      const n = name.trim().toLowerCase();
      if (code) {
        data.guests = data.guests.filter((x) => x.code !== code);
        data.rsvps = data.rsvps.filter((x) => String(x.code).toUpperCase() !== code);
      } else {
        data.rsvps = data.rsvps.filter((x) => x.code || String(x.name).trim().toLowerCase() !== n);
      }
      render();
      toast(name + " deleted");
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = ICON.trash + "Delete";
      toast(/unknown action/i.test(err.message)
        ? "Delete needs the updated Apps Script. See README, step 2."
        : "Couldn't delete: " + err.message);
    }
  }

  /* ---------- gate ---------- */
  function showGate(msg) {
    $("[data-app]").hidden = true;
    $("[data-gate]").hidden = false;
    const e = $("[data-gate-error]");
    e.hidden = !msg;
    e.textContent = msg || "";
    $("#key").focus();
  }
  $("[data-gate-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    key = $("#key").value.trim();
    try { localStorage.setItem(KEY_STORE, key); } catch (err) {}
    $("[data-app]").hidden = false;
    load();
  });
  $("[data-lock]").addEventListener("click", () => {
    try { localStorage.removeItem(KEY_STORE); } catch (e) {}
    key = "";
    $("#key").value = "";
    showGate();
  });

  /* ---------- controls ---------- */
  $$("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      filter = b.dataset.filter;
      $$("[data-filter]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      render();
    })
  );
  $("[data-search]").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); render(); });
  $("[data-refresh]").addEventListener("click", () => load().then(() => toast("Guest list updated")));

  $("[data-add-form]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const names = $("#names").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const err = $("[data-add-error]");
    err.hidden = true;
    if (!names.length) { err.textContent = "Type at least one name."; err.hidden = false; return; }
    const btn = $("[data-add-btn]");
    btn.disabled = true;
    btn.textContent = "Adding…";
    try {
      const res = await api.addGuests(key, names.map((name) => ({ name, party: 1 })));
      data.guests.push(...(res.added || []));
      $("#names").value = "";
      render();
      toast(`${res.added.length} guest${res.added.length === 1 ? "" : "s"} added`);
    } catch (ex) {
      err.textContent = "Couldn't add guests: " + ex.message;
      err.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "Add guests";
    }
  });

  $("[data-copy-all]").addEventListener("click", () => {
    if (!data.guests.length) return toast("Add some guests first");
    const lines = data.guests.map((g) => `${g.name}: ${linkFor(g)}`).join("\n");
    copy(lines, `${data.guests.length} links copied`);
  });
  $("[data-copy-shared]").addEventListener("click", () => copy(base, "Shared link copied"));

  /* ---------- boot ---------- */
  if (api.demo || key) { $("[data-app]").hidden = false; load(); }
  else showGate();
})();
