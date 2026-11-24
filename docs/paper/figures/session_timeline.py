#!/usr/bin/env python3
"""
Figure 1b of the paper: timeline of a session.

Draws the start of the session (tutorial, warm-up and resting baseline with
the aquarium video), the two block templates (non-interleaved and
interleaved) and the counterbalancing of the case sets by version (ADR 0003).
Standard library only:

    python3 docs/paper/figures/session_timeline.py

writes session_timeline.svg next to this script. session_timeline.pdf and
session_timeline.png are exports of that SVG made with Chromium. PowerPoint can
insert the SVG and convert it to editable shapes; Inkscape opens it as is.

Widths are schematic: a case, a NASA-TLX or a rest has the same width
everywhere, and the resting baseline is twice as wide as a 1-min rest.
"""
import os
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "session_timeline.svg")

FONT = "Arial, 'Liberation Sans', Helvetica, sans-serif"
W, H = 1000, 694

CASE_W, TLX_W, REST_W, BASELINE_W = 46, 20, 64, 128
BOX_H, ROW_STEP = 22, 30
LABEL_RIGHT = 150  # right edge of the row labels
START = 170        # x of the first message of a block

INK = "#000000"
REST_FILL = "#d9d9d9"
TLX_FILL = "#8c8c8c"
SUSPENDED = "#404040"

svg = []


def text_el(x, y, s, size=14, weight=None, anchor="start"):
    attrs = f'x="{x:g}" y="{y:g}" font-family="{FONT}" font-size="{size}"'
    if weight:
        attrs += f' font-weight="{weight}"'
    if anchor != "start":
        attrs += f' text-anchor="{anchor}"'
    return f"<text {attrs}>{escape(s)}</text>"


def heading(y, bold, rest):
    svg.append(
        f'<text x="34" y="{y}" font-family="{FONT}" font-size="14">'
        f'<tspan font-weight="bold">{escape(bold)}</tspan>'
        f"{escape(rest)}</text>"
    )


def rect_el(x, y, w, h, fill="#ffffff", stroke=INK, sw=1):
    stroke_attr = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}"{stroke_attr}/>'


def line_el(x1, y1, x2, y2, stroke=INK, sw=1.0, dash=None):
    dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<line x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}" '
        f'stroke="{stroke}" stroke-width="{sw}"{dash_attr}/>'
    )


def message_line(x, top, bottom, urgent):
    if urgent:
        return line_el(x, top, x, bottom, INK, 2.4, "7 4")
    return line_el(x, top, x, bottom, INK, 1.2, "1.5 3")


class Section:
    """Rows of dossiers against a common, schematic time axis."""

    def __init__(self, msg_y, row_labels):
        self.msg_y = msg_y  # baseline of the message labels
        self.y = [msg_y + 26 + i * ROW_STEP for i in range(len(row_labels))]  # row centres
        self.band_top = self.y[0] - BOX_H / 2 - 8
        self.band_bottom = self.y[-1] + BOX_H / 2 + 8
        # Drawn in this order: grey bands, suspended lines, boxes, messages and labels.
        self.bands, self.under, self.boxes, self.over = [], [], [], []
        for label, cy in zip(row_labels, self.y):
            self.over.append(text_el(LABEL_RIGHT, cy + 5, label, 14, anchor="end"))

    def rest(self, x, w=REST_W, label="Rest (1 min)"):
        self.bands.append(rect_el(x, self.band_top, w, self.band_bottom - self.band_top, REST_FILL, None))
        self.over.append(text_el(x + w / 2, self.band_bottom + 14, label, 12, anchor="middle"))
        return x + w

    def message(self, x, label, urgent=False):
        self.over.append(message_line(x, self.msg_y + 5, self.band_bottom, urgent))
        self.over.append(text_el(x, self.msg_y, label, 13, "bold" if urgent else None, "middle"))

    def box(self, row, x, w, label, tlx=False, label_x=None):
        cy = self.y[row]
        self.boxes.append(rect_el(x, cy - BOX_H / 2, w, BOX_H, TLX_FILL if tlx else "#ffffff"))
        tx = x + w / 2 if label_x is None else label_x
        self.boxes.append(text_el(tx, cy + 4.5, label, 13, anchor="middle"))
        return x + w

    def dossier(self, row, x, cases=("c1", "c2", "c3")):
        """Cases one after another, then the NASA-TLX. Returns the end x."""
        for c in cases:
            x = self.box(row, x, CASE_W, c)
        return self.box(row, x, TLX_W, "T", tlx=True)

    def suspended(self, row, x1, x2):
        cy = self.y[row]
        self.under.append(line_el(x1, cy, x2, cy, SUSPENDED, 1.2, "5 4"))

    def flush(self):
        for layer in (self.bands, self.under, self.boxes, self.over):
            svg.extend(layer)


