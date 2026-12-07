/*
 * Talks to the Google Apps Script backend (see apps-script/Code.gs).
 * When config.scriptUrl is empty it falls back to DEMO MODE, which keeps
 * everything in this browser's localStorage so the site can be previewed.
 */
(function () {
  const cfg = window.INVITE || {};
  const url = (cfg.scriptUrl || "").trim();
  // Add ?demo to any page address to try things with sample data, without touching the real sheet
  const DEMO = !url || new URLSearchParams(location.search).has("demo");

  /* ---------- live backend ---------- */
  async function get(params) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(url + (url.includes("?") ? "&" : "?") + qs);
    return unwrap(res);
  }
  async function post(body) {
    // text/plain avoids a CORS preflight, which Apps Script can't answer
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    return unwrap(res);
  }
  async function unwrap(res) {
    if (!res.ok) throw new Error("The check-in desk didn't answer (HTTP " + res.status + ").");
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  /* ---------- demo backend (localStorage) ---------- */
  const KEY = "farewell-demo-v1";
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return seed();
  }
  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  function seed() {
    const now = Date.now();
    const day = 864e5;
    const g = (code, name, party) => ({ code, name, party, addedAt: new Date(now - 9 * day).toISOString() });
    const r = (code, name, attending, partySize, dietary, ago) => ({
      code, name, attending, partySize, dietary, updatedAt: new Date(now - ago * day).toISOString(),
    });
    const db = {
      guests: [
        g("SAM4K2", "Sam Wilson", 2), g("PRI7QX", "Priya Natarajan", 2), g("TOM3HB", "Tom & Ellie", 2),
        g("JAK9RM", "Jake Murphy", 1), g("LUC2VD", "Lucía Fernández", 2), g("MEG5NP", "Megan O'Brien", 1),
        g("HAN8TW", "Hannah Lee", 2), g("BEN6YC", "Ben Kowalski", 1),
      ],
      rsvps: [
        r("SAM4K2", "Sam Wilson", "yes", 2, "", 6),
        r("PRI7QX", "Priya Natarajan", "yes", 1, "Vegetarian", 5),
        r("TOM3HB", "Tom & Ellie", "yes", 2, "Ellie: no nuts (allergy)", 3),
        r("JAK9RM", "Jake Murphy", "no", 0, "", 2),
        r("", "Chris (Priya's flatmate)", "yes", 1, "", 1),
      ],
    };
    save(db);
    return db;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function makeCode(name, taken) {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const base = (name || "GST").toUpperCase().replace(/[^A-Z]/g, "").padEnd(3, "X").slice(0, 3);
    let code;
    do {
      code = base;
      for (let i = 0; i < 3; i++) code += A[Math.floor(Math.random() * A.length)];
    } while (taken.has(code));
    return code;
  }

  const demo = {
    async guest(code) {
      await wait(250);
      const db = load();
      const guest = db.guests.find((x) => x.code === code) || null;
      const rsvp = guest ? db.rsvps.find((x) => x.code === code) || null : null;
      return { ok: true, guest, rsvp };
    },
    async rsvp(data) {
      await wait(700);
      const db = load();
      const keyOf = (x) => x.code || "name:" + x.name.trim().toLowerCase();
      const entry = { ...data, updatedAt: new Date().toISOString() };
      const i = db.rsvps.findIndex((x) => keyOf(x) === keyOf(entry));
      if (i >= 0) db.rsvps[i] = entry; else db.rsvps.push(entry);
      save(db);
      return { ok: true };
    },
    async list() {
      await wait(300);
      const db = load();
      return { ok: true, guests: db.guests, rsvps: db.rsvps };
    },
    async addGuests(list) {
      await wait(300);
      const db = load();
      const taken = new Set(db.guests.map((x) => x.code));
      const added = list.map((x) => {
        const code = makeCode(x.name, taken);
        taken.add(code);
        return { code, name: x.name, party: x.party, addedAt: new Date().toISOString() };
      });
      db.guests.push(...added);
      save(db);
      return { ok: true, added };
    },
    async remove({ code, name }) {
      await wait(200);
      const db = load();
      const n = (name || "").trim().toLowerCase();
      if (code) {
        db.guests = db.guests.filter((x) => x.code !== code);
        db.rsvps = db.rsvps.filter((x) => x.code !== code);
      } else {
        db.rsvps = db.rsvps.filter((x) => x.code || x.name.trim().toLowerCase() !== n);
      }
      save(db);
      return { ok: true };
    },
    async markSent(code, sent) {
      await wait(150);
      const db = load();
      const g = db.guests.find((x) => x.code === code);
      if (!g) throw new Error("Guest not found");
      g.sentAt = sent ? new Date().toISOString() : "";
      save(db);
      return { ok: true, sentAt: g.sentAt };
    },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} },
  };

  window.FarewellAPI = {
    demo: DEMO,
    getGuest: (code) => (DEMO ? demo.guest(code) : get({ action: "guest", g: code })),
    submitRsvp: (data) => (DEMO ? demo.rsvp(data) : post({ action: "rsvp", ...data })),
    list: (key) => (DEMO ? demo.list() : get({ action: "list", key })),
    addGuests: (key, guests) => (DEMO ? demo.addGuests(guests) : post({ action: "addGuests", key, guests })),
    // Deletes a guest and their reply. Pass { code } for invited guests, { name } for shared-link replies.
    remove: (key, who) => (DEMO ? demo.remove(who) : post({ action: "remove", key, code: who.code || "", name: who.name || "" })),
    // Records (sent = true) or clears (false) when a guest's invitation was sent
    markSent: (key, code, sent) => (DEMO ? demo.markSent(code, sent) : post({ action: "markSent", key, code, sent })),
    resetDemo: () => demo.reset(),
  };
})();
