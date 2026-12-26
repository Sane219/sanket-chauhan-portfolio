"""Flattens the letters of the name from the site's title font into art/pc/letters.json, in ems.

    uv run --with fonttools --with brotli --with skia-pathops art/pc/letters.py
"""
import json
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).parent
font = instantiateVariableFont(TTFont(HERE.parents[1] / "public/fonts/sofia-sans-extra-condensed-latin.woff2"), {"wght": 900}, overlap=2)
em = font["head"].unitsPerEm
glyphs, names = font.getGlyphSet(), font.getBestCmap()


class Flat(BasePen):
    """Curves become short straight runs."""

    def __init__(self):
        super().__init__(glyphs)
        self.loops = []

    def _moveTo(self, p):
        self.loops.append([p])

    def _lineTo(self, p):
        self.loops[-1].append(p)

    def _curveToOne(self, b, c, d):
        a = self._getCurrentPoint()
        for t in (k / 10 for k in range(1, 11)):
            u = 1 - t
            self.loops[-1].append(tuple(u**3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t**3 * d[i] for i in (0, 1)))

    def _qCurveToOne(self, b, c):
        a = self._getCurrentPoint()
        for t in (k / 7 for k in range(1, 8)):
            u = 1 - t
            self.loops[-1].append(tuple(u * u * a[i] + 2 * u * t * b[i] + t * t * c[i] for i in (0, 1)))


def thin(loop, slack=0.0012 * em):
    """Drops points that hardly bend the outline, so the bevel has clean edges to work on."""
    def run(pts):
        (ax, ay), (bx, by) = pts[0], pts[-1]
        long = max(((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5, 1e-6)
        off = [abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long for x, y in pts]
        k = max(range(len(pts)), key=off.__getitem__)
        return [pts[0], pts[-1]] if off[k] < slack else run(pts[: k + 1])[:-1] + run(pts[k:])

    far = max(range(len(loop)), key=lambda i: (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2)
    return run(loop[: far + 1])[:-1] + run(loop[far:] + loop[:1])[:-1]


def loops(letter):
    pen = Flat()
    glyphs[names[ord(letter)]].draw(pen)
    out = []
    for loop in pen.loops:
        clean = [p for i, p in enumerate(loop) if abs(p[0] - loop[i - 1][0]) + abs(p[1] - loop[i - 1][1]) > 1]
        out.append([[round(x / em, 4), round(y / em, 4)] for x, y in thin(clean)])
    return sorted(out, key=lambda l: -(max(p[0] for p in l) - min(p[0] for p in l)))


data = {c: loops(c) for c in sorted(set("SANKETCHAUHAN"))}
(HERE / "letters.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
hhea, os2 = font["hhea"], font["OS/2"]
print({c: [len(l) for l in v] for c, v in data.items()})
print("ascent", hhea.ascent / em, "descent", hhea.descent / em, "gap", hhea.lineGap, "typo", os2.sTypoAscender / em, os2.sTypoDescender / em, "cap", os2.sCapHeight / em)
