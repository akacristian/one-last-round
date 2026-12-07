# One Last Round — product context

**What it is:** A personal invitation website for a couple's farewell party before they leave Australia. Friends get a personal link, see the invite, and RSVP. The hosts track replies on a private tracker page.

**Audience:** Friends opening the link on their phones from WhatsApp, Instagram or Messenger. They give it about 30 seconds: who, when, where, and "am I coming?"

**Surfaces**
- `index.html`: the invitation (Persuade mode). Success means a friend understands the event in one screen and RSVPs in under a minute.
- `tracker.html`: the hosts' guest tracker (Operate mode). Success means seeing at a glance who's coming, who said no, who hasn't replied, total headcount and dietary needs, and sharing personal links.

**Decisions (confirmed by the user)**
- Visual world (updated 2026-11-30): the hosts' own Canva stationery: cream card stock, signature script, Cormorant serif, hand-drawn ink drawings (Union Jack, wine). Replaced the earlier boarding-pass design. Structure follows a reference wedding site: invite card, details, menu, reply. Smile and Sign removed at user request.
- RSVP storage: Google Sheet via Google Apps Script (free, owned by the hosts).
- Form asks: attending yes/no and dietary needs. No plus-ones (removed at user request); every invite is for one person.
- Personal links per guest. The tracker shows who hasn't replied, like Canva.

**Constraints:** Static files only, hostable free on GitHub Pages. No build step. Works without the backend in "demo mode" so it can be previewed locally.

**Event:** Meghan & Cristian's leaving party, Saturday 9 January 2027, 6pm, Cabana Bar Terrace, 25 Martin Pl, Sydney. RSVP by 30 December. Year 2027 and end time (10pm, calendar only) are assumptions.
