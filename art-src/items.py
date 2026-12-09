"""Flat-vector tank decor for Worquarium. Each piece stands on the bottom edge of
its 240x240 canvas (so it can be anchored by its base when placed in a tank)
and uses the soft mint / lavender / cream palette of the Figma environment."""
import os

OUT = os.path.join(os.path.dirname(__file__), 'out', 'items')
os.makedirs(OUT, exist_ok=True)
S = 240
INK = '#2f6b68'


def svg(body, defs=''):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">
<defs>
<linearGradient id="pot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f5f0"/><stop offset="1" stop-color="#a9d8cd"/></linearGradient>
<linearGradient id="leafA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8dc6c"/><stop offset="1" stop-color="#4fae64"/></linearGradient>
<linearGradient id="leafB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc08a"/><stop offset="1" stop-color="#23806a"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7f2"/><stop offset="1" stop-color="#cbd8d0"/></linearGradient>
<linearGradient id="lav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece4ff"/><stop offset="1" stop-color="#b9a6ec"/></linearGradient>
<linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf1d2"/><stop offset="1" stop-color="#e6d39f"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b48a"/><stop offset="1" stop-color="#a97c52"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d9fbff"/><stop offset="1" stop-color="#7fd6e6"/></radialGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c4" stop-opacity=".85"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
<radialGradient id="pearl" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3eefc"/><stop offset="1" stop-color="#cfc4ea"/></radialGradient>
{defs}
</defs>
<ellipse cx="120" cy="232" rx="86" ry="7" fill="#12403f" opacity=".12"/>
<g stroke-linejoin="round" stroke-linecap="round">{body}</g>
</svg>'''


def blade(x, base, h, lean, w=14, fill='url(#leafA)'):
    tip = (x + lean, base - h)
    return (f'<path d="M{x - w / 2},{base} C{x - w / 2 + lean * .3},{base - h * .5} {tip[0] - w * .3},{tip[1] + h * .2} {tip[0]},{tip[1]} '
            f'C{tip[0] + w * .1},{tip[1] + h * .25} {x + w / 2 + lean * .3},{base - h * .45} {x + w / 2},{base} Z" fill="{fill}" stroke="{INK}" stroke-opacity=".35" stroke-width="2"/>')


def items():
    out = {}

    # seagrass planter: a mint pot with tall blades
    leaves = ''.join(blade(x, 150, h, lean, 16, f) for x, h, lean, f in
                     [(92, 96, -26, 'url(#leafB)'), (108, 124, -10, 'url(#leafA)'), (122, 136, 6, 'url(#leafB)'),
                      (136, 116, 22, 'url(#leafA)'), (150, 88, 34, 'url(#leafB)'), (116, 100, -2, 'url(#leafA)')])
    out['seagrassPlanter'] = svg(f'''{leaves}
<path d="M70,148 L170,148 L160,222 C158,228 152,232 146,232 L94,232 C88,232 82,228 80,222 Z" fill="url(#pot)" stroke="{INK}" stroke-width="3"/>
<rect x="64" y="140" width="112" height="18" rx="9" fill="#f2fbf8" stroke="{INK}" stroke-width="3"/>
<path d="M88,170 C110,166 132,166 152,170" stroke="#ffffff" stroke-width="4" opacity=".6" fill="none"/>''')

    # coral garden: pink and lavender branching coral on a sandy mound
    coral = lambda c, d: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="13"/>'
    out['coralGarden'] = svg(f'''
{coral('#f4a3c0', 'M84,206 C84,170 70,150 58,126 M84,176 C96,158 100,140 98,118 M70,150 C60,146 50,140 44,128')}
{coral('#b9a6ec', 'M150,206 C150,170 164,148 178,122 M150,172 C138,152 132,134 136,110 M166,146 C178,142 188,136 194,124')}
{coral('#ffc9a8', 'M118,206 C118,176 120,150 116,120 M118,160 C128,148 134,136 134,124')}
<g fill="#ffffff" opacity=".7"><circle cx="58" cy="126" r="4"/><circle cx="98" cy="118" r="4"/><circle cx="178" cy="122" r="4"/><circle cx="136" cy="110" r="4"/><circle cx="116" cy="120" r="4"/></g>
<path d="M28,232 C40,200 80,192 120,192 C160,192 200,200 212,232 Z" fill="url(#sand)" stroke="{INK}" stroke-opacity=".5" stroke-width="3"/>
<g fill="#d8c38c"><circle cx="80" cy="214" r="3"/><circle cx="150" cy="210" r="3"/><circle cx="118" cy="222" r="2.5"/></g>''')

    # stone arch: a pale stone arch with moss
    out['stoneArch'] = svg(f'''