# --- Start of session: tutorial, warm-up, resting baseline -------------------
heading(24, "Start of session",
        ": tutorial, warm-up with two practice dossiers in fixed order (excluded from analysis) "
        "and resting baseline")
s = Section(50, ["Warm-up 1 (1 rule)", "Warm-up 2 (8 rules)"])
tut_x = 162
tut_top, tut_bottom = s.y[0] - BOX_H / 2, s.y[-1] + BOX_H / 2
s.boxes.append(rect_el(tut_x, tut_top, 64, tut_bottom - tut_top))
s.boxes.append(text_el(tut_x + 32, (tut_top + tut_bottom) / 2 + 4.5, "Tutorial", 13, anchor="middle"))
x = tut_x + 64 + 8
s.message(x, "M1")
x = s.dossier(0, x + 2)
x = s.rest(x)
s.message(x, "M2")
x = s.dossier(1, x + 2)
# Right after the NASA-TLX of the second practice dossier.
x = s.rest(x, BASELINE_W, "Resting baseline (2 min)")
# Then the experimental blocks.
yc = (s.y[0] + s.y[-1]) / 2
ax0, ax1 = x + 14, x + 44
s.over.append(line_el(ax0, yc, ax1 - 7, yc, INK, 1.4))
s.over.append(f'<polygon points="{ax1},{yc} {ax1 - 9},{yc - 4.5} {ax1 - 9},{yc + 4.5}" fill="{INK}"/>')
s.over.append(text_el(ax1 + 8, yc - 12, "4 experimental blocks", 13, "bold"))
s.over.append(text_el(ax1 + 8, yc + 4, "(E-NI, E-I, D-NI, D-I),", 13))
s.over.append(text_el(ax1 + 8, yc + 20, "random order per participant", 13))
s.flush()

# --- Non-interleaved blocks ----------------------------------------------------
heading(180, "Non-interleaved blocks (E-NI, D-NI)",
        ": one dossier per call (IntPhD, Prof, SpinOff), in random order per participant")
s = Section(206, ["Dossier 1", "Dossier 2", "Dossier 3"])
x = START
for row, label in enumerate(["M1", "M2", "M3"]):
    s.message(x, label)
    x = s.dossier(row, x + 2)
    if row < 2:
        x = s.rest(x)
s.flush()

# --- Interleaved blocks ----------------------------------------------------------
heading(362, "Interleaved blocks (E-I, D-I)",
        ": fixed nested order IntPhD → Prof → SpinOff; urgent messages right after "
        "the first rule mark of case 2")
s = Section(388, ["IntPhD", "Prof", "SpinOff"])
PART, RESUMED, URGENT_AT = 36, 26, 24  # c2 before the switch, c2 after resuming, urgent message inside c2
x = START
s.message(x, "M1")
x = s.box(0, x + 2, CASE_W, "c1")
s.message(x + URGENT_AT, "M2!", urgent=True)
x = s.box(0, x, PART, "c2", label_x=x + URGENT_AT / 2)
intphd_left = x
x = s.box(1, x + 4, CASE_W, "c1")
s.message(x + URGENT_AT, "M3!", urgent=True)
x = s.box(1, x, PART, "c2", label_x=x + URGENT_AT / 2)
prof_left = x
x = s.dossier(2, x + 4)
x = s.rest(x)
s.message(x, "M4")
s.suspended(1, prof_left, x + 2)
x = s.box(1, x + 2, RESUMED, "c2")
x = s.dossier(1, x, cases=("c3",))
x = s.rest(x)
s.message(x, "M5")
s.suspended(0, intphd_left, x + 2)
x = s.box(0, x + 2, RESUMED, "c2")
s.dossier(0, x, cases=("c3",))
s.flush()


