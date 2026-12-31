const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Coach display: which station are we at, and what comes next */
const stops = $$(".stop"), led = $("#led"), now = $("#now"), route = $("#route"), foot = $("footer");
const [back, on] = $$("[data-step]", led);
route.append($("#lines").cloneNode(true));
route.lastChild.removeAttribute("id");
const calm = matchMedia("(prefers-reduced-motion:reduce)"), scenes = $$(".state"), loco = $(".loco");
let at = -1, wait = false, lastY = scrollY;
/* The trains cross each landscape as you scroll. They ease towards the scroll position, so they never jump. */
const cross = new Map(scenes.map(s => [s, 0]));
let gliding = 0;
function glide() {
  gliding = 0;
  let busy = false;
  for (const s of scenes) {
    const r = s.getBoundingClientRect();
    if (r.bottom < -60 || r.top > innerHeight + 60) continue;
    const goal = 1 - 2 * (r.bottom / (innerHeight + r.height)), old = cross.get(s), p = calm.matches ? .1 : old + (goal - old) * .12;
    if (Math.abs(p - old) > .0004) { busy = !calm.matches; cross.set(s, p); s.style.setProperty("--p", p.toFixed(4)); }
  }
  if (busy) gliding = requestAnimationFrame(glide);
}
function where() {
  wait = false;
  if (!gliding) gliding = requestAnimationFrame(glide);
  if (Math.abs(scrollY - lastY) > 4) { loco.classList.toggle("up", scrollY < lastY); lastY = scrollY; }
  const line = innerHeight * .45;
  led.hidden = stops[0].getBoundingClientRect().top > innerHeight * .9;
  let i = 0;
  while (i < stops.length - 1 && stops[i + 1].getBoundingClientRect().top < line) i++;
  if (i === at) return;
  at = i;
  const name = stops[i].dataset.name, next = stops[i + 1]?.dataset.name;
  $("b", now).textContent = name;
  $("span", now).textContent = next ? "Next: " + next : "Last stop";
  now.setAttribute("aria-label", `${name}. ${next ? "Next: " + next : "Last stop"}. Show all stations`);
  back.disabled = !i;
  on.disabled = !next;
  $$(".line a", route).forEach((a, k) => k === i ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"));
}
const ask = () => { if (!wait) { wait = true; requestAnimationFrame(where); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
where();
led.addEventListener("click", e => {
  const b = e.target.closest("[data-step]");
  if (b) stops[at + +b.dataset.step]?.scrollIntoView();
});
now.addEventListener("click", () => { route.showModal(); $("[aria-current]", route)?.focus(); });
route.addEventListener("click", e => { if (e.target === route || e.target.closest("a,[data-close]")) route.close(); });

/* Tickets. Without JavaScript the stories are simply printed under the photos. */
const shots = $$(".row a"), box = $("#box"), pic = $("#box img"), card = $("#ticket"), punch = $("#punch"), news = $("#news"), say = $("#say"), again = $("#again");
const KEY = "darkside-pixel-tickets", total = shots.length;
let cur = 0, x0 = null, moving = 0, used = new Set(), seq = 0, rush = null, shown = null;
try { used = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch {}
const places = stops.map(s => ({ s, ids: $$(".row a", s).map(a => a.dataset.id) }));
const left = p => p.ids.filter(id => !used.has(id)).length;
const placeOf = a => places.find(p => p.s === a.closest(".stop"));

function count() {
  shots.forEach(a => a.classList.toggle("punched", used.has(a.dataset.id)));
  $("#tally").textContent = shots.filter(a => used.has(a.dataset.id)).length;
  again.hidden = !used.size;
  $$(".lines").forEach(list => $$(".line a", list).forEach((a, i) => {
    const p = places[i], done = p.ids.length - left(p);
    a.parentNode.classList.toggle("full", !left(p));
    let n = $("small", a);
    if (!n) { n = document.createElement("small"); a.append(n); }
    n.textContent = done ? `${done}/${p.ids.length}` : "";
  }));
  places.forEach(p => p.s.classList.toggle("done", !left(p)));
}
function replay(cls) {
  card.classList.remove("issue", "clip");
  void card.offsetWidth;
  card.classList.add(cls);
}
/* Load the photo, then let it rush in past the window (WebGL) or simply swap it */
function picture(a, dir) {
  const token = ++seq, big = new Image(), small = $("img", a).currentSrc;
  if (!dir && small) pic.src = small;
  big.src = a.href;
  big.decode().catch(() => {}).then(() => {
    if (token !== seq) return;
    const from = shown;
    shown = big.naturalWidth ? big : null;
    if (dir && rush && from && shown && !calm.matches && box.open) {
      try {
        const r = pic.getBoundingClientRect();
        rush.play(from, big, dir, r, () => box.classList.add("rushing"), () => box.classList.remove("rushing"));
      } catch { rush = null; box.classList.remove("rushing"); }
    }
    pic.src = a.href;
  });
}
function show(i, dir = 0) {
  hush();
  clearTimeout(moving);
  moving = 0;
  cur = (i + total) % total;
  const a = shots[cur], t = $("img", a), s = a.closest(".stop"), local = $(".head .board > span:last-child", s), mine = used.has(a.dataset.id);
  picture(a, dir);
  pic.alt = t.alt;
  for (const v of ["--t", "--u"]) card.style.setProperty(v, getComputedStyle(s).getPropertyValue(v));
  $("#t-station").textContent = s.dataset.name;
  $("#t-local").textContent = local.textContent;
  $("#t-local").lang = local.lang;
  $("#t-no").textContent = `No. ${cur + 1} of ${total}`;
  $("#t-title").textContent = $(".stub b", a).textContent;
  $("#t-trip").textContent = $(".stub span", a).textContent;
  $("#t-tale").textContent = $(".tale", a.parentNode).textContent;
  card.classList.toggle("used", mine);
  card.scrollTop = 0;
  punch.textContent = mine ? "Next ticket" : "Punch ticket";
  news.textContent = "";
  replay("issue");
  new Image().src = shots[(cur + 1) % total].href;
}
function open(i, zoom) {
  const go = () => { rush?.stop(); box.classList.remove("rushing"); shown = null; if (!box.open) box.showModal(); show(i); };
  const thumb = zoom && $("img", shots[i]);
  if (thumb?.complete && document.startViewTransition && !calm.matches) {
    thumb.style.viewTransitionName = "photo";
    const vt = document.startViewTransition(() => { thumb.style.viewTransitionName = ""; pic.style.viewTransitionName = "photo"; go(); settle(); });
    vt.finished.finally(() => { pic.style.viewTransitionName = ""; });
  } else { go(); settle(); }
}
function settle() {
  (stories() ? punch : $('#box [data-go="1"]')).focus({ preventScroll: true });
}
shots.forEach((a, i) => a.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  open(i, true);
}));
$$("[data-open]").forEach(b => b.addEventListener("click", () => ticket(shots.findIndex(a => a.dataset.id === b.dataset.open))));
$("#any").addEventListener("click", () => {
  const free = shots.map((a, i) => i).filter(i => !used.has(shots[i].dataset.id)), from = free.length ? free : [...shots.keys()];
  ticket(from[Math.floor(Math.random() * from.length)]);
});
punch.addEventListener("click", () => {
  if (moving) return;
  const a = shots[cur], p = placeOf(a);
  if (used.has(a.dataset.id)) return show(cur + 1, 1);
  hush();
  used.add(a.dataset.id);
  try { localStorage.setItem(KEY, JSON.stringify([...used])); } catch {}
  navigator.vibrate?.(25);
  card.classList.add("used");
  replay("clip");
  count();
  const end = shots.every(b => used.has(b.dataset.id)), green = !left(p);
  punch.textContent = "Next ticket";
  if (end) news.textContent = `Journey complete. You have punched all ${total} tickets.`;
  else if (green) news.textContent = `Every ticket at ${p.s.dataset.name} is punched. The signal is green.`;
  else moving = setTimeout(() => show(cur + 1, 1), 800);
});
again.addEventListener("click", () => {
  if (!confirm("Hand back all your punched tickets and start again?")) return;
  used.clear();
  try { localStorage.removeItem(KEY); } catch {}
  count();
});
box.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) show(cur + +b.dataset.go, +b.dataset.go);
  else if (e.target.closest("[data-close]")) box.close();
});
box.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") show(cur - 1, -1);
  if (e.key === "ArrowRight") show(cur + 1, 1);
});
box.addEventListener("close", () => {
  hush();
  seq++;
  rush?.stop();
  box.classList.remove("rushing");
  clearTimeout(moving);
  moving = 0;
  shots[cur].scrollIntoView({ block: "center", behavior: "instant" });
  shots[cur].focus({ preventScroll: true });
});
box.addEventListener("pointerdown", e => { x0 = e.pointerType === "touch" ? [e.clientX, e.clientY] : null; });
box.addEventListener("touchend", e => {
  if (!x0) return;
  const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1];
  x0 = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});

