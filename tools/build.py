#!/usr/bin/env python3
"""Builds index.html from tools/stations.py. Needs Python 3.9+ and Pillow.

New photo: put a JPG in photos/ (git ignores that folder), add it to a station
in tools/stations.py and give it a story in tools/stories.py, both by its file
name without ".jpg", then run:
    python3 tools/build.py
"""
import hashlib, html, pathlib
from PIL import Image, ImageOps
from stations import STATES
from stories import STORIES
from scenery import DEFS, scene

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
            r.save(IMG / f"{src.stem}-{w}.webp", quality=78, method=6)  # drops EXIF, so no GPS


def photo(p, station, full, share):
    name, time, alt = p[:3]
    note = p[3] if len(p) > 3 else ""
    s, l = widths(name)
    w, h = Image.open(IMG / f"{name}-{l}.webp").size
    cap = ", ".join(x for x in (time, note) if x)
    title, story = STORIES[name]
    return (f'<figure class="{"full" if full else "half"}" style="--r:{w / h:.3f}">'
            f'<a href="img/{name}-{l}.webp" data-id="{name}"><span class="pane"><img src="img/{name}-{s}.webp" '
            f'srcset="img/{name}-{s}.webp {s}w, img/{name}-{l}.webp {l}w" '
            f'sizes="(max-width:760px) {"84vw" if full else "41vw"}, {share}vw" '
            f'width="{w}" height="{h}" alt="{e(alt)}" loading="lazy" decoding="async"></span>'
            f'<span class="stub"><b>{e(title)}</b><span>{e(cap or station)}</span></span></a>'
            f'<figcaption class="tale">{e(story)}</figcaption></figure>')


def row(photos, station, side):
    # On a phone photos stand in pairs. Panoramas, and the odd one out, get the full width.
    odd = sum(not p[0].endswith("-wide") for p in photos) % 2
    total = sum(1.7 if p[0].endswith("-wide") else .85 for p in photos)
    out = []
    for p in photos:
        wide = p[0].endswith("-wide")
        full = wide or odd
        if not wide:
            odd = 0
        out.append(photo(p, station, full, round((50 if side else 88) * (1.7 if wide else .85) / max(total, 1.7))))
    return f'<div class="row">{"".join(out)}</div>'


def stop(st, lang, line):
    sid, name, hindi, local, text, rows = st
    side = len(rows) == 1 and len(rows[0]) <= 2 and not any(p[0].endswith("-wide") for p in rows[0])
    hi = f'<span lang="hi">{hindi}</span>' if hindi else ""
    return (f'<section class="stop {line}{" side" if side else ""}" id="{sid}" data-name="{e(name)}" aria-labelledby="{sid}-h">'
            f'<div class="head"><div class="board">{hi}<h3 id="{sid}-h" style="--n:{len(name)}">{e(name)}</h3><span lang="{lang}">{local}</span></div>'
            f'<p>{e(text)}</p></div><div class="rows">' + "".join(row(r, name, side) for r in rows) + "</div></section>")


def main():
    if (ROOT / "photos").exists():
        convert()
    route = "\n".join(
        f'<div class="state {sid}" id="{sid}">{scene(sid)}<h2>{e(name)} <span lang="{lang}">{local}</span></h2></div>\n'
        + "\n".join(stop(s, lang, sid) for s in stops)
        for sid, name, local, lang, stops in STATES)
    index = "".join(
        f'<div class="line"><h3>{e(name)}</h3><ul>'
        + "".join(f'<li><a href="#{s[0]}">{e(s[1]).replace("nanthap", "nantha&shy;p")}</a></li>' for s in stops) + "</ul></div>"
        for sid, name, local, lang, stops in STATES)
    v = hashlib.sha1((ROOT / "style.css").read_bytes() + (ROOT / "app.js").read_bytes() + (ROOT / "scene.js").read_bytes()).hexdigest()[:8]
    n = sum(len(s[4]) for s in STATES)
    photos = sum(len(r) for s in STATES for st in s[4] for r in st[5])
    page = (ROOT / "tools/template.html").read_text("utf-8")
    for k, x in {"ROUTE": route, "DEFS": DEFS, "INDEX": index, "V": v, "STATIONS": str(n), "STATES": str(len(STATES)), "PHOTOS": str(photos)}.items():
        page = page.replace("{{" + k + "}}", x)
    (ROOT / "index.html").write_text(page, "utf-8")
    print("index.html:", len(STATES), "states,", n, "stations,", page.count("<figure class"), "photos")


main()