<path d="M40,232 L40,140 C40,86 76,52 120,52 C164,52 200,86 200,140 L200,232 L160,232 L160,142 C160,116 142,96 120,96 C98,96 80,116 80,142 L80,232 Z" fill="url(#stone)" stroke="{INK}" stroke-width="3"/>
<path d="M52,120 C60,84 88,62 120,62" stroke="#ffffff" stroke-width="5" opacity=".7" fill="none"/>
<path d="M60,180 L80,176 M164,160 L196,156 M44,206 L78,210 M162,212 L198,208" stroke="{INK}" stroke-opacity=".25" stroke-width="2.5"/>
<path d="M92,62 C104,50 120,52 128,56 C140,48 160,56 164,68 C150,64 140,70 128,66 C118,72 102,70 92,62 Z" fill="#7cc46a" stroke="{INK}" stroke-opacity=".4" stroke-width="2"/>
{blade(46, 232, 46, -10, 12)}{blade(58, 232, 34, 8, 12, 'url(#leafB)')}{blade(192, 232, 44, 12, 12)}{blade(180, 232, 30, -6, 12, 'url(#leafB)')}''')

    # bubble lamp: glowing glass orb on a pedestal
    out['bubbleLamp'] = svg(f'''
<circle cx="120" cy="96" r="80" fill="url(#halo)" stroke="none"/>
<circle cx="120" cy="104" r="56" fill="url(#glow)" stroke="{INK}" stroke-opacity=".55" stroke-width="3"/>
<path d="M88,82 C96,66 112,58 128,58" stroke="#ffffff" stroke-width="6" opacity=".9" fill="none"/>
<g fill="#ffffff" opacity=".85" stroke="none"><circle cx="108" cy="118" r="5"/><circle cx="132" cy="96" r="3.5"/><circle cx="124" cy="128" r="3"/></g>
<path d="M96,156 L144,156 L152,176 L88,176 Z" fill="url(#stone)" stroke="{INK}" stroke-width="3"/>
<path d="M108,176 L132,176 L136,212 L104,212 Z" fill="url(#stone)" stroke="{INK}" stroke-width="3"/>
<ellipse cx="120" cy="220" rx="40" ry="12" fill="url(#stone)" stroke="{INK}" stroke-width="3"/>''')

    # shell chair: a lavender scallop chair like the tank background
    ribs = ''.join(f'<path d="M120,190 L{x},{y}" stroke="#9c86da" stroke-width="3" opacity=".7"/>' for x, y in
                   [(52, 104), (76, 70), (104, 52), (136, 52), (164, 70), (188, 104)])
    out['shellChair'] = svg(f'''
<path d="M120,196 C70,196 36,170 34,124 C30,96 50,82 62,86 C62,62 82,48 98,56 C104,36 136,36 142,56 C158,48 178,62 178,86 C190,82 210,96 206,124 C204,170 170,196 120,196 Z" fill="url(#lav)" stroke="#7b63b8" stroke-width="3"/>
{ribs}
<path d="M48,170 C60,200 180,200 192,170 C196,186 186,206 120,208 C54,206 44,186 48,170 Z" fill="#fbf6e6" stroke="#7b63b8" stroke-width="3"/>
<path d="M86,206 L76,232 M154,206 L164,232" stroke="#7a9590" stroke-width="7"/>''')

    # treasure chest
    out['treasureChest'] = svg(f'''