/* Stories on, or photos only. The choice is kept in this browser. */
const root = document.documentElement;
function stories() { return !root.classList.contains("photos"); }
function setStories(on) {
  hush();
  root.classList.toggle("photos", !on);
  try { on ? localStorage.removeItem("darkside-pixel-stories") : localStorage.setItem("darkside-pixel-stories", "off"); } catch {}
  $$(".switch").forEach(b => b.setAttribute("aria-checked", on));
  $("#peek").textContent = on ? "Hide story" : "Show story";
}
/* The counter hands out tickets, so asking for one brings the stories back. */
function ticket(i) { setStories(true); open(i); }
$$("[data-stories]").forEach(b => b.addEventListener("click", () => {
  setStories(!stories());
  if (route.open) stops[at].scrollIntoView({ behavior: "instant" });
}));

/* Station announcement: three notes, then the phone's own voice reads the story */
const voice = window.speechSynthesis;
let sound, soon = 0;
say.hidden = !voice;
function hush() {
  clearTimeout(soon);
  voice?.cancel();
  say.setAttribute("aria-pressed", "false");
}
say.addEventListener("click", () => {
  if (say.getAttribute("aria-pressed") === "true") return hush();
  hush();
  say.setAttribute("aria-pressed", "true");
  try {
    sound ||= new (window.AudioContext || window.webkitAudioContext)();
    sound.resume();
    [587, 880, 740].forEach((f, i) => {
      const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * .32;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.16, t + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + .9);
      o.connect(g).connect(sound.destination);
      o.start(t);
      o.stop(t + .95);
    });
  } catch {}
  const u = new SpeechSynthesisUtterance(`Your attention please. Story from ${$("#t-station").textContent}, ${$("#t-trip").textContent}. ${$("#t-title").textContent}. ${$("#t-tale").textContent}`);
  u.lang = "en-IN";
  u.rate = .95;
  u.onend = u.onerror = () => say.setAttribute("aria-pressed", "false");
  soon = setTimeout(() => voice.speak(u), 1300);
});
count();
setStories(stories());

/* 3D: loaded after the page, and only an extra. If it fails, the photo at the top stays. */
const PASSING = ["mangalajodi-fishermen-1", "pamban-towers", "hampi-virupaksha", "varkala-foam", "dhanushkodi-church-wide", "bylakuppe-mural", "alappuzha-kingfisher", "mumbai-taxi", "coorg-stag", "great-egret-wide", "wayanad-celosia", "nanjangud-tree", "chikkamagaluru-sunrise", "puri-boat", "bengaluru-kite-close", "st-marys-ferry"];
const V = document.currentScript?.dataset.v || "";
function extra() {
  import(`./scene.js?v=${V}`).then(({ hero, changer }) => {
    hero($("#ride"), PASSING.map(id => ({ id, wide: id.endsWith("-wide"), src: `img/${id}-${id.endsWith("-wide") ? 1200 : 640}.webp` })), id => open(shots.findIndex(a => a.dataset.id === id)));
    root.classList.add("riding");
    $("#hint").hidden = false;
    rush = changer($("#rush"));
  }).catch(() => {});
}
if (!navigator.connection?.saveData) addEventListener("load", () => (window.requestIdleCallback || setTimeout)(extra));
glide();
