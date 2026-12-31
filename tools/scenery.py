"""Draws the landscape banner of each state as layered SVG. The light runs from dawn in Odisha to night in Maharashtra."""
import math, random

W, H = 1600, 360


def ridge(base, amp, f, o, step=20):
    pts = [(x, base - amp * (.5 + .3 * math.sin(x * f + o) + .17 * math.sin(x * f * 2.6 + o * 2) + .08 * math.sin(x * f * 6 + o))) for x in range(-100, W + 101, step)]
    return "M-100 %d L" % (H + 10) + " ".join(f"{x} {y:.0f}" for x, y in pts) + f" L{W + 100} {H + 10}Z"


def palm(x, y, s, lean=0):
    d = f"M{x - 3 * s:.0f} {y}Q{x - 2 * s + lean * .3:.0f} {y - 55 * s:.0f} {x + lean:.0f} {y - 100 * s:.0f}L{x + lean + 3 * s:.0f} {y - 99 * s:.0f}Q{x + 4 * s + lean * .3:.0f} {y - 50 * s:.0f} {x + 4 * s:.0f} {y}Z"
    cx, cy = x + lean, y - 100 * s
    for a in (-172, -148, -122, -96, -66, -38, -12, 8, 172):
        r = math.radians(a)
        ex, ey = cx + math.cos(r) * 46 * s, cy + math.sin(r) * 30 * s + 16 * s
        mx, my = cx + math.cos(r) * 27 * s, cy + math.sin(r) * 34 * s - 5 * s
        d += f"M{cx:.0f} {cy:.0f}Q{mx:.0f} {my:.0f} {ex:.0f} {ey:.0f}Q{mx - 2 * s:.0f} {my + 13 * s:.0f} {cx:.0f} {cy + 5 * s:.0f}Z"
    return d


def tower(x, y, w, h, tiers=7):
    """South Indian gateway tower"""
    d = f"M{x - w * .56:.0f} {y}V{y - h * .2:.0f}H{x + w * .56:.0f}V{y}Z"
    for i in range(tiers):
        t, a, b = i / tiers, w * (.5 - .27 * i / tiers), w * (.5 - .27 * (i + .75) / tiers)
        y0, th = y - h * .2 - h * .66 * t, h * .66 / tiers
        d += f"M{x - a:.0f} {y0:.0f}L{x - b:.0f} {y0 - th * .78:.0f}H{x + b:.0f}L{x + a:.0f} {y0:.0f}Z M{x - b * .93:.0f} {y0 - th * .7:.0f}h{b * 1.86:.0f}v{-th * .32:.0f}h{-b * 1.86:.0f}Z"
    top = y - h * .86
    d += f"M{x - w * .24:.0f} {top:.0f}Q{x - w * .2:.0f} {top - h * .1:.0f} {x:.0f} {top - h * .1:.0f}Q{x + w * .2:.0f} {top - h * .1:.0f} {x + w * .24:.0f} {top:.0f}Z"
    return d + "".join(f"M{x + w * k:.0f} {top - h * .08:.0f}l3 {-h * .06:.0f} 3 {h * .06:.0f}Z" for k in (-.13, -.05, .03, .11))


