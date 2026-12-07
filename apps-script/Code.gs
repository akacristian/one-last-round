/**
 * Farewell Flight — RSVP backend (Google Apps Script)
 *
 * Paste this whole file into Extensions → Apps Script of your Google Sheet.
 * Then: run `setup` once, and deploy as a Web app (see README.md).
 *
 * The sheet gets two tabs:
 *   Guests — code, name, party (max seats), addedAt, sentAt (when you sent their invite)
 *   RSVPs  — updatedAt, code, name, attending, partySize, dietary, firstRepliedAt
 */

// 🔑 Change this to your own secret word. It unlocks the tracker page.
const ADMIN_KEY = 'change-me-to-something-secret';

const GUESTS = 'Guests';
const RSVPS = 'RSVPs';
const GUEST_HEADERS = ['code', 'name', 'party', 'addedAt', 'sentAt'];
const RSVP_HEADERS = ['updatedAt', 'code', 'name', 'attending', 'partySize', 'dietary', 'firstRepliedAt'];

/** Run once from the editor to create the tabs. */
function setup() {
  sheet_(GUESTS, GUEST_HEADERS);
  sheet_(RSVPS, RSVP_HEADERS);
}

function doGet(e) {
  return handle_(() => {
    const p = e.parameter || {};
    if (p.action === 'guest') return guest_(String(p.g || '').toUpperCase());
    if (p.action === 'list') { auth_(p.key); return list_(); }
    if (p.action === 'ping') return { ok: true };
    throw new Error('Unknown action');
  });
}

function doPost(e) {
  return handle_(() => {
    const body = JSON.parse((e.postData && e.postData.contents) || '{}');
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      if (body.action === 'rsvp') return rsvp_(body);
      if (body.action === 'addGuests') { auth_(body.key); return addGuests_(body.guests || []); }
      if (body.action === 'markSent') { auth_(body.key); return markSent_(String(body.code || ''), !!body.sent); }
      if (body.action === 'removeGuest') { auth_(body.key); return remove_(String(body.code || ''), ''); }
      if (body.action === 'remove') { auth_(body.key); return remove_(String(body.code || ''), String(body.name || '')); }
      throw new Error('Unknown action');
    } finally {
      lock.releaseLock();
    }
  });
}

/* ---------------- actions ---------------- */

function guest_(code) {
  if (!code) return { ok: true, guest: null, rsvp: null };
  const guest = rows_(GUESTS).find(g => String(g.code).toUpperCase() === code) || null;
  const rsvp = guest ? rows_(RSVPS).find(r => String(r.code).toUpperCase() === code) || null : null;
  return { ok: true, guest: guest && clean_(guest), rsvp: rsvp && clean_(rsvp) };
}

function rsvp_(b) {
  const name = String(b.name || '').trim().slice(0, 120);
  const attending = b.attending === 'yes' ? 'yes' : b.attending === 'no' ? 'no' : '';
  if (!name) throw new Error('Name is required');
  if (!attending) throw new Error('Please say if you are coming');

  let code = String(b.code || '').trim().toUpperCase();
  let maxParty = 10;
  if (code) {
    const guest = rows_(GUESTS).find(g => String(g.code).toUpperCase() === code);
    if (!guest) code = ''; else maxParty = Number(guest.party) || 1;
  }
  const partySize = attending === 'yes' ? Math.max(1, Math.min(maxParty, Number(b.partySize) || 1)) : 0;
  const dietary = attending === 'yes' ? String(b.dietary || '').trim().slice(0, 300) : '';

  const sh = sheet_(RSVPS, RSVP_HEADERS);
  const data = sh.getDataRange().getValues();
  const key = code ? 'code:' + code : 'name:' + name.toLowerCase();
  const now = new Date();
  let rowIndex = -1;
  for (let i = 1; i < data.length; i++) {
    const rowKey = data[i][1] ? 'code:' + String(data[i][1]).toUpperCase() : 'name:' + String(data[i][2]).trim().toLowerCase();
    if (rowKey === key) { rowIndex = i; break; }
  }
  const first = rowIndex > 0 ? data[rowIndex][6] || now : now;
  const row = [now, code, name, attending, partySize, dietary, first];
  if (rowIndex > 0) sh.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true };
}

