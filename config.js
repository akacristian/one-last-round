/*
 * ✏️  EDIT THIS FILE — every detail on the invitation comes from here.
 */
window.INVITE = {
  hosts: "Meghan & Cristian",
  signoff: "Meghan and Cris", // used in "With love, ..."
  title: "One Last Round",
  subtitle: "Meghan & Cristian's Leaving Party",
  message: "One last round on us, to say thank you to our closest friends.",

  // When: ISO format with Sydney's UTC offset (+11:00 in summer)
  start: "2027-01-09T16:00:00+11:00",
  end: "2027-01-09T21:00:00+11:00", // only used for calendar invites
  timezone: "Australia/Sydney",

  venue: {
    name: "Cabana Bar Terrace",
    address: "25 Martin Pl, Sydney NSW 2000",
    mapsUrl: "", // leave "" to search the address on Google Maps
    gettingThere: "Right on Martin Place, a short walk from Martin Place Station.",
  },

  dressCode: "", // optional, e.g. "Summer smart casual". Leave "" to hide.
  rsvpBy: "2026-12-30", // YYYY-MM-DD

  menu: {
    drinks: ["House Wines (red, white & sparkling)", "Tap Beers", "House Spirits & Mixers", "Soft Drinks"],
    snacks: ["Fries", "Calamari", "Fried Chicken"],
  },

  // 💌 The message sent with each personal link (WhatsApp button and "Copy message" on the Guest List).
  // {name} becomes the guest's first name and {link} their personal invite link.
  inviteMessage:
    "Hi {name}! 💛\n\n" +
    "As you know, we're leaving Australia soon, and before we go we'd love to have you with us one last time, together with all our closest friends.\n\n" +
    "🥂 One Last Round\n" +
    "Saturday 9th January, from 4pm\n" +
    "Cabana Bar Terrace, Martin Place\n\n" +
    "Here's your invitation. Please let us know if you can make it by 30th December:\n" +
    "{link}\n\n" +
    "Love,\nMeghan & Cris",

  // 🔌 Paste your Google Apps Script web-app URL here (see README.md).
  // While this is empty the site runs in DEMO MODE: RSVPs are only saved in your own browser.
  scriptUrl: "https://script.google.com/macros/s/AKfycbz8tRdokUmu5qBtrF0ftu-rai2zJZDBSs5pef6DJL7LXFMLZ8lDmcd0OvJKuV820SDx/exec",

  // Optional: the public address of your invite (e.g. https://yourname.github.io/farewell/)
  siteUrl: "https://akacristian.github.io/one-last-round/",
  // Optional: link to your Google Sheet, shown as a shortcut on the tracker page
  sheetUrl: "https://docs.google.com/spreadsheets/d/1k5igwSl0nh4HcSjud6SBsjFXceg_TzHZmUncdvMRo50/edit",
};