def deul(x, y, w, h):
    """Odishan curved spire with its lower hall"""
    a = w / 2
    d = f"M{x - a:.0f} {y}V{y - h * .22:.0f}C{x - a:.0f} {y - h * .62:.0f} {x - a * .72:.0f} {y - h * .8:.0f} {x - a * .42:.0f} {y - h * .85:.0f}H{x + a * .42:.0f}C{x + a * .72:.0f} {y - h * .8:.0f} {x + a:.0f} {y - h * .62:.0f} {x + a:.0f} {y - h * .22:.0f}V{y}Z"
    d += f"M{x - a * .55:.0f} {y - h * .86:.0f}q{a * .55:.0f} {-h * .1:.0f} {a * 1.1:.0f} 0ZM{x - 2} {y - h * .9:.0f}v{-h * .1:.0f}h4v{h * .1:.0f}Z"
    b = x + a + w * .5
    return d + f"M{b - w * .55:.0f} {y}V{y - h * .24:.0f}" + "".join(f"L{b - w * (.55 - .1 * i):.0f} {y - h * (.24 + .055 * i):.0f}h{w * .03:.0f}" for i in range(5)) + f"L{b:.0f} {y - h * .56:.0f}L{b + w * .16:.0f} {y - h * .46:.0f}" + "".join(f"L{b + w * (.18 + .1 * i):.0f} {y - h * (.46 - .055 * i):.0f}h{w * .03:.0f}" for i in range(4)) + f"V{y}Z"


def boat(x, y, s, pole=True):
    d = f"M{x - 62 * s:.0f} {y - 13 * s:.0f}Q{x:.0f} {y + 9 * s:.0f} {x + 62 * s:.0f} {y - 13 * s:.0f}Q{x + 34 * s:.0f} {y + 11 * s:.0f} {x:.0f} {y + 11 * s:.0f}Q{x - 34 * s:.0f} {y + 11 * s:.0f} {x - 62 * s:.0f} {y - 13 * s:.0f}Z"
    p = x - 34 * s
    d += f"M{p - 4 * s:.0f} {y - 2 * s:.0f}l{1 * s:.0f} {-30 * s:.0f}h{7 * s:.0f}l{2 * s:.0f} {30 * s:.0f}ZM{p:.0f} {y - 38 * s:.0f}m{-4 * s:.1f} 0a{4.4 * s:.1f} {4.4 * s:.1f} 0 1 0 {8.8 * s:.1f} 0a{4.4 * s:.1f} {4.4 * s:.1f} 0 1 0 {-8.8 * s:.1f} 0"
    return d + (f"M{p + 24 * s:.0f} {y - 64 * s:.0f}l2 1L{p - 26 * s:.0f} {y + 22 * s:.0f}l-2 -1Z" if pole else "")


def train(cls=""):
    """Blue coaches behind an orange engine, 760 wide, wheels on y=0"""
    o = '<g class="train%s">' % cls
    for i in range(4):
        x = i * 152
        o += f'<rect x="{x}" y="-37" width="147" height="30" rx="3" fill="url(#coach)"/><rect x="{x}" y="-15" width="147" height="2.500" fill="#ffd23f"/>'
        o += "".join(f'<rect x="{x + 9 + k * 17}" y="-31" width="11" height="9" fill="#fff0b8"/>' for k in range(8))
        o += "".join(f'<circle cx="{x + c}" cy="-4" r="4" fill="#14181f"/>' for c in (18, 34, 113, 129))
    o += '<path d="M612-7V-34Q612-39 618-39H690Q712-37 720-19V-7Z" fill="url(#engine)"/><path d="M688-34Q704-33 711-21H688Z" fill="#cfe9ff"/><path d="M612-16H721V-12H612Z" fill="#fff"/><path d="M640-39l12-11 12 11M646-50h16" fill="none" stroke="#14181f" stroke-width="2"/>'
    o += "".join(f'<circle cx="{c}" cy="-4" r="4.500" fill="#14181f"/>' for c in (630, 648, 688, 706))
    return o + '<path class="beam" d="M720-14L980-40V14Z" fill="url(#beam)"/></g>'


def viaduct(y, span, depth, rail="#1a1f2b"):
    d = f"M-100 {y}H{W + 100}V{y + 9}H-100Z"
    for x in range(-100, W + 100, span):
        d += f"M{x} {y + 8}h{span}v{depth}h-7V{y + 9 + span * .42:.0f}A{span / 2 - 7:.0f} {span / 2 - 7:.0f} 0 0 0 {x + 7} {y + 9 + span * .42:.0f}V{y + 8 + depth}h-7Z"
    return d


