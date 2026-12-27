# Builds the preview versions of the document pages (About, Contact, Privacy, Terms) in KA/EN/RU
# from the texts of the live pages. Texts are taken as they are; only the presentation changes.
import re, os
D = os.path.join(os.path.dirname(__file__), '..', 'docs')
B = '/geo-genesis-demo'
PAGES = ['about', 'contact', 'privacy', 'terms']
CODE = {'about': ('PROFILE', 'GG-0101'), 'contact': ('CONTACT', 'GG-0102'), 'privacy': ('PRIVACY', 'GG-0103'), 'terms': ('TERMS', 'GG-0104')}
L = {
    'ka': {'nav': ['ჩვენ შესახებ', 'კონტაქტი', 'კონფიდენციალურობა', 'პირობები'], 'cta': 'მიიღე ფასი', 'home': 'მთავარი',
           'reach': ['ტელეფონი', 'ელფოსტა', 'მდებარეობა'], 'place': 'თბილისი, საქართველო', 'skip': 'შინაარსზე გადასვლა',
           'rights': 'ყველა უფლება დაცულია.'},
    'en': {'nav': ['About us', 'Contact', 'Privacy', 'Terms'], 'cta': 'Get a quote', 'home': 'Home',
           'reach': ['Phone', 'Email', 'Location'], 'place': 'Tbilisi, Georgia', 'skip': 'Skip to content', 'rights': 'All rights reserved.'},
    'ru': {'nav': ['О нас', 'Контакты', 'Конфиденциальность', 'Условия'], 'cta': 'Рассчитать стоимость', 'home': 'Главная',
           'reach': ['Телефон', 'Эл. почта', 'Местоположение'], 'place': 'Тбилиси, Грузия', 'skip': 'Перейти к содержанию', 'rights': 'Все права защищены.'},
}

def bars(n):
    x, out = 0, ''
    for k in range(34):
        bw = 1 + ((n * 7 + k * 13) % 3)
        if (n + k * 5) % 4: out += f'<rect x="{x}" y="0" width="{bw}" height="26"/>'
        x += bw + 1.5
    return f'<svg viewBox="0 0 {x} 26" fill="currentColor" aria-hidden="true">{out}</svg>'

STAMP = '''<svg class="stamp" viewBox="0 0 120 120" aria-hidden="true"><defs>
<filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.4 1.35" result="grain"/><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="3" result="w"/>
<feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" result="d"/><feComposite in="d" in2="grain" operator="in"/></filter>
<mask id="sym" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><image href="''' + B + '''/assets/film/stamp-symbol.png" x="38" y="46.5" width="44" height="27.3"/></mask>
<path id="top" d="M60 60 m-42 0 a42 42 0 1 1 84 0"/><path id="bot" d="M60 60 m-47.5 0 a47.5 47.5 0 0 0 95 0"/></defs>
<g filter="url(#ink)" fill="currentColor" stroke="currentColor"><circle cx="60" cy="60" r="56" fill="none" stroke-width="3"/><circle cx="60" cy="60" r="51.5" fill="none" stroke-width=".9"/>
<circle cx="60" cy="60" r="30" fill="none" stroke-width="1"/><text font-family="GG Sans, Arial, sans-serif" font-size="10" font-weight="800" letter-spacing="2.2" stroke="none" text-anchor="middle"><textPath href="#top" startOffset="50%">GEO GENESIS LLC</textPath></text>
<text font-family="GG Sans, Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="2" stroke="none" text-anchor="middle"><textPath href="#bot" startOffset="50%">★ TBILISI · GEORGIA ★</textPath></text>
<rect x="36" y="44" width="48" height="32" stroke="none" mask="url(#sym)"/></g></svg>'''

import re as _re
def nb(x):
    # keep hyphenated words together on one line (no dangling hyphen at a line end), outside tags only
    return _re.sub(r'(?<=\w)-(?=\w)(?![^<]*>)', '\u2011', x)