# --- Counterbalancing by version (ADR 0003) --------------------------------------
def case_set(interruption, version):
    """Version A meets set 1 without interruptions and set 2 with them; version B, the reverse."""
    return 1 if (interruption == "NI") == (version == "A") else 2


def rules_of(difficulty, set_number):
    """Easy: set 1 uses the triad R1-R3 and set 2 the triad R4-R6. Difficult: both triads."""
    if difficulty == "D":
        return "R1–R6"
    return "R1–R3" if set_number == 1 else "R4–R6"


heading(544, "Counterbalancing",
        ": two case sets per call and difficulty; the participant's version (A or B) decides "
        "the set of each block")
BLOCKS = ["E_NI", "E_I", "D_NI", "D_I"]
COL_X = [262, 442, 622, 802]
TABLE_L, TABLE_R, top = 34, 892, 556
svg.append(line_el(TABLE_L, top, TABLE_R, top, INK, 1.2))
for cx, block in zip(COL_X, BLOCKS):
    svg.append(text_el(cx, top + 18, block.replace("_", "-"), 13, "bold", "middle"))
svg.append(line_el(TABLE_L, top + 26, TABLE_R, top + 26, INK, 0.6))
for i, version in enumerate(["A", "B"]):
    y = top + 45 + i * 21
    svg.append(text_el(TABLE_L + 6, y, f"Version {version}", 13, "bold"))
    for cx, block in zip(COL_X, BLOCKS):
        difficulty, interruption = block.split("_")
        n = case_set(interruption, version)
        svg.append(text_el(cx, y, f"set {n} ({rules_of(difficulty, n)})", 13, anchor="middle"))
svg.append(line_el(TABLE_L, top + 75, TABLE_R, top + 75, INK, 1.2))

# --- Legend --------------------------------------------------------------------------
ly = 668
svg.append(rect_el(34, ly - 9, 24, 18))
svg.append(text_el(46, ly + 4.5, "c", 13, anchor="middle"))
svg.append(text_el(64, ly + 5, "case", 13))
svg.append(rect_el(112, ly - 9, 20, 18, TLX_FILL))
svg.append(text_el(122, ly + 4.5, "T", 13, anchor="middle"))
svg.append(text_el(138, ly + 5, "NASA-TLX", 13))
svg.append(line_el(226, ly, 266, ly, SUSPENDED, 1.2, "5 4"))
svg.append(text_el(274, ly + 5, "suspended case", 13))
svg.append(message_line(396, ly - 11, ly + 11, urgent=False))
svg.append(text_el(404, ly + 5, "message", 13))
svg.append(message_line(480, ly - 11, ly + 11, urgent=True))
svg.append(text_el(490, ly + 5, "urgent message (!)", 13))
svg.append(rect_el(626, ly - 9, 40, 18, REST_FILL, None))
svg.append(text_el(674, ly + 5, "aquarium video rest (physiological baseline)", 13))

with open(OUT, "w", encoding="utf-8") as f:
    f.write(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'viewBox="0 0 {W} {H}" font-family="{FONT}">\n'
    )
    f.write("<title>Session timeline</title>\n")
    f.write(f'<rect width="{W}" height="{H}" fill="#ffffff"/>\n')
    f.write(text_el(10, 25, "b", 18, "bold") + "\n")
    f.write("\n".join(svg))
    f.write("\n</svg>\n")
print(f"Wrote {OUT}")
