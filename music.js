/*
 * Background music. Browsers don't allow sound before the guest interacts with the page,
 * so it tries to play on load and otherwise starts on their first tap, click or key press.
 * The round button in the top bar turns it on and off (the choice is remembered).
 */
(function () {
  const audio = document.querySelector("[data-audio]");
  const btn = document.querySelector("[data-music]");
  if (!audio || !btn) return;

  const KEY = "one-last-round:music";
  const VOLUME = 0.6;
  let off = false;
  try { off = localStorage.getItem(KEY) === "off"; } catch (e) {}
  let wanted = !off; // should music be playing?

  btn.hidden = false;
  const hint = document.querySelector("[data-music-hint]");
  const hideHint = () => {
    if (!hint || hint.hidden) return;
    hint.classList.add("leaving");
    setTimeout(() => (hint.hidden = true), 400);
  };
  const showHint = () => { if (hint && audio.paused && wanted) hint.hidden = false; };
  audio.addEventListener("play", hideHint);
  const show = () => {
    const on = !audio.paused;
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Pause music" : "Play music");
  };
  audio.addEventListener("play", show);
  audio.addEventListener("pause", show);

  function fadeIn() {
    clearInterval(fadeIn.t);
    audio.volume = 0;
    const t0 = Date.now();
    fadeIn.t = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / 2000);
      audio.volume = VOLUME * k;
      if (k >= 1) clearInterval(fadeIn.t);
    }, 50);
  }
  function play() {
    const p = audio.play();
    if (p && p.then) p.then(fadeIn).catch(() => {});
    return p;
  }

  // Start on the first interaction anywhere (except the button, which handles itself)
  const firstGesture = (e) => {
    if (btn.contains(e.target)) return;
    if (wanted && audio.paused) play();
    remove();
  };
  const events = ["pointerdown", "touchend", "keydown"];
  const remove = () => events.forEach((ev) => document.removeEventListener(ev, firstGesture, true));

  if (wanted) {
    const p = play();
    if (p && p.then) p.then(remove).catch(() => {
      events.forEach((ev) => document.addEventListener(ev, firstGesture, true));
      showHint(); // sound is blocked until they interact, so tell them
    });
  }
  if (hint) hint.addEventListener("click", () => {
    remove();
    wanted = true;
    if (audio.paused) play();
    try { localStorage.setItem(KEY, "on"); } catch (e) {}
  });

  btn.addEventListener("click", () => {
    remove();
    if (audio.paused) { wanted = true; play(); }
    else { wanted = false; audio.pause(); }
    try { localStorage.setItem(KEY, wanted ? "on" : "off"); } catch (e) {}
  });

  // Pause when the guest switches away, resume when they come back
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
    else if (wanted && audio.played.length) play();
  });
  show();
})();
