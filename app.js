const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Coach display: which station are we at, and what comes next */
const stops = $$(".stop"), led = $("#led"), now = $("#now"), route = $("#route"), foot = $("footer");
const [back, on] = $$("[data-step]", led);
route.append($("#lines").cloneNode(true));
route.lastChild.removeAttribute("id");
let at = -1, wait = false;
function where() {
  wait = false;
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

/* Photos: big view, arrow keys, swipe. Without JavaScript the links open the file. */
const shots = $$(".row a"), box = $("#box"), pic = $("img", box), cap = $("figcaption", box);
let cur = 0, x0 = null;
function show(i) {
  cur = (i + shots.length) % shots.length;
  const a = shots[cur], t = $("img", a);
  pic.src = a.href;
  pic.alt = t.alt;
  cap.textContent = a.dataset.cap;
  new Image().src = shots[(cur + 1) % shots.length].href;
}
shots.forEach((a, i) => a.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  show(i);
  box.showModal();
}));
box.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) show(cur + +b.dataset.go);
  else if (e.target.closest("[data-close]") || e.target.tagName === "FIGURE") box.close();
});
box.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") show(cur - 1);
  if (e.key === "ArrowRight") show(cur + 1);
});
box.addEventListener("close", () => { shots[cur].scrollIntoView({ block: "center", behavior: "instant" }); shots[cur].focus({ preventScroll: true }); });
box.addEventListener("pointerdown", e => { x0 = e.pointerType === "touch" ? e.clientX : null; });
box.addEventListener("touchend", e => {
  if (x0 === null) return;
  const d = e.changedTouches[0].clientX - x0;
  x0 = null;
  if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1));
});
