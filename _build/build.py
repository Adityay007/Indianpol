"""Builds every page of the IndianPol website.

Run from the repository root:   python3 _build/build.py

pages/  one HTML file per page, with its title and description at the top
parts/  pieces that several pages share (header, footer, form and so on)
A line such as {{contact}} in a page puts parts/contact.html there.
"""
import datetime, html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://indianpol.com'
PHONE, PHONE_TEXT = '+918052902267', '+91 80529 02267'
WHATSAPP = 'https://wa.me/918052902267?text='
VERSION = datetime.datetime.now().strftime('%y%m%d%H%M')
VILLAGES = [('Bhaluahi', 110, 85), ('Amrai', 290, 75), ('Kesri Tola', 320, 160), ('Pipra Kalan', 270, 235), ('Dhanpur', 140, 235), ('Bel Tola', 85, 165)]
VILLAGES_HI = ['भलुआही', 'अमराई', 'केसरी टोला', 'पिपरा कलाँ', 'धनपुर', 'बेल टोला']
LAND = 'M60,120 C50,60 120,30 200,35 C290,30 360,60 365,130 C372,200 330,270 240,272 C150,278 70,250 55,190 Z'

ICONS = {
    'inbox': '<path d="M4 13h4l2 3h4l2-3h4M5 5h14l1 8v6H4v-6z"/>',
    'calendar': '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    'users': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M21 20c0-2.400-1.600-4.200-4-4.800"/>',
    'map': '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    'message': '<path d="M4 5h16v11H9l-5 4z"/>',
    'file': '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    'pin': '<path d="M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
    'key': '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
    'list': '<path d="M8 6h12M8 12h12M8 18h12M4 6h.010M4 12h.010M4 18h.010"/>',
    'phone': '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    'wa': '<path d="M5 19l1.200-3.600A7.500 7.500 0 1 1 9 18.600zM9.500 9.500c.3 1.600 1.600 3.400 3.600 4.200l1.200-1 1.700.8c-.2 1-1 1.700-2 1.600-3-.3-5.800-3.200-6-6.100 0-1 .7-1.800 1.600-2l.8 1.700z"/>',
    'arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'check': '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    'cross': '<path d="M7 7l10 10M17 7 7 17"/>',
    'play': '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    'clock': '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    'chart': '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    'home': '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
    'rupee': '<path d="M7 5h10M7 9h10M7 5h3.500a4 4 0 0 1 0 8H7l7 7"/>',
    'globe': '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.600 3.500 5.500 3.500 8.500s-1 5.900-3.500 8.500c-2.500-2.600-3.500-5.500-3.500-8.500s1-5.900 3.500-8.500z"/>',
    'mic': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
}
ROLES = json.load(open(f'{HERE}/roles.json', encoding='utf-8'))
used_land = [False]


def icon(name, size=22, width=1.8):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{width}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def land():
    """The flat map, shown until the 3D one is ready and on phones without 3D."""
    homes = ''.join(f'<circle cx="{x}" cy="{y}" r="19" fill="#3a52a8" stroke="#9fb2ff" stroke-opacity=".5"/><path d="M{x-9},{y-4}h8v7h-8zM{x+1},{y-1}h8v7h-8z" fill="#f4efe6"/>'
                    f'<path d="M{x-10},{y-4} {x-5},{y-9} {x},{y-4}zM{x},{y-1} {x+5},{y-6} {x+10},{y-1}z" fill="#d9734a"/>' for _, x, y in VILLAGES)
    roads = ''.join(f'<path d="M200,150 Q{(200+x)/2+(12 if i%2 else -12):g},{(150+y)/2+(-12 if i%2 else 12):g} {x},{y}"/>' for i, (_, x, y) in enumerate(VILLAGES))
    return ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="land" viewBox="0 0 400 300">'
            f'<path d="{LAND}" fill="#121e4c" transform="translate(0 7)"/><path d="{LAND}" fill="#22357f" stroke="#a9bcff" stroke-width="1.600"/>'
            f'<g stroke="#6f86e0" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8">{roads}</g>{homes}'
            '<rect x="184" y="140" width="32" height="20" rx="2" fill="#2a4bd7" stroke="#fff" stroke-width="1.500"/><rect x="181" y="136" width="38" height="5" rx="1.500" fill="#f3f5fb"/>'
            '<path d="M208,136V112M208,113l16,5-16,5" fill="#f2a93b" stroke="#fff" stroke-width="1.200"/></symbol></svg>')


