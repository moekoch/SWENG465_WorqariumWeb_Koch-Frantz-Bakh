"""The Map, Your Tank and the Games room for the web app (src/assets/environment/*.png).

Same flat-vector style, palette and size (2000 x 900) as the Kelp Library (library.py), so every
room is the same shape on screen. In the three indoor rooms the floor starts at y = 580.

  tankBackground   a quiet room to decorate: porthole, shell chair and lamp on the left, doorway on
                   the right, and an open sandy floor for decor
  gamesBackground  three stations, left to right: Go Fish cabinet, Blackjack table, Spades table
                   (their buttons sit under them on the open floor, see Games.jsx)
  mapBackground    the Commons from outside: Library dome, Your Tank bowl, Games shell
                   (the clickable areas are in Map.jsx)

Run:  python art-src/rooms.py            -> all three
      python art-src/rooms.py tank       -> just one (tank, games or map)
"""
import math
import os
import random
import sys

import library as lib
from library import blade, chair, fish, floor_plant, open_book, shadow

W, H, FLOOR_Y = lib.W, lib.H, lib.FLOOR_Y
HERE = os.path.dirname(os.path.abspath(__file__))

DEFS = lib.DEFS + '''
<linearGradient id="sandFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f1e2"/><stop offset=".5" stop-color="#eff2dc"/><stop offset="1" stop-color="#f7efd4"/></linearGradient>
<linearGradient id="teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe3d8"/><stop offset="1" stop-color="#55b3ae"/></linearGradient>
<linearGradient id="tealSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb7b2"/><stop offset="1" stop-color="#3a8f93"/></linearGradient>
<linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8f97"/><stop offset="1" stop-color="#255f6c"/></linearGradient>
<linearGradient id="felt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcc8"/><stop offset="1" stop-color="#5fbfae"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4efe6"/><stop offset=".3" stop-color="#8fe0d8"/><stop offset=".7" stop-color="#55b9bd"/><stop offset="1" stop-color="#2f8f9c"/></linearGradient>
<linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeeda"/><stop offset="1" stop-color="#f6ecd0"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#d8fbf5" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity=".4"/></linearGradient>
<linearGradient id="shellA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8ebe1"/><stop offset="1" stop-color="#4fb0ad"/></linearGradient>
<clipPath id="floorClip"><rect x="0" y="580" width="2000" height="320"/></clipPath>
<radialGradient id="sun" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
'''


def svg(body, extra_defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'<defs>{DEFS}{extra_defs}</defs>{body}</svg>')


def kelp(x, base, h, lean, w=20, color='#2f8f8f', o=.5):
    return (f'<path d="M{x},{base} C{x - h * .14},{base - h * .3} {x + h * .16},{base - h * .6} {x + lean},{base - h}" '
            f'fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" opacity="{o}"/>')


def frond(x, base, h, lean, w=30, fill='#4fae64'):
    """A tapered, gently waving leaf growing from (x, base)."""
    tx, ty, sway = x + lean, base - h, h * .1
    return (f'<path d="M{x - w / 2},{base} C{x - w / 2 - sway},{base - h * .35} {x + lean * .5 + sway - w * .3},{base - h * .7} {tx},{ty} '
            f'C{x + lean * .5 + sway + w * .45},{base - h * .66} {x + w / 2 - sway},{base - h * .32} {x + w / 2},{base} Z" fill="{fill}"/>'
            f'<path d="M{x},{base - h * .06} C{x - sway},{base - h * .35} {x + lean * .5 + sway},{base - h * .68} {tx},{ty}" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".3"/>')


def bubbles(spots, o=.6):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffffff" fill-opacity=".12" stroke="#ffffff" stroke-width="3" opacity="{o}"/>'
                   for x, y, r in spots)


def shafts(spots, top=0, bottom=FLOOR_Y, slant=150):
    return ''.join(f'<polygon points="{a},{top} {a + w},{top} {a + w - slant},{bottom} {a - slant},{bottom}" fill="#ffffff" opacity="{o}"/>'
                   for a, w, o in spots)