function list_() {
  return { ok: true, guests: rows_(GUESTS).map(clean_), rsvps: rows_(RSVPS).map(clean_) };
}

function addGuests_(list) {
  const sh = sheet_(GUESTS, GUEST_HEADERS);
  const taken = new Set(rows_(GUESTS).map(g => String(g.code).toUpperCase()));
  const added = [];
  list.slice(0, 200).forEach(item => {
    const name = String(item.name || '').trim().slice(0, 120);
    if (!name) return;
    const party = Math.max(1, Math.min(10, Number(item.party) || 1));
    const code = code_(name, taken);
    taken.add(code);
    const g = { code, name, party, addedAt: new Date() };
    sh.appendRow([g.code, g.name, g.party, g.addedAt]);
    added.push(clean_(g));
  });
  return { ok: true, added };
}

/** Records (or clears) when a guest's invitation was sent. */
function markSent_(code, sent) {
  code = code.trim().toUpperCase();
  if (!code) throw new Error('Missing guest code');
  const sh = sheet_(GUESTS, GUEST_HEADERS);
  const data = sh.getDataRange().getValues();
  let col = data[0].indexOf('sentAt');
  if (col < 0) { // sheets made before this column existed
    col = data[0].length;
    sh.getRange(1, col + 1).setValue('sentAt').setFontWeight('bold');
  }
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toUpperCase() === code) {
      const when = sent ? new Date() : '';
      sh.getRange(i + 1, col + 1).setValue(when);
      return { ok: true, sentAt: when ? when.toISOString() : '' };
    }
  }
  throw new Error('Guest not found');
}

/**
 * Deletes a person completely: their row in Guests (by code) and their reply in RSVPs
 * (by code, or by name for people who replied through the shared link).
 */
function remove_(code, name) {
  code = code.trim().toUpperCase();
  name = name.trim().toLowerCase();
  if (!code && !name) throw new Error('Nothing to remove');
  let removed = 0;

  const guests = sheet_(GUESTS, GUEST_HEADERS);
  let data = guests.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (code && String(data[i][0]).toUpperCase() === code) { guests.deleteRow(i + 1); removed++; }
  }

  const rsvps = sheet_(RSVPS, RSVP_HEADERS);
  data = rsvps.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    const rowCode = String(data[i][1]).toUpperCase();
    const rowName = String(data[i][2]).trim().toLowerCase();
    const match = code ? rowCode === code : !rowCode && rowName === name;
    if (match) { rsvps.deleteRow(i + 1); removed++; }
  }
  return { ok: true, removed };
}

/* ---------------- helpers ---------------- */

function handle_(fn) {
  let out;
  try { out = fn(); } catch (err) { out = { ok: false, error: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function auth_(key) {
  if (!key || key !== ADMIN_KEY) throw new Error('Wrong tracker key');
}

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

function rows_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return [];
  const data = sh.getDataRange().getValues();
  const head = data.shift() || [];
  return data.filter(r => r.join('') !== '').map(r => {
    const o = {};
    head.forEach((h, i) => (o[h] = r[i]));
    return o;
  });
}

function clean_(o) {
  const out = {};
  Object.keys(o).forEach(k => (out[k] = o[k] instanceof Date ? o[k].toISOString() : o[k]));
  return out;
}

function code_(name, taken) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const base = (String(name).toUpperCase().replace(/[^A-Z]/g, '') + 'XXX').slice(0, 3);
  let code;
  do {
    code = base;
    for (let i = 0; i < 3; i++) code += A[Math.floor(Math.random() * A.length)];
  } while (taken.has(code));
  return code;
}
