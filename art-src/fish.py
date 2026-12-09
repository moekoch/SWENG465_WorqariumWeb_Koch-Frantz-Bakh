"""Flat-vector fish for Worquarium. Every fish faces RIGHT (snout at high x).
Style matches the Figma environment art: soft gradients, rounded shapes,
a slightly darker same-hue outline, a soft top highlight and a friendly eye."""
import os

OUT = os.path.join(os.path.dirname(__file__), 'out', 'fish')
os.makedirs(OUT, exist_ok=True)

W, H = 400, 260


def svg(body, defs=''):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>{defs}</defs>
<g stroke-linejoin="round" stroke-linecap="round">{body}</g>
</svg>'''


def lin(id_, stops, x1=0, y1=0, x2=0, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"{f" stop-opacity={chr(34)}{a}{chr(34)}" if a is not None else ""}/>'
                for o, c, *rest in stops for a in [rest[0] if rest else None])
    return f'<linearGradient id="{id_}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def rad(id_, stops, cx=.5, cy=.5, r=.6, fx=None, fy=None):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    f = f' fx="{fx}" fy="{fy}"' if fx is not None else ''
    return f'<radialGradient id="{id_}" cx="{cx}" cy="{cy}" r="{r}"{f}>{s}</radialGradient>'


def eye(x, y, r=11, ring='#ffffff'):
    return (f'<circle cx="{x}" cy="{y}" r="{r + 3}" fill="{ring}" stroke="#12403f" stroke-opacity=".35" stroke-width="2"/>'
            f'<circle cx="{x + 1.5}" cy="{y}" r="{r - 2}" fill="#173b3a"/>'
            f'<circle cx="{x + 4}" cy="{y - 3.5}" r="{max(2.4, r * .3)}" fill="#ffffff"/>'
            f'<circle cx="{x - 2}" cy="{y + 3}" r="1.4" fill="#ffffff" opacity=".8"/>')


def highlight(d, opacity=.28):
    return f'<path d="{d}" fill="#ffffff" opacity="{opacity}" stroke="none"/>'


def fishes():
    out = {}

    # ---------------------------------------------------------------- blue tang
    body = 'M70,132 C86,70 168,44 248,48 C306,52 344,90 356,124 C360,134 356,142 350,150 C334,186 292,210 236,214 C160,220 86,196 70,132 Z'
    out['blueTang'] = svg(f'''
<path d="M86,132 C64,108 40,82 22,70 C30,100 32,160 22,192 C42,180 66,156 86,132 Z" fill="url(#tail)" stroke="#c9a51c" stroke-width="3"/>
<path d="M112,84 C150,40 238,26 304,58 C262,58 186,66 126,98 Z" fill="url(#fin)" stroke="#1d3fa6" stroke-width="3"/>
<path d="M120,184 C170,214 240,222 292,198 C248,196 184,190 132,170 Z" fill="url(#fin)" stroke="#1d3fa6" stroke-width="3"/>
<path d="{body}" fill="url(#bodyG)" stroke="#1d3fa6" stroke-width="3.5"/>
<g clip-path="url(#clip)">
  <path d="M96,128 C120,92 186,70 250,78 C286,82 300,98 286,108 C266,120 236,104 206,110 C176,116 172,142 196,156 C220,170 252,160 262,176 C268,190 224,196 182,190 C136,182 104,160 96,128 Z" fill="#1b2350" stroke="none"/>
  <ellipse cx="226" cy="134" rx="30" ry="15" fill="#4f74ff" stroke="none"/>
  <path d="M70,132 C86,70 168,44 248,48 C300,52 336,82 350,112 C300,80 200,70 140,96 C110,108 86,124 70,132 Z" fill="#ffffff" opacity=".18" stroke="none"/>