def grad(i, stops, x2=0, y2=1):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in stops) + "</linearGradient>"


DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + grad("coach", [(0, "#3f73cf"), (.5, "#24509f"), (1, "#142f66")]) + grad("engine", [(0, "#ff9a4d"), (.55, "#e8571f"), (1, "#a82f0f")]) + grad("beam", [(0, "#fff3b0", .55), (1, "#fff3b0", 0)], 1, 0) + "</defs></svg>"

SKY = {  # top, middle, low, glow colour, sun x, sun y, radius
    "odisha": ("#2a2b66", "#b04f7d", "#ffb27d", "#ffe3b0", 980, 168, 30),
    "andhra-pradesh": ("#134d91", "#4fa4dc", "#d5eef4", "#ffffff", 1180, 84, 26),
    "tamil-nadu": ("#056079", "#1fa3b1", "#c4efdc", "#fffbe0", 1060, 62, 24),
    "kerala": ("#0c4a45", "#4e9b63", "#ffe08e", "#fff4bd", 930, 150, 32),
    "karnataka": ("#4d1a40", "#d3502f", "#ffc65e", "#fff0a8", 1130, 158, 40),
    "maharashtra": ("#080c2b", "#35286b", "#c65a80", "#eef0ff", 1190, 78, 22),
}


