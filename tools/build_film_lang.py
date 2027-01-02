# Builds en/ and ru/ film-preview pages from the Georgian one, using only the approved texts of each language's
# live index page (aligned by position: the three index pages share one structure) - no new wording.
import re, sys
from html.parser import HTMLParser
D = 'docs/'
ATTRS = ('alt', 'placeholder', 'aria-label', 'title', 'content', 'value')
class P(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.t = []; s.a = []
    def handle_starttag(s, t, a):
        for k, v in a:
            if k in ATTRS and v and v.strip(): s.a.append(v)
    def handle_data(s, d):
        if d.strip() and s.lasttag not in ('script', 'style'): s.t.append(d.strip())
def get(f): p = P(); p.feed(open(f, encoding='utf8').read()); return p
ka = get(D + 'ka/index.html')
SLOGAN = {'ka': 'ყველა გზა თქვენი ბიზნესისკენ.', 'en': 'Every road leads to your business.', 'ru': 'Все дороги ведут к вашему бизнесу.'}
TITLE = {'en': 'Geo Genesis · film preview', 'ru': 'Geo Genesis · предпросмотр фильма'}
for L in ('en', 'ru'):
    o = get(D + L + '/index.html'); assert len(o.t) == len(ka.t), (L, len(o.t), len(ka.t))
    tm = {}; [tm.setdefault(a, b) for a, b in zip(ka.t, o.t)]
    am = {}; [am.setdefault(a, b) for a, b in zip(ka.a, o.a)] if len(o.a) == len(ka.a) else None
    tm[SLOGAN['ka']] = SLOGAN[L]; tm['Geo Genesis · ფილმის სატესტო გვერდი'] = TITLE[L]
    h = open(D + 'ka/film-preview.html', encoding='utf8').read()
    # text between tags (skip style/script blocks)
    parts = re.split(r'(<style[\s\S]*?</style>|<script[\s\S]*?</script>)', h)
    miss = set()
    def txt(m):
        s = m.group(1); k = s.strip()
        if not k or not re.search(r'[\u10a0-\u10ff]', k): return m.group(0)
        if k in tm: return '>' + s.replace(k, tm[k]) + '<'
        miss.add(k); return m.group(0)
    def att(m):
        v = m.group(2)
        if re.search(r'[\u10a0-\u10ff]', v):
            if v in am: return '%s="%s"' % (m.group(1), am[v])
            if v.strip() in tm: return '%s="%s"' % (m.group(1), tm[v.strip()])
            miss.add(v)
        return m.group(0)
    for i, p in enumerate(parts):
        if i % 2: continue
        p = re.sub(r'>([^<]+)<', txt, p)
        p = re.sub(r'\b(%s)="([^"]*)"' % '|'.join(ATTRS), att, p)
        parts[i] = p
    h = ''.join(parts)
    h = h.replace('name="language" value="ka"', 'name="language" value="%s"' % L).replace('<html lang="ka"', '<html lang="%s"' % L).replace('/ka/about-preview', '/%s/about-preview' % L).replace('/ka/contact-preview', '/%s/contact-preview' % L).replace('/ka/privacy-preview', '/%s/privacy-preview' % L).replace('/ka/terms-preview', '/%s/terms-preview' % L)
    left = sorted(set(re.findall(r'[^<>"]*[\u10a0-\u10ff][^<>"]*', re.sub(r'<style[\s\S]*?</style>|<script[\s\S]*?</script>', '', h))))
    open(D + L + '/film-preview.html', 'w', encoding='utf8').write(h)
    print(L, 'untranslated:', len(miss), list(miss)[:8], '| georgian left:', left[:8])