def extract(lang, p):
    s = open(f'{D}/{lang}/{p}.html', encoding='utf-8').read()
    title = re.search(r'<title>(.*?)</title>', s).group(1)
    h1 = re.search(r'gg-resource-title">(.*?)</span>', s).group(1)
    desc = re.search(r'<meta name="description" content="(.*?)"', s)
    body = re.search(r'<div class="gg-interior-body">(.*?)<nav class="resource-nav"', s, re.S).group(1)
    avail = re.search(r'aria-label="([^"]*24/7[^"]*)"', body)
    para = re.search(r'<p>(.*?)</p>', body, re.S).group(1)
    return title, h1, desc.group(1) if desc else '', para, avail.group(1) if avail else None

for lang, t in L.items():
    for i, p in enumerate(PAGES):
        title, h1, desc, para, avail = extract(lang, p)
        code, no = CODE[p]
        home = f'{B}/{lang}/film-preview.html' if lang == 'ka' else f'{B}/{lang}/'
        langs = ''.join(f'<a href="{B}/{l}/{p}-preview.html" lang="{l}" hreflang="{l}"{" aria-current=\"true\"" if l == lang else ""}>{l.upper()}</a>' for l in L)
        others = ''.join(f'<a href="{B}/{lang}/{q}-preview.html"{" aria-current=\"page\"" if q == p else ""}>{t["nav"][k]}</a>' for k, q in enumerate(PAGES))
        extra = ''
        if p == 'contact':
            extra = (f'<ul class="reach"><li><a href="tel:+995599883340"><small>{t["reach"][0]}</small><b>+995 599 88 33 40</b></a></li>'
                     f'<li><a href="mailto:info@geogenesis.ge"><small>{t["reach"][1]}</small><b>info@geogenesis.ge</b></a></li>'
                     f'<li><span><small>{t["reach"][2]}</small><b>{t["place"]}</b></span></li></ul>')
        badge = f'<p class="badge247" aria-label="{avail}">24/7</p>' if avail else ''
        html = f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{desc}"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0c1f38">
<link rel="icon" href="{B}/assets/geo-genesis-icon.png" type="image/png"><link rel="preload" as="image" href="{B}/assets/pages/{p}.webp">
<link rel="stylesheet" href="{B}/assets/gg-pages.css?v=2"></head>
<body><a class="skip" href="#main">{t["skip"]}</a>
<header class="bar" id="bar"><a href="{home}" aria-label="Geo Genesis"><img class="logo" src="{B}/assets/film/logo-clear.png" alt="Geo Genesis"></a>
<div class="right"><nav class="langs" aria-label="Language">{langs}</nav><a class="cta" href="{home}#quote">{t["cta"]}</a></div></header>
<div class="hero hero-{p}"><picture><source media="(min-width: 700px)" srcset="{B}/assets/pages/{p}-wide.webp"><img src="{B}/assets/pages/{p}.webp" alt="" decoding="async"></picture><div class="title"><h1>{nb(h1)}</h1></div></div>
<main class="sheetwrap" id="main"><article class="sheet"><i class="crease" aria-hidden="true"></i>
<div class="docbar"><span class="code">{code}</span><span class="no">{no}</span>{bars(11 + i)}</div>
{badge}<p class="lead">{nb(para)}</p>{extra}{STAMP}</article>
<nav class="others" aria-label="Company information">{others}</nav></main>
<footer class="foot"><span>© 2026 GeoGenesis. {t["rights"]}</span><a href="mailto:info@geogenesis.ge">info@geogenesis.ge</a><a class="home" href="{home}">↑ {t["home"]}</a></footer>
<script>(function(){{var b=document.getElementById('bar');function f(){{b.classList.toggle('solid',scrollY>40)}}addEventListener('scroll',f,{{passive:true}});f()}})();</script>
</body></html>'''
        open(f'{D}/{lang}/{p}-preview.html', 'w', encoding='utf-8').write(html)
        print('wrote', lang, p)