def scene(name, label, state, labels='all'):
    used_land[0] = True
    colours = state.get('colors') or ['#22a06b'] * 6
    dots = ''.join(f'<circle class="dot" cx="{x+13}" cy="{y-12}" r="5" fill="{colours[i]}" stroke="#0e1a36" stroke-width="1.500" data-x="{x}" data-y="{y}"/>' for i, (_, x, y) in enumerate(VILLAGES))
    tags = ''
    if labels != 'none':
        names = [v[0] for v in VILLAGES] if labels == 'all' else VILLAGES_HI if labels == 'hi' else []
        office = 'आपका कार्यालय' if labels == 'hi' else 'Your office'
        tags = ('<div class="scene-labels" aria-hidden="true">' + ''.join(f'<span data-i="{i}"{" class=on" if state.get("selected") == i else ""}>{n}</span>' for i, n in enumerate(names))
                + f'<span data-i="6" class="office">{office}</span></div>')
    return (f'<div class="scene-box{" near" if state.get("focus") else ""}" id="{name}" data-map=\'{json.dumps(state, separators=(",", ":"))}\' role="img" aria-label="{html.escape(label)}">'
            f'<svg class="map-svg" viewBox="0 0 400 300" aria-hidden="true"><use href="#land"/>{dots}<circle class="sel" r="23" fill="none" stroke="#f2a93b" stroke-width="3" style="display:none"/></svg>{tags}</div>')


RED, AMBER, GREEN, VIOLET, IDLE = '#e0484d', '#e39a1e', '#22a06b', '#8b6ce8', '#3a4b7a'
LOW = [.04] * 6
SCENES = {
    'hero': ('A 3D model of a sample constituency. Complaints travel from six villages to the central office.', dict(view='hero', intro='fly', orbit=True, flow={}, heights=LOW)),
    'problem': ('The same constituency. As you scroll, red columns of unresolved complaints rise over every village.', dict(view='hero', orbit=True, heights=[0] * 6, colors=[AMBER] * 6)),
    'main': ('Interactive 3D map of six villages. The same information is listed beside it.', dict(view='map', intro='rise', heights=[2/14, 1/14, 0, 2/14, 1/14, 3/14], selected=0)),
    'contact': ('The same constituency, with every village green and under control.', dict(view='final', good=True, orbit=True, rings={}, heights=[.05] * 6)),
    'grievance': ('Complaints from six villages arriving at the office. Taller columns have more open cases.', dict(view='map', intro='rise', orbit=True, flow={}, heights=[.62, .42, .12, .5, .34, .86], colors=[RED, AMBER, GREEN, AMBER, GREEN, RED])),
    'team': ('Team members leaving the office for the villages they are assigned to.', dict(view='hero', intro='rise', orbit=True, flow=dict(out=True, color=VIOLET), heights=[.3, .42, .16, .34, .5, .22], colors=[VIOLET] * 6)),
    'office': ('A close view of the constituency office, with complaints arriving from every side.', dict(view='low', intro='rise', orbit=True, flow={}, heights=LOW, focus=dict(i=6, r=5.9, y=.2, look=[1.1, .42]))),
    'mp': ('A whole parliamentary constituency, with every segment connected to one office.', dict(view='final', intro='fly', orbit=True, flow={}, rings=dict(colors=['#9fb2ff'] * 6), heights=[.2, .34, .12, .28, .42, .24], colors=[GREEN, AMBER, GREEN, GREEN, AMBER, GREEN])),
    'ward': ('Six areas compared by how long complaints take to close. One needs attention.', dict(view='map', intro='rise', orbit=True, rings=dict(colors=[AMBER, AMBER, GREEN, GREEN, AMBER, RED]), heights=[.55, .45, .2, .3, .4, .95], colors=[AMBER, AMBER, GREEN, GREEN, AMBER, RED], selected=5)),
    'village': ('A close view of one village on the map, with its homes and trees.', dict(view='low', intro='rise', orbit=True, flow={}, heights=[.05, .05, .05, .2, .05, .05], focus=dict(i=3, r=4.5, y=.34, look=[1.16, .98]))),
    'hi': ('एक नमूना निर्वाचन क्षेत्र का 3D मॉडल। छह गाँवों से शिकायतें कार्यालय तक पहुँचती हैं।', dict(view='hero', intro='fly', orbit=True, flow={}, heights=LOW)),
}


def role(key, heading='h3'):
    r = ROLES[key]
    cells = ''.join(f'<i class="{"hot" if d % 7 == 3 else "mid" if d % 5 == 1 else ""}" style="animation-delay:{d*30}ms"></i>' for d in range(r['cells'])).replace(' class=""', '')
    def items(which, cls, ic): return ''.join(f'<li><span class="{cls}">{icon(ic, 18, 2.6)}</span>{t}</li>' for t in r[which])
    return (f'<div class="role-panel"><div class="card"><span class="eyebrow red-t">Without a system</span><ul class="clean role-list">{items("without", "no", "cross")}</ul></div>'
            f'<div class="card"><span class="eyebrow green-t">With IndianPol</span><ul class="clean role-list">{items("with", "ok", "check")}</ul></div>'
            f'<div class="card"><span class="eyebrow">Your area at a glance</span><div class="cells" aria-hidden="true">{cells}</div><p class="small">{r["cells"]} {r["unit"]}, each coloured by how it is doing (sample).</p></div></div>')