</g>
<path d="M276,150 C292,140 312,146 318,162 C302,170 286,166 276,150 Z" fill="#ffd84a" stroke="#c9a51c" stroke-width="2.5"/>
{eye(318, 112, 11)}
<path d="M344,138 C348,142 352,142 354,140" fill="none" stroke="#1d3fa6" stroke-width="3"/>
''', lin('bodyG', [(0, '#4a7bff'), (.55, '#2f5cf0'), (1, '#2246c9')]) + lin('tail', [(0, '#ffe680'), (1, '#f4c21c')], 0, 0, 1, 0)
        + lin('fin', [(0, '#3a66f0'), (1, '#1f3fae')]) + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # ------------------------------------------------------------ orange clownfish
    body = 'M62,134 C70,86 130,58 210,58 C286,58 340,90 354,126 C360,140 352,156 340,168 C312,198 262,212 204,212 C128,212 66,186 62,134 Z'
    out['orangeClownfish'] = svg(f'''
<path d="M78,134 C50,104 26,92 16,98 C8,120 8,150 16,172 C28,180 52,166 78,134 Z" fill="url(#fin)" stroke="#2b1a14" stroke-width="3"/>
<path d="M120,72 C130,36 168,30 186,54 C200,30 238,34 248,64 C210,58 160,58 120,72 Z" fill="url(#fin)" stroke="#2b1a14" stroke-width="3"/>
<path d="M140,200 C150,230 186,234 200,212 Z" fill="url(#fin)" stroke="#2b1a14" stroke-width="3"/>
<path d="M248,198 C258,224 286,226 292,200 Z" fill="url(#fin)" stroke="#2b1a14" stroke-width="3"/>
<path d="{body}" fill="url(#bodyG)" stroke="#a8430c" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="#2b1a14" stroke-width="5">
  <path d="M276,40 C300,90 300,170 272,230 L248,230 C272,170 272,92 252,40 Z" fill="#ffffff"/>
  <path d="M196,40 C220,90 222,176 196,230 L160,230 C184,176 184,92 160,40 Z" fill="#ffffff"/>
  <path d="M98,40 C112,90 112,176 96,230 L78,230 C92,176 92,92 80,40 Z" fill="#ffffff"/>
</g>
{highlight('M100,96 C140,70 220,64 280,80 C240,84 170,90 120,112 Z', .3)}
<path d="M248,150 C268,140 290,148 296,166 C276,174 258,170 248,150 Z" fill="url(#fin)" stroke="#2b1a14" stroke-width="2.5"/>
{eye(318, 116, 11)}
<path d="M342,142 C346,147 351,147 354,144" fill="none" stroke="#7a2e08" stroke-width="3"/>
''', lin('bodyG', [(0, '#ffa047'), (.6, '#ff7a1f'), (1, '#f0620f')]) + lin('fin', [(0, '#ff9a3c'), (1, '#f06a12')])
        + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # ---------------------------------------------------------------- moorish idol
    body = 'M96,140 C104,90 150,52 210,50 C252,50 282,74 300,104 L348,124 C354,128 354,136 348,140 L300,150 C286,192 246,222 196,222 C142,222 100,190 96,140 Z'
    out['moorishIdol'] = svg(f'''
<path d="M104,140 C82,118 64,104 50,100 C56,124 56,156 50,180 C64,176 82,162 104,140 Z" fill="#26302f" stroke="#141a1a" stroke-width="3"/>
<path d="M176,58 C176,30 196,12 226,8 C190,6 150,10 108,26 C78,38 50,48 24,52 C60,52 96,44 128,36 C150,32 160,42 156,62 Z" fill="#ffffff" stroke="#9aa7a5" stroke-width="2.5"/>
<path d="M150,214 C176,246 220,250 246,232 C218,228 186,220 162,204 Z" fill="#2a3332" stroke="#141a1a" stroke-width="3"/>
<path d="{body}" fill="#fff7d6" stroke="#4c5554" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  <path d="M120,30 C150,90 152,180 126,240 L170,240 C198,180 196,90 166,30 Z" fill="#232b2a"/>
  <path d="M166,30 C196,90 198,180 170,240 L204,240 C234,180 232,90 200,30 Z" fill="url(#yel)"/>
  <path d="M232,30 C262,90 262,180 236,240 L266,240 C294,180 292,90 260,30 Z" fill="#232b2a"/>
  <path d="M60,30 C90,90 92,180 66,240 L120,240 C146,180 146,90 120,30 Z" fill="url(#yel)"/>
  <path d="M306,104 L352,124 L352,140 L304,152 C312,130 312,122 306,104 Z" fill="#ffb24a"/>
  {highlight('M130,80 C160,58 220,52 270,74 C230,78 180,84 140,104 Z', .3)}