def pendant(x, y, r=30):
    """A hanging pearl lamp."""
    return (f'<line x1="{x}" y1="0" x2="{x}" y2="{y - r + 2}" stroke="#6fb1ab" stroke-width="3"/>'
            f'<circle cx="{x}" cy="{y}" r="{r * 2.3}" fill="url(#halo)"/>'
            f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#globe)" stroke="#f1e2ad" stroke-width="2"/>')


def porthole(name, cx, cy, rx, ry, corner=None, frame=22):
    """A window onto the water: rounded when corner is given, otherwise an ellipse."""
    corner = min(rx, ry) if corner is None else corner
    box = lambda grow: (f'x="{cx - rx - grow}" y="{cy - ry - grow}" width="{(rx + grow) * 2}" height="{(ry + grow) * 2}" '
                        f'rx="{corner + grow}"')
    inside = (f'<path d="M{cx - rx},{cy + ry * .45} C{cx - rx * .5},{cy + ry * .2} {cx - rx * .1},{cy + ry * .55} {cx + rx * .3},{cy + ry * .4} '
              f'C{cx + rx * .6},{cy + ry * .28} {cx + rx * .8},{cy + ry * .5} {cx + rx},{cy + ry * .36} L{cx + rx},{cy + ry} L{cx - rx},{cy + ry} Z" fill="#2f8f95" opacity=".45"/>'
              + kelp(cx - rx * .72, cy + ry, ry * 1.1, -10, rx * .07) + kelp(cx - rx * .58, cy + ry, ry * .8, 12, rx * .055)
              + kelp(cx + rx * .62, cy + ry, ry * 1.0, 10, rx * .07) + kelp(cx + rx * .76, cy + ry, ry * .7, -8, rx * .055)
              + fish(cx - rx * .2, cy - ry * .2, rx / 150) + fish(cx + rx * .35, cy + ry * .12, rx / 220, True)
              + f'<polygon points="{cx - rx * .1},{cy - ry} {cx + rx * .25},{cy - ry} {cx - rx * .15},{cy + ry} {cx - rx * .5},{cy + ry}" fill="#ffffff" opacity=".16"/>')
    return (f'<rect {box(frame + 8)} fill="#12403f" opacity=".1" transform="translate(6,10)"/>'
            f'<rect {box(frame)} fill="#f8f6e2"/><rect {box(frame * .45)} fill="#e7e2bd"/>'
            f'<clipPath id="{name}"><rect {box(0)}/></clipPath><rect {box(0)} fill="url(#water)"/>'
            f'<g clip-path="url(#{name})">{inside}</g>'
            f'<path d="M{cx - rx + corner * .35},{cy - ry + corner * .5} A{corner * .8},{corner * .8} 0 0 1 {cx - rx + corner},{cy - ry + 16}" '
            f'fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".7"/>')


def card(x, y, suit='spade', rot=0, s=1):
    mark = ('<path d="M0,-9 C9,0 9,7 3,7 C2,7 1,6.5 0.8,6 L2.5,11 L-2.5,11 L-0.8,6 C-1,6.5 -2,7 -3,7 C-9,7 -9,0 0,-9 Z" fill="#2f6b68"/>'
            if suit == 'spade' else '<path d="M0,-10 L7,0 L0,10 L-7,0 Z" fill="#f08f8a"/>' if suit == 'diamond'
            else '<rect x="-8" y="-11" width="16" height="22" rx="2" fill="#b9a6ec"/>')
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({s})"><rect x="-15" y="-21" width="30" height="42" rx="5" fill="#fffdf4" stroke="#d9d2b0" stroke-width="1.5"/>{mark}</g>')


# ---------------------------------------------------------------------------------------- Your Tank
def shell_chair(x, y):
    """Scallop-shell armchair standing on y."""
    ribs = ''
    for angle in sorted(range(-66, 67, 22), key=lambda a: -abs(a)):
        rad = math.radians(angle)
        cx, cy = x + math.sin(rad) * 96, y - 150 - math.cos(rad) * 96
        ribs += (f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="46" ry="104" transform="rotate({angle} {cx:.1f} {cy:.1f})" '
                 f'fill="url(#lav)" stroke="#f4eeff" stroke-width="5"/>')
    return (shadow(x, y + 6, 150, 20)
            + f'<path d="M{x - 70},{y - 30} L{x - 86},{y + 2}" stroke="#7fb5ae" stroke-width="12" stroke-linecap="round"/>'
            + f'<path d="M{x + 70},{y - 30} L{x + 86},{y + 2}" stroke="#7fb5ae" stroke-width="12" stroke-linecap="round"/>'
            + ribs
            + f'<path d="M{x - 150},{y - 150} C{x - 150},{y - 40} {x - 90},{y - 18} {x},{y - 18} C{x + 90},{y - 18} {x + 150},{y - 40} {x + 150},{y - 150} '
              f'C{x + 128},{y - 78} {x + 70},{y - 60} {x},{y - 60} C{x - 70},{y - 60} {x - 128},{y - 78} {x - 150},{y - 150} Z" fill="#fbf6df" stroke="#eadfb4" stroke-width="3"/>'
            + f'<ellipse cx="{x}" cy="{y - 84}" rx="98" ry="30" fill="#e2d7fb"/>'
            + f'<ellipse cx="{x - 30}" cy="{y - 150}" rx="46" ry="30" transform="rotate(-24 {x - 30} {y - 150})" fill="#d3c4f5"/>')


def standing_lamp(x, y, top):
    return (shadow(x, y + 4, 60, 9)
            + f'<circle cx="{x}" cy="{top + 40}" r="170" fill="url(#halo)"/>'
            + f'<rect x="{x - 4}" y="{top + 50}" width="8" height="{y - top - 54}" fill="#e6dfb6"/>'
            + f'<ellipse cx="{x}" cy="{y}" rx="42" ry="10" fill="#efe9c6"/>'
            + f'<path d="M{x - 34},{top} L{x + 34},{top} L{x + 56},{top + 78} Q{x},{top + 92} {x - 56},{top + 78} Z" fill="url(#cream)" stroke="#e9d28c" stroke-width="2"/>')


def side_table(x, y, with_book=True):
    return (shadow(x, y + 4, 64, 9) + f'<rect x="{x - 6}" y="{y - 70}" width="12" height="70" fill="#9fd0c7"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="36" ry="9" fill="#b7ded5"/>'
            f'<ellipse cx="{x}" cy="{y - 66}" rx="74" ry="20" fill="#b7ded5"/><ellipse cx="{x}" cy="{y - 74}" rx="74" ry="20" fill="#f6fbf2"/>'
            + (f'<g transform="rotate(-8 {x} {y - 80})"><rect x="{x - 34}" y="{y - 92}" width="68" height="16" rx="4" fill="#b9a6ec"/>'
               f'<rect x="{x - 30}" y="{y - 90}" width="60" height="4" rx="2" fill="#fff" opacity=".7"/></g>' if with_book else ''))


def doorway(x, top, w=190):
    y = FLOOR_Y + 6
    return (f'<path d="M{x - 26},{y} L{x - 26},{top + w / 2} A{w / 2 + 26},{w / 2 + 26} 0 0 1 {x + w + 26},{top + w / 2} L{x + w + 26},{y} Z" fill="#12403f" opacity=".1" transform="translate(10,6)"/>'
            f'<path d="M{x - 26},{y} L{x - 26},{top + w / 2} A{w / 2 + 26},{w / 2 + 26} 0 0 1 {x + w + 26},{top + w / 2} L{x + w + 26},{y} Z" fill="#effcf8"/>'
            f'<path d="M{x},{y} L{x},{top + w / 2} A{w / 2},{w / 2} 0 0 1 {x + w},{top + w / 2} L{x + w},{y} Z" fill="url(#water)"/>'
            f'<path d="M{x},{y} L{x + w * .4},{y - 54} L{x + w},{y - 40} L{x + w},{y} Z" fill="#dff3e6" opacity=".9"/>'
            f'<path d="M{x},{y} L{x},{top + w / 2} A{w / 2},{w / 2} 0 0 1 {x + w * .5},{top}" fill="none" stroke="#12403f" stroke-opacity=".12" stroke-width="14"/>')


def tank_plant(x, y, flip=1):
    leaves = (frond(x - 22 * flip, y - 60, 270, -80 * flip, 52, '#2f9a82') + frond(x + 24 * flip, y - 60, 250, 84 * flip, 46, '#a9dc7a')
              + frond(x, y - 60, 350, 16 * flip, 50, '#7cc46a') + frond(x - 4 * flip, y - 60, 200, -30 * flip, 40, '#4fae64'))
    return (shadow(x, y + 6, 96, 14) + leaves
            + f'<path d="M{x - 62},{y - 70} L{x + 62},{y - 70} L{x + 48},{y} Q{x},{y + 12} {x - 48},{y} Z" fill="url(#mint)"/>'
            + f'<ellipse cx="{x}" cy="{y - 70}" rx="66" ry="14" fill="#f4fcf9"/><ellipse cx="{x}" cy="{y - 68}" rx="50" ry="9" fill="#7fb5ae" opacity=".5"/>')


def tank_rug(cx, cy):
    return (f'<ellipse cx="{cx}" cy="{cy + 8}" rx="356" ry="88" fill="#12403f" opacity=".08"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="350" ry="84" fill="#b9d5b6"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="350" ry="84" fill="none" stroke="#e7f2dd" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="300" ry="68" fill="#c9dfc2"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="236" ry="50" fill="none" stroke="#a9c8a8" stroke-width="5"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="170" ry="34" fill="#d7e8cf"/>')


def tank():
    wall = (f'<rect width="{W}" height="{H}" fill="url(#teal)"/><rect width="{W}" height="{H}" fill="url(#wall)" opacity=".55"/>'
            # the curved glass wall: tall panes
            + ''.join(f'<path d="M{x},0 Q{x + bend},{FLOOR_Y / 2} {x},{FLOOR_Y}" fill="none" stroke="#ffffff" stroke-width="5" opacity=".45"/>'
                      for x, bend in [(250, -34), (1750, 34)])
            + f'<path d="M0,0 L250,0 Q216,{FLOOR_Y / 2} 250,{FLOOR_Y} L0,{FLOOR_Y} Z" fill="#ffffff" opacity=".16"/>'
            + f'<path d="M{W},0 L1750,0 Q1784,{FLOOR_Y / 2} 1750,{FLOOR_Y} L{W},{FLOOR_Y} Z" fill="#ffffff" opacity=".16"/>'
            + shafts([(520, 150, .16), (1010, 90, .12), (1440, 200, .14)], slant=210)
            + bubbles([(300, 250, 12), (322, 206, 6), (1400, 230, 11), (1424, 190, 6), (1840, 330, 9), (160, 420, 8)]))
    floor = (f'<path d="M0,{FLOOR_Y + 16} Q{W / 2},{FLOOR_Y - 76} {W},{FLOOR_Y + 16} L{W},{H} L0,{H} Z" fill="url(#sandFloor)"/>'
             f'<path d="M0,{FLOOR_Y + 16} Q{W / 2},{FLOOR_Y - 76} {W},{FLOOR_Y + 16}" fill="none" stroke="#f4fcf9" stroke-width="12"/>'
             f'<path d="M0,{FLOOR_Y + 30} Q{W / 2},{FLOOR_Y - 62} {W},{FLOOR_Y + 30}" fill="none" stroke="#12403f" stroke-opacity=".07" stroke-width="8"/>'
             + ''.join(f'<path d="M{x},{y} q{w / 4},-10 {w / 2},0 t{w / 2},0" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7"/>'
                       for x, y, w in [(120, 840, 130), (700, 870, 160), (1380, 700, 120), (1640, 850, 150), (880, 640, 110)]))
    shelf = ('<ellipse cx="456" cy="368" rx="74" ry="14" fill="#12403f" opacity=".1"/><rect x="386" y="346" width="140" height="16" rx="8" fill="#f8f6e2"/>'
             + ''.join(f'<ellipse cx="{456 + dx}" cy="326" rx="17" ry="30" transform="rotate({a} {456 + dx} 346)" fill="url(#lav)" stroke="#f4eeff" stroke-width="3"/>'
                       for dx, a in [(-30, -40), (-14, -18), (0, 0), (14, 18), (30, 40)])
             + '<rect x="420" y="336" width="72" height="12" rx="6" fill="#d3c4f5"/>')
    body = (wall + porthole('port', 1000, 262, 300, 150, 150) + doorway(1500, 240) + shelf
            + floor + tank_rug(1040, 770)
            + tank_plant(150, 716) + tank_plant(1860, 716, -1)
            + standing_lamp(620, 660, 236) + shell_chair(400, 742) + side_table(640, 764))
    return svg(body)


# ------------------------------------------------------------------------------------------- Games
def scaled(art, x, y, s):
    """Shrink or grow a piece around the spot where it stands."""
    return f'<g transform="translate({x},{y}) scale({s}) translate({-x},{-y})">{art}</g>'


def arcade(x, y):
    """Go Fish cabinet standing on y."""
    w, h = 250, 400
    x0, top = x - w / 2, y - h
    fish_icon = lambda cx, cy, s: (f'<g transform="translate({cx},{cy}) scale({s})" fill="#effcf8"><path d="M-22,0 C-10,-13 14,-13 26,0 C14,13 -10,13 -22,0 Z"/>'
                                   f'<path d="M-20,0 L-36,-12 L-36,12 Z"/><circle cx="14" cy="-3" r="3" fill="#2f6b68"/></g>')
    return (shadow(x + 20, y + 6, 190, 20)
            + f'<path d="M{x0 + w},{top + 26} L{x0 + w + 46},{top + 52} L{x0 + w + 46},{y - 16} L{x0 + w},{y} Z" fill="url(#tealSide)"/>'
            + f'<path d="M{x0},{y} L{x0},{top + 30} Q{x0},{top} {x0 + 30},{top} L{x0 + w - 30},{top} Q{x0 + w},{top} {x0 + w},{top + 30} L{x0 + w},{y} Z" fill="url(#teal)"/>'
            + f'<rect x="{x0 + 26}" y="{top + 20}" width="{w - 52}" height="44" rx="22" fill="#6fc7bf"/>' + fish_icon(x + 4, top + 42, .9)
            + f'<path d="M{x0 + 22},{top + 82} L{x0 + w - 22},{top + 82} L{x0 + w - 30},{top + 178} L{x0 + 30},{top + 178} Z" fill="#f4fcf9"/>'
            + f'<path d="M{x0 + 34},{top + 92} L{x0 + w - 34},{top + 92} L{x0 + w - 40},{top + 168} L{x0 + 40},{top + 168} Z" fill="url(#deep)"/>'
            + card(x - 40, top + 131, 'diamond', -8, 1.25) + card(x, top + 128, 'spade', 0, 1.35) + card(x + 40, top + 131, 'diamond', 8, 1.25)
            + f'<path d="M{x0 + 6},{top + 196} L{x0 + w - 6},{top + 196} L{x0 + w + 14},{top + 236} L{x0 - 14},{top + 236} Z" fill="#b9ece4"/>'
            + f'<rect x="{x0 - 14}" y="{top + 236}" width="{w + 28}" height="12" rx="4" fill="#6fc7bf"/>'
            + f'<rect x="{x - 76}" y="{top + 196}" width="6" height="18" fill="#7a67c9"/><circle cx="{x - 73}" cy="{top + 192}" r="12" fill="#b9a6ec"/>'
            + f'<ellipse cx="{x + 30}" cy="{top + 214}" rx="15" ry="7" fill="#fff0c9"/><ellipse cx="{x + 72}" cy="{top + 214}" rx="15" ry="7" fill="#d3c4f5"/>'
            + f'<rect x="{x0 + 30}" y="{top + 268}" width="{w - 60}" height="{h - 296}" rx="14" fill="#6fc7bf" opacity=".7"/>' + fish_icon(x + 6, top + 322, 1.5)
            + f'<rect x="{x0 + 44}" y="{y - 22}" width="{w - 88}" height="6" rx="3" fill="#effcf8" opacity=".8"/>')


def blackjack_table(x, y):
    """Half-moon Blackjack table standing on y, with the dealer's chair behind it."""
    top = y - 210
    return (f'<g transform="translate({x},{top + 40}) scale(1.15) translate({-x},{-(top + 40)})">' + chair(x, top + 40, 'url(#lav)', 96) + '</g>'
            + shadow(x, y + 6, 300, 22)
            + f'<path d="M{x - 150},{top + 110} L{x - 162},{y}" stroke="#2f6b72" stroke-width="26" stroke-linecap="round"/>'
            + f'<path d="M{x + 150},{top + 110} L{x + 162},{y}" stroke="#2f6b72" stroke-width="26" stroke-linecap="round"/>'
            + f'<path d="M{x - 290},{top + 26} C{x - 290},{top + 150} {x - 120},{top + 196} {x},{top + 196} C{x + 120},{top + 196} {x + 290},{top + 150} {x + 290},{top + 26} Z" fill="#a492e0"/>'
            + f'<path d="M{x - 290},{top} C{x - 290},{top + 124} {x - 120},{top + 168} {x},{top + 168} C{x + 120},{top + 168} {x + 290},{top + 124} {x + 290},{top} C{x + 180},{top - 26} {x - 180},{top - 26} {x - 290},{top} Z" fill="url(#lav)"/>'
            + f'<path d="M{x - 250},{top + 6} C{x - 246},{top + 100} {x - 110},{top + 136} {x},{top + 136} C{x + 110},{top + 136} {x + 246},{top + 100} {x + 250},{top + 6} C{x + 160},{top - 10} {x - 160},{top - 10} {x - 250},{top + 6} Z" fill="url(#felt)" stroke="#effcf8" stroke-width="4"/>'
            + f'<path d="M{x - 190},{top + 40} C{x - 150},{top + 96} {x + 150},{top + 96} {x + 190},{top + 40}" fill="none" stroke="#effcf8" stroke-width="3" opacity=".7"/>'
            + card(x - 22, top + 30, 'spade', -6, 1.3) + card(x + 22, top + 32, 'diamond', 8, 1.3)
            + card(x - 160, top + 66, 'back', -20, 1.05) + card(x + 160, top + 66, 'back', 20, 1.05) + card(x, top + 100, 'back', 0, 1.05))


def spades_table(x, y):
    """Round Spades table standing on y, with chairs around it."""
    top = y - 190
    stool = lambda sx, sy, s: (f'<g transform="translate({sx},{sy}) scale({s}) translate({-sx},{-sy})">' + chair(sx, sy, '#bfeee6', 84) + '</g>')
    return (stool(x - 286, y - 60, 1.0) + stool(x + 286, y - 60, 1.0) + stool(x, y - 150, .95)
            + shadow(x, y + 6, 290, 22)
            + ''.join(f'<path d="M{x + dx},{top + 60} L{x + dx * 1.12},{y}" stroke="#4f9ea0" stroke-width="20" stroke-linecap="round"/>' for dx in (-170, 170, -60, 60))
            + f'<ellipse cx="{x}" cy="{top + 30}" rx="260" ry="84" fill="#4f9ea0"/>'
            + f'<ellipse cx="{x}" cy="{top}" rx="260" ry="84" fill="url(#teal)"/>'
            + f'<ellipse cx="{x}" cy="{top - 2}" rx="222" ry="66" fill="url(#deep)" stroke="#effcf8" stroke-width="4"/>'
            + f'<ellipse cx="{x}" cy="{top - 2}" rx="176" ry="48" fill="none" stroke="#effcf8" stroke-width="2" opacity=".5"/>'
            + card(x - 26, top - 6, 'spade', -10, 1.2) + card(x + 22, top - 2, 'spade', 12, 1.2)
            + card(x - 150, top, 'back', -24, 1) + card(x + 150, top, 'back', 24, 1) + card(x, top - 44, 'back', 0, .9) + card(x, top + 40, 'spade', 0, 1.1))


def games():
    wall = (f'<rect width="{W}" height="{H}" fill="url(#wall)"/><rect width="{W}" height="{FLOOR_Y}" fill="url(#teal)" opacity=".5"/>'
            # two broad ribs across the ceiling, and a pillar at each side
            + f'<path d="M150,{FLOOR_Y} Q150,60 1000,40 Q1850,60 1850,{FLOOR_Y}" fill="none" stroke="#effcf8" stroke-width="20" opacity=".6"/>'
            + f'<path d="M330,{FLOOR_Y} Q360,170 1000,150 Q1640,170 1670,{FLOOR_Y}" fill="none" stroke="#7fcabf" stroke-width="14" opacity=".35"/>'
            + f'<rect x="0" y="0" width="70" height="{FLOOR_Y}" fill="#effcf8" opacity=".55"/><rect x="{W - 70}" y="0" width="70" height="{FLOOR_Y}" fill="#effcf8" opacity=".55"/>'
            + shafts([(620, 120, .12), (1500, 160, .1)], slant=180))
    lamps = pendant(210, 190) + pendant(1000, 150) + pendant(1790, 190)
    plants = floor_plant(96, 670) + floor_plant(1904, 670)
    body = (wall + porthole('gp1', 736, 262, 100, 100, frame=24) + porthole('gp2', 1264, 262, 100, 100, frame=24) + lamps
            + lib.floor() + plants
            # the stations stand just inside the floor, so their buttons fit underneath
            + scaled(arcade(420, 656), 420, 656, .92)
            + scaled(blackjack_table(1000, 656), 1000, 656, .84) + scaled(spades_table(1580, 656), 1580, 656, .82))
    return svg(body)


# --------------------------------------------------------------------------------------------- Map
def platform(cx, cy, rx, ry, thick=26):
    return (f'<ellipse cx="{cx}" cy="{cy + thick + 22}" rx="{rx * 1.02}" ry="{ry * 1.1}" fill="#0f3f4c" opacity=".22"/>'
            f'<ellipse cx="{cx}" cy="{cy + thick}" rx="{rx}" ry="{ry}" fill="#a9d8cd"/>'
            f'<rect x="{cx - rx}" y="{cy}" width="{rx * 2}" height="{thick}" fill="#a9d8cd"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#eaf7ee"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx - 14}" ry="{ry - 7}" fill="none" stroke="#ffffff" stroke-width="4" opacity=".8"/>')


def mini_bookcase(rnd, x, base, w=150, h=190):
    out = (f'<path d="M{x},{base} L{x},{base - h + 26} Q{x},{base - h} {x + 26},{base - h} L{x + w - 26},{base - h} Q{x + w},{base - h} {x + w},{base - h + 26} L{x + w},{base} Z" fill="#f4fcf9"/>'
           f'<rect x="{x + 12}" y="{base - h + 16}" width="{w - 24}" height="{h - 28}" rx="8" fill="url(#caseIn)"/>')
    rows = 3
    row_h = (h - 30) / rows
    for r in range(rows):
        shelf_y = base - 14 - row_h * (rows - 1 - r)
        bx = x + 18
        while bx < x + w - 26:
            bw, bh = rnd.randint(9, 15), row_h * rnd.uniform(.5, .78)
            out += f'<rect x="{bx}" y="{shelf_y - bh:.1f}" width="{bw}" height="{bh:.1f}" rx="2" fill="{rnd.choice(lib.BOOKS)}"/>'
            bx += bw + 2
        out += f'<rect x="{x + 8}" y="{shelf_y}" width="{w - 16}" height="7" rx="3" fill="#f4fcf9"/>'
    return out


def library_dome(rnd, cx=430, base=620):
    rx, top = 360, 240
    dome = f'M{cx - rx},{base} C{cx - rx},{top + 40} {cx - rx * .55},{top} {cx},{top} C{cx + rx * .55},{top} {cx + rx},{top + 40} {cx + rx},{base} A{rx},54 0 0 1 {cx - rx},{base} Z'
    inside = (mini_bookcase(rnd, cx - 250, base - 6) + mini_bookcase(rnd, cx - 86, base - 6, 150, 220) + mini_bookcase(rnd, cx + 92, base - 6)
              + f'<g transform="translate({cx + 10},{base + 34}) scale(.62) translate({-cx},{-base})">' + chair(cx - 250, base, 'url(#lav)', 96)
              + side_table(cx + 60, base + 6) + chair(cx + 300, base, '#f2b9cf', 90) + '</g>')
    return (platform(cx, base + 8, rx + 40, 62)
            + f'<path d="{dome}" fill="#d8fbf5" opacity=".3"/>' + inside
            + f'<path d="{dome}" fill="url(#glass)"/>'
            + ''.join(f'<path d="M{cx + dx},{base} C{cx + dx * 1.02},{top + 140} {cx + dx * .5},{top + 10} {cx},{top}" fill="none" stroke="#ffffff" stroke-width="5" opacity=".6"/>' for dx in (-190, 190))
            + f'<path d="{dome}" fill="none" stroke="#f4fcf9" stroke-width="14"/>'
            + f'<path d="M{cx - rx + 44},{base - 150} C{cx - rx + 60},{top + 90} {cx - 170},{top + 36} {cx - 90},{top + 26}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity=".75"/>'
            + f'<circle cx="{cx}" cy="{top - 8}" r="16" fill="#f4fcf9"/><circle cx="{cx}" cy="{top - 8}" r="38" fill="url(#halo)"/>')


def tank_bowl(cx=1010, base=470):
    r = 158
    cy = base - r * .78
    top = cy - r * .72
    clip = f'<clipPath id="bowl"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>'
    inside = (f'<g clip-path="url(#bowl)"><rect x="{cx - r}" y="{top}" width="{r * 2}" height="{r * 2}" fill="#d8fbf5" opacity=".35"/>'
              f'<ellipse cx="{cx}" cy="{base - 6}" rx="{r}" ry="46" fill="#f3eed2"/>'
              + frond(cx - 98, base - 16, 130, -16, 26, '#4fae64') + frond(cx - 74, base - 16, 96, 12, 22, '#7cc46a')
              + frond(cx + 96, base - 16, 140, 14, 26, '#4fae64') + frond(cx + 72, base - 16, 100, -10, 22, '#a9dc7a')
              + f'<g transform="translate({cx - 30},{base - 20}) scale(.34) translate({-cx},{-base})">' + shell_chair(cx, base) + '</g>'
              + f'<g transform="translate({cx + 34},{base - 22}) scale(.42) translate({-cx},{-base})">' + standing_lamp(cx, base, base - 300) + '</g>'
              + '</g>')
    return (clip + platform(cx, base + 16, 150, 26, 16)
            + inside
            + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#glass)"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#f4fcf9" stroke-width="8"/>'
            + f'<ellipse cx="{cx}" cy="{top + 4}" rx="{r * .7}" ry="20" fill="#bfeee6"/><ellipse cx="{cx}" cy="{top + 4}" rx="{r * .7}" ry="20" fill="none" stroke="#f4fcf9" stroke-width="10"/>'
            + f'<path d="M{cx - r * .8},{cy + 20} A{r * .82},{r * .82} 0 0 1 {cx - r * .42},{cy - r * .6}" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".75"/>')


def games_shell(cx=1620, base=452):
    ribs = ''
    for angle in range(-72, 73, 24):
        rad = math.radians(angle)
        px, py = cx + math.sin(rad) * 112, base - 60 - math.cos(rad) * 112
        ribs += (f'<ellipse cx="{px:.1f}" cy="{py:.1f}" rx="58" ry="128" transform="rotate({angle} {px:.1f} {py:.1f})" '
                 f'fill="url(#shellA)" stroke="#d8fbf5" stroke-width="5"/>')
    door_w, door_top = 170, base - 190
    x0 = cx - door_w / 2
    arch = f'M{x0},{base} L{x0},{door_top + door_w / 2} A{door_w / 2},{door_w / 2} 0 0 1 {x0 + door_w},{door_top + door_w / 2} L{x0 + door_w},{base} Z'
    frame = f'M{x0 - 24},{base} L{x0 - 24},{door_top + door_w / 2} A{door_w / 2 + 24},{door_w / 2 + 24} 0 0 1 {x0 + door_w + 24},{door_top + door_w / 2} L{x0 + door_w + 24},{base} Z'
    bulbs = ''.join(f'<circle cx="{cx + math.cos(math.radians(a)) * (door_w / 2 + 12):.1f}" cy="{door_top + door_w / 2 - math.sin(math.radians(a)) * (door_w / 2 + 12):.1f}" r="5.5" fill="#fff3c4" stroke="#f1d98c" stroke-width="1.5"/>'
                    for a in range(0, 181, 18))
    bulbs += ''.join(f'<circle cx="{sx}" cy="{by}" r="5.5" fill="#fff3c4" stroke="#f1d98c" stroke-width="1.5"/>'
                     for sx in (x0 - 12, x0 + door_w + 12) for by in range(int(door_top + door_w / 2 + 22), int(base - 6), 22))
    cab = lambda x, fill, hh: (f'<rect x="{x - 19}" y="{base - hh}" width="38" height="{hh}" rx="6" fill="{fill}"/>'
                               f'<rect x="{x - 14}" y="{base - hh + 8}" width="28" height="22" rx="3" fill="#255f6c"/>'
                               f'<rect x="{x - 8}" y="{base - hh + 13}" width="16" height="12" rx="2" fill="#effcf8"/>'
                               f'<rect x="{x - 21}" y="{base - hh + 36}" width="42" height="8" rx="3" fill="#effcf8" opacity=".8"/>')
    star = ''.join(f'{"M" if i == 0 else "L"}{cx + math.sin(math.radians(i * 36)) * (30 if i % 2 == 0 else 13):.1f},{base - 232 - math.cos(math.radians(i * 36)) * (30 if i % 2 == 0 else 13):.1f} ' for i in range(10)) + 'Z'
    return (platform(cx, base + 8, 200, 30, 16)
            + frond(cx - 172, base + 8, 120, -20, 30, '#4fae64') + frond(cx - 146, base + 8, 90, 12, 26, '#a9dc7a')
            + frond(cx + 172, base + 8, 130, 18, 30, '#4fae64') + frond(cx + 146, base + 8, 92, -12, 26, '#a9dc7a')
            + ribs + f'<path d="{frame}" fill="#f8f6e2"/><path d="{arch}" fill="url(#deep)"/>'
            + cab(cx - 46, '#9fe3d8', 84) + cab(cx, '#b9a6ec', 98) + cab(cx + 46, '#9fe3d8', 84) + bulbs
            + f'<circle cx="{cx}" cy="{base - 232}" r="52" fill="url(#halo)"/><path d="{star}" fill="#b9a6ec" stroke="#ece4ff" stroke-width="4" stroke-linejoin="round"/>')


def rock(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-70,30 C-76,-20 -30,-46 10,-40 C56,-34 82,-4 74,30 Z" fill="#7fb5b6"/>'
            f'<path d="M-40,-8 C-30,-28 -4,-32 14,-26 L-2,-6 Z" fill="#b7ded9" opacity=".8"/></g>')


def world_map():
    rnd = random.Random(465)
    water = (f'<rect width="{W}" height="{H}" fill="url(#sea)"/><rect width="{W}" height="520" fill="url(#sun)"/>'
             + shafts([(700, 150, .13), (1120, 90, .1), (1480, 200, .12), (300, 110, .08)], bottom=H, slant=330)
             # ripples under the surface
             + ''.join(f'<path d="M{x},{y} q{w / 4},-12 {w / 2},0 t{w / 2},0" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".45"/>'
                       for x, y, w in [(80, 110, 260), (760, 70, 320), (1500, 120, 280), (1180, 40, 200)])
             + '<path d="M0,64 C260,20 520,90 800,48 C1100,4 1400,84 1700,40 C1840,22 1940,40 2000,52 L2000,0 L0,0 Z" fill="#ffffff" opacity=".22"/>')
    hills = ('<path d="M0,470 C200,410 420,450 640,430 C900,406 1100,470 1340,440 C1560,414 1800,456 2000,430 L2000,900 L0,900 Z" fill="#4fb0b4" opacity=".55"/>'
             '<path d="M0,560 C240,500 520,560 800,530 C1060,502 1300,560 1560,530 C1760,508 1900,540 2000,526 L2000,900 L0,900 Z" fill="#3f9ea6"/>'
             '<path d="M0,700 C300,640 560,720 860,690 C1160,660 1440,730 1720,690 C1860,672 1940,690 2000,684 L2000,900 L0,900 Z" fill="#2f8a95"/>')
    path = ('<path d="M880,900 C900,800 980,760 1010,700 C1040,640 1000,560 1004,512 L1050,512 C1070,560 1110,620 1120,680 C1240,640 1420,620 1540,500 L1640,500 C1560,640 1380,700 1240,740 C1200,800 1200,850 1230,900 Z" fill="url(#path)"/>'
            '<path d="M1000,712 C900,720 800,712 700,690 L640,720 C760,760 880,770 990,760 Z" fill="url(#path)"/>'
            '<path d="M880,900 C900,800 980,760 1010,700" fill="none" stroke="#ffffff" stroke-width="5" opacity=".6"/>')
    school = (fish(560, 150, 1.0, True, .5) + fish(640, 190, .8, True, .45) + fish(520, 204, .7, True, .4)
              + fish(1300, 250, 1.2, False, .4) + fish(1380, 210, .8, False, .35) + fish(1840, 200, .9, True, .4))
    front = (rock(250, 880, 1.3) + rock(1700, 890, 1.1) + rock(1160, 884, .7)
             + frond(50, 910, 200, -30, 64, '#2f9a82') + frond(120, 910, 250, 24, 60, '#7cc46a') + frond(190, 910, 170, 60, 50, '#4fae64')
             + frond(1810, 910, 210, -56, 56, '#4fae64') + frond(1880, 910, 290, 4, 66, '#2f9a82') + frond(1950, 910, 200, 40, 54, '#a9dc7a'))
    body = (water + school + hills + path
            + bubbles([(250, 380, 11), (272, 340, 6), (840, 230, 10), (1260, 170, 12), (1284, 132, 6), (1880, 330, 9), (1420, 600, 8)])
            + library_dome(rnd) + tank_bowl() + games_shell() + front)
    return svg(body)


ROOMS = {'tank': ('tankBackground', tank), 'games': ('gamesBackground', games), 'map': ('mapBackground', world_map)}

if __name__ == '__main__':
    os.makedirs(lib.OUT, exist_ok=True)
    out_dir = os.environ.get('ART_OUT') or os.path.join(HERE, '..', 'src', 'assets', 'environment')
    for key in (sys.argv[1:] or ROOMS):
        name, draw = ROOMS[key]
        art = draw()
        with open(os.path.join(lib.OUT, f'{name}.svg'), 'w', encoding='utf-8') as f:
            f.write(art)
        lib.render(art, os.path.join(out_dir, f'{name}.png'))