def options(items, first):
    pair = [(i, i) if isinstance(i, str) else i for i in items]
    return f'<option value="">{first}</option>' + ''.join(f'<option value="{html.escape(v)}">{html.escape(t)}</option>' if v != t else f'<option>{html.escape(t)}</option>' for v, t in pair)


def lamps(on):
    one = (('<circle cx="14" cy="10" r="12" fill="#f2a93b" opacity=".35"/>' if on else '') + f'<path d="M14 18v36M8 54h12" stroke="{"#fff" if on else "#6b7690"}" stroke-width="2.500" stroke-linecap="round"/><path d="M6 12h16l-3-7H9z" fill="{"#f2a93b" if on else "#4a5573"}"/>')
    return '<span class="lamps">' + ''.join(f'<svg width="28" height="56" viewBox="0 0 28 56" aria-hidden="true">{one}</svg>' for _ in range(3)) + '</span>'


RELATED = {
    'grievance': ('/grievance-management-software/', 'inbox', 'Complaint desk', 'Every complaint with an owner, a deadline and proof.'),
    'diary': ('/diary-and-tour-planner/', 'calendar', 'Diary and tour planner', 'Meetings, camps and visits, with clashes caught early.'),
    'volunteer': ('/volunteer-management-software/', 'users', 'Team and volunteers', 'Ward-wise teams, tasks and attendance.'),
    'crm': ('/political-crm/', 'message', 'Political CRM', 'Citizen records and updates by ward or issue.'),
    'work': ('/work-record-and-fund-tracker/', 'file', 'Work record and funds', 'Proof of what was done, and what it cost.'),
    'digital': ('/digital-presence/', 'globe', 'Digital presence', 'Your website and social media, looked after.'),
    'mla': ('/mla-office-software/', 'home', 'For MLAs and MLCs', 'How it fits an assembly constituency office.'),
}


def related(keys):
    cards = ''.join('<a class="card module" href="%s"><span class="icon">%s</span><h3 class="h3">%s</h3><p class="small">%s</p></a>' % (RELATED[k][0], icon(RELATED[k][1]), RELATED[k][2], RELATED[k][3]) for k in keys)
    return f'<section class="section" style="padding-top:0"><div class="wrap"><h2 class="h3" style="margin:clamp(48px,6vw,72px) 0 20px;font-size:24px">Works together with</h2><div class="grid-3">{cards}</div></div></section>'


FORM = json.load(open(f'{HERE}/form.json', encoding='utf-8'))


def macro(name, args):
    if name == 'icon': return icon(args[0], *(float(a) if '.' in a else int(a) for a in args[1:]))
    if name == 'map': label, state = SCENES[args[0]]; return scene('map-' + args[0], label, state, *args[1:])
    if name == 'role': return role(args[0])
    if name == 'role-tabs': return ''.join(f'<button type="button" role="tab" class="tab" id="tab-{k}" aria-selected="{"true" if i == 0 else "false"}" aria-controls="role-{k}"{"" if i == 0 else " tabindex=-1"}>{r["label"]}</button>' for i, (k, r) in enumerate(ROLES.items()))
    if name == 'role-panels':
        return ''.join(f'<div class="role-tab" id="role-{k}" role="tabpanel" aria-labelledby="tab-{k}"{"" if i == 0 else " hidden"}><h3 class="role-title">{r["head"]}</h3>{role(k)}'
                       f'<div class="row" style="margin-top:22px"><a class="btn btn-primary" href="#contact" data-role="{html.escape(r["form"])}">{r["cta"]}</a>'
                       + (f'<a class="btn btn-ghost" href="{r["page"]}">More for {r["more"]}</a>' if r.get('page') else '') + '</div></div>' for i, (k, r) in enumerate(ROLES.items()))
    if name == 'options': f = FORM[args[1] if len(args) > 1 else 'en']; return options(f[args[0]], f['pick'])
    if name == 'lamps': return lamps(args[0] == 'on')
    if name == 'wa': return WHATSAPP + re.sub(r'[^A-Za-z0-9]', lambda m: ''.join(f'%{b:02X}' for b in m[0].encode()), ' '.join(args))
    if name == 'related': return related(args)
    if name == 'year': return str(datetime.date.today().year)
    return expand(open(f'{HERE}/parts/{name}.html', encoding='utf-8').read())


