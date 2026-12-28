"""Photographs the front of every magazine, book, inlay and advertisement for
index.html, with a headless Edge. Run it again when one of them changes.
  python tools/covers.py     writes manual/covers/*.jpg
"""
import os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
E = next(p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe') if os.path.exists(p))
MAG = [('magazine', '#cover', 'spare-room-7', 700), ('magazine8', '#cover', 'spare-room-8', 700), ('northernlight', '.sheet', 'northern-light', 700),
       ('magazine', '#telly', 'ad-1984', 700), ('magazine', '#wait', 'ad-wait', 700), ('magazine8', '#tree', 'ad-tree', 700),
       ('magazine', '.c85', 'ad-1985', 900), ('magazine', '.c86', 'ad-1986', 500), ('magazine', '.c87', 'ad-1987', 700)]
BOOKS = [(b, '#p1', b, 480) for b in 'volume1 volume2 fd1 dp1 backoffice forge blaise formby bandstand studio'.split()]
GAMES = [(g, '.panel.front', g, 400) for g in 'borealis spaceattack albyman bluejax astroman xversion hopit chipshop shipcanal nightshift underglass ninetables lockin overdrive lastone andnow'.split()]
OUT = 'manual/covers'; os.makedirs(OUT, exist_ok=True); T = tempfile.mkdtemp()

def one(job):
    page, what, name, width = job; tmp = 'manual/_c_%s.html' % name
    js = '''<style>html{scroll-behavior:auto!important}*{animation:none!important}</style><script>addEventListener('load',()=>{const e=document.querySelector('%s');e.style.transform='none';e.style.boxShadow='none';
    const r=e.getBoundingClientRect();document.body.style.position='absolute';document.body.style.width=innerWidth+'px';document.body.style.top=-r.top+'px';document.body.style.left='0';const q=e.getBoundingClientRect();
    document.documentElement.dataset.box=[q.left,q.top,q.width,q.height].join(' ')})</script>''' % what
    h = open('manual/%s.html' % page, encoding='utf8').read(); open(tmp, 'w', encoding='utf8').write(h.replace('</body>', js + '</body>'))
    base = [E, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1400,1500', '--force-device-scale-factor=2', '--user-data-dir=%s/%s' % (T, name)]
    url = 'file:///' + os.path.abspath(tmp).replace('\\', '/'); shot = '%s/%s.png' % (T, name)
    try:
        dom = subprocess.run(base + ['--dump-dom', url], capture_output=True, timeout=60).stdout.decode('utf8', 'ignore')
        subprocess.run(base + ['--screenshot=' + shot, url], capture_output=True, timeout=60)
        x, y, w, h = [float(v) * 2 for v in re.search(r'data-box="([^"]*)"', dom).group(1).split()]
        im = Image.open(shot).convert('RGB').crop((round(x), round(y), round(x + w), round(y + h)))
        im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS); im.save('%s/%s.jpg' % (OUT, name), quality=84, optimize=True); return '%s %dx%d' % (name, *im.size)
    except Exception as e: return '%s FAILED %s' % (name, e)
    finally: os.remove(tmp)
jobs = [j for j in MAG + BOOKS + GAMES if len(sys.argv) < 2 or j[2] in sys.argv[1:]]
with ThreadPoolExecutor(5) as p:
    for r in p.map(one, jobs): print(r)
