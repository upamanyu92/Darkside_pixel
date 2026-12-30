#!/usr/bin/env python3
"""Builds index.html from tools/content.json.

New photo: put a JPG in photos/ (git ignores that folder), add an entry to
content.json that uses its file name without ".jpg", then run:
    python3 tools/build.py
Names ending in "-wide" are treated as panoramas. Needs Pillow.
"""
import html, json, math, pathlib
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG = ROOT / "img"
e = html.escape


def widths(name):
    return (1200, 2160) if name.endswith("-wide") else (640, 1080)


def convert():
    for src in (ROOT / "photos").glob("*.jp*g"):
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        for w in widths(src.stem):
            r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(IMG / f"{src.stem}-{w}.webp", quality=80, method=6)  # drops EXIF, so no GPS


def picture(name, alt, sizes, lazy=True):
    s, l = widths(name)
    w, h = Image.open(IMG / f"{name}-{l}.webp").size
    return (f'<img src="img/{name}-{l}.webp" srcset="img/{name}-{s}.webp {s}w, img/{name}-{l}.webp {l}w" '
            f'sizes="{sizes}" width="{w}" height="{h}" alt="{e(alt)}"{" loading=lazy" if lazy else ""} decoding="async">')


def clock(t):
    h, m = map(int, t.split(":"))
    return f"{(h - 1) % 12 + 1}:{m:02d}", "am" if h < 12 else "pm"


def letter(t):
    """Low sun, long shadows, wide letters. High sun, narrow ones. Thin at night."""
    h, m = map(int, t.split(":"))
    x = h + m / 60
    if not 6.1 <= x <= 18.75:
        return 125, 250
    up = math.sin(math.pi * (x - 6.1) / 12.65)
    return round(150 - 88 * up), round(620 + 180 * up)


def caption(en):
    c, ap = clock(en["t"])
    wd, wt = letter(en["t"])
    place = f'<p class="place">{e(en["place"])}</p>' if en.get("place") else ""
    return (f'<div class="cap"><h3 style="font-stretch:{wd}%;font-weight:{wt}"><time datetime="{en["t"]}">{c}<span> {ap}</span></time></h3>'
            f'{place}<p class="txt">{e(en["text"])}</p></div>')


SIZES = {"solo": "(max-width:760px) 92vw, 45vw", "duo": "(max-width:760px) 92vw, 40vw",
         "wide": "(max-width:760px) 135vh, 100vw", "compare": "(max-width:760px) 92vw, 45vw"}


def entry(en, kind):
    n = len(en["img"])
    sizes = SIZES.get(kind) or f"(max-width:760px) {'70vw' if n > 2 else '46vw'}, {90 // n}vw"
    if kind == "compare":
        (a, aa), (b, ba) = en["img"]
        pics = (f'<div class="compare">{picture(a, aa, sizes)}<div class="over">{picture(b, ba, sizes)}</div>'
                '<i aria-hidden="true"></i><input type="range" min="0" max="100" value="50" aria-label="Move between the empty sky and the pigeons"></div>')
    else:
        pics = "".join(f'<button class="shot" type="button">{picture(i, a, sizes)}</button>' for i, a in en["img"])
        pics = f'<div class="pics n{n}">{pics}</div>'
    return f'<article class="entry" id="t{en["t"].replace(":", "")}" data-t="{en["t"]}" data-place="{e(en.get("place", ""))}">{pics}{caption(en)}</article>'


def main():
    if (ROOT / "photos").exists():
        convert()
    data = json.loads((ROOT / "tools/content.json").read_text("utf-8"))
    out, places = [], {}
    for ch in data["chapters"]:
        rows = []
        for r in ch["rows"]:
            cls = f'row {r["kind"]}' + (f' {r["side"]}' if r.get("side") else "")
            rows.append(f'<div class="{cls}">' + "".join(entry(x, r["kind"]) for x in r["entries"]) + "</div>")
            for x in r["entries"]:
                if x.get("place"):
                    places.setdefault(x["place"], []).append(x["t"])
        out.append(f'<section class="ch {ch["ink"]}{" rise" if ch.get("rise") else ""}" id="{ch["id"]}" data-from="{ch["from"]}" data-to="{ch["to"]}" '
                   f'style="--from:{ch["from"]};--to:{ch["to"]}"><h2>{e(ch["title"])}</h2>' + "\n".join(rows) + "</section>")
    idx = "".join(f'<li><span>{e(p)}</span> ' + " ".join(f'<a href="#t{t.replace(":", "")}">{" ".join(clock(t))}</a>' for t in ts) + "</li>"
                  for p, ts in sorted(places.items()))
    page = (ROOT / "tools/template.html").read_text("utf-8")
    page = page.replace("{{CHAPTERS}}", "\n".join(out)).replace("{{PLACES}}", idx)
    (ROOT / "index.html").write_text(page, "utf-8")
    print("index.html written,", page.count('class="entry"'), "entries")


main()