def expand(text):
    return re.sub(r'\{\{([\w-]+)((?:\s+[^{}]+?)?)\}\}', lambda m: macro(m[1], m[2].split()), text)


def structured(path, head):
    org = {"@type": "Organization", "@id": SITE + "/#org", "name": "IndianPol", "url": SITE + "/", "logo": SITE + "/assets/brand/icon-512.png", "contactPoint": {"@type": "ContactPoint", "telephone": PHONE, "contactType": "sales", "areaServed": "IN", "availableLanguage": ["en", "hi"]}}
    graph = [org]
    if path == '/':
        graph += [{"@type": "WebSite", "@id": SITE + "/#site", "name": "IndianPol", "url": SITE + "/", "publisher": {"@id": SITE + "/#org"}},
                  {"@type": "SoftwareApplication", "name": "IndianPol", "alternateName": "ConstituencyOS", "url": SITE + "/", "applicationCategory": "BusinessApplication", "operatingSystem": "Web, Android, iOS", "description": head['description'], "publisher": {"@id": SITE + "/#org"}},
                  {"@type": "VideoObject", "name": "You listen. Now your office remembers.", "description": "A 90-second story in Hinglish about how complaints get lost in a political office, and how one shared notebook fixes it.", "thumbnailUrl": SITE + "/assets/media/story-poster.jpg", "contentUrl": SITE + "/assets/media/story.mp4", "uploadDate": "2026-12-25T00:00:00+05:30", "duration": "PT1M27S", "inLanguage": "hi", "publisher": {"@id": SITE + "/#org"}}]
    elif head.get('crumb'):
        graph.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": head['crumb'], "item": SITE + path}]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)


def main():
    done = []
    for name in sorted(os.listdir(f'{HERE}/pages')):
        raw = open(f'{HERE}/pages/{name}', encoding='utf-8').read()
        top, body = raw.split('\n---\n', 1)
        head = dict(line.split(': ', 1) for line in top.strip().splitlines())
        path, lang = head['path'], head.get('lang', 'en')
        used_land[0] = False
        main_html = expand(body)
        hindi = lang == 'hi'
        index = head.get('index') != 'no'
        alt = f'<link rel="alternate" hreflang="en-IN" href="{SITE}/"><link rel="alternate" hreflang="hi-IN" href="{SITE}/hi/"><link rel="alternate" hreflang="x-default" href="{SITE}/">' if path in ('/', '/hi/') else ''
        extra = '<link rel="preload" href="/assets/fonts/anek-devanagari.woff2" as="font" type="font/woff2" crossorigin>' if hindi else ''
        page = open(f'{HERE}/parts/layout.html', encoding='utf-8').read()
        title, desc = html.escape(head['title']), html.escape(head['description'])
        fill = {'lang': lang, 'title': title, 'description': desc, 'robots': f'<link rel="canonical" href="{SITE}{path}">{alt}' if index else '<meta name="robots" content="noindex">', 'url': SITE + path,
                'site': SITE, 'version': VERSION, 'extra': extra, 'json': structured(path, head), 'land': land() if used_land[0] else '', 'main': main_html,
                'header': expand('{{header-hi}}' if hindi else '{{header}}'), 'footer': expand('{{footer}}'), 'bar': expand('{{mobile-bar-hi}}' if hindi else '{{mobile-bar}}'), 'skip': 'मुख्य सामग्री पर जाएँ' if hindi else 'Skip to content'}
        page = re.sub(r'\[\[(\w+)\]\]', lambda m: fill[m[1]], page)
        if path == '/':  # links on the homepage stay on the homepage
            page = page.replace('href="/#', 'href="#')
        if 'id="contact"' not in page:  # pages without the form send people to the homepage form
            page = page.replace('href="#contact"', 'href="/#contact"')
        out = '404.html' if path == '/404' else path.strip('/') + ('/' if path != '/' else '') + 'index.html'
        if os.path.dirname(out): os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w', encoding='utf-8').write(page)
        if index: done.append((path, head))
    today = datetime.date.today().isoformat()
    done.sort(key=lambda p: (p[0] != '/', p[0]))
    open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod></url>\n' for p, _ in done) + '</urlset>\n')
    open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    json.dump({"name": "IndianPol", "short_name": "IndianPol", "start_url": "/", "display": "browser", "background_color": "#0e1a36", "theme_color": "#0e1a36", "icons": [{"src": f"/assets/brand/icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png"} for n in (192, 512)]}, open('site.webmanifest', 'w'), indent=1)
    print(len(done), 'pages built')


main()