<path d="M50,128 C50,92 80,76 120,76 C160,76 190,92 190,128 Z" fill="url(#wood)" stroke="#6d4a2c" stroke-width="3"/>
<rect x="44" y="124" width="152" height="100" rx="10" fill="url(#wood)" stroke="#6d4a2c" stroke-width="3"/>
<path d="M60,128 L60,224 M180,128 L180,224 M76,90 C70,100 66,112 66,128 M164,90 C170,100 174,112 174,128" stroke="#f2cf6a" stroke-width="8"/>
<path d="M44,140 L196,140" stroke="#6d4a2c" stroke-width="3"/>
<g fill="#ffe27a" stroke="#c99a2e" stroke-width="2"><circle cx="96" cy="122" r="9"/><circle cx="118" cy="118" r="9"/><circle cx="140" cy="122" r="9"/><circle cx="108" cy="110" r="8"/><circle cx="130" cy="108" r="8"/></g>
<rect x="106" y="138" width="28" height="30" rx="6" fill="#f2cf6a" stroke="#a87a2c" stroke-width="3"/>
<circle cx="120" cy="152" r="4" fill="#6d4a2c"/>
<path d="M150,98 l4,-10 l4,10 l10,4 l-10,4 l-4,10 l-4,-10 l-10,-4 Z" fill="#ffffff" stroke="none" opacity=".9"/>''')

    # pearl clam
    out['pearlClam'] = svg(f'''
<path d="M40,170 C40,104 80,64 120,64 C160,64 200,104 200,170 Z" fill="url(#lav)" stroke="#7b63b8" stroke-width="3" transform="rotate(-14 120 170)"/>
<path d="M36,176 C40,216 80,230 120,230 C160,230 200,216 204,176 C190,186 160,190 120,190 C80,190 50,186 36,176 Z" fill="url(#lav)" stroke="#7b63b8" stroke-width="3"/>
<path d="M36,176 C60,192 180,192 204,176 C190,168 150,164 120,164 C90,164 50,168 36,176 Z" fill="#f6e9f3" stroke="#7b63b8" stroke-width="2.5"/>
<circle cx="120" cy="164" r="24" fill="url(#pearl)" stroke="#9c86da" stroke-width="2.5"/>
<path d="M70,196 L76,222 M100,198 L102,228 M140,198 L138,228 M170,196 L164,222" stroke="#9c86da" stroke-width="2.5" opacity=".6"/>''')

    # kelp cluster
    out['kelpCluster'] = svg(f'''
{blade(84, 232, 170, -20, 22, 'url(#leafB)')}{blade(110, 232, 200, 8, 24, 'url(#leafA)')}{blade(136, 232, 150, 26, 22, 'url(#leafB)')}{blade(156, 232, 110, 30, 18, 'url(#leafA)')}{blade(70, 232, 100, -30, 18, 'url(#leafA)')}
<g fill="#ffffff" opacity=".8" stroke="#ffffff"><circle cx="170" cy="70" r="5" fill="none" stroke-width="2"/><circle cx="182" cy="48" r="3.5" fill="none" stroke-width="2"/></g>''')

    # reef rug: oval woven rug like the tank background
    out['reefRug'] = svg(f'''
<ellipse cx="120" cy="196" rx="108" ry="34" fill="#a9c9a6" stroke="#6f9a72" stroke-width="3"/>
<ellipse cx="120" cy="196" rx="96" ry="28" fill="none" stroke="#e9f3dd" stroke-width="3" stroke-dasharray="2 7"/>
<ellipse cx="120" cy="196" rx="80" ry="22" fill="#c4dcbc" stroke="#8fb58c" stroke-width="2.5"/>
<ellipse cx="120" cy="196" rx="54" ry="14" fill="none" stroke="#8fb58c" stroke-width="2.5"/>''')

    # sand castle
    out['sandCastle'] = svg(f'''