</g>
{eye(290, 116, 9)}
<path d="M348,128 L354,132" stroke="#4c5554" stroke-width="3" fill="none"/>
''', lin('yel', [(0, '#ffe36b'), (1, '#f5c51c')]) + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # ------------------------------------------------------- schooling bannerfish
    body = 'M92,140 C98,88 150,50 214,50 C266,50 312,86 334,122 C340,132 338,142 330,152 C308,190 262,222 206,222 C142,222 96,190 92,140 Z'
    out['schoolingBannerfish'] = svg(f'''
<path d="M100,140 C80,116 62,104 46,102 C54,126 54,156 46,180 C62,178 80,164 100,140 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="M184,56 C186,30 206,14 238,12 C200,8 160,12 116,28 C84,40 54,50 26,54 C64,54 100,46 132,38 C156,34 166,42 162,60 Z" fill="#ffffff" stroke="#9aa7a5" stroke-width="2.5"/>
<path d="M214,52 C236,40 262,48 284,70 C260,64 236,60 214,58 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="2.5"/>
<path d="{body}" fill="#fbfbf4" stroke="#4c5554" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  <path d="M232,30 C210,90 190,160 150,240 L104,240 C150,160 172,90 192,30 Z" fill="#232b2a"/>
  <path d="M330,40 C296,100 270,170 238,240 L196,240 C226,170 254,100 290,40 Z" fill="#232b2a"/>
  
  {highlight('M120,80 C160,58 230,52 290,80 C240,80 180,86 130,106 Z', .3)}
</g>
<path d="M190,150 C206,140 226,146 232,162 C214,170 198,166 190,150 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="2.5"/>
{eye(300, 118, 9)}
<path d="M330,138 C333,142 337,142 339,140" fill="none" stroke="#4c5554" stroke-width="3"/>
''', lin('yel', [(0, '#ffe36b'), (1, '#f5c51c')]) + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # --------------------------------------------------------- lined butterflyfish
    body = 'M84,136 C88,84 146,52 214,52 C274,52 322,86 338,124 C342,134 340,142 334,150 C316,192 264,220 206,220 C138,220 82,190 84,136 Z'
    lines = ''.join(f'<path d="M{x},40 C{x + 14},100 {x + 14},170 {x},240" fill="none" stroke="#6d7a78" stroke-width="2.5" opacity=".75"/>'
                    for x in range(110, 330, 18))
    out['linedButterflyfish'] = svg(f'''
