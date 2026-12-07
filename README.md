# One Last Round 🥂

Meghan & Cristian's leaving-party website, styled like your Canva invitation and menu cards. Each friend gets a personal link that greets them by name, replies on the page, and you track everyone on a private **guest list** page, like Canva's website RSVPs, but yours and free.

| File | What it is |
|---|---|
| `index.html` | The invitation your friends see |
| `assets/` | The flag and wine drawings, cut from your Canva designs |
| `tracker.html` | Your private tracker: who's coming, who said no, who hasn't replied, headcount, dietary needs, personal links |
| `config.js` | **All the party details. Edit this first.** |
| `apps-script/Code.gs` | The tiny backend that saves RSVPs into your Google Sheet |
| `styles.css`, `app.js`, `api.js`, `tracker.css`, `tracker.js` | The site itself (no need to touch) |

---

## 1. Fill in your details (5 min)

Open `config.js` and check the details: names, date and time, venue, RSVP deadline, menu, and the optional dress code. They're already filled in from your invitation. Save.

To preview it on your Mac, run this in the project folder and open http://localhost:5173:

```bash
python3 -m http.server 5173
```

Until you finish step 2 the site runs in **demo mode** (yellow bar at the top). RSVPs are only saved in your own browser and the tracker shows sample guests, so you can play with everything safely.

## 2. Connect a Google Sheet (10 min, one time)

This is where RSVPs get stored. You'll see every reply as a row in the sheet, and the tracker page reads from it.

1. Go to [sheets.new](https://sheets.new) and name the sheet something like **Farewell RSVPs**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's in the editor, then paste in **everything** from `apps-script/Code.gs`.
4. On the line `const ADMIN_KEY = 'change-me-to-something-secret';`, change the text to your own secret word. It's the password for your tracker page. Click **Save** (💾).
5. In the function dropdown at the top, pick **`setup`** and click **Run**. Google will ask for permission: click *Review permissions*, choose your account, then *Advanced → Go to (project) → Allow*. This only lets the script edit this one sheet. You'll now see two new tabs, **Guests** and **RSVPs**.
6. Click **Deploy → New deployment**. Click the gear ⚙️, choose **Web app**, and set:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
   Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
7. Paste that URL into `config.js` as `scriptUrl: "https://script.google.com/macros/s/…/exec"`. If you like, also paste the Google Sheet's own address into `sheetUrl` so the tracker shows a shortcut to it.

> **If you change `Code.gs` later**, use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. That keeps the same URL. A *New deployment* would give you a new URL.

## 3. Put it online for free (GitHub Pages, 5 min)

1. Create a new repository on GitHub (for example `one-last-round`) and upload all the files in this folder. You can drag them onto the repo page with *Add file → Upload files*.
2. In the repo, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute your invite is live at `https://<your-username>.github.io/one-last-round/`.
4. Put that address into `config.js` as `siteUrl` and upload `config.js` again, so the personal links in the tracker point to the live site.

(Netlify Drop works too: drag the folder onto https://app.netlify.com/drop.)

## 4. Invite everyone

1. Open `https://<your-username>.github.io/one-last-round/tracker.html` and enter your `ADMIN_KEY`. Your device remembers it.
2. Under **Add guests**, paste your friends' names, one per line. Click **Add guests**. Invites are for one person each (no plus-ones).
3. Every guest gets a personal link like `…/?g=SAM4K2&n=Sam%20Wilson`. On the invite they're greeted by name ("Dear Sam,") and the reply form is already filled in. Use **WhatsApp** to send it with your personal message straight away, **Instagram** to copy it and open Instagram's new-message screen (Instagram doesn't allow pre-filled messages, so just paste it), **Message** to copy the message and link for anywhere else, or **Copy all links** to get the whole list. The message wording lives in `config.js` → `inviteMessage` (`{name}` = first name, `{link}` = their link). Sending with **WhatsApp** or **Message** marks the guest as sent (saved in the `sentAt` column of the Guests tab); use **Mark sent** for invites you sent another way, and the **Not sent** tab to see who's left. If someone tells you their answer directly, press **Confirm** (coming) or **Can't come** on their row and it's saved to the RSVPs tab as if they'd replied themselves.
4. For anyone not on your list, share the plain site address. They type their name and appear as "via shared link".

Guests can come back to their link any time to change their answer. The latest answer wins, and they never end up in your list twice.

## What you see on the tracker

- **Coming / Invited / Can't make it / Awaiting reply** totals at the top
- Filter tabs and search for the guest list
- Dietary notes, and when each person replied
- A **Dietary notes** summary for the caterer
- The Google Sheet holds the raw data if you want to sort it or export it

## Good to know

- The tracker page is hidden from search engines and its data is locked behind `ADMIN_KEY`, but anyone with a personal link can see that guest's name. Don't put anything private in names.
- Fonts come from Google Fonts. Everything else is plain HTML, CSS and JS, with no build step.
- Visitors who turn on "reduce motion" on their phone see the page without the handwriting and flag animations.