<path d="M40,232 L40,150 L56,150 L56,140 L68,140 L68,150 L80,150 L80,140 L92,140 L92,150 L148,150 L148,140 L160,140 L160,150 L172,150 L172,140 L184,140 L184,150 L200,150 L200,232 Z" fill="url(#sand)" stroke="#b39552" stroke-width="3"/>
<path d="M90,150 L90,92 L104,92 L104,82 L114,82 L114,92 L126,92 L126,82 L136,82 L136,92 L150,92 L150,150 Z" fill="url(#sand)" stroke="#b39552" stroke-width="3"/>
<path d="M104,232 L104,200 C104,188 112,180 120,180 C128,180 136,188 136,200 L136,232 Z" fill="#c9ad6c" stroke="#b39552" stroke-width="3"/>
<rect x="112" y="108" width="16" height="22" rx="8" fill="#c9ad6c" stroke="#b39552" stroke-width="2.5"/>
<path d="M120,82 L120,46" stroke="#7a9590" stroke-width="3"/>
<path d="M120,46 L146,54 L120,62 Z" fill="#b9a6ec" stroke="#7b63b8" stroke-width="2.5"/>
<g fill="#ffffff" opacity=".9" stroke="#e7b9c8" stroke-width="2"><path d="M58,196 a8,8 0 1 1 16,0 Z"/><path d="M168,206 a7,7 0 1 1 14,0 Z"/></g>''')

    # stack of books
    out['bookStack'] = svg(f'''
<rect x="52" y="194" width="140" height="30" rx="5" fill="#b9a6ec" stroke="#7b63b8" stroke-width="3"/>
<rect x="64" y="164" width="120" height="30" rx="5" fill="#9fd8cb" stroke="{INK}" stroke-width="3"/>
<rect x="56" y="136" width="128" height="28" rx="5" fill="#f6e3a6" stroke="#b39552" stroke-width="3" transform="rotate(-4 120 150)"/>
<path d="M62,202 L182,202 M74,172 L176,172" stroke="#ffffff" stroke-width="3" opacity=".7"/>
<path d="M90,136 C100,118 130,112 150,122 L150,140 C130,130 104,134 92,148 Z" fill="#ffffff" stroke="{INK}" stroke-width="2.5" transform="rotate(-4 120 150)"/>
<path d="M140,96 C150,80 168,82 172,96 C168,110 150,112 140,96 Z" fill="#7cc46a" stroke="{INK}" stroke-opacity=".5" stroke-width="2"/>
<path d="M156,96 L150,128" stroke="{INK}" stroke-opacity=".5" stroke-width="2.5"/>''')

    # reef headphones (resting on a little cushion)
    out['headphones'] = svg(f'''
<ellipse cx="120" cy="214" rx="84" ry="18" fill="url(#lav)" stroke="#7b63b8" stroke-width="3"/>
<path d="M60,176 C56,104 84,62 120,62 C156,62 184,104 180,176" fill="none" stroke="#2f6b68" stroke-width="16"/>
<path d="M60,176 C56,104 84,62 120,62 C156,62 184,104 180,176" fill="none" stroke="#9fd8cb" stroke-width="8"/>
<rect x="36" y="150" width="46" height="62" rx="20" fill="#9fd8cb" stroke="#2f6b68" stroke-width="3"/>
<rect x="158" y="150" width="46" height="62" rx="20" fill="#9fd8cb" stroke="#2f6b68" stroke-width="3"/>
<rect x="48" y="162" width="22" height="38" rx="11" fill="#e6f5f0" stroke="none"/>
<rect x="170" y="162" width="22" height="38" rx="11" fill="#e6f5f0" stroke="none"/>''')

    return out


if __name__ == '__main__':
    for name, s in items().items():
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as f:
            f.write(s)
    print('ok')