<path d="M92,136 C72,114 54,104 38,104 C46,126 46,150 38,172 C54,172 72,160 92,136 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="M120,74 C160,40 240,34 290,66 C250,64 180,70 130,94 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="M118,196 C160,226 230,232 276,206 C236,206 176,200 128,180 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="{body}" fill="url(#bodyG)" stroke="#5b6664" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  {lines}
  <path d="M150,40 C200,70 260,74 300,60 L300,40 Z" fill="#262e2d" opacity=".95"/>
  <path d="M60,120 C80,150 100,200 120,240 L60,240 Z" fill="url(#yel)"/>
  <path d="M284,60 C300,100 300,170 284,230 L304,230 C318,170 318,100 302,60 Z" fill="#262e2d"/>
  {highlight('M120,96 C160,70 230,66 290,88 C240,90 180,96 130,116 Z', .35)}
</g>
{eye(312, 118, 9)}
<path d="M336,138 C339,142 343,142 345,140" fill="none" stroke="#5b6664" stroke-width="3"/>
''', lin('yel', [(0, '#ffe36b'), (1, '#f5c51c')]) + lin('bodyG', [(0, '#ffffff'), (1, '#e9eee8')])
        + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # ------------------------------------------------------ threadfin butterflyfish
    body = 'M88,138 C92,86 148,54 214,54 C272,54 320,88 336,124 C340,134 338,142 332,150 C314,190 264,218 208,218 C142,218 86,190 88,138 Z'
    chev = ''.join(f'<path d="M{x},200 L{x + 40},130 L{x},60" fill="none" stroke="#8b9694" stroke-width="2.5" opacity=".8"/>'
                   for x in range(170, 300, 18))
    out['threadfinButterflyfish'] = svg(f'''
<path d="M96,138 C76,116 58,106 42,106 C50,128 50,152 42,174 C58,174 76,162 96,138 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="M118,84 C150,52 196,42 236,52 C200,62 160,78 132,100 C100,112 60,116 20,108 C60,104 92,96 118,84 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="2.5"/>
<path d="M120,194 C160,224 230,230 272,206 C232,206 172,200 128,180 Z" fill="url(#yel)" stroke="#c9a01c" stroke-width="3"/>
<path d="{body}" fill="#fbfbf6" stroke="#5b6664" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  {chev}
  <path d="M60,40 C120,40 160,80 170,138 C160,190 130,230 60,240 Z" fill="url(#yel)"/>
  <circle cx="132" cy="92" r="12" fill="#262e2d"/>
  <path d="M296,50 C314,100 314,170 296,230 L318,230 C332,170 332,100 314,50 Z" fill="#262e2d"/>
  {highlight('M130,96 C170,70 236,66 292,88 C244,90 186,96 140,116 Z', .35)}
</g>
{eye(306, 120, 9)}
<path d="M332,138 C335,142 339,142 341,140" fill="none" stroke="#5b6664" stroke-width="3"/>
''', lin('yel', [(0, '#ffe36b'), (1, '#f5c51c')]) + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # ------------------------------------------------------------------- shark
    body = 'M40,128 C70,92 150,70 240,72 C300,74 352,98 374,124 C380,132 378,142 370,148 C346,168 296,184 236,186 C150,188 74,168 40,128 Z'
    out['shark'] = svg(f'''
<path d="M58,128 C40,96 26,62 18,40 C40,60 60,84 74,110 Z" fill="url(#top)" stroke="#3f6676" stroke-width="3"/>
<path d="M58,130 C42,152 32,174 26,196 C46,182 64,164 78,146 Z" fill="url(#top)" stroke="#3f6676" stroke-width="3"/>
<path d="M176,78 C186,46 204,22 222,12 C222,40 226,62 236,76 Z" fill="url(#top)" stroke="#3f6676" stroke-width="3"/>
<path d="{body}" fill="url(#top)" stroke="#3f6676" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  <path d="M40,140 C100,150 200,140 280,138 C320,137 352,134 380,130 L380,200 L40,200 Z" fill="url(#belly)"/>
  {highlight('M90,104 C140,82 220,74 300,86 C240,90 170,96 110,116 Z', .3)}
  <path d="M258,110 L262,134 M270,108 L274,132 M282,108 L286,130" stroke="#3f6676" stroke-width="2.5" opacity=".5" fill="none"/>
</g>
<path d="M196,150 C214,172 236,190 252,200 C252,182 246,164 232,150 Z" fill="url(#top)" stroke="#3f6676" stroke-width="3"/>
{eye(330, 112, 9)}
<path d="M318,146 C334,156 354,154 366,144" fill="none" stroke="#3f6676" stroke-width="3.5"/>
<circle cx="316" cy="136" r="7" fill="#ffb3c0" opacity=".55" stroke="none"/>
''', lin('top', [(0, '#9cc4d2'), (1, '#6f9cb0')]) + lin('belly', [(0, '#ffffff'), (1, '#eef6f4')])
        + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # --------------------------------------------------------------- pufferfish
    body = 'M120,132 C120,76 168,42 222,42 C284,42 334,82 334,132 C334,184 288,222 226,222 C166,222 120,188 120,132 Z'
    spots = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#a87a2c" opacity=".55"/>' for x, y, r in
                    [(170, 86, 6), (200, 70, 5), (236, 66, 6), (266, 80, 5), (160, 116, 5), (196, 100, 6), (230, 94, 5), (290, 104, 5), (150, 146, 5), (260, 112, 4)])
    spines = ''.join(f'<path d="M{x},{y} l{dx},{dy}" stroke="#c9a04a" stroke-width="3" fill="none"/>' for x, y, dx, dy in
                     [(160, 60, -8, -10), (200, 44, -2, -12), (244, 44, 4, -12), (286, 60, 8, -10), (130, 100, -12, -6), (128, 160, -12, 6), (170, 212, -8, 10), (220, 222, 0, 12), (272, 212, 8, 10)])
    out['pufferfish'] = svg(f'''
<path d="M128,132 C106,112 90,104 76,104 C82,124 82,142 76,162 C90,162 106,152 128,132 Z" fill="url(#fin)" stroke="#c9a04a" stroke-width="3"/>
{spines}
<path d="M210,46 C226,26 252,24 266,40 C248,40 232,44 220,52 Z" fill="url(#fin)" stroke="#c9a04a" stroke-width="2.5"/>
<path d="{body}" fill="url(#bodyG)" stroke="#c9a04a" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  <path d="M110,150 C160,170 250,170 340,140 L340,240 L110,240 Z" fill="#fffaf0"/>
  {spots}
  {highlight('M150,92 C180,62 236,54 280,70 C240,74 200,82 164,110 Z', .35)}
</g>
<path d="M232,140 C250,128 272,134 276,152 C258,160 240,156 232,140 Z" fill="url(#fin)" stroke="#c9a04a" stroke-width="2.5"/>
{eye(296, 112, 13)}
<ellipse cx="330" cy="146" rx="6" ry="5" fill="#d0705a" stroke="#a8543c" stroke-width="2"/>
<circle cx="292" cy="146" r="8" fill="#ffb3a0" opacity=".5" stroke="none"/>
''', rad('bodyG', [(0, '#ffe7a6'), (1, '#f2c661')], .55, .35, .75) + lin('fin', [(0, '#ffe08a'), (1, '#f0bf4e')])
        + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    # -------------------------------------------------------------------- betta
    body = 'M140,130 C150,104 190,90 240,92 C290,94 326,110 338,128 C342,134 340,140 334,144 C318,160 284,170 240,170 C190,170 150,158 140,130 Z'
    out['bettaFish'] = svg(f'''
<path d="M150,130 C110,80 60,50 18,52 C40,80 30,110 14,130 C30,150 40,180 18,212 C64,214 112,182 150,130 Z" fill="url(#fin)" stroke="#7b63b8" stroke-width="3"/>
<path d="M70,80 C90,104 110,118 140,126 M60,130 C90,130 116,130 142,130 M70,182 C92,160 112,146 140,136" stroke="#ffffff" stroke-width="2.5" opacity=".45" fill="none"/>
<path d="M170,100 C176,56 220,36 270,42 C250,60 246,80 250,96 Z" fill="url(#fin)" stroke="#7b63b8" stroke-width="3"/>
<path d="M170,160 C170,210 216,236 270,226 C250,206 246,186 252,168 Z" fill="url(#fin)" stroke="#7b63b8" stroke-width="3"/>
<path d="{body}" fill="url(#bodyG)" stroke="#7b63b8" stroke-width="3.5"/>
<g clip-path="url(#clip)" stroke="none">
  {highlight('M160,116 C190,98 250,96 300,108 C256,112 210,116 172,128 Z', .35)}
</g>
<path d="M262,146 C276,160 280,180 272,196 C262,182 258,164 262,146 Z" fill="url(#fin)" stroke="#7b63b8" stroke-width="2.5"/>
{eye(308, 120, 9)}
<path d="M332,136 C335,140 339,140 341,138" fill="none" stroke="#5b4596" stroke-width="3"/>
''', lin('bodyG', [(0, '#c8b6f5'), (1, '#9a82e0')]) + lin('fin', [(0, '#e3d8ff'), (.5, '#b9a3f0'), (1, '#8f75d8')], 1, 0, 0, 0)
        + f'<clipPath id="clip"><path d="{body}"/></clipPath>')

    return out


if __name__ == '__main__':
    for name, s in fishes().items():
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as f:
            f.write(s)
    print('ok')