def scene(sid):
    top, mid, low, glow, sx, sy, r = SKY[sid]
    g = lambda n: f"{sid}-{n}"
    R = random.Random(sid)
    defs = grad(g("s"), [(0, top), (.42, mid), (.72, low)])
    defs += f'<radialGradient id="{g("g")}"><stop stop-color="{glow}" stop-opacity=".85"/><stop offset=".3" stop-color="{glow}" stop-opacity=".28"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>'
    layer = lambda depth, body: f'<g class="layer" style="--d:{depth}">{body}</g>'
    P = lambda d, fill, x="": f'<path d="{d}" fill="{fill}"{x}/>'
    sun = f'<circle cx="{sx}" cy="{sy}" r="{r * 7}" fill="url(#{g("g")})"/><circle cx="{sx}" cy="{sy}" r="{r}" fill="{glow}"/>'
    body = f'<rect width="{W}" height="{H}" fill="url(#{g("s")})"/>' + layer(-14, sun)
    cloud = lambda y, o, c="#fff": "".join(f'<path d="M{(x := R.randint(800, 1500))} {y + (yy := R.randint(-22, 22))}h{(w := R.randint(130, 330))}q14 0 14-6t-14-6h{-w * .32:.0f}q-6-13-24-13t-26 13h{-w * .3:.0f}q-12 0-12 6t10 6Z" fill="{c}" opacity="{o}"/>' for _ in range(5))

    def water(y, a, b, shine):
        nonlocal defs
        defs += grad(g("w"), [(0, a), (1, b)])
        s = f'<rect y="{y}" width="{W}" height="{H - y}" fill="url(#{g("w")})"/>'
        for i in range(26):
            k = i / 26
            yy, ww = y + 5 + (H - y) * k, (18 + 90 * k) * R.uniform(.5, 1.2)
            s += f'<rect x="{sx - ww / 2 + R.uniform(-26, 26) * (1 + k):.0f}" y="{yy:.0f}" width="{ww:.0f}" height="{1.5 + 1.6 * k:.1f}" fill="{shine}" opacity="{.75 - .45 * k:.2f}"/>'
        return s

    def track(y, fill, span=0, depth=0):
        base = P(viaduct(y, span, depth), fill) if span else P(f"M-100 {y}H{W + 100}V{H}H-100Z", fill)
        poles = "".join(f"M{x} {y}v-62h3v62ZM{x} {y - 56}h-26v2h26Z" for x in range(20, W, 128))
        return P(poles + f"M-100 {y - 60}H{W + 100}v1.500H-100Z", "#10141d", ' opacity=".7"') + f'<g transform="translate(0 {y})">{train()}</g>' + base

    if sid == "odisha":
        body += layer(-9, P(ridge(238, 62, .006, 2), "#8d4a80")) + layer(-5, P(ridge(244, 30, .011, 5), "#64386f"))
        body += water(240, "#e88e7c", "#3b2756", "#ffe3b0")
        body += layer(-3, P(deul(640, 244, 74, 172) + deul(520, 244, 34, 82), "#39204f") + P(palm(790, 244, .62, 8) + palm(822, 244, .5, -6) + palm(436, 244, .56, -8), "#39204f"))
        body += layer(5, P(boat(1010, 292, .95) + boat(300, 280, .6), "#1d1233")) + track(338, "#150d26")
    elif sid == "andhra-pradesh":
        body += layer(-10, cloud(92, .75)) + layer(-8, P(ridge(250, 150, .0042, 1), "#7fa9c4")) + layer(-5, P(ridge(270, 118, .0068, 4), "#4d86a0"))
        body += layer(-3, P(ridge(300, 92, .009, 2.2), "#2e6a6b") + P(tower(1010, 308, 92, 176), "#f3e3bd") + P("M1010 152h20L1053 273V308h-43Z", "#b98a4a", ' opacity=".3"'))
        body += layer(2, P(ridge(330, 60, .013, 7), "#1d5145") + P(palm(610, 322, .9, 14) + palm(660, 326, .7, -9) + palm(1290, 322, .85, -12) + palm(250, 324, .8, 10), "#123a33")) + track(334, "#0d2b28")
    elif sid == "tamil-nadu":
        body += layer(-9, cloud(96, .8)) + water(214, "#2fb7b9", "#04505f", "#ffffff")
        body += layer(-5, P(f"M0 214q160-16 330-9t300 9Z M1250 214q180-14 420-4v4Z", "#2f7f77"))
        piers = "".join(f"M{x} 262h11v40h-11ZM{x - 7} 298h25v9h-25Z" for x in range(-40, W, 88))
        lift = "".join(f"M{x} 262V96h20V262ZM{x + 54} 262V96h20V262ZM{x - 5} 92h84v15h-84ZM{x + 16} 130h42v4h-42ZM{x + 16} 170h42v4h-42Z" for x in (764, 1000))
        body += P(piers, "#d7dde0") + P(piers.replace("h11v40", "h4v40"), "#8fa2aa") + layer(0, P(lift, "#e4eaec") + P(lift.replace("h20V262", "h6V262"), "#9fb2b9") + P("M833 122h172v11H833Z", "#e8571f") + P("M833 133l21 13 21-13 21 13 21-13 21 13 21-13 21 13 21-13", "none", ' stroke="#c4cdd0" stroke-width="3"'))
        body += track(256, "none") + P(f"M-100 256H{W + 100}v11H-100Z", "#40545c") + layer(6, P(boat(560, 326, .9, False) + boat(1290, 318, .75, False), "#03333e"))
    elif sid == "kerala":
        body += layer(-9, P(ridge(230, 92, .0055, 3), "#7fae68")) + layer(-5, P(ridge(238, 34, .02, 1), "#3f7f52"))
        trees = "".join(palm(x, 246, R.uniform(.62, 1.05), R.randint(-16, 16)) for x in range(40, W, 62) if not 860 < x < 1010)
        body += layer(-3, P(trees, "#17513f")) + water(244, "#d9c971", "#0b453d", "#fff4bd")
        hb = "M1010 296h330q-10 24-34 24H1046q-28 0-36-24ZM1040 296v-30h250v30ZM1030 268q18-44 74-46h118q52 2 76 46ZM1096 224q10-26 44-26h50q30 0 40 26Z"
        body += layer(4, P(hb, "#2b2115") + P("M1040 262q18-34 66-36h112q46 2 66 36Z", "#b98d4e") + "".join(f'<rect x="{x}" y="274" width="20" height="16" fill="#ffdf8a"/>' for x in range(1056, 1280, 34)) + P(boat(520, 300, .8), "#0a332d")) + track(340, "#062824")
    elif sid == "karnataka":
        body += layer(-9, P(ridge(262, 120, .0048, 6), "#a8432f")) + layer(-5, P(ridge(280, 88, .0085, 2), "#7c2b34"))
        rocks = ""
        for cx, n, big in ((300, 34, 50), (1360, 36, 54), (700, 16, 26)):
            for i in range(n):
                k = i / n
                x, rr = cx + R.uniform(-1, 1) * (big * 2.9 * (1 - k) + 8), big * (1 - .55 * k) * R.uniform(.55, 1)
                y = 326 - k * big * 2.7
                rocks += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rr:.0f}" ry="{rr * .72:.0f}" fill="{"#5b2033" if i % 3 else "#702a36"}"/><path d="M{x - rr * .8:.0f} {y - rr * .3:.0f}Q{x:.0f} {y - rr * .95:.0f} {x + rr * .8:.0f} {y - rr * .3:.0f}Q{x:.0f} {y - rr * .6:.0f} {x - rr * .8:.0f} {y - rr * .3:.0f}Z" fill="#ffb35c" opacity=".42"/>'
        body += layer(-2, rocks) + layer(1, P(tower(960, 320, 112, 214, 8), "#3a1330") + P(tower(1078, 322, 46, 86, 5), "#3a1330") + P("M850 322v-44h-108v44h7v-34h20v34h7v-34h20v34h7v-34h20v34h7v-34h13v34Z", "#3a1330"))
        body += P(palm(590, 336, .95, 12) + palm(1200, 338, .8, -8), "#240b22") + track(334, "#1b0819")
    else:
        stars = "".join(f'<circle cx="{R.randint(0, W)}" cy="{R.randint(4, 150)}" r="{R.choice((.8, 1, 1.5))}" fill="#fff" opacity="{R.uniform(.35, .95):.2f}"/>' for _ in range(90))
        body += layer(-14, stars)

        def skyline(y, lo, hi, fill, lit, dens, w0=26, w1=62):
            x, d, win = -60, "", ""
            while x < W + 60:
                w, h = R.randint(w0, w1), R.randint(lo, hi)
                d += f"M{x} {y}v{-h}h{w}v{h}Z"
                if R.random() < .3: d += f"M{x + w // 2} {y - h}v-{R.randint(10, 26)}h2v30Z"
                for yy in range(y - h + 7, y - 6, 9):
                    for xx in range(x + 5, x + w - 6, 8):
                        if R.random() < dens: win += f"M{xx} {yy}h3.500v4.500h-3.500Z"
                x += w + R.randint(-4, 7)
            return P(d, fill) + P(win, lit)
        body += layer(-8, skyline(236, 40, 122, "#3a2d6c", "#ffd98a", .13)) + layer(-4, skyline(240, 26, 96, "#1e1a49", "#ffe6a0", .3))
        body += water(238, "#5b3f7c", "#090d2c", "#ffd9c0")
        cables = "".join(f"M{c} 128L{c + k * s} 262" for c in (520, 880) for s in (-1, 1) for k in range(18, 170, 19))
        body += layer(0, P(cables, "none", ' stroke="#d9d3ff" stroke-width="1.300" opacity=".75"') + P("M512 300L518 120h5L531 300h-7l-4-90-4 90ZM872 300L878 120h5L891 300h-7l-4-90-4 90Z", "#e6e1ff") + P(f"M-100 260H{W + 100}v7H-100Z", "#0e1033") + "".join(f'<circle cx="{x}" cy="257" r="2" fill="#ffdf9a"/>' for x in range(0, W, 30)))
        body += track(334, "#05071c")
    return f'<svg class="scene" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>{defs}</defs>{body}</svg>'
